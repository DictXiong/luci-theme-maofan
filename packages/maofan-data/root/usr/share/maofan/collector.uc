'use strict';
import * as fs from 'fs';
import { connect } from 'ubus';
import { cursor } from 'uci';
import { host_hints } from './client-name.uc';
import { station_sample, account_clients, nlbw_totals } from './client-traffic.uc';
import { sample_conntrack_flow, attribute_flow, prune_conntrack_flows } from './conntrack-accounting.uc';
import { discover_wans, sample_wan_counters } from './wan.uc';
import { query_wireless } from './wifi.uc';
import { scan_clients } from './clients.uc';
import { canon_ip } from './iputil.uc';

const HISTORY_PATH = '/tmp/maofan-history.json';
const HISTORY_TMP = '/tmp/maofan-history.json.new';
const DAILY_RAM_PATH = '/tmp/maofan-daily.json';
const DAILY_RAM_TMP = '/tmp/maofan-daily.json.new';
const DAILY_KEEP_DAYS = 7;
const CLIENT_KEEP_DAYS = 30;
const CLIENT_MAX_KNOWN = 128;
const DEVICE_INTERVAL = 12;
const DEVICE_HISTORY_POINTS = 16;
const DEVICE_TTL = 1800;
const PING_INTERVAL = 15;

let running = true;
signal('SIGTERM', () => { running = false; });
signal('SIGINT', () => { running = false; });

const cfg = cursor();
let probe_gateway = cfg.get('maofan', 'main', 'probe_gateway') == '1';
let wifi_query_mode = lc(trim('' + (cfg.get('maofan', 'main', 'wifi_query') ?? 'auto')));

let interval = +(cfg.get('maofan', 'main', 'interval') ?? 3);
if (interval != interval || interval < 1)
	interval = 3;
if (interval > 30)
	interval = 30;

let history_minutes = +(cfg.get('maofan', 'main', 'history_minutes') ?? 15);
if (history_minutes != history_minutes || history_minutes < 1)
	history_minutes = 15;
if (history_minutes > 60)
	history_minutes = 60;

const history_seconds = history_minutes * 60;
const max_samples = int(history_seconds / interval) + 2;

let bus = connect();

function ubus_call(obj, method, args) {
	if (!bus)
		bus = connect();
	if (!bus)
		return {};
	try {
		return bus.call(obj, method, args ?? {}) ?? {};
	} catch (e) {
		try {
			bus.disconnect();
		} catch (err) {}
		bus = connect();
		if (!bus)
			return {};
		try {
			return bus.call(obj, method, args ?? {}) ?? {};
		} catch (err) {
			return {};
		}
	}
}

function read_num(path) {
	let v = fs.readfile(path);
	return v == null ? null : +trim(v);
}

function read_uptime() {
	let raw = fs.readfile('/proc/uptime');
	if (!raw)
		return null;
	let parts = split(trim(raw), /\s+/);
	return length(parts) ? +parts[0] : null;
}

function read_cpu_ticks() {
	let raw = fs.readfile('/proc/stat');
	if (!raw)
		return null;
	let line = split(trim(raw), '\n')[0];
	if (!line)
		return null;
	let ticks = map(split(trim(line), /\s+/), v => +v);
	shift(ticks);
	return length(ticks) >= 4 ? ticks : null;
}

function calc_cpu(now_ticks, prev_ticks) {
	if (!now_ticks || !prev_ticks || length(now_ticks) != length(prev_ticks))
		return null;
	let total = 0;
	let limit = length(now_ticks) < 8 ? length(now_ticks) : 8;
	let diffs = [];
	for (let i = 0; i < limit; i++) {
		let d = now_ticks[i] - prev_ticks[i];
		if (d < 0)
			return null;
		push(diffs, d);
		total += d;
	}
	if (total <= 0)
		return null;
	let idle = diffs[3] + (diffs[4] ?? 0);
	let pct = 100.0 * (1.0 - (idle * 1.0) / total);
	if (pct < 0)
		pct = 0;
	if (pct > 100)
		pct = 100;
	return int(pct * 10.0 + 0.5) / 10.0;
}

function run_command(cmd) {
	let p = fs.popen(cmd, 'r');
	if (p == null)
		return '';
	let out = '';
	while (true) {
		let chunk = p.read(65536);
		if (chunk == null) {
			if (fs.error() == 'Interrupted system call')
				continue;
			break;
		}
		if (!length(chunk))
			break;
		out += chunk;
		if (length(out) > 2097152)
			break;
	}
	p.close();
	return out;
}

function read_nlbw_totals() {
	let raw = run_command('/usr/libexec/maofan-run accounting 2>/dev/null');
	if (!raw || !length(raw))
		return null;
	let usage = null;
	try {
		usage = json(raw);
	} catch (e) {
		return null;
	}
	return nlbw_totals(usage);
}

function load_existing(now, wan_info) {
	let raw = fs.readfile(HISTORY_PATH);
	if (!raw)
		return null;
	try {
		let data = json(raw);
		if (type(data) != 'object')
			return null;
		let primary_name = wan_info?.primary?.name ?? 'wan';
		if (data.wan_sig != null) {
			if (data.wan_sig != wan_info.signature)
				return null;
		} else if (data.wan != primary_name) {
			return null;
		}
		if (now - (data.updated ?? 0) > history_seconds)
			return null;
		return data;
	} catch (e) {
		return null;
	}
}

let wan_device = null;
let wan_names = [];
let wan_sig = '';
let wan_up_devices = [];
let wan_samples = [];
let wan_latest = null;
let wan_rates = {};
let prev_wan_counters = {};
let prev_cpu = null;
let cpu_percent = null;

let devices = {};
let device_updated = null;
let prev_stations = {};
let prev_nlbw = null;
let last_device_poll_mono = null;
let wan_latencies = {};
let gateway_latency_ms = null;
let gateway_latency_ip = null;

// Sample flows more frequently than the device roster to catch short transfers.
const CT_LIVE_INTERVAL = 3;
const ct_flow_baselines = {};
let ct_pending = {};
let ct_available = false;
let ct_live_interval = CT_LIVE_INTERVAL;
let ct_live_prev_mono = null;
let ct_last_poll_mono = null;
let lan_ip_to_mac = {};
let lan_self_ips = {};

function probe_all_gateways(mono, wan_info) {
	let active = {};
	for (let w in (wan_info?.wans ?? [])) {
		active[w.name] = true;
		let gw = w.gateway;
		if (!w.up || !gw || !match(gw, /^\d+\.\d+\.\d+\.\d+$/)) {
			wan_latencies[w.name] = { ms: null, ip: null, miss: 0, last_mono: mono ?? 0 };
			continue;
		}
		let st = wan_latencies[w.name] ?? { ms: null, ip: gw, miss: 0, last_mono: -PING_INTERVAL };
		if (st.ip != gw) {
			st.ip = gw;
			st.ms = null;
			st.miss = 0;
			st.last_mono = -PING_INTERVAL;
		}
		let ping_gap = st.miss >= 3 ? (PING_INTERVAL * 4) : PING_INTERVAL;
		if (mono != null && (mono - st.last_mono) >= ping_gap) {
			st.last_mono = mono;
			let iface_opt = (type(w.device) == 'string' && match(w.device, /^[A-Za-z0-9_.:-]{1,32}$/))
				? ('-I ' + w.device + ' ')
				: '';
			let out = run_command('/bin/ping -c 1 -W 1 ' + iface_opt + gw + ' 2>/dev/null');
			let m = match(out, /time[=<]([0-9.]+)\s*ms/);
			if (m) {
				st.ms = int((+m[1]) * 10.0 + 0.5) / 10.0;
				st.miss = 0;
			} else {
				st.miss++;
				if (st.miss >= 3)
					st.ms = null;
			}
		}
		wan_latencies[w.name] = st;
	}
	for (let k in keys(wan_latencies)) {
		if (!active[k])
			delete wan_latencies[k];
	}
	let p = wan_info?.primary;
	if (p && wan_latencies[p.name]) {
		gateway_latency_ms = wan_latencies[p.name].ms;
		gateway_latency_ip = wan_latencies[p.name].ip;
	} else {
		gateway_latency_ms = null;
		gateway_latency_ip = null;
	}
}

// 7-day per-device daily traffic ledger (in RAM, reset at reboot)
function date_key(ts) {
	let lt = localtime(ts);
	return sprintf('%04d-%02d-%02d', lt.year, lt.mon, lt.mday);
}

function recent_date_keys(now_ts) {
	let out = [];
	for (let i = DAILY_KEEP_DAYS - 1; i >= 0; i--)
		push(out, date_key(now_ts - i * 86400));
	return out;
}

function empty_hourly() {
	let arr = [];
	for (let h = 0; h < 24; h++)
		push(arr, [0, 0]);
	return arr;
}

function load_daily_state(now_ts) {
	let today_k = date_key(now_ts);
	let state = {
		days: {},
		wan_days: {},
		wan_hourly_day: today_k,
		wan_hourly: empty_hourly(),
		known_clients: {}
	};
	let raw = fs.readfile(DAILY_RAM_PATH);
	if (!raw)
		return state;
	try {
		let parsed = json(raw);
		if (type(parsed) != 'object')
			return state;
		if (type(parsed.days) == 'object')
			state.days = parsed.days;
		if (type(parsed.wan_days) == 'object')
			state.wan_days = parsed.wan_days;
		if (parsed.wan_hourly_day == today_k && type(parsed.wan_hourly) == 'array' && length(parsed.wan_hourly) == 24)
			state.wan_hourly = parsed.wan_hourly;
		if (type(parsed.known_clients) == 'object')
			state.known_clients = parsed.known_clients;
	} catch (e) {}
	return state;
}

let daily_init = load_daily_state(time());
let daily_days = daily_init.days;
let wan_days = daily_init.wan_days;
let wan_hourly_day = daily_init.wan_hourly_day;
let wan_hourly = daily_init.wan_hourly;
let known_clients = daily_init.known_clients;
let daily_dirty = false;
let last_daily_day = date_key(time());

function prune_daily_days(now_ts) {
	let allowed = {};
	for (let k in recent_date_keys(now_ts))
		allowed[k] = true;
	for (let d in keys(daily_days)) {
		if (!allowed[d]) {
			delete daily_days[d];
			daily_dirty = true;
		}
	}
	for (let d in keys(wan_days)) {
		if (!allowed[d]) {
			delete wan_days[d];
			daily_dirty = true;
		}
	}
	let cutoff_client = now_ts - CLIENT_KEEP_DAYS * 86400;
	let macs = keys(known_clients);
	for (let mac in macs) {
		let item = known_clients[mac];
		if (type(item) != 'object' || (item.last_seen ?? 0) < cutoff_client) {
			delete known_clients[mac];
			daily_dirty = true;
		}
	}
	macs = keys(known_clients);
	if (length(macs) > CLIENT_MAX_KNOWN) {
		sort(macs, (a, b) => (known_clients[b]?.last_seen ?? 0) - (known_clients[a]?.last_seen ?? 0));
		for (let i = CLIENT_MAX_KNOWN; i < length(macs); i++)
			delete known_clients[macs[i]];
		daily_dirty = true;
	}
}

function build_daily_payload(now_ts) {
	prune_daily_days(now_ts);
	return {
		version: 2,
		updated: now_ts,
		today: date_key(now_ts),
		days: daily_days,
		wan_days: wan_days,
		wan_hourly_day: wan_hourly_day,
		wan_hourly: wan_hourly,
		known_clients: known_clients
	};
}

function write_daily_ram(now_ts) {
	let payload = build_daily_payload(now_ts);
	if (fs.writefile(DAILY_RAM_TMP, sprintf('%J', payload)) && fs.rename(DAILY_RAM_TMP, DAILY_RAM_PATH))
		daily_dirty = false;
}

function poll_known_clients(now_ts, wan_info) {
	let lan = wan_info.by_name['lan'] ?? ubus_call('network.interface.lan', 'status');
	let lan_dev = lan.l3_device;
	let next_self = {};
	for (let a in (lan['ipv4-address'] ?? []))
		if (a?.address) next_self[canon_ip(a.address)] = true;
	for (let a in (lan['ipv6-address'] ?? []))
		if (a?.address) next_self[canon_ip(a.address)] = true;
	for (let p in (lan['ipv6-prefix-assignment'] ?? []))
		if (p?.['local-address']?.address) next_self[canon_ip(p['local-address'].address)] = true;
	lan_self_ips = next_self;

	let wireless = {}, stations = {};
	let wifi_res = query_wireless(ubus_call, wifi_query_mode, cursor(), false);
	for (let entry in (wifi_res.list ?? [])) {
		for (let st in entry.assoc) {
			let mac = lc(st.mac);
			wireless[mac] = st;
			let sample = station_sample(entry, st);
			if (sample)
				stations[mac] = sample;
		}
	}
	if (!lan_dev) {
		lan_ip_to_mac = {};
		return stations;
	}

	let names = host_hints(ubus_call);
	let roster = scan_clients(lan_dev, wan_info.primary, wireless);
	for (let mac, info in roster.online) {
		let prev = known_clients[mac] ?? {};
		let ip = info.ip ?? names[mac]?.ipaddrs?.[0] ?? prev.ip ?? null;
		let ipv6 = info.ipv6 ?? names[mac]?.ip6addrs?.[0] ?? prev.ipv6 ?? null;
		let hname = names[mac]?.name ?? prev.name ?? null;
		// Skip anonymous IPv6-only ghost entries without Wi-Fi association, IPv4, or hostname
		if (!wireless[mac] && !ip && !hname)
			continue;
		known_clients[mac] = {
			name: hname,
			ip: ip,
			ipv6: ipv6,
			access: info.access,
			last_seen: now_ts
		};
		daily_dirty = true;
	}

	// Refresh canonical IP -> MAC lookup table for built-in conntrack accounting fallback
	let next_ip_map = {};
	function add_ip_map(addr, mac) {
		if (!addr || !mac)
			return;
		let k = canon_ip(addr);
		if (!length(k) || lan_self_ips[k] || substr(k, 0, 5) == 'fe80:')
			return;
		next_ip_map[k] = mac;
	}
	for (let mac, item in known_clients) {
		add_ip_map(item?.ip, mac);
		add_ip_map(item?.ipv6, mac);
	}
	for (let mac, v in names) {
		for (let ip in (v?.ipaddrs ?? []))
			add_ip_map(ip, mac);
		for (let ip6 in (v?.ip6addrs ?? []))
			add_ip_map(ip6, mac);
	}
	for (let lease in (ubus_call('luci-rpc', 'getDHCPLeases').dhcp_leases ?? [])) {
		if (lease?.ipaddr && lease?.macaddr)
			add_ip_map(lease.ipaddr, lc(lease.macaddr));
	}
	for (let mac, n in roster.neighbors) {
		add_ip_map(n?.ip, mac);
		add_ip_map(n?.ipv6, mac);
		for (let ip6 in (n?.ipv6s ?? []))
			add_ip_map(ip6, mac);
	}
	lan_ip_to_mac = next_ip_map;

	return stations;
}

function append_rate(entry, rx, tx) {
	entry.rx = rx;
	entry.tx = tx;
	push(entry.history, [rx, tx]);
	while (length(entry.history) > DEVICE_HISTORY_POINTS)
		shift(entry.history);
}

function update_device_rates(deltas, dt, now) {
	for (let mac, pair in deltas) {
		let entry = devices[mac] ??= { history: [] };
		entry.seen = now;
		append_rate(entry, int(pair[0] / dt + 0.5), int(pair[1] / dt + 0.5));
	}
	for (let mac, entry in devices)
		if (!deltas[mac] && now - entry.seen <= DEVICE_TTL)
			append_rate(entry, 0, 0);
	device_updated = now;
}

function poll_conntrack_accounting(mono, now) {
	if (!fs.access('/proc/net/nf_conntrack'))
		return false;
	let ct_file = fs.open('/proc/net/nf_conntrack', 'r');
	if (!ct_file)
		return false;

	let is_warmup = ct_live_prev_mono == null;
	let has_any_bytes = false;
	let step_deltas = {};
	let ct_canon_cache = {};
	let ct_canon = (ip) => {
		if (!ip)
			return '';
		if (index(ip, ':') < 0)
			return ip;
		let v = ct_canon_cache[ip];
		if (v == null) {
			v = canon_ip(ip);
			ct_canon_cache[ip] = v;
		}
		return v;
	};
	let line;
	while ((line = ct_file.read('line')) != null && length(line)) {
		let tline = trim(line);
		if (!length(tline))
			continue;
		let parts = split(tline, /\s+/);
		let plen = length(parts);
		if (plen < 12)
			continue;
		let proto = parts[2];
		let s1 = null, d1 = null, sp1 = '', dp1 = '', b1 = null;
		let s2 = null, b2 = null;
		for (let i = 4; i < plen; i++) {
			let tok = parts[i];
			let p4 = substr(tok, 0, 4);
			if (p4 == 'src=') {
				if (s1 == null) s1 = substr(tok, 4);
				else if (s2 == null) s2 = substr(tok, 4);
			} else if (p4 == 'dst=') {
				if (d1 == null) d1 = substr(tok, 4);
			} else {
				let p6 = substr(tok, 0, 6);
				if (p6 == 'sport=') {
					if (!length(sp1)) sp1 = substr(tok, 6);
				} else if (p6 == 'dport=') {
					if (!length(dp1)) dp1 = substr(tok, 6);
				} else if (p6 == 'bytes=') {
					if (b1 == null) b1 = +substr(tok, 6);
					else if (b2 == null) { b2 = +substr(tok, 6); break; }
				}
			}
		}
		if (b1 == null || b2 == null || !s1 || !d1)
			continue;
		has_any_bytes = true;

		let s1k = ct_canon(s1);
		let d1k = ct_canon(d1);
		let s2k = s2 ? ct_canon(s2) : null;
		if (lan_self_ips[s1k] || lan_self_ips[d1k])
			continue;
		let src = lan_ip_to_mac[s1k];
		let dst = lan_ip_to_mac[d1k] ?? (s2k ? lan_ip_to_mac[s2k] : null);
		if (!src && !dst)
			continue;

		let key = proto + '|' + s1k + '|' + sp1 + '|' + d1k + '|' + dp1;
		let bytes = sample_conntrack_flow(ct_flow_baselines, key, b1, b2, mono, !is_warmup);
		attribute_flow(step_deltas, src, dst, bytes);
	}
	ct_file.close();
	prune_conntrack_flows(ct_flow_baselines, mono);
	let acct_now = trim(fs.readfile('/proc/sys/net/netfilter/nf_conntrack_acct') ?? '');
	let ok = has_any_bytes || acct_now == '1';
	if (!ok)
		return false;
	if (!is_warmup) {
		let dt = mono - ct_live_prev_mono;
		if (dt >= 1 && dt <= 60) {
			for (let mac, pair in step_deltas) {
				let pending = ct_pending[mac] ??= [0, 0];
				pending[0] += pair[0];
				pending[1] += pair[1];
			}
			update_device_rates(step_deltas, dt, now);
		}
	}
	ct_live_prev_mono = mono;
	return true;
}

function update_daily_clients(now, mono, stations) {
	let dt = last_device_poll_mono == null ? 0 : mono - last_device_poll_mono;
	let deltas = ct_pending;
	ct_pending = {};

	// Keep the external billing period independent of the local daily ledger.
	let nlbw = !ct_available && fs.access('/usr/sbin/nlbw') ? read_nlbw_totals() : null;
	if (nlbw && prev_nlbw && dt > 0 && dt <= 120) {
		for (let mac, cur in nlbw) {
			let prev = prev_nlbw[mac];
			if (prev && cur.rx >= prev.rx && cur.tx >= prev.tx)
				deltas[mac] = [cur.rx - prev.rx, cur.tx - prev.tx];
		}
		update_device_rates(deltas, dt, now);
	}
	prev_nlbw = nlbw;

	let today = date_key(now);
	if (dt > 0 && dt <= 120) {
		let bucket = daily_days[today] ??= {};
		account_clients(bucket, prev_stations, stations, dt, deltas);
		if (length(stations) || length(deltas))
			daily_dirty = true;
	}
	prev_stations = stations;
	last_device_poll_mono = mono;

	for (let mac, entry in devices)
		if (now - entry.seen > DEVICE_TTL)
			delete devices[mac];
	if (daily_dirty || today != last_daily_day)
		write_daily_ram(now);
	last_daily_day = today;
}

write_daily_ram(time());

// Warm restore recent RAM history on service reload/restart.
let init_wan_info = discover_wans(cfg, ubus_call);
wan_names = map(init_wan_info.wans, w => w.name);
wan_sig = init_wan_info.signature;
wan_up_devices = init_wan_info.up_devices;
let existing = load_existing(time(), init_wan_info);
if (existing) {
	wan_device = existing.device;
	if (type(existing.wan_samples) == 'array') {
		let cutoff = time() - history_seconds;
		for (let pt in existing.wan_samples) {
			if (type(pt) == 'array' && length(pt) >= 3 && pt[0] >= cutoff)
				push(wan_samples, [pt[0], pt[1], pt[2]]);
		}
	}
	if (type(existing.devices) == 'object') {
		let now_ts = time();
		for (let mac, item in existing.devices) {
			if (type(item) == 'object') {
				devices[mac] = {
					rx: item.rx ?? null,
					tx: item.tx ?? null,
					history: type(item.history) == 'array' ? item.history : [],
					seen: item.seen ?? now_ts
				};
			}
		}
	}
	device_updated = existing.device_updated ?? null;
	cpu_percent = existing.cpu_percent ?? null;
}

function write_history(now, mono, primary_name) {
	let exported_devices = {};
	for (let mac, item in devices) {
		exported_devices[mac] = {
			rx: item.rx,
			tx: item.tx,
			history: item.history,
			seen: item.seen
		};
	}
	let exported_lat = {};
	for (let name, st in wan_latencies)
		exported_lat[name] = { ms: st.ms, ip: st.ip };
	let payload = {
		version: 2,
		updated: now,
		uptime: mono,
		interval: interval,
		wan: primary_name ?? 'wan',
		wan_sig: wan_sig,
		wans: wan_names,
		device: wan_device,
		up_devices: wan_up_devices,
		cpu_percent: cpu_percent,
		gateway_latency_ms: gateway_latency_ms,
		gateway_latency_ip: gateway_latency_ip,
		wan_latencies: exported_lat,
		wan_rates: wan_rates,
		wan_latest: wan_latest,
		wan_samples: wan_samples,
		accounting_source: ct_available ? 'conntrack' : (prev_nlbw ? 'nlbwmon' : 'none'),
		station_counters: length(prev_stations) > 0,
		device_interval: ct_available ? ct_live_interval : DEVICE_INTERVAL,
		device_updated: device_updated,
		devices: exported_devices
	};
	fs.writefile(HISTORY_TMP, sprintf('%J', payload));
	fs.rename(HISTORY_TMP, HISTORY_PATH);
}

function sleep_interruptible(seconds) {
	let remaining = int(seconds * 1000);
	while (running && remaining > 0) {
		let step = remaining > 500 ? 500 : remaining;
		sleep(step);
		remaining -= step;
	}
}

while (running) {
	let now = time();
	let mono = read_uptime();

	// 1. Aggregated multi-WAN / bypass LAN counters & rate history
	let wan_info = discover_wans(cfg, ubus_call);
	let primary = wan_info.primary;
	if (wan_sig != null && wan_info.signature != wan_sig) {
		wan_samples = [];
		wan_latest = null;
		prev_wan_counters = {};
	}
	wan_names = map(wan_info.wans, w => w.name);
	wan_sig = wan_info.signature;
	wan_up_devices = wan_info.up_devices;
	wan_device = primary?.device ?? null;

	let cur_devs = [];
	let seen_dev = {};
	for (let w in wan_info.wans) {
		let dev = w.device;
		if (!w.up || type(dev) != 'string' || !match(dev, /^[A-Za-z0-9_.:-]{1,32}$/) || seen_dev[dev])
			continue;
		seen_dev[dev] = true;
		let rx = read_num('/sys/class/net/' + dev + '/statistics/rx_bytes');
		let tx = read_num('/sys/class/net/' + dev + '/statistics/tx_bytes');
		if (rx != null && tx != null)
			push(cur_devs, { dev: dev, rx: rx, tx: tx });
	}

	if (length(cur_devs) && mono != null) {
		let res = sample_wan_counters(prev_wan_counters, cur_devs, mono, interval);
		prev_wan_counters = res.next_prev;

		let next_rates = {};
		for (let w in wan_info.wans) {
			if (w.up && w.device && res.per_dev[w.device]) {
				let r = res.per_dev[w.device];
				next_rates[w.name] = { time: now, rx: r.rx, tx: r.tx };
			}
		}
		wan_rates = next_rates;

		if (res.has_sample) {
			wan_latest = { time: now, rx: res.total_rx_rate, tx: res.total_tx_rate };
			push(wan_samples, [now, res.total_rx_rate, res.total_tx_rate]);

			// Accumulate whole-home WAN hourly & daily totals
			let lt_now = localtime(now);
			let cur_day = sprintf('%04d-%02d-%02d', lt_now.year, lt_now.mon, lt_now.mday);
			if (wan_hourly_day != cur_day) {
				wan_hourly_day = cur_day;
				wan_hourly = empty_hourly();
			}
			let hr = lt_now.hour ?? 0;
			if (hr >= 0 && hr < 24 && (res.total_drx > 0 || res.total_dtx > 0)) {
				wan_hourly[hr][0] += res.total_drx;
				wan_hourly[hr][1] += res.total_dtx;
				let wd = wan_days[cur_day] ?? [0, 0];
				wd[0] += res.total_drx;
				wd[1] += res.total_dtx;
				wan_days[cur_day] = wd;
				daily_dirty = true;
			}
		}
	} else {
		prev_wan_counters = {};
		wan_rates = {};
		wan_latest = null;
	}

	let cutoff = now - history_seconds;
	while (length(wan_samples) > max_samples || (length(wan_samples) > 0 && wan_samples[0][0] < cutoff))
		shift(wan_samples);

	// 2. CPU utilization
	let ticks = read_cpu_ticks();
	if (ticks) {
		let pct = calc_cpu(ticks, prev_cpu);
		if (pct != null)
			cpu_percent = pct;
		prev_cpu = ticks;
	}

	// 3. Sample stations once per roster refresh. Keep flow baselines warm
	// for both endpoints even while a station supplies its own byte totals.
	if (mono != null) {
		let refresh = last_device_poll_mono == null || mono - last_device_poll_mono >= DEVICE_INTERVAL;
		let stations = refresh ? poll_known_clients(now, wan_info) : null;
		let ct_cnt = read_num('/proc/sys/net/netfilter/nf_conntrack_count') ?? 0;
		ct_live_interval = ct_cnt > 6000 ? 9 : (ct_cnt > 3500 ? 6 : CT_LIVE_INTERVAL);
		if (ct_last_poll_mono == null || mono - ct_last_poll_mono >= ct_live_interval) {
			ct_last_poll_mono = mono;
			ct_available = poll_conntrack_accounting(mono, now);
			if (!ct_available)
				ct_live_prev_mono = null;
		}
		if (refresh)
			update_daily_clients(now, mono, stations);
	}

	// 4. Low-frequency per-WAN gateway ICMP latency probe (every 15s, backs off if unreachable)
	if (probe_gateway)
		probe_all_gateways(mono, wan_info);

	write_history(now, mono, primary?.name);
	sleep_interruptible(interval);
}

write_daily_ram(time());
