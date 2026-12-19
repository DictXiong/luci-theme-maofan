'use strict';
import * as fs from 'fs';
import { connect } from 'ubus';
import { cursor } from 'uci';
import { client_name, local_devices } from './client-name.uc';
import { client_addresses, neighbor_tables } from './clients.uc';
import { cached_canon, canon_ip, format_display_ip } from './iputil.uc';
import {
	WELL_KNOWN_IPS,
	parse_rate_state_tsv,
	serialize_rate_state_tsv,
	compute_single_flow_rate,
	create_graph_accumulator
} from './connections-graph.uc';

const bus = connect();
const cfg = cursor();

function call(obj, method, args) {
	try {
		return bus.call(obj, method, args ?? {}) ?? {};
	} catch (e) {
		return {};
	}
}

function num(path) {
	let v = fs.readfile(path);
	return v == null ? null : +trim(v);
}

// Parse optional JSON filter params from rpcd stdin
let req = {};
try {
	if (fs.stdin && !fs.stdin.isatty()) {
		let raw = fs.stdin.read(4096);
		if (raw && length(trim(raw)))
			req = json(raw) ?? {};
	}
} catch (e) {}

let filter_ip = type(req.ip) == 'string' ? trim(req.ip) : '';
let filter_proto = type(req.proto) == 'string' ? lc(trim(req.proto)) : '';
let filter_state = type(req.state) == 'string' ? lc(trim(req.state)) : '';
let filter_q = type(req.q) == 'string' ? lc(trim(req.q)) : '';
let group_by = (req.group_by == 'ip_port' || req.group_by == 'subnet') ? req.group_by : 'ip';
let scope = (req.scope == 'all') ? 'all' : 'external';
let weight = (req.weight == 'count' || req.weight == 'bytes') ? req.weight : 'rate';
let view_mode = (req.view == 'graph' || req.view == 'list') ? req.view : 'both';
let want_graph = view_mode != 'list';
let want_list = view_mode != 'graph';
let limit = +(req.limit ?? 200);
if (limit != limit || limit < 10)
	limit = 200;
if (limit > 500)
	limit = 500;

let custom_by_mac = local_devices(cfg);

let fast_canon = cached_canon();
let disp_cache = {};
function fast_disp(raw) {
	if (index(raw, ':') < 0)
		return raw;
	return disp_cache[raw] ??= format_display_ip(raw);
}

let dump = call('network.interface', 'dump');
let interfaces = type(dump.interface) == 'array' ? dump.interface : [];
let { lan, router_ips, by_ip, hints, leases } = client_addresses(cfg, call, interfaces, neighbor_tables());

// Share one identity across all addresses in the list and graph.
let clients = {}, ip_map = {};
for (let ip, mac in by_ip) {
	if (!clients[mac]) {
		let custom = custom_by_mac[mac];
		let identity = client_name(mac, { custom, hint: hints[mac], lease: leases[mac] });
		clients[mac] = { mac, name: identity.name, icon: custom?.icon ?? null };
	}
	ip_map[ip] = clients[mac];
}

let filter_ip_canon = length(filter_ip) && filter_ip != '__router__' ? fast_canon(filter_ip) : '';
let filter_mac = length(filter_ip_canon)
	? (by_ip[filter_ip_canon] ?? (match(filter_ip, /^[0-9a-fA-F:]{17}$/) ? lc(filter_ip) : null))
	: null;

let hosts_map = {};
let mono = null;
const RATE_STATE_FILE = '/tmp/maofan-conn-rate-state.tsv';
let prev_state = null;
let prev_flows = null;
let prev_truncated = false;
let dt = null;
let rate_ready = false;
let save_rate_state = false;

if (want_graph) {
	try {
		let raw_hosts = fs.readfile('/etc/hosts') ?? '';
		for (let line in split(raw_hosts, '\n')) {
			let hash = index(line, '#');
			if (hash >= 0)
				line = substr(line, 0, hash);
			line = trim(line);
			if (!length(line))
				continue;
			let cols = split(line, /\s+/);
			if (length(cols) < 2)
				continue;
			let hk = canon_ip(cols[0]);
			let hname = cols[1];
			if (!length(hk) || !length(hname))
				continue;
			if (hname == 'localhost' || hname == 'ip6-localhost' || hname == 'ip6-loopback' || hname == 'ip6-allnodes' || hname == 'ip6-allrouters')
				continue;
			if (!hosts_map[hk])
				hosts_map[hk] = hname;
		}
	} catch (e) {}

	try {
		let up = fs.readfile('/proc/uptime');
		if (up) {
			let utoks = split(trim(up), /\s+/);
			if (length(utoks))
				mono = +utoks[0];
		}
	} catch (e) {}

	try {
		let raw_state = fs.readfile(RATE_STATE_FILE);
		if (raw_state && length(raw_state))
			prev_state = parse_rate_state_tsv(raw_state);
	} catch (e) {}

	dt = (prev_state && mono != null) ? (mono - prev_state.mono) : null;
	rate_ready = (dt != null && dt >= 0.4 && dt <= 15.0);
	save_rate_state = (dt == null || dt >= 0.4);
	if (rate_ready) {
		prev_flows = prev_state.flows;
		prev_truncated = !!prev_state.truncated;
	}
}

const SERVICE_PORTS = {
	'21': 'FTP', '22': 'SSH', '23': 'Telnet', '25': 'SMTP', '53': 'DNS',
	'80': 'HTTP', '110': 'POP3', '123': 'NTP', '143': 'IMAP', '443': 'HTTPS',
	'445': 'SMB', '465': 'SMTPS', '587': 'SMTP', '853': 'DoT', '993': 'IMAPS',
	'1194': 'OpenVPN', '1883': 'MQTT', '3306': 'MySQL', '3389': 'RDP',
	'3478': 'STUN', '5222': 'XMPP', '5228': 'FCM', '5353': 'mDNS',
	'5432': 'PGSQL', '6379': 'Redis', '7890': 'Proxy', '7891': 'Proxy',
	'8080': 'HTTP', '8443': 'HTTPS', '9090': 'Admin', '51820': 'WireGuard'
};

function guess_service(proto, dport) {
	if (proto == 'udp' && dport == 443)
		return 'QUIC';
	return SERVICE_PORTS['' + dport] ?? null;
}

function state_group(proto, raw_state, assured) {
	if (proto == 'tcp') {
		if (raw_state == 'ESTABLISHED')
			return 'established';
		if (raw_state == 'TIME_WAIT' || raw_state == 'CLOSE_WAIT' || raw_state == 'FIN_WAIT' || raw_state == 'LAST_ACK' || raw_state == 'CLOSE')
			return 'closing';
		return 'other';
	}
	if (proto == 'udp')
		return assured ? 'established' : 'other';
	return 'other';
}

let summary = {
	total: 0,
	max: num('/proc/sys/net/netfilter/nf_conntrack_max') ?? 0,
	tcp: 0,
	tcp_established: 0,
	tcp_closing: 0,
	udp: 0,
	udp_assured: 0,
	other: 0,
	client_count: 0,
	remote_count: 0
};

let by_device = {};
let entries = [];
let matched = 0;
let current_flows = want_graph ? {} : null;
let flow_count = 0;
let cur_truncated = false;
let has_any_bytes = false;

let graph_acc = want_graph ? create_graph_accumulator({
	group_by,
	scope,
	weight,
	rate_ready,
	router_ips,
	ip_map,
	hosts_map,
	single_device: length(filter_ip) > 0
}) : null;

let ct_file = fs.open('/proc/net/nf_conntrack', 'r');
if (ct_file != null) {
	let line;
	while ((line = ct_file.read('line')) != null && length(line)) {
		let tline = trim(line);
		if (!length(tline))
			continue;
		let tokens = [];
		for (let p in split(tline, ' '))
			if (length(p)) push(tokens, p);
		if (length(tokens) < 6)
			continue;

		let proto = lc(tokens[2]);
		let timeout = +tokens[4] || 0;
		let raw_state = '';
		let idx = 5;
		if (proto == 'tcp' && idx < length(tokens) && index(tokens[idx], '=') < 0) {
			raw_state = tokens[idx];
			idx++;
		}

		let src_ip = null, dst_ip = null, src_port = null, dst_port = null;
		let s2 = null, icmp_id = null;
		let b1 = null, b2 = null, p1 = null, p2 = null;
		let assured = false, unreplied = false, offload = false;

		for (let i = idx; i < length(tokens); i++) {
			let tok = tokens[i];
			let c0 = substr(tok, 0, 1);
			if (c0 != 's' && c0 != 'd' && c0 != 'b' && c0 != 'p' && c0 != 'i' && c0 != '[')
				continue;
			if (tok == '[ASSURED]') {
				assured = true;
				continue;
			}
			if (tok == '[UNREPLIED]') {
				unreplied = true;
				continue;
			}
			if (tok == '[OFFLOAD]' || tok == '[HW_OFFLOAD]') {
				offload = true;
				continue;
			}
			let eq = index(tok, '=');
			if (eq <= 0)
				continue;
			let k = substr(tok, 0, eq);
			let v = substr(tok, eq + 1);
			if (k == 'src') {
				if (src_ip == null) src_ip = v;
				else if (s2 == null) s2 = v;
			} else if (k == 'dst' && dst_ip == null) {
				dst_ip = v;
			} else if (k == 'sport' && src_port == null) {
				src_port = +v;
			} else if (k == 'dport' && dst_port == null) {
				dst_port = +v;
			} else if (k == 'id' && icmp_id == null) {
				icmp_id = v;
			} else if (k == 'bytes') {
				if (b1 == null) b1 = (+v || 0);
				else if (b2 == null) b2 = (+v || 0);
			} else if (k == 'packets') {
				if (p1 == null) p1 = (+v || 0);
				else if (p2 == null) p2 = (+v || 0);
			}
		}

		if (!src_ip || !dst_ip)
			continue;

		let total_bytes = (b1 ?? 0) + (b2 ?? 0);
		let total_pkts = (p1 ?? 0) + (p2 ?? 0);
		if (b1 != null && b2 != null)
			has_any_bytes = true;

		summary.total++;
		let grp = state_group(proto, raw_state, assured);
		if (proto == 'tcp') {
			summary.tcp++;
			if (grp == 'established') summary.tcp_established++;
			else if (grp == 'closing') summary.tcp_closing++;
		} else if (proto == 'udp') {
			summary.udp++;
			if (assured) summary.udp_assured++;
		} else {
			summary.other++;
		}

		// Determine owning local device and normalized remote endpoint
		let src_canon = fast_canon(src_ip);
		let dst_canon = fast_canon(dst_ip);

		let owner_raw = src_ip;
		let dev = ip_map[src_canon];
		let remote_canon = dst_canon;
		let remote_raw = dst_ip;
		let remote_port = dst_port;
		let direction = 'out';
		let tx_bytes = b1 ?? 0;
		let rx_bytes = b2 ?? 0;

		if (!dev && ip_map[dst_canon]) {
			owner_raw = dst_ip;
			dev = ip_map[dst_canon];
			remote_canon = src_canon;
			remote_raw = src_ip;
			direction = 'in';
			rx_bytes = b1 ?? 0;
			tx_bytes = b2 ?? 0;
		} else if (!dev && s2) {
			let s2_canon = fast_canon(s2);
			if (ip_map[s2_canon]) {
				owner_raw = s2;
				dev = ip_map[s2_canon];
				remote_canon = src_canon;
				remote_raw = src_ip;
				direction = 'in';
				rx_bytes = b1 ?? 0;
				tx_bytes = b2 ?? 0;
			}
		}

		let is_router = !dev && (router_ips[src_canon] || router_ips[dst_canon]);
		if (is_router && !router_ips[src_canon] && router_ips[dst_canon]) {
			remote_canon = src_canon;
			remote_raw = src_ip;
			direction = 'in';
			rx_bytes = b1 ?? 0;
			tx_bytes = b2 ?? 0;
		}

		let dev_ip = (is_router && lan['ipv4-address']?.[0]?.address) || fast_disp(owner_raw);
		let dev_key = is_router ? '__router__' : (dev ? dev.mac : dev_ip);
		let dev_name = is_router ? 'This router' : (dev ? dev.name : dev_ip);
		let dev_icon = is_router ? 'router' : (dev ? dev.icon : null);
		let dev_mac = dev ? dev.mac : null;
		let is_client = !!dev;
		let is_remote = !is_router && !is_client;

		let fkey = null;
		if (want_graph && b1 != null && b2 != null && (rx_bytes > 0 || tx_bytes > 0)) {
			fkey = proto + '|' + src_canon + '|' + (src_port ?? icmp_id ?? '') + '|' + dst_canon + '|' + (dst_port ?? '');
			if (save_rate_state) {
				if (flow_count < 4096) {
					current_flows[fkey] = [rx_bytes, tx_bytes];
					flow_count++;
				} else {
					cur_truncated = true;
				}
			}
		}

		let agg = by_device[dev_key];
		if (!agg) {
			agg = {
				key: dev_key,
				ip: dev_ip,
				mac: dev_mac,
				name: dev_name,
				icon: dev_icon,
				is_router: is_router,
				is_client: is_client,
				is_remote: is_remote,
				count: 0,
				tcp: 0,
				udp: 0
			};
			by_device[dev_key] = agg;
		}
		agg.count++;
		if (proto == 'tcp') agg.tcp++;
		else if (proto == 'udp') agg.udp++;

		// Apply filters for detailed rows and graph flows
		if (length(filter_ip)) {
			if (filter_ip == '__router__') {
				if (!is_router) continue;
			} else if (
				src_canon != filter_ip_canon &&
				dst_canon != filter_ip_canon &&
				(!filter_mac || dev_mac != filter_mac)
			) {
				continue;
			}
		}
		if (length(filter_proto) && filter_proto != 'all' && proto != filter_proto)
			continue;
		if (length(filter_state) && filter_state != 'all' && grp != filter_state)
			continue;

		let need_disp_now = length(filter_q) > 0;
		let src_disp = need_disp_now ? fast_disp(src_ip) : null;
		let dst_disp = need_disp_now ? fast_disp(dst_ip) : null;
		let remote_disp = (want_graph || need_disp_now)
			? ((remote_raw == src_ip && src_disp) ? src_disp : ((remote_raw == dst_ip && dst_disp) ? dst_disp : fast_disp(remote_raw)))
			: null;

		let svc = remote_port != null ? guess_service(proto, remote_port) : null;
		if (need_disp_now) {
			let hay = lc(
				dev_name + ' ' + src_disp + ':' + (src_port ?? '') + ' ' +
				dst_disp + ':' + (dst_port ?? '') + ' ' + remote_disp + ':' + (remote_port ?? '') + ' ' +
				proto + ' ' + (svc ?? '') + ' ' + (dev_mac ?? '') + ' ' + (hosts_map[remote_canon] ?? '') + ' ' + (WELL_KNOWN_IPS[remote_canon] ?? '')
			);
			if (index(hay, filter_q) < 0)
				continue;
		}

		matched++;

		if (want_graph) {
			let rx_bps = 0, tx_bps = 0;
			if (rate_ready && fkey) {
				let r = compute_single_flow_rate(fkey, rx_bytes, tx_bytes, prev_flows, prev_truncated, dt);
				rx_bps = r[0];
				tx_bps = r[1];
			}
			graph_acc.add({
				dev_key,
				dev_name,
				dev_ip,
				dev_mac,
				dev_icon,
				is_router,
				remote_canon,
				remote_disp,
				remote_port,
				proto,
				state_group: grp,
				raw_state,
				assured,
				unreplied,
				offload,
				direction,
				svc,
				bytes: total_bytes,
				rx_bytes,
				tx_bytes,
				rx_bps,
				tx_bps
			});
		}

		if (want_list) {
			push(entries, {
				proto,
				state: raw_state || (assured ? 'ASSURED' : 'ACTIVE'),
				state_group: grp,
				src_ip: src_disp ?? src_ip,
				src_port,
				dst_ip: dst_disp ?? dst_ip,
				dst_port,
				service: svc,
				device_name: dev_name,
				device_mac: dev_mac,
				device_icon: dev_icon,
				is_router: is_router,
				is_client: is_client,
				is_remote: is_remote,
				offload,
				timeout,
				bytes: total_bytes,
				packets: total_pkts
			});
		}
	}
	ct_file.close();
}

if (want_graph && save_rate_state && has_any_bytes && mono != null) {
	try {
		let pid = fs.readlink('/proc/self') ?? ('' + int(mono * 1000));
		let tmp_path = sprintf('%s.%s', RATE_STATE_FILE, pid);
		if (fs.writefile(tmp_path, serialize_rate_state_tsv(mono, cur_truncated, current_flows)))
			fs.rename(tmp_path, RATE_STATE_FILE);
		else
			fs.unlink(tmp_path);
	} catch (e) {}
}

let graph = want_graph ? graph_acc.finish({ has_bytes: has_any_bytes, rate_ready }) : null;

// #40: separate verified LAN clients, router self, and unmatched remote endpoints
let local_devs = [];
let remote_devs = [];
for (let d in values(by_device)) {
	if (d.is_client) {
		summary.client_count++;
		push(local_devs, d);
	} else if (d.is_router) {
		push(local_devs, d);
	} else {
		summary.remote_count++;
		push(remote_devs, d);
	}
}
sort(local_devs, (a, b) => {
	if (a.is_router != b.is_router)
		return a.is_router ? 1 : -1;
	return b.count - a.count;
});
sort(remote_devs, (a, b) => b.count - a.count);
let devices_total = length(local_devs) + length(remote_devs);
let devices_ranked = local_devs;
for (let rd in remote_devs) {
	if (length(devices_ranked) >= 24)
		break;
	push(devices_ranked, rd);
}

if (want_list) {
	sort(entries, (a, b) => {
		let sa = a.state_group == 'established' ? 2 : (a.state_group == 'closing' ? 0 : 1);
		let sb = b.state_group == 'established' ? 2 : (b.state_group == 'closing' ? 0 : 1);
		if (sb != sa) return sb - sa;
		if (b.bytes != a.bytes) return b.bytes - a.bytes;
		return b.timeout - a.timeout;
	});
	if (length(entries) > limit)
		entries = slice(entries, 0, limit);
	// #39: only format display IPs for the final <= limit rows when not already formatted
	for (let row in entries) {
		if (index(row.src_ip, ':') >= 0)
			row.src_ip = fast_disp(row.src_ip);
		if (index(row.dst_ip, ':') >= 0)
			row.dst_ip = fast_disp(row.dst_ip);
	}
}

print({
	time: time(),
	summary,
	devices: slice(devices_ranked, 0, 24),
	devices_total,
	matched,
	limit,
	entries,
	graph
}, '\n');
