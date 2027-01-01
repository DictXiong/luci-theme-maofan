'use strict';
import * as fs from 'fs';
import {
	stun_endpoint,
	gateway_latency,
	gateway_latency_miss,
	parse_wan_config,
	strip_vlan,
	lan_parent,
	lan_gateway,
	extract_gateway,
	extract_dns,
	extract_ipv6,
	parse_kernel_global_ipv6,
	format_wan_label,
	resolve_wans,
	collect_router_ips,
	read_wan_device_counters,
	exclusive_wan_counter,
	pick_wan_counter,
	sample_wan_counters
} from '../packages/maofan-data/root/usr/share/maofan/wan.uc';

function assert(cond, msg) {
	if (!cond) {
		print('ASSERTION FAILED: ' + msg + '\n');
		exit(1);
	}
}

function assert_eq(actual, expected, msg) {
	if (actual !== expected) {
		print('ASSERTION FAILED: ' + msg + ' (got=' + sprintf('%J', actual) + ', expected=' + sprintf('%J', expected) + ')\n');
		exit(1);
	}
}

function endpoint(host, port) {
	let cfg = { get: (pkg, section, key) => key == 'stun_host' ? host : port };
	return stun_endpoint(cfg);
}
assert_eq(endpoint('test.invalid', '3478').host, 'test.invalid', 'configured STUN host');
assert_eq(endpoint('test.invalid', null).port, 3478, 'default STUN port');
assert_eq(endpoint('bad host', '3478'), null, 'invalid STUN host');
assert_eq(endpoint('test.invalid', '65536'), null, 'invalid STUN port');
assert_eq(endpoint('', '3478'), null, 'no fallback host');

// Disconnected routers have no next hop, and probes are disabled by default.
let test_wan = { name: 'wan', gateway: '192.0.2.1' };
let test_cache = { wan_latencies: {}, gateway_latency_ip: '192.0.2.1', gateway_latency_ms: 5 };
assert_eq(gateway_latency(test_cache, { name: 'wan', gateway: null }, 'wan'), null, 'disconnected WAN');
assert_eq(gateway_latency(null, test_wan, 'wan'), null, 'cold start');
assert_eq(gateway_latency({}, test_wan, 'wan'), null, 'probes off');
assert_eq(gateway_latency(test_cache, test_wan, 'wan'), 5, 'legacy primary sample');
assert_eq(gateway_latency(test_cache, test_wan, 'wan2'), null, 'do not reuse another interface');
test_cache.wan_latencies.wan = { ip: '192.0.2.1', ms: 0 };
assert_eq(gateway_latency(test_cache, test_wan, 'wan'), 0, 'sub-millisecond response');
test_wan.up = true;
assert_eq(gateway_latency_miss(test_cache, test_wan, false), null, 'probe disabled');
assert_eq(gateway_latency_miss(null, test_wan, true), 0, 'probe awaiting first sample');
test_cache.wan_latencies.wan = { ip: test_wan.gateway, ms: null, miss: 3 };
assert_eq(gateway_latency_miss(test_cache, test_wan, true), 3, 'three unanswered probes');
test_cache.wan_latencies.wan = { ip: test_wan.gateway, ms: 2, miss: 0 };
assert_eq(gateway_latency_miss(test_cache, test_wan, true), 0, 'gateway replied again');
test_wan.gateway = '192.0.2.2';
assert_eq(gateway_latency(test_cache, test_wan, 'wan'), null, 'old gateway sample');


// 1. parse_wan_config
assert_eq(parse_wan_config(null).mode, 'auto', 'null -> auto');
assert_eq(parse_wan_config('').mode, 'auto', 'empty -> auto');
assert_eq(parse_wan_config('auto').mode, 'auto', 'auto -> auto');
assert_eq(parse_wan_config('AUTO').mode, 'auto', 'AUTO -> auto');
let p_single = parse_wan_config('wan');
assert_eq(p_single.mode, 'explicit', 'wan explicit');
assert_eq(length(p_single.names), 1, 'wan count');
assert_eq(p_single.names[0], 'wan', 'wan name');
let p_multi = parse_wan_config('wan1, wan2 wan1 invalid-name!');
assert_eq(p_multi.mode, 'explicit', 'multi explicit');
assert_eq(length(p_multi.names), 2, 'multi deduplicated & validated');
assert_eq(p_multi.names[0], 'wan1', 'first');
assert_eq(p_multi.names[1], 'wan2', 'second');
let p_arr = parse_wan_config(['wan2', 'wan1']);
assert_eq(p_arr.names[0], 'wan2', 'array order preserved');

// 2. strip_vlan, format_wan_label
assert_eq(strip_vlan('eth0.2'), 'eth0', 'strip vlan');
assert_eq(strip_vlan('eth1'), 'eth1', 'no vlan');
assert_eq(strip_vlan(null), null, 'null dev');
assert_eq(lan_parent('br-lan.1', {}), 'br-lan', 'VLAN-filtered AP bridge');
assert_eq(lan_parent('br-lan', {}), 'br-lan', 'gateway LAN bridge');
assert_eq(lan_parent('mgmt', {mgmt: {type:'8021q', ifname:'br0.99'}}), 'br0', 'named service VLAN');
assert_eq(lan_parent('br.vlan.1', {'br.vlan.1': {type:'bridge'}}), 'br.vlan.1', 'literal dotted bridge');
assert_eq(lan_parent('a', {a: {type:'8021ad', ifname:'a'}}), null, 'VLAN cycle');
assert_eq(lan_parent('../invalid.1', {}), null, 'no path traversal');
assert_eq(format_wan_label('wan', 1), 'WAN', 'single label');
assert_eq(format_wan_label('wan1', 2), 'WAN1', 'multi label 1');
assert_eq(format_wan_label('wan2', 2), 'WAN2', 'multi label 2');

// 3. Single WAN + wan6 compatibility
let single_dump = [
	{ interface: 'lan', up: true, l3_device: 'br-lan', device: 'br-lan', proto: 'static', 'ipv4-address': [{ address: '192.168.1.1', mask: 24 }] },
	{ interface: 'wan', up: true, l3_device: 'pppoe-wan', device: 'eth0', proto: 'pppoe', metric: 0, 'ipv4-address': [{ address: '198.51.100.2', mask: 32, ptpaddress: '198.51.100.1' }], route: [{ target: '0.0.0.0', mask: 0, nexthop: '198.51.100.1' }], 'dns-server': ['223.5.5.5'] },
	{ interface: 'wan6', up: true, l3_device: 'pppoe-wan', device: 'pppoe-wan', proto: 'dhcpv6', 'ipv6-address': [{ address: '2001:db8:1::1', mask: 128 }], 'ipv6-prefix': [{ address: '2001:db8:2::', mask: 60 }] }
];
let zones_single = [
	{ name: 'lan', network: 'lan' },
	{ name: 'wan', network: ['wan', 'wan6'] }
];
let r_single = resolve_wans('wan', single_dump, zones_single);
assert_eq(r_single.total_count, 1, 'single wan total');
assert_eq(r_single.online_count, 1, 'single wan online');
assert_eq(r_single.wans[0].name, 'wan', 'single wan name');
assert_eq(r_single.wans[0].label, 'WAN', 'single wan label');
assert_eq(r_single.wans[0].ipv6_addr, '2001:db8:1::1', 'single wan6 addr paired');
assert_eq(r_single.wans[0].ipv6_prefix, '2001:db8:2::/60', 'single wan6 prefix paired');

// 4. Dual WAN (wan1 + wan2) with legacy option wan 'wan' AND 'auto'
let dual_dump = [
	{ interface: 'lan', up: true, l3_device: 'br-lan', device: 'br-lan', proto: 'static', 'ipv4-address': [{ address: '192.168.1.1', mask: 24 }] },
	{ interface: 'loopback', up: true, l3_device: 'lo', device: 'lo', proto: 'static', 'ipv4-address': [{ address: '127.0.0.1', mask: 8 }] },
	{ interface: 'wan2', up: true, uptime: 1000, l3_device: 'pppoe-wan2', device: 'eth0', proto: 'pppoe', metric: 2, 'ipv4-address': [{ address: '100.64.2.20', mask: 32, ptpaddress: '100.64.2.1' }], route: [{ target: '0.0.0.0', mask: 0, nexthop: '100.64.2.1' }], 'dns-server': ['119.29.29.29'] },
	{ interface: 'wan1', up: true, uptime: 2000, l3_device: 'pppoe-wan1', device: 'eth1', proto: 'pppoe', metric: 1, 'ipv4-address': [{ address: '100.64.1.10', mask: 32, ptpaddress: '100.64.1.1' }], route: [{ target: '0.0.0.0', mask: 0, nexthop: '100.64.1.1' }], 'dns-server': ['223.5.5.5'] },
	{ interface: 'wan1_6', up: true, l3_device: 'pppoe-wan1', device: 'pppoe-wan1', proto: 'dhcpv6', 'ipv6-address': [{ address: '2001:db8:3::1', mask: 64 }] }
];
let zones_dual = [
	{ name: 'lan', network: 'lan' },
	{ name: 'wan', network: ['wan1', 'wan2'] }
];
for (let cfg_val in ['wan', 'auto']) {
	let r_dual = resolve_wans(cfg_val, dual_dump, zones_dual);
	assert_eq(r_dual.total_count, 2, 'dual total for ' + cfg_val);
	assert_eq(r_dual.online_count, 2, 'dual online for ' + cfg_val);
	assert_eq(r_dual.signature, 'wan1,wan2', 'sorted by metric');
	assert_eq(r_dual.wans[0].label, 'WAN1', 'label 1');
	assert_eq(r_dual.wans[1].label, 'WAN2', 'label 2');
	assert_eq(r_dual.wans[0].ipv6_addr, '2001:db8:3::1', 'wan1_6 paired');
	assert_eq(r_dual.primary.name, 'wan1', 'primary is wan1');
}

// 5. Dual WAN where wan + wan2 both exist with legacy option wan 'wan'
let dual_wan_wan2_dump = [
	{ interface: 'wan', up: true, l3_device: 'eth0', device: 'eth0', proto: 'dhcp', metric: 10, 'ipv4-address': [{ address: '10.0.0.2', mask: 24 }], route: [{ target: '0.0.0.0', mask: 0, nexthop: '10.0.0.1' }] },
	{ interface: 'wan2', up: true, l3_device: 'eth1', device: 'eth1', proto: 'dhcp', metric: 20, 'ipv4-address': [{ address: '10.0.1.2', mask: 24 }], route: [{ target: '0.0.0.0', mask: 0, nexthop: '10.0.1.1' }] }
];
let r_ww2 = resolve_wans('wan', dual_wan_wan2_dump, [{ name: 'wan', network: ['wan', 'wan2'] }]);
assert_eq(r_ww2.signature, 'wan,wan2', 'upgrade wan -> wan,wan2 when both in wan zone');

// 6. Explicit single override wan2 on dual-WAN setup
let r_exp = resolve_wans('wan2', dual_dump, zones_dual);
assert_eq(r_exp.total_count, 1, 'explicit wan2 count');
assert_eq(r_exp.wans[0].name, 'wan2', 'explicit wan2 name');
assert_eq(r_exp.wans[0].label, 'WAN', 'explicit single shows WAN');

// 7. Partial outage keeps stable order while primary shifts to online wan2
let partial_dump = [
	{ interface: 'wan1', up: false, device: 'eth1', proto: 'pppoe', metric: 1 },
	{ interface: 'wan2', up: true, l3_device: 'pppoe-wan2', device: 'eth0', proto: 'pppoe', metric: 2, 'ipv4-address': [{ address: '100.64.2.20', mask: 32, ptpaddress: '100.64.2.1' }] }
];
let r_part = resolve_wans('auto', partial_dump, zones_dual);
assert_eq(r_part.total_count, 2, 'partial total still 2');
assert_eq(r_part.online_count, 1, 'partial online 1');
assert_eq(r_part.any_up, true, 'any_up true');
assert_eq(r_part.wans[0].name, 'wan1', 'stable order keeps wan1 first');
assert_eq(r_part.wans[1].name, 'wan2', 'stable order keeps wan2 second');
assert_eq(r_part.primary.name, 'wan2', 'primary shifts to online wan2');

// 8. Fallback discovery without firewall zones
let r_nofw = resolve_wans('auto', dual_dump, []);
assert_eq(r_nofw.signature, 'wan1,wan2', 'default route / proto fallback');

// 9. collect_router_ips
let rips = collect_router_ips(dual_dump);
assert(rips['192.168.1.1'], 'lan ip in router_ips');
assert(rips['100.64.1.10'], 'wan1 ip in router_ips');
assert(rips['100.64.2.20'], 'wan2 ip in router_ips');
assert(rips['2001:db8:3::1'], 'wan1_6 ip in router_ips');

// 10. sample_wan_counters: multi-WAN aggregation + single-WAN reconnect reset + dedupe
let prev = {
	'pppoe-wan1': { rx: 1000, tx: 500, mono: 100.0 },
	'pppoe-wan2': { rx: 2000, tx: 800, mono: 100.0 }
};
let s1 = sample_wan_counters(prev, [
	{ dev: 'pppoe-wan1', rx: 4000, tx: 2000 },
	{ dev: 'pppoe-wan2', rx: 5000, tx: 1400 },
	{ dev: 'pppoe-wan2', rx: 5000, tx: 1400 } // duplicate must be ignored
], 103.0, 3);
assert_eq(s1.has_sample, true, 'has sample');
assert_eq(s1.total_drx, 6000, 'sum drx');
assert_eq(s1.total_dtx, 2100, 'sum dtx');
assert_eq(s1.total_rx_rate, 2000, 'sum rx rate');
assert_eq(s1.total_tx_rate, 700, 'sum tx rate');

// Counter reset on wan1 while wan2 continues smoothly
let s2 = sample_wan_counters(s1.next_prev, [
	{ dev: 'pppoe-wan1', rx: 100, tx: 50 },
	{ dev: 'pppoe-wan2', rx: 8000, tx: 2000 }
], 106.0, 3);
assert_eq(s2.has_sample, true, 'wan2 still produces sample when wan1 resets');
assert_eq(s2.total_drx, 3000, 'only wan2 delta counted');
assert_eq(s2.total_rx_rate, 1000, 'only wan2 rate counted');
assert_eq(s2.per_dev['pppoe-wan1'], null, 'reset dev has no bogus spike');
assert_eq(s2.next_prev['pppoe-wan1'].rx, 100, 'reset dev baseline updated');

// 11. Empty default wan6 must NOT shadow active PPPoE dynamic wan_6
let pppoe_v6_dump = [
	{ interface: 'lan', up: true, l3_device: 'br-lan', device: 'br-lan', 'ipv4-address': [{ address: '192.168.1.1', mask: 24 }], 'ipv6-prefix-assignment': [{ address: 'fd00:1234::', mask: 60 }] },
	{ interface: 'wan', up: true, l3_device: 'pppoe-wan', device: 'eth0', proto: 'pppoe', 'ipv4-address': [{ address: '100.64.9.9', mask: 32, ptpaddress: '100.64.9.1' }] },
	{ interface: 'wan6', up: false, device: 'eth0', proto: 'dhcpv6' },
	{ interface: 'wan_6', up: true, l3_device: 'pppoe-wan', device: '@wan', proto: 'dhcpv6', 'ipv6-address': [{ address: '240e:390:4a10::1', mask: 128 }], 'ipv6-prefix': [{ address: '240e:390:4a10::', mask: 56 }] }
];
let r_v6 = resolve_wans('auto', pppoe_v6_dump, [{ name: 'lan', network: ['lan'] }, { name: 'wan', network: ['wan', 'wan6'] }]);
assert_eq(r_v6.total_count, 1, 'pppoe with wan6+wan_6 counts as single wan');
assert_eq(r_v6.wans[0].ipv6_addr, '240e:390:4a10::1', 'wan_6 global ipv6 not shadowed by empty wan6');
assert_eq(r_v6.wans[0].ipv6_prefix, '240e:390:4a10::/56', 'wan_6 global PD picked');

// 12. Kernel SLAAC IPv6 fallback + LAN public PD fallback (rejecting ULA/link-local)
let k_out = '    inet6 fe80::1/64 scope link\n    inet6 fd12:3456::1/64 scope global\n    inet6 2408:8207:1234::9/64 scope global dynamic mngtmpaddr noprefixroute\n';
assert_eq(parse_kernel_global_ipv6(k_out), '2408:8207:1234::9', 'parse kernel global v6 skips fe80 & fd00');
let slaac_dump = [
	{ interface: 'lan', up: true, l3_device: 'br-lan', 'ipv4-address': [{ address: '192.168.1.1', mask: 24 }], 'ipv6-prefix-assignment': [{ address: '2408:8207:1234::', mask: 60 }, { address: 'fd00::', mask: 60 }] },
	{ interface: 'wan', up: true, l3_device: 'pppoe-wan', device: 'eth0', proto: 'pppoe', 'ipv4-address': [{ address: '100.64.8.8', mask: 32, ptpaddress: '100.64.8.1' }] }
];
let r_slaac = resolve_wans('auto', slaac_dump, [{ name: 'wan', network: ['wan'] }], { kernel_v6: { 'pppoe-wan': '2408:8207:1234::9' } });
assert_eq(r_slaac.wans[0].ipv6_addr, '2408:8207:1234::9', 'kernel SLAAC addr fallback');
assert_eq(r_slaac.wans[0].ipv6_prefix, '2408:8207:1234::/60', 'LAN public PD fallback');

// 13. Bypass router (旁路由): WAN down + LAN has IPv4 & default route -> auto switch to LAN
let bypass_dump = [
	{ interface: 'lan', up: true, l3_device: 'br-lan', device: 'br-lan', proto: 'static', 'ipv4-address': [{ address: '192.168.1.2', mask: 24 }], route: [{ target: '0.0.0.0', mask: 0, nexthop: '192.168.1.1' }], 'dns-server': ['192.168.1.1'] },
	{ interface: 'wan', up: false, device: 'eth1', proto: 'dhcp' }
];
let r_bypass = resolve_wans('auto', bypass_dump, [{ name: 'lan', network: ['lan'] }, { name: 'wan', network: ['wan'] }]);
assert_eq(r_bypass.role, 'lan', 'bypass role is lan');
assert_eq(r_bypass.bypass, true, 'bypass flag is true');
assert_eq(r_bypass.primary.name, 'lan', 'bypass primary is lan');
assert_eq(r_bypass.primary.gateway, '192.168.1.1', 'bypass gateway');
assert_eq(lan_gateway(r_bypass.primary, 'br-lan'), '192.168.1.1', 'exclude LAN upstream');
assert_eq(lan_gateway(r_bypass.primary, 'br-lan.2'), null, 'different broadcast domain');
assert_eq(lan_gateway({ ...r_bypass.primary, role: 'wan' }, 'br-lan'), null, 'no filtering on WAN');
assert_eq(lan_gateway(null, 'br-lan'), null, 'missing default route');

// 14. Regular router with WAN down & LAN without gateway must NOT become bypass
let wan_down_dump = [
	{ interface: 'lan', up: true, l3_device: 'br-lan', proto: 'static', 'ipv4-address': [{ address: '192.168.1.1', mask: 24 }] },
	{ interface: 'wan', up: false, device: 'eth1', proto: 'pppoe' }
];
let r_down = resolve_wans('auto', wan_down_dump, [{ name: 'lan', network: ['lan'] }, { name: 'wan', network: ['wan'] }]);
assert_eq(r_down.role, 'wan', 'flapping wan stays wan role');
assert_eq(r_down.bypass, false, 'flapping wan not bypass');
assert_eq(r_down.any_up, false, 'flapping wan is down');

// 15. Explicit option wan 'lan' with system gateway fallback
let r_exp_lan = resolve_wans('lan', wan_down_dump, [{ name: 'lan', network: ['lan'] }], { system_gateway: '192.168.1.254' });
assert_eq(r_exp_lan.role, 'lan', 'explicit lan role');
assert_eq(r_exp_lan.bypass, true, 'explicit lan bypass via system gateway');
assert_eq(r_exp_lan.primary.gateway, '192.168.1.254', 'system gateway fallback');

// 16. Modem-access helper interface in wan firewall zone must NOT trigger false multi-WAN
let modem_helper_dump = [
	{ interface: 'lan', up: true, l3_device: 'br-lan', device: 'br-lan', proto: 'static', 'ipv4-address': [{ address: '192.168.1.1', mask: 24 }] },
	{ interface: 'wan', up: true, l3_device: 'pppoe-wan', device: 'eth1', proto: 'pppoe', metric: 0, 'ipv4-address': [{ address: '203.0.113.10', mask: 32, ptpaddress: '203.0.113.1' }], route: [{ target: '0.0.0.0', mask: 0, nexthop: '203.0.113.1' }] },
	{ interface: 'modem', up: true, l3_device: 'eth1', device: 'eth1', proto: 'dhcp', metric: 99, 'ipv4-address': [{ address: '192.168.100.2', mask: 24 }], route: [] },
	{ interface: 'iptv', up: true, l3_device: 'eth1.3039', device: 'eth1.3039', proto: 'none', route: [] }
];
let zones_modem = [
	{ name: 'lan', network: ['lan'] },
	{ name: 'wan', network: ['wan', 'wan6', 'modem', 'iptv'] }
];
for (let cv in ['auto', 'wan']) {
	let r_mh = resolve_wans(cv, modem_helper_dump, zones_modem);
	assert_eq(r_mh.total_count, 1, 'modem helper excluded for ' + cv);
	assert_eq(r_mh.signature, 'wan', 'only real pppoe wan selected for ' + cv);
}

// Wireless WAN uses a DHCP uplink, a v6 companion, and a layer-2 helper.
let wired = { interface: 'wan', up: true, l3_device: 'eth1', proto: 'dhcp', metric: 10,
	'ipv4-address': [{ address: '192.0.2.2' }], route: [{ target: '0.0.0.0', mask: 0, nexthop: '192.0.2.1' }] };
let radio = { interface: 'wwan', up: true, l3_device: 'phy0-sta0', proto: 'dhcp', metric: 30,
	'ipv4-address': [{ address: '198.51.100.2' }], route: [{ target: '0.0.0.0', mask: 0, nexthop: '198.51.100.1' }] };
let wifi_interfaces = [wired, radio,
	{ interface: 'wwan6', proto: 'dhcpv6', up: true, l3_device: 'phy0-sta0' },
	{ interface: 'wisp_link', proto: 'none', up: true, device: 'phy0-sta0' }];
let wifi_zones = [{ name: 'wan', network: ['wan', 'wwan', 'wwan6'] }];
let wired_first = resolve_wans('auto', wifi_interfaces, wifi_zones);
assert_eq(wired_first.signature, 'wan,wwan', 'only two routed uplinks');
assert_eq(wired_first.primary.name, 'wan', 'lower metric wired WAN first');
radio.metric = 5;
assert_eq(resolve_wans('auto', wifi_interfaces, wifi_zones).primary.name, 'wwan', 'wireless preferred');
wired.up = false;
radio.metric = 30;
assert_eq(resolve_wans('auto', wifi_interfaces, wifi_zones).primary.name, 'wwan', 'wireless failover');

function run_wan_case(name, fn) {
	let prev = {};
	let sum = 0;
	for (let i = 0; i <= 4; i++) {
		let cands = fn(i);
		let best = pick_wan_counter(cands[0], cands[1]);
		let item = { wan: 'wan', dev: best.dev, rx: best.rx, tx: best.tx, candidates: cands };
		let r = sample_wan_counters(prev, [item], 300 + i * 3, 3);
		prev = r.next_prev;
		sum += r.total_drx;
	}
	assert_eq(sum, 12000, 'P1 ' + name + ' total_drx');
}

// vlan_reconnect: eth0.2 stuck at 1MB history, new pppoe-wan grows 3000/tick
run_wan_case('vlan_reconnect', i => [
	{ dev: 'eth0.2', rx: 1000000, tx: 1000 },
	{ dev: 'pppoe-wan', rx: 10000 + i * 3000, tx: 1000 }
]);
// vlan_offload (#89): eth0.2 grows 3000/tick, pppoe-wan stalled
run_wan_case('vlan_offload', i => [
	{ dev: 'eth0.2', rx: 1000000 + i * 3000, tx: 1000 },
	{ dev: 'pppoe-wan', rx: 10000, tx: 1000 }
]);
// vlan_overtake: pppoe-wan overtakes stalled sibling mid-series
run_wan_case('vlan_overtake', i => [
	{ dev: 'eth0.2', rx: 15000, tx: 1000 },
	{ dev: 'pppoe-wan', rx: 10000 + i * 3000, tx: 1000 }
]);
// vlan_flip: both grow with alternating ±100B lead -> must total 12000 (zero double count)
run_wan_case('vlan_flip', i => [
	{ dev: 'eth0.2', rx: 10000 + i * 3000 + (i % 2 == 0 ? 100 : -100), tx: 1000 },
	{ dev: 'pppoe-wan', rx: 10000 + i * 3000, tx: 1000 }
]);

// Mid-run PPPoE reconnect reset while sibling stays stalled -> resumes counting cleanly next tick
let p_rec = {};
for (let step in [
	[300, 1000000, 10000],
	[303, 1000000, 13000], // +3000
	[306, 1000000, 500],   // pppoe-wan reconnected (counter reset -> 0 this tick)
	[309, 1000000, 3500]   // +3000 cleanly on new session
]) {
	let cands = [{ dev: 'eth0.2', rx: step[1], tx: 1000 }, { dev: 'pppoe-wan', rx: step[2], tx: 1000 }];
	let r = sample_wan_counters(p_rec, [{ wan: 'wan', dev: 'eth0.2', rx: step[1], tx: 1000, candidates: cands }], step[0], 3);
	p_rec = r.next_prev;
	if (step[0] == 303 || step[0] == 309)
		assert_eq(r.total_drx, 3000, 'P1 mid-run reconnect tick ' + step[0]);
	if (step[0] == 306)
		assert_eq(r.total_drx, 0, 'P1 mid-run reconnect reset tick produces no spike');
}

// 18. Unplugged physical WAN port (NO-CARRIER) hidden in auto mode when backup uplink is online (#60)
let cpe_dump = [
	{ interface: 'lan', up: true, l3_device: 'br-lan', device: 'br-lan', proto: 'static', 'ipv4-address': [{ address: '192.168.1.1', mask: 24 }] },
	{ interface: 'wan', up: false, device: 'eth1', proto: 'dhcp' },
	{ interface: 'wwan', up: true, l3_device: 'wwan0', device: 'wwan0', proto: 'qmi', metric: 20, 'ipv4-address': [{ address: '10.10.0.2', mask: 24 }], route: [{ target: '0.0.0.0', mask: 0, nexthop: '10.10.0.1' }] }
];
let zones_cpe = [
	{ name: 'lan', network: ['lan'] },
	{ name: 'wan', network: ['wan', 'wwan'] }
];
let r_cpe_nocarrier = resolve_wans('auto', cpe_dump, zones_cpe, { carriers: { eth1: false } });
assert_eq(r_cpe_nocarrier.total_count, 1, '#60 unplugged wan ignored when wwan is up');
assert_eq(r_cpe_nocarrier.online_count, 1, '#60 no false partial-online state');
assert_eq(r_cpe_nocarrier.signature, 'wwan', '#60 only active wwan selected');

let r_cpe_carrier = resolve_wans('auto', cpe_dump, zones_cpe, { carriers: { eth1: true } });
assert_eq(r_cpe_carrier.total_count, 2, '#60 plugged-in down wan still reported');

let dial = { name: 'wan', device: 'pppoe-wan', status: { device: 'eth0.2' }, phys_device: 'eth0' };
let shared = [{ interface: 'lan', device: 'eth0.1' }];
assert(!exclusive_wan_counter('eth0', dial, shared, [], []), 'LAN VLAN prevents trunk accounting');
assert(exclusive_wan_counter('eth0.2', dial, shared, ['eth0.1'], []), 'dedicated WAN VLAN on shared trunk');
assert(!exclusive_wan_counter('eth0.2', dial, [], ['eth0.2'], []), 'bridge member excluded');
assert(!exclusive_wan_counter('eth0', dial, [], [], ['eth0.1', 'eth0.2']), 'sibling VLAN excluded');
assert(exclusive_wan_counter('eth0', dial, [{ interface: 'wan6', proto: 'dhcpv6', device: 'eth0.2' }], [], ['eth0.2']), 'IPv6 companion allowed');
assert(!exclusive_wan_counter('eth0', dial, [{ interface: 'iptv', device: 'eth0.2' }], [], []), 'IPTV excluded');

// 19. Cellular/CPE uplink detection & label (PR #115)
let cpe4_dump = [
	{ interface: 'lan', up: true, l3_device: 'br-lan', device: 'br-lan', proto: 'static', 'ipv4-address': [{ address: '192.168.1.1', mask: 24 }] },
	{ interface: 'cpe', up: true, l3_device: 'eth1', device: 'eth1', proto: 'wwan' },
	{ interface: 'cpe_4', up: true, l3_device: 'eth1', device: 'eth1', proto: 'dhcp', metric: 10, 'ipv4-address': [{ address: '10.135.15.155', mask: 8 }], route: [{ target: '0.0.0.0', mask: 0, nexthop: '10.0.0.1' }] },
	{ interface: 'cpe_6', up: true, l3_device: 'eth1', device: 'eth1', proto: 'dhcpv6', 'ipv6-address': [{ address: '2409:8d5a:c64:374::1', mask: 64 }] }
];
let zones_cpe4 = [
	{ name: 'lan', network: ['lan'] },
	{ name: 'wan', network: ['cpe'] }
];
let r_cpe4 = resolve_wans('auto', cpe4_dump, zones_cpe4);
assert_eq(r_cpe4.total_count, 1, 'CPE companions merge into single WAN');
assert_eq(r_cpe4.signature, 'cpe_4', 'CPE selects cpe_4');
assert_eq(r_cpe4.wans[0].label, 'CPE', 'CPE single label');
assert_eq(r_cpe4.wans[0].cellular, true, 'CPE cellular flag');
assert_eq(r_cpe4.wans[0].ipv6_addr, '2409:8d5a:c64:374::1', 'cpe_6 IPv6 paired');

let cpe4_multi_dump = [
	{ interface: 'lan', up: true, l3_device: 'br-lan', device: 'br-lan', proto: 'static', 'ipv4-address': [{ address: '192.168.1.1', mask: 24 }] },
	{ interface: 'cpe', up: true, l3_device: 'eth1', device: 'eth1', proto: 'wwan' },
	{ interface: 'cpe_4', up: true, l3_device: 'eth1', device: 'eth1', proto: 'dhcp', metric: 10, 'ipv4-address': [{ address: '10.135.15.155', mask: 8 }], route: [{ target: '0.0.0.0', mask: 0, nexthop: '10.0.0.1' }] },
	{ interface: 'cpe_6', up: true, l3_device: 'eth1', device: 'eth1', proto: 'dhcpv6', 'ipv6-address': [{ address: '2409:8d5a:c64:374::1', mask: 64 }] },
	{ interface: 'wan', up: true, l3_device: 'eth0', device: 'eth0', proto: 'dhcp', metric: 20, 'ipv4-address': [{ address: '192.168.10.2', mask: 24 }], route: [{ target: '0.0.0.0', mask: 0, nexthop: '192.168.10.1' }] }
];
let zones_mixed = [
	{ name: 'lan', network: ['lan'] },
	{ name: 'wan', network: ['wan', 'cpe'] }
];
let r_mixed = resolve_wans('auto', cpe4_multi_dump, zones_mixed);
assert_eq(r_mixed.total_count, 2, 'mixed wired+cpe count');
assert_eq(r_mixed.signature, 'cpe_4,wan', 'mixed sorted by metric');
assert_eq(r_mixed.wans[0].label, 'CPE', 'mixed CPE label');
assert_eq(r_mixed.wans[0].cellular, true, 'mixed CPE flag');
assert_eq(r_mixed.wans[1].label, 'WAN', 'mixed wired label');
assert_eq(r_mixed.wans[1].cellular, false, 'mixed wired flag');

// 20. Two cellular modules keep distinct labels instead of duplicate CPE
let two_modem_dump = [
	{ interface: 'lan', up: true, l3_device: 'br-lan', device: 'br-lan', proto: 'static', 'ipv4-address': [{ address: '192.168.1.1', mask: 24 }] },
	{ interface: 'cpe', up: true, l3_device: 'eth1', device: 'eth1', proto: 'wwan' },
	{ interface: 'cpe_4', up: true, l3_device: 'eth1', device: 'eth1', proto: 'dhcp', metric: 10, 'ipv4-address': [{ address: '10.135.15.155', mask: 8 }], route: [{ target: '0.0.0.0', mask: 0, nexthop: '10.0.0.1' }] },
	{ interface: 'cpe2', up: true, l3_device: 'eth2', device: 'eth2', proto: 'wwan' },
	{ interface: 'cpe2_4', up: true, l3_device: 'eth2', device: 'eth2', proto: 'dhcp', metric: 20, 'ipv4-address': [{ address: '10.136.15.155', mask: 8 }], route: [{ target: '0.0.0.0', mask: 0, nexthop: '10.136.0.1' }] }
];
let zones_two_modems = [
	{ name: 'lan', network: ['lan'] },
	{ name: 'wan', network: ['cpe', 'cpe2'] }
];
let r_two_modems = resolve_wans('auto', two_modem_dump, zones_two_modems);
assert_eq(r_two_modems.total_count, 2, 'two cellular modules count');
assert_eq(r_two_modems.signature, 'cpe_4,cpe2_4', 'two cellular signature');
assert_eq(r_two_modems.wans[0].label, 'CPE', 'first cellular strips _4 label');
assert_eq(r_two_modems.wans[1].label, 'CPE2', 'second cellular strips _4 label');
assert_eq(r_two_modems.wans[0].cellular, true, 'first cellular flag');
assert_eq(r_two_modems.wans[1].cellular, true, 'second cellular flag');

// 20b. Standard LuCI Wi-Fi repeater ("Join Network" creates interface "wwan", proto "dhcp", dev "phy0-sta0") must NOT be mislabelled CPE
let wifi_wwan_dump = [
	{ interface: 'lan', up: true, l3_device: 'br-lan', device: 'br-lan', proto: 'static', 'ipv4-address': [{ address: '192.168.1.1', mask: 24 }] },
	{ interface: 'wwan', up: true, l3_device: 'phy0-sta0', device: 'phy0-sta0', proto: 'dhcp', metric: 10, 'ipv4-address': [{ address: '192.168.50.8', mask: 24 }], route: [{ target: '0.0.0.0', mask: 0, nexthop: '192.168.50.1' }] }
];
let r_wifi_wwan = resolve_wans('auto', wifi_wwan_dump, [{ name: 'lan', network: ['lan'] }, { name: 'wan', network: ['wwan'] }]);
assert_eq(r_wifi_wwan.wans[0].cellular, false, 'Wi-Fi STA wwan is not cellular');
assert_eq(r_wifi_wwan.wans[0].label, 'WAN', 'Wi-Fi STA wwan keeps WAN label');

for (let state in [{ up: false }, { up: true, l3_device: 'wisp0' }]) {
	let wisp = { interface: 'wwan', proto: 'dhcp', device: '@wisp_link', ...state };
	let picked = resolve_wans('auto', [wisp], [{ name: 'wan', network: ['wwan'] }]);
	assert_eq(picked.wans[0].cellular, false, 'WISP is not a modem, even while disconnected');
}
assert_eq(r_cpe_nocarrier.wans[0].cellular, true, 'QMI wwan remains cellular');

// 21. Shared physical WAN port override (PR #103): keep per-link rates, count only parent in totals
let p103_prev = {
	'pppoe-wan1': { rx: 1000, tx: 500, mono: 100 },
	'pppoe-wan2': { rx: 2000, tx: 200, mono: 100 }
};
let p103_links = [
	{ dev: 'pppoe-wan1', rx: 4000, tx: 2000, per_wan_only: true },
	{ dev: 'pppoe-wan2', rx: 5000, tx: 1400, per_wan_only: true },
	{ dev: 'eth1', rx: 40000, tx: 8000 }
];
let p103_warmup = sample_wan_counters(p103_prev, p103_links, 103, 3);
assert_eq(p103_warmup.has_sample, false, 'no aggregate until parent has a baseline');
assert_eq(p103_warmup.per_dev['pppoe-wan2'].rx, 1000, 'wan2 still sampled during warmup');
p103_links[0].rx += 900;
p103_links[1].tx += 1200;
p103_links[2].rx += 30000;
p103_links[2].tx += 6000;
let p103_shared = sample_wan_counters(p103_warmup.next_prev, p103_links, 106, 3);
assert_eq(p103_shared.total_rx_rate, 10000, 'only shared device contributes to rx rate');
assert_eq(p103_shared.total_tx_rate, 2000, 'only shared device contributes to tx rate');
assert_eq(p103_shared.total_drx, 30000, 'daily rx counted once');
assert_eq(p103_shared.total_dtx, 6000, 'daily tx counted once');
assert_eq(p103_shared.per_dev['pppoe-wan1'].rx, 300, 'wan1 remains independent');
assert_eq(p103_shared.per_dev['pppoe-wan2'].tx, 400, 'wan2 remains independent');
p103_links[2].rx = 10;
assert_eq(sample_wan_counters(p103_shared.next_prev, p103_links, 109, 3).has_sample, false, 'no link substitution on parent reset');

if (fs.access('/sys/class/net/lo/statistics/rx_bytes')) {
	let info = { role: 'wan', wans: [{ name: 'wan', device: 'lo', up: true }] };
	for (let invalid in [null, '', '../lo', 'missing-device-00']) {
		let auto = read_wan_device_counters(info, invalid);
		assert_eq(auto.rate_device, null, 'invalid or absent override uses auto mode');
		assert_eq(auto.list[0].dev, 'lo', 'auto counter retained');
		assert(!auto.list[0].per_wan_only, 'auto counter contributes to totals');
	}
	let manual = read_wan_device_counters(info, 'lo');
	assert_eq(manual.rate_device, 'lo', 'valid override selected');
	assert_eq(length(manual.list), 1, 'existing counter not added again');
	for (let path in (fs.glob('/sys/class/net/*/statistics/rx_bytes') ?? [])) {
		let dev = split(path, '/')[4];
		if (dev == 'lo')
			continue;
		let separate = read_wan_device_counters(info, dev);
		assert_eq(length(separate.list), 2, 'retain both link and aggregate counters');
		assert_eq(separate.by_wan.wan.dev, 'lo', 'WAN still references its own counter');
		assert(separate.list[0].per_wan_only && !separate.list[1].per_wan_only, 'only override included in totals');
		break;
	}
	info.wans[0].device = 'missing-device-00';
	assert_eq(read_wan_device_counters(info, 'lo').list[0].dev, 'lo', 'parent available without link counters');
	info.role = 'lan';
	assert_eq(read_wan_device_counters(info, 'lo').rate_device, null, 'bypass unaffected');
	info.role = 'wan';
	info.wans[0].up = false;
	assert_eq(read_wan_device_counters(info, 'lo').rate_device, null, 'all WANs down');
}

print('ALL_WAN_UC_TESTS_PASSED\n');
