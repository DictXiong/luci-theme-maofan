// SPDX-License-Identifier: Apache-2.0
'use strict';

import * as rtnl from 'rtnl';
import { client_roster } from '../packages/maofan-data/root/usr/share/maofan/clients.uc';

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
	let result = client_roster(device, router ?? primary, wifi ?? {}, rows, fdb,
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
let plain = client_roster('br-lan', { role: 'wan' }, {}, [{ ...peer, dev: 'br-lan' }],
	[{ ...local, vlan: 0 }], port => port == 'lan1');
if (plain.online[mac]?.access != 'Wired')
	die('untagged LAN bridge');
check('Other LAN', [gw, peer], [uplink, remote, local]);
check('Other LAN', [gw, peer], [uplink, { ...local, dev: 'wlan0' }]);
for (let bad in [{ vlan: 2 }, { master: 'br-guest' }, { flags: r.NTF_SELF },
                 { state: r.NUD_PERMANENT }, { state: r.NUD_STALE }])
	check(null, [gw, stale], [uplink, { ...local, ...bad }]);

check(null, [{ ...v6, flags: r.NTF_ROUTER }], []);
check(null, [{ ...v6, state: r.NUD_STALE }], []);
for (let state in [r.NUD_DELAY, r.NUD_PROBE, r.NUD_REACHABLE]) {
	let client = check('Other LAN', [stale, { ...v6, state }, { ...v6, dst: 'fe80::1' }], []);
	if (client.ipv6 != v6.dst || client.ip != stale.dst)
		die('lost dual-stack addresses');
}
print('MaoFan client presence and access passed\n');
