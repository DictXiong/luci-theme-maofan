// SPDX-License-Identifier: Apache-2.0
'use strict';

import * as rtnl from 'rtnl';
import { client_addresses, client_roster } from '../packages/maofan-data/root/usr/share/maofan/clients.uc';
import { canon_ip } from '../packages/maofan-data/root/usr/share/maofan/iputil.uc';

const r = rtnl.const;
const device = 'br-lan.1';
const primary = { role: 'lan', device, up: true, gateway: '192.0.2.1' };
const mac = '02:00:00:00:00:ab';
const peer = { dev: device, family: r.AF_INET, dst: '192.0.2.2', lladdr: uc(mac), state: r.NUD_REACHABLE };
const gw = { ...peer, dst: primary.gateway, lladdr: '02:00:00:00:00:01', state: r.NUD_STALE };
const uplink = { master: 'br-lan', vlan: 1, dev: 'wan', lladdr: gw.lladdr, state: r.NUD_REACHABLE };
const remote = { ...uplink, lladdr: mac };
const local = { ...remote, dev: 'lan1', flags: r.NTF_OFFLOADED };
const stale = { ...peer, state: r.NUD_STALE };
const v6 = { ...peer, family: r.AF_INET6, dst: '2001:db8::2' };
const station = { [mac]: { bands: ['5 GHz'] } };

function check(expected, rows, fdb, wifi, router) {
	let result = client_roster(device, router ?? primary, wifi ?? {}, {}, { neighbors: rows, fdb },
		port => port == 'lan1' || port == 'wan');
	let client = result.online[mac];
	if ((client?.access ?? null) !== expected || result.online[gw.lladdr])
		die(sprintf('expected %J, got %J', expected, result.online));
	return client;
}

// Roaming leaves ARP, FDB and conntrack records on the previous AP.
// Only the local association can identify a band, even before DHCP.
check('Wi-Fi · 5 GHz', [], [], station);
let joined = check('Wi-Fi · 5 GHz', [gw, stale], [uplink, remote], station);
if (joined.state != 'REACHABLE' || joined.ip != peer.dst)
	die('associated station lost its cached address');
// A move to a bridged SSID need not refresh the old LAN neighbour.
let hints = { [mac]: { ipaddrs: ['198.51.100.2', peer.dst], ip6addrs: ['2001:db8:1::2'] } };
let moved = client_roster(device, primary, station, hints, { neighbors: [stale, v6], fdb: [] }, () => false);
if (moved.online[mac].ip != '198.51.100.2' || moved.online[mac].ipv6 != '2001:db8:1::2')
	die('station address must follow LuCI');
let wired = client_roster(device, primary, {}, hints, { neighbors: [gw, peer], fdb: [uplink, local] }, () => true);
if (wired.online[mac].ip != peer.dst || wired.online[mac].ipv6 != '2001:db8:1::2')
	die('wired clients should keep their LAN address and use hints for missing addresses');
assert(wired.exclusive[mac] == 'lan1', 'one downstream address owns the port counters');

function exclusive(fdb, wifi, own) {
	return client_roster(device, primary, wifi ?? {}, {}, { neighbors: [gw, peer], fdb },
		dev => dev == 'lan1' || dev == 'lan2', own).exclusive[mac];
}
let lan_up = { ...uplink, dev: 'lan2' };
assert(exclusive([lan_up, local, local]) == 'lan1', 'duplicate FDB rows do not imply a switch');
assert(!exclusive([lan_up, { ...local, dev: 'lan2' }]), 'a gateway on a LAN port is still upstream');
assert(!exclusive([local]), 'missing gateway path cannot prove a downstream port');
assert(!exclusive([uplink, local, remote]), 'ambiguous client path');
assert(!exclusive([uplink, local], station), 'station beats stale wired learning');
assert(!exclusive([uplink, local], {}, { [mac]: true }), 'router MAC never receives port counters');
assert(!exclusive([uplink, { ...local, dev: 'dheth0' }]), 'exclude a virtual port');
let anonymous = { ...local, lladdr: '02:00:00:00:00:dd' };
assert(!exclusive([uplink, local, anonymous, local]), 'second MAC without IP disqualifies a shared port');
assert(!exclusive([uplink, { ...anonymous, vlan: 8 }, local]), 'different VLAN on the same port');
for (let extra in [{ flags: r.NTF_SELF }, { state: r.NUD_PERMANENT }, { lladdr: '01:00:5e:00:00:01' }])
	assert(exclusive([uplink, local, { ...anonymous, ...extra }]) == 'lan1', 'ignore local and multicast entries');
check('Other LAN', [gw, peer], [uplink, remote]);
check(null, [gw, stale], [uplink, remote]);
check(null, [stale], []);
check(null, [{ ...peer, state: r.NUD_PERMANENT }], []);
check(null, [{ ...peer, dev: 'br-guest' }], [uplink, local]);

// Keep a quiet wired client while the bridge still has a dynamic downstream path.
check('Wired', [gw, stale], [uplink, local]);
check('Wired', [peer], [local], null, { role: 'wan' });
check('Other LAN', [gw, peer], [local]);
check('Other LAN', [peer], [local], null, {});
check('Other LAN', [gw, peer], [uplink, { ...uplink, dev: 'lan2' }, local]);
let plain = client_roster('br-lan', { role: 'wan' }, {}, {},
	{ neighbors: [{ ...peer, dev: 'br-lan' }], fdb: [{ ...local, vlan: 0 }] }, port => port == 'lan1');
if (plain.online[mac]?.access != 'Wired')
	die('untagged LAN bridge');
check('Other LAN', [gw, peer], [uplink, remote, local]);
check('Other LAN', [gw, peer], [uplink, { ...local, dev: 'wlan0' }]);
for (let bad in [{ vlan: 2 }, { master: 'br-guest' }, { flags: r.NTF_SELF },
                 { state: r.NUD_PERMANENT }, { state: r.NUD_STALE }])
	check(null, [gw, stale], [uplink, { ...local, ...bad }]);

let cfg = { foreach: (pkg, type, visit) => {
	visit({ name: 'guest', network: ['visitor'] });
	visit({ name: 'wan', network: 'wan lan_uplink' });
} };
let networks = [
	{ interface: 'lan', l3_device: device, 'ipv4-address': [{ address: '192.0.2.254', mask: 24 }] },
	{ interface: 'visitor', device: 'br-lan.2' },
	{ interface: 'wan', device: 'br-wan' }, { interface: 'lan_uplink', device: 'br-lan.3' }
];
function addresses(neighbors, fdb, hosts, leases, nets) {
	let call = (obj, method) => method == 'getHostHints' ? hosts ?? {} :
		method == 'getDHCPLeases' ? { dhcp_leases: leases ?? [] } : networks[0];
	return client_addresses(cfg, call, nets ?? networks, { neighbors, fdb });
}

// A bridged guest can have a valid MAC alias without any LAN neighbor.
const guest = { ...local, dev: 'ap-mld1', vlan: 2 };
let visitor = { [uc(mac)]: { ipaddrs: ['198.51.100.2'], ip6addrs: ['2001:db8:1::2'] } };
let bridged = addresses([], [guest], visitor);
if (bridged.by_ip['198.51.100.2'] != mac || bridged.by_ip[canon_ip('2001:db8:1::2')] != mac)
	die('guest with only a learned MAC needs both addresses');
if (length(addresses([], [guest]).by_ip) || length(addresses([], [], visitor).by_ip))
	die('no address from a MAC alone or unverified off-subnet hint');
for (let bad in [{ vlan: 3 }, { master: 'br-wan', vlan: 0 }, { flags: r.NTF_SELF }, { state: r.NUD_PERMANENT }])
	if (length(addresses([], [{ ...guest, ...bad }], visitor).by_ip))
		die('unrelated or static FDB entry trusted');

let bound = addresses([peer, v6, { ...peer, dev: 'br-wan', dst: '203.0.113.7' },
	{ ...v6, dst: 'fe80::42' }, { ...v6, state: r.NUD_FAILED, dst: '2001:db8::3' }], []).by_ip;
if (length(bound) != 2 || bound[peer.dst] != mac || bound[canon_ip(v6.dst)] != mac)
	die('only usable LAN neighbors should supply addresses');
let lease = { macaddr: '02:00:00:00:00:cd', ipaddr: peer.dst, expires: 300 };
let owner = addresses([stale], [], hints, [lease]);
if (owner.by_ip[peer.dst] != lease.macaddr || owner.leases[lease.macaddr] != lease)
	die('a reused address must follow its active lease');
if (addresses([peer], [], {}, [{ ...lease, expires: 0 }]).by_ip[peer.dst] != mac)
	die('expired lease retained');
let localHint = { [mac]: { ipaddrs: [peer.dst, '192.0.2.254', '198.51.100.2'] } };
let fallback = addresses([], [], localHint, [], []);
if (length(fallback.by_ip) != 1 || fallback.by_ip[peer.dst] != mac || !fallback.router_ips['192.0.2.254'])
	die('LAN status fallback must exclude the router and unknown subnets');
for (let mask in [null, 0, 33])
	if (length(addresses([], [], localHint, [], [{ interface: 'lan',
		'ipv4-address': [{ address: '192.0.2.254', mask }] }]).by_ip))
		die('invalid or default prefix trusted');

check(null, [{ ...v6, flags: r.NTF_ROUTER }], []);
check(null, [{ ...v6, state: r.NUD_STALE }], []);
for (let state in [r.NUD_DELAY, r.NUD_PROBE, r.NUD_REACHABLE]) {
	let client = check('Other LAN', [stale, { ...v6, state }, { ...v6, dst: 'fe80::1' }], []);
	if (client.ipv6 != v6.dst || client.ip != stale.dst)
		die('lost dual-stack addresses');
}
print('MaoFan client presence and access passed\n');
