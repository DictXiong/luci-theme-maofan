import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source = new URL('../packages/luci-app-maofan/htdocs/luci-static/resources/maofan/core.js', import.meta.url);
const core = Function('baseclass', '_', readFileSync(source, 'utf8'))({ extend: value => value }, text => text);

assert.deepEqual(core.wirelessMetrics({ signal: -54, tx_rate: 960.70000001, rx_rate: 172 }),
	{ signal: -54, down: '960.7 Mbps', up: '172.0 Mbps' });
assert.deepEqual(core.wirelessMetrics({ signal: -80, rx_rate: 6 }), { signal: -80, down: '—', up: '6.0 Mbps' });
for (const wifi of [undefined, null, {}, { signal: 0, rx_rate: -1, tx_rate: 0 },
	{ signal: -128, rx_rate: NaN, tx_rate: Infinity }])
	assert.deepEqual(core.wirelessMetrics(wifi), { signal: null, down: '—', up: '—' });

assert.deepEqual(core.clientAccess({ access: 'Wired' }), { icon: 'wired', label: 'Wired' });
assert.deepEqual(core.clientAccess({ access: 'Wi-Fi · 5 GHz' }), { icon: 'wifi', label: 'Wi-Fi · 5 GHz' });
assert.equal(core.clientAccess({ online: false }).icon, 'clock');
for (const access of ['Other LAN', 'Wired / unknown', undefined])
	assert.deepEqual(core.clientAccess({ access }), { icon: 'devices', label: 'Other LAN' });

const configured = { enabled: true, mode: 'hw' };
assert.equal(core.offloadStatus(configured).hint, 'Connection tracking is unavailable');
assert.equal(core.offloadStatus({ ...configured, hw_flows: false }).text, 'HW configured');
assert.equal(core.offloadStatus({ ...configured, hw_flows: true }).text, 'HW flow seen');
assert.equal(core.offloadStatus({ mode: 'sw', enabled: true, hw_flows: false }).text, 'SW configured');
assert.equal(core.offloadStatus({ mode: 'off', hw_flows: false }).tone, 'is-off');

for (const ip of ['8.8.8.8', '1.1.1.1', '223.5.5.5'])
	assert.equal(core.public4(ip), true, ip);

for (const ip of [
	'0.0.0.0', '10.0.0.1', '100.64.0.1', '100.127.255.254', '127.0.0.1',
	'169.254.1.1', '172.16.0.1', '192.168.1.1', '192.0.2.1', '198.18.0.1',
	'198.51.100.1', '203.0.113.1', '224.0.0.1', '255.255.255.255',
	'300.1.1.1', '::1', 'bad'
])
	assert.equal(core.public4(ip), false, ip);

const wan = { up: true, ip: '8.8.8.8', device: 'pppoe-wan' };
const nat = { time: 100, wan_ip: '8.8.8.8', device: 'pppoe-wan', public_ip: '8.8.8.8' };
assert.equal(core.ipStatus(wan, nat, 110).kind, 'ok');
assert.equal(core.ipStatus(wan, { ...nat, public_ip: '1.1.1.1' }, 110).kind, 'warn');
assert.equal(core.ipStatus(wan, nat, 90000).kind, 'muted');
assert.equal(core.ipStatus(wan, { ...nat, device: 'eth0' }, 110).kind, 'muted');
assert.equal(core.ipStatus(wan, null, 110).kind, 'muted');
assert.equal(
	core.ipStatus({ ...wan, ip: '192.168.1.1' }, { ...nat, wan_ip: '192.168.1.1', public_ip: '192.168.1.1' }, 110).kind,
	'muted'
);
assert.equal(core.ipStatus({ role: 'lan', up: false }, null, 110).text, 'LAN IPv4 disconnected');

// Uplink role labels: default WAN, LAN bypass router (LAN uplink), LAN without gateway
assert.deepEqual(
	((u) => ({ role: u.role, bypass: u.bypass, status: u.status, rxNote: u.rxNote, ipLabel: u.ipLabel }))(core.uplink(wan)),
	{ role: 'wan', bypass: false, status: 'Connected', rxNote: 'WAN receive rate', ipLabel: 'WAN IPv4' }
);
assert.equal(core.uplink({ up: false }).status, 'WAN disconnected');
const bypass = core.uplink({ role: 'lan', bypass: true, up: true, ip: '192.168.1.2' });
assert.equal(bypass.status, 'LAN uplink online');
assert.equal(bypass.rxNote, 'LAN receive rate');
assert.equal(bypass.txNote, 'LAN transmit rate');
assert.equal(bypass.ipLabel, 'LAN IPv4');
assert.equal(bypass.proto, 'LAN uplink');
assert.equal(bypass.natTitle, 'Upstream NAT');
assert.equal(bypass.natNote, 'Uplink');
assert.equal(core.uplink({ role: 'lan', up: true }).status, 'LAN connected');
assert.equal(core.uplink({ role: 'lan', up: false }).status, 'LAN disconnected');

// Cellular/CPE uplink is labelled "CPE" instead of wired "WAN" (PR #115)
const cpe = core.uplink({ role: 'wan', cellular: true, up: true, ip: '10.135.15.155' });
assert.equal(cpe.name, 'CPE');
assert.equal(cpe.status, 'Connected');
assert.equal(cpe.rxNote, 'CPE receive rate');
assert.equal(cpe.txNote, 'CPE transmit rate');
assert.equal(cpe.ipLabel, 'CPE IPv4');
assert.equal(cpe.natNote, 'CPE');
assert.equal(core.uplink({ role: 'wan', cellular: true, up: false }).status, 'CPE disconnected');
assert.equal(core.ipStatus({ role: 'wan', cellular: true, up: false }, null, 110).text, 'CPE IPv4 disconnected');
assert.equal(core.uplink({ role: 'lan', cellular: true, bypass: true, up: true }).name, 'LAN');

// Shared physical WAN rate_device override (PR #103)
const shared = {
	wan: { ...wan, rate_device: 'eth1' },
	wans: [
		{ name: 'wan', up: true, device: 'pppoe-wan' },
		{ name: 'wan2', up: true, device: 'pppoe-wan2' }
	]
};
const notes = core.uplink(shared.wans[1], shared.wan.rate_device);
assert.equal(notes.rxNote, 'eth1 receive rate');
assert.equal(notes.txNote, 'eth1 transmit rate');
const auto = { ...shared, wan };
const partial = [shared.wans[0], { ...shared.wans[1], up: false }];
assert.notEqual(core.wanRateKey(shared), core.wanRateKey(auto));
assert.notEqual(core.wanRateKey(shared), core.wanRateKey({ wan: { rate_device: 'eth2' } }));
assert.equal(core.wanRateKey(shared), core.wanRateKey({ ...shared, wans: partial }));
assert.notEqual(core.wanRateKey(auto), core.wanRateKey({ ...auto, wans: partial }));

assert.equal(core.delta(10, 20, 3), null);
assert.equal(core.delta(20, 10, 0), null);
assert.equal(core.delta(40, 10, 3), 10);
assert.equal(core.delta(400, 100, 60), null);
assert.equal(core.delta(400, 100, 60, 120), 5);

const previousUplink = { uptime: 10, counters: { source: 'pppoe-wan', rx: 500, tx: 400 } };
const uplinkSample = {
	time: 100, uptime: 13, counters: { source: 'eth0.2', rx: 2000, tx: 1000 },
	latest_rate: { time: 99, rx: 42, tx: 10 }, collector: { running: true, updated: 99, interval: 3 }
};
assert.deepEqual(core.uplinkRate(uplinkSample, previousUplink), uplinkSample.latest_rate);
assert.equal(core.currentRate({ ...uplinkSample, time: 99 }, uplinkSample.latest_rate), true);
assert.equal(core.currentRate({ ...uplinkSample, time: 98 }, uplinkSample.latest_rate), false);
assert.deepEqual(core.uplinkRate({ ...uplinkSample, time: 107 }, previousUplink), { time: 107, rx: null, tx: null });
assert.deepEqual(core.uplinkRate({ ...uplinkSample, collector: { running: false } }, previousUplink), { time: 100, rx: null, tx: null });
assert.deepEqual(core.uplinkRate({ ...uplinkSample, time: 107 }, { ...previousUplink, counters: { ...previousUplink.counters, source: 'eth0.2' } }),
	{ time: 107, rx: 500, tx: 200 });

// Aggregate bytes on a station need no IP. A second browser repaint must
// not be counted as a new sample or grow the chart beyond its window.
const ap = { device: 'ap-mld0', ssid: 'test', connected_time: 300, sample_ms: 5000,
	tx_bytes: 5000000000, rx_bytes: 7000000000, links: [{ id: 1 }, { id: 2 }] };
const sample = (w, prev) => core.stationRates({ clients: [
	{ mac: 'sta', wireless: w }, { mac: 'cable' }
] }, prev);
const initial = sample(ap);
assert.deepEqual(Object.keys(initial), ['sta']);
assert.equal(initial.sta.rx, null);
assert.equal(initial.sta.tx, null);
const second = { ...ap, connected_time: 302, sample_ms: 7500, tx_bytes: 5250000000, rx_bytes: 7000000025 };
const measured = sample(second, initial);
assert.equal(core.rate(measured.sta.rx), '800.0 Mbps');
assert.equal(measured.sta.tx, 10);
assert.deepEqual(measured.sta.h, [[100000000, 10]]);
assert.deepEqual(initial.sta.h, []);
const batched = sample({ ...ap, counter_ms: 4850 });
const timed = sample({ ...second, counter_ms: 6850 }, batched);
assert.equal(core.rate(timed.sta.rx), '1.00 Gbps');
assert.equal(timed.sta.tx, 12.5);
assert.equal(sample({ ...second, counter_ms: 6850 }, initial).sta.tx, 10);
assert.equal(sample({ ...second, counter_ms: null }, batched).sta.tx, 10);
for (const tick of [4850, 4750, 40000])
	assert.equal(sample({ ...second, counter_ms: tick }, batched).sta.tx, null);
for (const event of [{ device: 'other' }, { ssid: 'roam' }, { tx_bytes: 2 }, { rx_bytes: 5 },
	{ sample_ms: 0 }, { sample_ms: 5000 }, { sample_ms: 45000 }, { connected_time: 1 }]) {
	const next = sample({ ...second, ...event }, initial);
	assert.equal(next.sta.rx, null);
	assert.equal(next.sta.tx, null);
	assert.deepEqual(next.sta.h, []);
}
for (const invalid of [null, {}, { ...ap, rx_bytes: -1 }, { ...ap, tx_bytes: '12' }])
	assert.deepEqual(Object.keys(sample(invalid, initial)), []);
let idle = measured;
for (let n = 1; n < 42; n++)
	idle = sample({ ...second, sample_ms: second.sample_ms + n * 3000, connected_time: second.connected_time + n * 3 }, idle);
assert.equal(idle.sta.h.length, 30);
assert.equal(idle.sta.rx, 0);
assert.equal(idle.sta.tx, 0);

assert.equal(core.cpu([200, 0, 0, 100, 0], [100, 0, 0, 100, 0]), 100);
assert.equal(core.cpu([100, 0, 0, 200, 0], [100, 0, 0, 100, 0]), 0);
assert.equal(core.cpu([1, 0, 0, 1, 0], [2, 0, 0, 2, 0]), null);

// History merging: dedupe by timestamp, sort ascending, trim older than maxAge
const merged = core.mergeHistory(
	[{ time: 50, rx: 1, tx: 2 }, { time: 900, rx: 10, tx: 20 }],
	[[900, 15, 25], [903, 30, 40], [897, 5, 6]],
	1000,
	900
);
assert.deepEqual(merged, [
	{ time: 897, rx: 5, tx: 6 },
	{ time: 900, rx: 15, tx: 25 },
	{ time: 903, rx: 30, tx: 40 }
]);

assert.deepEqual(core.rateParts(null), { num: '—', unit: '' });
assert.deepEqual(core.rateParts(12500000), { num: '100.0', unit: 'Mbps' });
assert.deepEqual(core.rateParts(25000), { num: '200', unit: 'Kbps' });


// Multi-WAN summarization & selection
const singleSummary = core.summarizeWans(null, { name: 'wan', up: true, ip: '1.2.3.4' });
assert.equal(singleSummary.total, 1);
assert.equal(singleSummary.online, 1);
assert.equal(singleSummary.state, 'ok');
assert.equal(singleSummary.primary.name, 'wan');

const dualAllUp = core.summarizeWans([
	{ name: 'wan1', label: 'WAN1', up: true },
	{ name: 'wan2', label: 'WAN2', up: true }
]);
assert.equal(dualAllUp.total, 2);
assert.equal(dualAllUp.online, 2);
assert.equal(dualAllUp.state, 'ok');
assert.deepEqual(dualAllUp.offlineNames, []);

const dualPartial = core.summarizeWans([
	{ name: 'wan1', label: 'WAN1', up: false },
	{ name: 'wan2', label: 'WAN2', up: true }
]);
assert.equal(dualPartial.total, 2);
assert.equal(dualPartial.online, 1);
assert.equal(dualPartial.state, 'partial');
assert.deepEqual(dualPartial.offlineNames, ['WAN1']);
assert.equal(dualPartial.primary.name, 'wan2');

const dualDown = core.summarizeWans([
	{ name: 'wan1', label: 'WAN1', up: false },
	{ name: 'wan2', label: 'WAN2', up: false }
]);
assert.equal(dualDown.state, 'down');
assert.equal(dualDown.online, 0);

// Auto follows the routed uplink across WISP failover and preference changes.
// A user may still inspect a disconnected backup until it leaves the list.
const wired = { name: 'wan', up: true, proto: 'dhcp' };
const radio = { name: 'wwan', up: true, proto: 'static' };
let summary = core.summarizeWans([wired, radio]);
assert.equal(summary.active, wired);
assert.equal(summary.selectedName, null);
summary = core.summarizeWans([{ ...wired, up: false }, radio], null, summary.selectedName);
assert.equal(summary.active, radio);
assert.equal(core.uplink(summary.active).ipLabel, 'WWAN IPv4');
assert.equal(core.uplink(summary.active).natNote, 'Uplink');
summary = core.summarizeWans([radio, wired], null, summary.selectedName);
assert.equal(summary.active, radio);
summary = core.summarizeWans([wired, radio], null, summary.selectedName);
assert.equal(summary.active, wired);
assert.equal(core.summarizeWans(dualPartial.list, null, 'wan1').active.name, 'wan1');
assert.equal(core.summarizeWans(dualPartial.list, null, 'missing').active.name, 'wan2');
assert.equal(core.summarizeWans([wired], null, 'wwan').selectedName, null);
assert.equal(core.summarizeWans(null, radio).active, radio);

const mlo = {
	device: 'ap0', ssid: 'Home', band: '5 GHz + 6 GHz', bands: ['5 GHz', '6 GHz'],
	links: [{ id: 0, band: '5 GHz' }, { id: 2, band: '6 GHz' }]
};
const selected = { ssid: 'Home', device: 'ap0', id: 0, band: '5 GHz' };
assert.equal(core.wifiMatches(mlo, selected), true);
assert.equal(core.wifiMatches(mlo, { ...selected, id: 2 }), false);
assert.equal(core.wifiMatches(mlo, { ...selected, id: 2, band: '6 GHz' }), true);
assert.equal(core.wifiMatches(mlo, { ...selected, device: 'ap1' }), false);
assert.equal(core.wifiMatches(mlo, { ...selected, ssid: 'Renamed' }), false);
assert.equal(core.wifiMatches(mlo, { device: 'ap0', ssid: 'Home' }), true);
assert.equal(core.wifiMatches(null, selected), false);
assert.equal(core.wifiMatches(mlo, null), false);
assert.equal(core.stationBand(mlo), 'MLO · 5 + 6 GHz');
assert.equal(core.stationBand({}), '');
const legacy = { ssid: 'Home', band: '2.4 GHz', channel: 11 };
assert.equal(core.wifiMatches(legacy, { ssid: 'Home', band: '2.4 GHz' }), true);
assert.equal(core.wifiMatches(legacy, selected), false);
assert.equal(core.wirelessLinks(legacy)[0].channel, 11);
assert.deepEqual(core.wirelessLinks({}), []);
assert.deepEqual(core.wirelessLinks({ links: [], band: '6 GHz' }), []);
assert.equal(core.summarizeWans([]).active, null);

console.log('Passed public-address, freshness, WAN isolation, uplink role labels, counter reset, CPU, rateParts, multi-WAN and history merge checks');
