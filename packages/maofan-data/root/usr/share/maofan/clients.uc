// SPDX-License-Identifier: Apache-2.0
'use strict';

import * as fs from 'fs';
import * as rtnl from 'rtnl';
import { collect_router_ips, lan_gateway, normalize_list } from './wan.uc';
import { host_hints } from './client-name.uc';
import { canon_ip } from './iputil.uc';
import { station_access } from './links.uc';

const r = rtnl.const;
const states = {
	[r.NUD_REACHABLE]: 'REACHABLE',
	[r.NUD_DELAY]: 'DELAY',
	[r.NUD_PROBE]: 'PROBE',
	[r.NUD_PERMANENT]: 'PERMANENT',
	[r.NUD_STALE]: 'STALE'
};

export function is_physical_wired_dev(name, switch_cpu_devs) {
	if (type(name) != 'string' || !length(name) || switch_cpu_devs?.[name])
		return false;
	if (index(name, '.') >= 0 || index(name, ':') >= 0 || !match(name, /^[A-Za-z0-9_-]{1,32}$/))
		return false;
	if (match(lc(name), /^(lo|br-|veth|docker|tun|tap|wg|tailscale|utun|sit|gre|ip6tnl|pppoe|ifb|dummy|mihomo|clash|sing)/))
		return false;
	if (match(lc(name), /^(wlan|phy[0-9]|ra[0-9]|rai[0-9]|rax[0-9]|apcli|wds|wl[0-9]|ath[0-9]|wifi|mesh)/))
		return false;
	let base = '/sys/class/net/' + name;
	// A veth can have a physical-looking name such as dheth0.
	if (index(fs.readlink(base) ?? '', '/devices/virtual/') >= 0 ||
	    fs.access(base + '/bridge') || !fs.access(base + '/carrier'))
		return false;
	if (fs.access(base + '/wireless') || fs.access(base + '/phy80211'))
		return false;
	return trim(fs.readfile(base + '/type') ?? '') == '1';
}

// Ignore permanent and self entries, even when the switch reports those
// alongside a learned entry for the same MAC.
function learned_on(row) {
	if (!row.master || !row.dev || !row.lladdr || row.state != r.NUD_REACHABLE || (row.flags & r.NTF_SELF))
		return null;
	return row.master + (row.vlan ? '.' + row.vlan : '');
}

function bridge_ports(device, entries) {
	let ports = {}, owners = {};
	for (let row in entries) {
		let bridge = learned_on(row);
		if (!bridge)
			continue;
		let mac = lc(row.lladdr);
		if (mac == '00:00:00:00:00:00' || !match(mac, /^[0-9a-f][02468ace](:[0-9a-f]{2}){5}$/))
			continue;
		// A port counter covers all VLANs, including clients with no IP.
		let dev = row.dev;
		owners[dev] = dev in owners && owners[dev] != mac ? null : mac;
		if (bridge == device)
			ports[mac] = mac in ports && ports[mac] != dev ? null : dev;
	}
	return { ports, owners };
}

function usable(row) {
	return states[row.state] && row.dst && row.lladdr &&
		(row.family == r.AF_INET || row.family == r.AF_INET6);
}

// A WAN can be a bridge too. Prefer firewall membership, falling back to
// logical network names on APs that have no firewall zones.
function client_interfaces(cfg, interfaces) {
	let local = {};
	function client_zone(name) {
		return !!match(lc(trim(name ?? '')), /^(lan|guest|iot)/);
	}
	cfg.foreach('firewall', 'zone', zone => {
		for (let net in normalize_list(zone.network))
			local[net] = client_zone(zone.name);
	});
	return filter(interfaces, item => local[item.interface] ?? client_zone(item.interface));
}

function ipv4_to_int(ip) {
	let b = iptoarr(ip);
	return length(b) == 4 ? (b[0] << 24) | (b[1] << 16) | (b[2] << 8) | b[3] : null;
}

// Use the same address ownership for connection counts, details and accounting.
// An address mapping alone never establishes online status.
export function client_addresses(cfg, call, interfaces, tables) {
	let lan = filter(interfaces, item => item?.interface == 'lan')[0];
	if (!lan) {
		lan = { ...call('network.interface.lan', 'status'), interface: 'lan' };
		interfaces = [...interfaces, lan];
	}

	let router_ips = { '127.0.0.1': true, [canon_ip('::1')]: true };
	for (let ip in collect_router_ips(interfaces))
		router_ips[canon_ip(ip)] = true;

	let devices = {}, router_macs = {}, subnets = [];
	for (let item in client_interfaces(cfg, interfaces)) {
		let dev = item.l3_device ?? item.device ?? (item === lan ? 'br-lan' : null);
		if (type(dev) == 'string' && match(dev, /^[A-Za-z0-9_.:-]+$/)) {
			devices[dev] = true;
			let mac = lc(trim(fs.readfile('/sys/class/net/' + dev + '/address') ?? ''));
			if (mac) router_macs[mac] = true;
		}
		for (let addr in (item['ipv4-address'] ?? [])) {
			let ip = ipv4_to_int(addr?.address);
			if (ip == null || type(addr.mask) != 'int' || addr.mask < 1 || addr.mask > 32) continue;
			let mask = -1 << (32 - addr.mask);
			push(subnets, { net: ip & mask, mask });
		}
	}

	function on_lan(ip) {
		let v = ipv4_to_int(ip);
		if (v == null) return false;
		for (let s in subnets)
			if ((v & s.mask) == s.net) return true;
		return false;
	}

	let by_ip = {}, verified = {}, leases = {};
	function bind(ip, mac) {
		let key = canon_ip(ip);
		if (key && !router_ips[key] && !router_macs[mac] && !match(key, /^fe[89ab]/))
			by_ip[key] ??= mac;
	}

	// A current DHCP lease wins over a previous occupant's neighbor entry.
	for (let lease in (call('luci-rpc', 'getDHCPLeases').dhcp_leases ?? [])) {
		if (!lease?.macaddr || lease.expires === 0) continue;
		let mac = lc(lease.macaddr);
		leases[mac] = lease;
		if (lease.ipaddr) bind(lease.ipaddr, mac);
	}
	for (let row in tables.neighbors) {
		if (!devices[row.dev] || !usable(row)) continue;
		let mac = lc(row.lladdr);
		verified[mac] = true;
		bind(row.dst, mac);
	}

	// An unnumbered guest VLAN can learn a MAC without an ARP/NDP entry.
	// LuCI also reports WAN neighbors, so require evidence on a client network.
	for (let row in tables.fdb) {
		let dev = learned_on(row);
		if (dev && devices[dev]) verified[lc(row.lladdr)] = true;
	}
	let hints = host_hints(call);
	for (let mac, hint in hints)
		for (let ip in [...(hint?.ipaddrs ?? []), ...(hint?.ip6addrs ?? [])])
			if (leases[mac] || verified[mac] || on_lan(ip))
				bind(ip, mac);

	return { lan, router_ips, router_macs, by_ip, leases, hints };
}

export function client_roster(device, primary, wireless, hints, tables, wired_port, router_macs) {
	let gateway = lan_gateway(primary, device);
	let upstream = {}, neighbors = {}, online = {};
	for (let row in tables.neighbors) {
		if (row.dev != device || !usable(row))
			continue;
		let state = states[row.state];
		let mac = lc(row.lladdr);
		if (row.dst == gateway)
			upstream[mac] = true;
		let n = neighbors[mac] ??= {};
		let v4 = row.family == r.AF_INET;
		let active = state != 'STALE' && state != 'PERMANENT' && (v4 || !(row.flags & r.NTF_ROUTER));
		// Keep cached addresses for associated stations.
		// Neither a static mapping nor an old conntrack flow proves presence.
		if (active && !n.state)
			n.state = state;
		if (v4) {
			if (!n.ip || active)
				n.ip = row.dst;
		} else {
			let local = match(row.dst, /^fe[89ab]/) != null;
			let rank = (local ? 0 : 2) + active;
			if (!n.ipv6 || rank > n.rank) {
				n.ipv6 = row.dst;
				n.rank = rank;
			}
		}
	}

	let { ports, owners } = bridge_ports(device, tables.fdb);
	let uplink = length(upstream) == 1 ? ports[keys(upstream)[0]] : null;
	// On a LAN uplink, don't guess which ports are downstream if the
	// gateway path is missing or ambiguous.
	let can_locate = primary?.role == 'wan' || uplink != null;
	let wired = {}, exclusive = {};
	// A station's LAN neighbor can belong to its previous SSID.
	for (let mac, station in wireless) {
		let hint = hints[mac], n = neighbors[mac];
		online[mac] = {
			state: 'REACHABLE', access: station_access(station),
			ip: hint?.ipaddrs?.[0] ?? n?.ip, ipv6: hint?.ip6addrs?.[0] ?? n?.ipv6
		};
	}

	for (let mac, n in neighbors) {
		if (online[mac] || upstream[mac] || router_macs?.[mac])
			continue;
		let port = ports[mac];
		let downstream = can_locate && port && port != uplink && (wired[port] ??= wired_port(port));
		if (downstream && owners[port] == mac)
			exclusive[mac] = port;
		if (downstream || n.state) {
			let hint = hints[mac];
			online[mac] = {
				state: n.state ?? 'STALE', access: downstream ? 'Wired' : 'Other LAN',
				ip: n.ip ?? hint?.ipaddrs?.[0], ipv6: n.ipv6 ?? hint?.ip6addrs?.[0]
			};
		}
	}
	return { online, upstream, gateway, exclusive };
}

function neighbors(family) {
	let rows = rtnl.request(r.RTM_GETNEIGH, r.NLM_F_DUMP, { family });
	return type(rows) == 'array' ? rows : [];
}

export function neighbor_tables() {
	return { neighbors: neighbors(r.AF_UNSPEC), fdb: neighbors(r.AF_BRIDGE) };
}

export function scan_clients(cfg, call, wan_info, wireless) {
	let tables = neighbor_tables();
	let addresses = client_addresses(cfg, call, values(wan_info.by_name), tables);
	let wan_ports = {};
	for (let w in wan_info.wans)
		if (w.role == 'wan') {
			if (w.device) wan_ports[w.device] = true;
			if (w.phys_device) wan_ports[w.phys_device] = true;
		}
	let roster = client_roster(addresses.lan.l3_device ?? addresses.lan.device ?? 'br-lan',
		wan_info.primary, wireless, addresses.hints, tables,
		port => is_physical_wired_dev(port, wan_ports), addresses.router_macs);
	return { ...roster, ...addresses };
}
