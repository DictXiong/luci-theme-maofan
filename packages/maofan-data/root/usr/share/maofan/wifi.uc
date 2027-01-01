'use strict';
import * as fs from 'fs';
import { ap_links, assign_stations, channel_widths } from './links.uc';

// Wireless query helper supporting both rpcd/ubus iwinfo and standalone CLI iwinfo.
// Automatically falls back to CLI on Wi-Fi 7 MLO (mld-*) devices where older
// rpcd-mod-iwinfo crashes with SIGSEGV (Issue #11).

function find_iwinfo_bin() {
	if (fs.access('/usr/bin/iwinfo', 'x')) return '/usr/bin/iwinfo';
	if (fs.access('/sbin/iwinfo', 'x')) return '/sbin/iwinfo';
	if (fs.access('/usr/sbin/iwinfo', 'x')) return '/usr/sbin/iwinfo';
	return null;
}

function run_cmd(cmd) {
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
		if (length(out) > 1048576)
			break;
	}
	p.close();
	return out;
}

function has_mld_interfaces() {
	if (length(fs.glob('/sys/class/net/mld-*') ?? []) > 0)
		return true;
	if (length(fs.glob('/sys/kernel/debug/ieee80211/mld-phy*') ?? []) > 0)
		return true;
	if (length(fs.glob('/sys/class/ieee80211/mld-phy*') ?? []) > 0)
		return true;
	return false;
}

function parse_cli_devices(text) {
	let devs = [];
	let seen = {};
	for (let line in split(text ?? '', '\n')) {
		let m = match(line, /^([A-Za-z0-9_.:-]+)\s+ESSID:/);
		if (m && !seen[m[1]]) {
			seen[m[1]] = true;
			push(devs, m[1]);
		}
	}
	return devs;
}

function parse_cli_info(text) {
	let r = {};
	for (let line in split(text ?? '', '\n')) {
		let essid = match(line, /ESSID:\s*"(.*)"/);
		if (essid) {
			r.ssid = essid[1];
			continue;
		}
		let ap = match(line, /Access Point:\s*([0-9A-Fa-f:]{17})/);
		if (ap) {
			r.bssid = ap[1];
			continue;
		}
		let mode = match(line, /Mode:\s*([A-Za-z0-9_-]+)/);
		if (mode)
			r.mode = mode[1];

		let ch = match(line, /Channel:\s*(\d+)\s*\(([0-9.]+)\s*GHz\)/);
		if (ch) {
			r.channel = +ch[1];
			r.frequency = int(+ch[2] * 1000 + 0.5);
		} else {
			let ch_only = match(line, /Channel:\s*(\d+)/);
			if (ch_only && r.channel == null)
				r.channel = +ch_only[1];
		}

		let htm = match(line, /HT Mode:\s*([A-Za-z0-9_+-]+)/);
		if (htm && htm[1] != 'unknown')
			r.htmode = htm[1];

		let enc = match(line, /Encryption:\s*(.+?)\s*$/);
		if (enc) {
			let desc = trim(enc[1]);
			let is_none = (lc(desc) == 'none' || lc(desc) == 'unknown');
			r.encryption = {
				enabled: !is_none,
				description: desc
			};
		}

		let htmodes = match(line, /HT modes:\s*(.+?)\s*$/);
		if (htmodes)
			r.htmodes = split(trim(htmodes[1]), /\s+/);
	}
	if (!r.htmode && type(r.htmodes) == 'array' && length(r.htmodes))
		r.htmode = r.htmodes[length(r.htmodes) - 1];
	return r;
}

function parse_cli_assoclist(text) {
	if (!text || index(text, 'No station connected') >= 0 || index(text, 'No information') >= 0)
		return [];
	let stations = [];
	let cur = null;

	function parse_rate_line(line) {
		let m = match(line, /(RX|TX):\s+([0-9.]+)\s+M[bB]it\/s(.*)$/);
		if (!m)
			return null;
		let rest = m[3] ?? '';
		let entry = {
			rate: int(+m[2] * 1000 + 0.5)
		};
		let mhz = match(rest, /(\d+)\s*MHz/);
		if (mhz) entry.mhz = +mhz[1];
		let nss = match(rest, /(\d+)\s+spatial\s+streams?/);
		if (nss) entry.nss = +nss[1];
		let up = uc(rest);
		if (index(up, 'EHT') >= 0) entry.eht = true;
		else if (index(up, 'HE-MCS') >= 0 || index(up, ' HE ') >= 0) entry.he = true;
		else if (index(up, 'VHT') >= 0) entry.vht = true;
		else if (index(up, 'MCS') >= 0 || index(up, 'HT') >= 0) entry.ht = true;
		return { dir: lc(m[1]), entry };
	}

	for (let line in split(text, '\n')) {
		let mm = match(line, /^([0-9a-fA-F:]{17})\s+(-?\d+)\s+dBm\s*\/\s*((-?\d+)\s+dBm|unknown)/);
		if (mm) {
			cur = {
				mac: lc(mm[1]),
				signal: +mm[2],
				noise: mm[4] != null && length(mm[4]) ? +mm[4] : null,
				connected_time: null,
				rx: {},
				tx: {}
			};
			push(stations, cur);
			continue;
		}
		if (!cur)
			continue;
		let mld = match(line, /^\s*mld\s+addr:\s*([0-9a-f:]{17})\s*$/i);
		if (mld) {
			cur.mld_mac = lc(mld[1]);
			continue;
		}
		let parsed = parse_rate_line(line);
		if (parsed)
			cur[parsed.dir] = parsed.entry;
	}
	return stations;
}

// OpenWrt's per-link control sockets also know the band of a legacy STA
// associated with an AP MLD. Older builds may expose only the aggregate.
function list_stations(dev, id) {
	if (!match(dev, /^[A-Za-z0-9_][A-Za-z0-9_.-]{0,14}$/) ||
	    type(id) != 'int' || id < 0 || id >= 16 ||
	    !fs.access('/var/run/hostapd/' + dev + '_link' + id) ||
	    !fs.access('/usr/sbin/hostapd_cli', 'x') || !fs.access('/usr/bin/timeout', 'x'))
		return '';
	return run_cmd('/usr/bin/timeout 1 /usr/sbin/hostapd_cli -i ' + dev + ' -l ' + id + ' list_sta 2>/dev/null');
}

function query_wireless(call_fn, cfg_mode, cfg, overview) {
	let mode = lc(trim('' + (cfg_mode ?? 'auto')));
	if (mode != 'cli' && mode != 'ubus')
		mode = 'auto';

	let bin = find_iwinfo_bin();
	let use_cli = (mode == 'cli');
	if (mode == 'auto' && has_mld_interfaces() && bin)
		use_cli = true;

	let devices = [];
	if (use_cli && bin) {
		devices = parse_cli_devices(run_cmd(bin + ' 2>/dev/null'));
	} else {
		devices = call_fn('iwinfo', 'devices')?.devices ?? [];
		if (mode == 'auto' && bin) {
			for (let d in devices) {
				if (match(d, /^mld-/)) {
					use_cli = true;
					break;
				}
			}
		}
	}

	// Optional clock for drivers that publish station counters in batches.
	let counter_clock;
	if (overview) {
		try { counter_clock = require('airoha.sta_clock'); } catch (e) {}
	}
	let out = [], by_ifname = {};
	cfg?.foreach('wireless', 'wifi-iface', (s) => {
		if (s.mode != 'ap' || !s.ifname || s.disabled == '1')
			return;
		let network = type(s.network) == 'array' ? s.network[0] : s.network;
		by_ifname[s.ifname] = { hidden: s.hidden == '1', encryption: s.encryption,
			ssid: s.ssid, auxiliary: !network || network == 'none' };
	});
	let widths = overview && length(devices) ? channel_widths(run_cmd('iw dev 2>/dev/null')) : {};
	for (let dev in devices) {
		if (type(dev) != 'string' || !match(dev, /^[A-Za-z0-9_][A-Za-z0-9_.:-]{0,31}$/))
			continue;
		let config = by_ifname[dev];
		let status = call_fn('hostapd.' + dev, 'get_status') ?? {};
		if (status.status && status.status != 'ENABLED')
			continue;

		// iwinfo.info performs a full driver query for each BSS. In auto mode
		// the history collector and idle auxiliary BSSs only need hostapd.
		let light = mode == 'auto' && !use_cli && status.status == 'ENABLED' && status.ssid &&
			(!overview || (config?.auxiliary && config.ssid == status.ssid && config.encryption));
		let clients = light ? call_fn('hostapd.' + dev, 'get_clients')?.clients : null;
		let idle = type(clients) == 'object' && !length(clients);
		let info;
		if (light && (idle || !overview))
			info = { mode: 'Master', ssid: status.ssid, frequency: status.freq };
		else if (use_cli && bin)
			info = parse_cli_info(run_cmd(bin + ' ' + dev + ' info 2>/dev/null'));
		else
			info = call_fn('iwinfo', 'info', { device: dev }) ?? {};

		// Never advertise the WISP station or count its upstream AP as a LAN client.
		if (info.mode != 'Master')
			continue;
		if (!info.ssid && status.ssid)
			info.ssid = status.ssid;
		let assoc = [];
		if (!idle)
			assoc = use_cli && bin
				? parse_cli_assoclist(run_cmd(bin + ' ' + dev + ' assoclist 2>/dev/null'))
				: call_fn('iwinfo', 'assoclist', { device: dev })?.results ?? [];
		let links = ap_links(status, info, widths[dev]);
		if (!clients && length(assoc) && (links[0]?.id != null || use_cli))
			clients = call_fn('hostapd.' + dev, 'get_clients')?.clients;
		let sampled = overview && length(assoc) ? clock(true) : null;
		let tick = sampled && type(counter_clock) == 'function' ? counter_clock(status.phy) : null;
		assoc = assign_stations(links, assoc, clients, id => list_stations(dev, id));
		for (let st in assoc) {
			// Use the same MLD totals in the collector and the dashboard.
			let bytes = clients?.[st.mac]?.bytes;
			st.rx_bytes = bytes?.rx ?? st.rx?.bytes;
			st.tx_bytes = bytes?.tx ?? st.tx?.bytes;
			if (sampled) {
				st.counter_ms = tick;
				st.sample_ms = sampled[0] * 1000 + int(sampled[1] / 1000000);
			}
		}
		push(out, { device: dev, info, assoc, links, config });
	}
	return { mode: use_cli ? 'cli' : 'ubus', list: out };
}

export { has_mld_interfaces, parse_cli_devices, parse_cli_info, parse_cli_assoclist, query_wireless };
