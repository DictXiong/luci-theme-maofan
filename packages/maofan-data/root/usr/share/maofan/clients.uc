// SPDX-License-Identifier: Apache-2.0
'use strict';

import * as fs from 'fs';
import * as rtnl from 'rtnl';
import { lan_gateway } from './wan.uc';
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
	if (!fs.access(base + '/carrier'))
		return false;
	if (fs.access(base + '/wireless') || fs.access(base + '/phy80211'))
		return false;
	return trim(fs.readfile(base + '/type') ?? '') == '1';
}

function bridge_ports(device, entries) {
	let ports = {};
	for (let row in entries) {
		// Only dynamically learned bridge entries on this LAN. A switch
		// may also report the same MAC as a permanent or self entry.
		if (!row.master || !row.dev || !row.lladdr || row.state != r.NUD_REACHABLE ||
		    (row.flags & r.NTF_SELF) || device != row.master + (row.vlan ? '.' + row.vlan : ''))
			continue;
		let mac = lc(row.lladdr);
		ports[mac] = mac in ports && ports[mac] != row.dev ? null : row.dev;
	}
	return ports;
}

export function client_roster(device, primary, wireless, rows, fdb, wired_port) {
	let gateway = lan_gateway(primary, device);
	let upstream = {}, neighbors = {}, online = {};
	for (let row in rows) {
		let state = states[row.state];
		if (!state || row.dev != device || !row.dst || !row.lladdr ||
		    (row.family != r.AF_INET && row.family != r.AF_INET6))
			continue;
		let mac = lc(row.lladdr);
		if (row.dst == gateway)
			upstream[mac] = true;
		let n = neighbors[mac] ??= { ipv6s: [] };
		let v4 = row.family == r.AF_INET;
		let active = state != 'STALE' && state != 'PERMANENT' && (v4 || !(row.flags & r.NTF_ROUTER));
		// Keep cached addresses for associated stations and accounting.
		// Neither a static mapping nor an old conntrack flow proves presence.
		if (active && !n.state)
			n.state = state;
		if (v4) {
			if (!n.ip || active)
				n.ip = row.dst;
		} else {
			let local = match(row.dst, /^fe[89ab]/) != null;
			if (!local)
				push(n.ipv6s, row.dst);
			let rank = (local ? 0 : 2) + active;
			if (!n.ipv6 || rank > n.rank) {
				n.ipv6 = row.dst;
				n.rank = rank;
			}
		}
	}

	let ports = bridge_ports(device, fdb);
	let uplink = length(upstream) == 1 ? ports[keys(upstream)[0]] : null;
	// On a LAN uplink, don't guess which ports are downstream if the
	// gateway path is missing or ambiguous.
	let can_locate = primary?.role == 'wan' || uplink != null;
	let wired = {};
	for (let mac, station in wireless)
		online[mac] = { ...(neighbors[mac] ?? {}), state: 'REACHABLE', access: station_access(station) };

	for (let mac, n in neighbors) {
		if (online[mac] || upstream[mac])
			continue;
		let port = ports[mac];
		let downstream = can_locate && port && port != uplink && (wired[port] ??= wired_port(port));
		if (downstream || n.state)
			online[mac] = { ...n, state: n.state ?? 'STALE', access: downstream ? 'Wired' : 'Other LAN' };
	}
	return { online, neighbors, upstream, gateway };
}

function neighbors(family) {
	let rows = rtnl.request(r.RTM_GETNEIGH, r.NLM_F_DUMP, { family });
	return type(rows) == 'array' ? rows : [];
}

export function scan_clients(device, primary, wireless) {
	return client_roster(device, primary, wireless, neighbors(r.AF_UNSPEC),
		neighbors(r.AF_BRIDGE), is_physical_wired_dev);
}
