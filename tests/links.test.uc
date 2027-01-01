// SPDX-License-Identifier: Apache-2.0
// This file was generated entirely by AI.
// It has not been reviewed line by line by a human.
'use strict';
import { band, channel, channel_widths, ap_links, band_names, assign_stations, station_access, format_custom_access }
	from '../packages/maofan-data/root/usr/share/maofan/links.uc';
import { query_wireless, parse_cli_assoclist } from '../packages/maofan-data/root/usr/share/maofan/wifi.uc';

function check(ok, what) {
	if (!ok) {
		warn('FAIL: ', what, '\n');
		exit(1);
	}
}

check(format_custom_access('6g') == 'Wi-Fi · 6 GHz' && !format_custom_access('auto') &&
	!format_custom_access('bad'), 'manual access labels and validation');
check(!band(null) && !band(0) && !band('5220') && !band(4700), 'unknown band');
check(channel(2484) == 14 && channel(5935) == 2 && channel(6455) == 101, 'channel boundaries');
check(!channel(2423) && channel(5220) == 44 && channel(6135) == 37, 'channel raster');

let widths = channel_widths('phy#0\n\tInterface ap0\n\t\tchannel 6 (2437 MHz), width: 20 MHz, center1: 2437 MHz\n' +
	'\t\t   channel 101 (6455 MHz), width: 320 MHz, center1: 6425 MHz\n' +
	'\t\t   channel 44 (5220 MHz), width: 160 MHz, center1: 5250 MHz\n' +
	'\tInterface ap1\n\t\tchannel 44 (5220 MHz), width: 80 MHz, center1: 5210 MHz\n');
check(widths.ap0[5220] == 160 && widths.ap1[5220] == 80, 'width per netdev and frequency');
let raw = [
	{ link_id: 0, bssid: '02:00:00:11:11:00', freq: 2437 },
	{ link_id: 2, bssid: '02:00:00:11:11:02', freq: 6455 },
	{ link_id: 1, bssid: '02:00:00:11:11:01', freq: 5220 }
];
let info = { mode: 'Master', htmode: 'NOHT', frequency: 6455 };
let links = ap_links({ links: [ ...raw, raw[0], { link_id: 16, freq: 5220 }, null ] }, info, widths.ap0);
check(length(links) == 3 && links[0].channel == 6 && links[1].id == 1 &&
	links[1].width == 160 && links[2].width == 320, 'all unique links in band order');
check(join('/', band_names(links)) == '2.4 GHz/5 GHz/6 GHz', 'bands');
let mld = '02:00:11:22:33:ab', peer = '02:22:33:44:55:66', old = '02:00:00:00:00:aa';
let clients = {
	[mld]: { authorized: true, links: [
		{ ...raw[1], address: peer }, raw[2], raw[2], { ...raw[0], bssid: old }
	] }
};
let calls = [];
let mapped = assign_stations(links, [
	{ mac: uc(mld) }, { mac: peer }, { mac: old }, { mac: 'bad' },
	{ mac: '02:00:00:00:00:01', authorized: false }, { mac: '02:00:00:00:00:02', authorized: 0 }
], clients, id => {
	push(calls, id);
	return id == 0 ? 'OK\n' + uc(old) + '\n' + old + '\n' : peer;
});
check(length(mapped) == 2 && mapped[0].mac == mld && mapped[1].mac == old, 'one client per MLD');
check(station_access(mapped[0]) == 'Wi-Fi · 5 GHz + 6 GHz', 'accepted MLD links only');
check(station_access(mapped[1]) == 'Wi-Fi · 2.4 GHz' && length(calls) == 3, 'legacy on AP MLD');
check(length(filter(mapped, s => index(s.links, links[1]) >= 0)) == 1, 'client per link');
let cli = parse_cli_assoclist(
	peer + ' -49 dBm / unknown\n\tmld addr: ' + uc(mld) + '\n\tTX: 1234.5 MBit/s, EHT-MCS 9\n' +
	old + ' -55 dBm / -94 dBm\n\tMLD addr: ' + mld + '\n');
check(length(cli) == 2 && cli[0].noise == null && cli[1].noise == -94 &&
	cli[0].tx.rate == 1234500 && cli[0].tx.eht, 'CLI unknown noise and alternate MBit/s spelling');
let grouped = assign_stations(links, cli, {});
check(length(grouped) == 1 && grouped[0].mac == mld && !length(grouped[0].bands),
	'CLI MLD fallback deduplicates without inventing links');
check(assign_stations(links, [{ mac: peer, mld_mac: old }], clients)[0].mac == mld,
	'hostapd link mapping wins over a conflicting CLI hint');
for (let bad in ['00:00:00:00:00:00', 'ff:ff:ff:ff:ff:ff', 'bad'])
	check(assign_stations(links, [{ mac: old, mld_mac: bad }], {})[0].mac == old, 'ignore invalid MLD address');

let aggregate = { [mld]: { authorized: true, bytes: { rx: 42, tx: 567 } } };
check(length(assign_stations(links, [...cli, { mac: mld }], aggregate)) == 1,
	'CLI link rows and an authorized MLD aggregate count once without hostapd link metadata');
check(assign_stations(links, [{ mac: old, mld_mac: mld }], clients)[0].mac == old,
	'CLI hints cannot add an unrecognized peer to an existing hostapd link set');

let roam = assign_stations(links, [{ mac: old }], {}, id => id ? old : '');
check(station_access(roam[0]) == 'Wi-Fi', 'ambiguous observations are not MLO');
let fallback = ap_links(null, info, widths.ap0);
check(length(fallback) == 3 && !length(assign_stations(fallback, [{ mac: old }])[0].bands), 'iw fallback');
let single = ap_links({}, { frequency: 5220 }, widths.ap1);
check(station_access(assign_stations(single, [{ mac: old }])[0]) == 'Wi-Fi · 5 GHz', 'single link');
check(!length(ap_links({}, {}, {})), 'missing iwinfo');
check(!length(ap_links({ links: [{ freq: 2412, link_id: -1 }] }, info)), 'ignore invalid links');

let cfg = { foreach: (pkg, section, cb) => cb({ mode: 'ap', hidden: '1', encryption: 'psk2', ifname: 'ap0', network: ['lan'] }) };
let queried = [];
function call(obj, method, data) {
	if (method == 'devices') return { devices: [ 'ap0', 'sta0', 'ap1', '-bad', 'bad name' ] };
	if (method == 'info') return data.device == 'sta0' ? { mode: 'Client' } : { ...info };
	if (method == 'get_status' && obj == 'hostapd.sta0') return {};
	if (method == 'get_status') return obj == 'hostapd.ap0' ?
		{ status: 'ENABLED', links: raw, ssid: 'Private' } : { status: 'DISABLED' };
	if (method == 'get_clients') return { clients };
	if (method == 'assoclist') {
		push(queried, data.device);
		return { results: [{ mac: peer, tx: { bytes: 5 } }, { mac: mld, tx: { bytes: 6 } }] };
	}
}
clients[mld].bytes = { rx: 234, tx: 567 };
let radios = query_wireless(call, 'ubus', cfg, false).list;
check(length(radios) == 1 && radios[0].info.ssid == 'Private' && radios[0].config.hidden &&
	!radios[0].config.auxiliary && radios[0].config.encryption == 'psk2', 'active hidden BSS');
check(join(',', queried) == 'ap0' && radios[0].assoc[0].mac == mld, 'exclude upstream and disabled interfaces');

check(length(radios[0].assoc) == 1 && radios[0].assoc[0].tx_bytes == 567,
	'MLD counters come from hostapd once despite duplicate link rows');

let detailed = 0, peers = {};
function auxiliary(obj, method) {
	if (method == 'devices') return { devices: ['ap0'] };
	if (method == 'get_status') return { status: 'ENABLED', freq: 6455, ssid: 'Extra' };
	if (method == 'get_clients') return { clients: peers };
	if (method == 'info') { detailed++; return { ...info, ssid: 'Extra' }; }
	if (method == 'assoclist') return { results: [{ mac: old }] };
}
let detached = { foreach: (pkg, section, cb) => cb({ mode: 'ap', ifname: 'ap0', ssid: 'Extra', encryption: 'sae' }) };
let idle = query_wireless(auxiliary, 'auto', detached, false).list[0];
check(idle.config.auxiliary && !length(idle.assoc) && detailed == 0, 'idle BSS does not poll iwinfo');
peers[old] = { authorized: true, bytes: { tx: 549755813888, rx: 9876543210 } };
let busy = query_wireless(auxiliary, 'auto', detached, true).list[0];
check(detailed == 1 && busy.assoc[0].bands[0] == '6 GHz', 'active auxiliary BSS has real station data');
check(busy.assoc[0].rx_bytes == 9876543210 && busy.assoc[0].tx_bytes == 549755813888 &&
	busy.assoc[0].sample_ms > 0, 'unsigned hostapd counters and monotonic sample time');
let sampled = query_wireless(auxiliary, 'auto', detached, false).list[0].assoc[0];
check(sampled.rx_bytes == busy.assoc[0].rx_bytes && sampled.tx_bytes == busy.assoc[0].tx_bytes &&
	detailed == 1, 'collector gets the same station counters without polling extra radio info');
print('link, station and radio tests passed\n');
