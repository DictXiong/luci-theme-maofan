// SPDX-License-Identifier: Apache-2.0
'use strict';

import { station_sample, wired_samples, reconcile_clients, account_clients, nlbw_totals } from '../packages/maofan-data/root/usr/share/maofan/client-traffic.uc';

function check(pair, rx, tx, label) {
	assert(pair && pair[0] == rx && pair[1] == tx, label);
}

let entry = { device: 'ap0', info: { ssid: 'Home' } };
function sample(tx, rx, age) {
	return station_sample(entry, { tx_bytes: tx, rx_bytes: rx, connected_time: age });
}

assert(!sample(null, 500, 1) && !sample(500, -1, 1), 'missing or invalid counters fall back to connection accounting');
let first = sample(5000000000, 4000, 100);
let second = sample(5000003000, 4700, 112);
let day = {};
let wired = { tablet: [5, 3], computer: [3, 5] };
account_clients(day, {}, { tablet: first }, 12, wired);
assert(!day.tablet, 'first association sample establishes the baseline');
check(day.computer, 3, 5, 'the wired peer keeps its own counters');
account_clients(day, { tablet: first }, { tablet: second }, 12, wired);
check(day.tablet, 3000, 700, 'station counters replace rather than supplement the flow');
check(day.computer, 6, 10, 'traffic in both directions accumulates');
account_clients(day, { tablet: second }, { tablet: { ...second, connected: 124 } }, 12, wired);
check(day.tablet, 3000, 700, 'a batched counter with zero delta does not fall back');

let tomorrow = {};
let third = sample(5000003020, 4750, 124);
account_clients(tomorrow, { tablet: second }, { tablet: third }, 12, {});
check(tomorrow.tablet, 20, 50, 'the next day gets only new bytes, even without conntrack');
check(day.tablet, 3000, 700, 'previous day unchanged');
for (let reset in [
	{ ...third, device: 'ap1' }, { ...third, ssid: 'Guest' },
	{ ...third, connected: 1 }, { ...third, tx: 1 }, { ...third, rx: 1 }
]) {
	let result = {};
	account_clients(result, { tablet: second }, { tablet: reset }, 12, wired);
	assert(!result.tablet, 'roam, reconnect or counter reset needs a new baseline');
}
account_clients(tomorrow, { tablet: third }, {}, 12, wired);
check(tomorrow.tablet, 20, 50, 'do not replay overlapping flow bytes on disconnect');
account_clients(tomorrow, {}, {}, 12, wired);
check(tomorrow.tablet, 25, 53, 'resume connection accounting after disconnect');
let wifi = {};
account_clients(wifi, { a: first, b: second }, { a: second, b: third }, 12, { a: [8, 9], b: [9, 8] });
check(wifi.a, 3000, 700, 'first wireless peer uses only station counters');
check(wifi.b, 20, 50, 'second wireless peer uses only station counters');
let billing = nlbw_totals({
	columns: ['tx_bytes', 'mac', 'rx_bytes'],
	data: [[7, 'AA:BB:CC:DD:EE:FF', 50], [3, 'aa:bb:cc:dd:ee:ff', 40], [8, '00:00:00:00:00:00', 9]]
});
assert(length(billing) == 1 && billing['aa:bb:cc:dd:ee:ff'].rx == 90 &&
	billing['aa:bb:cc:dd:ee:ff'].tx == 10, 'external billing period keeps its own counters');
assert(nlbw_totals(null) == null, 'absent external ledger');

const wrap = 4294967296;
let usage = nlbw_totals({
	columns: ['mac', 'rx_bytes', 'rx_pkts', 'tx_bytes', 'tx_pkts'],
	data: [
		['a', wrap + 2000, wrap + 2, 2 * wrap + 80, 2 * wrap + 1],
		['b', wrap + 10, 3000000, wrap * 30, wrap],
		['c', wrap + 20, null, -100, 0],
		['d', wrap - 1, wrap, wrap, wrap - 1]
	]
});
assert(usage.a.rx == 2000 && usage.a.tx == 80, 'paired PPE byte and packet wraps');
assert(usage.b.rx == wrap + 10 && usage.b.tx == wrap * 30, 'large valid totals and small packets');
assert(usage.c.rx == wrap + 20 && usage.c.tx == 0, 'missing packet count and negative bytes');
assert(usage.d.rx == wrap - 1 && usage.d.tx == wrap, 'do not guess one-sided wraps');

let files = { '/sys/class/net/lan1/carrier': 1, '/sys/class/net/lan1/statistics/rx_bytes': 90,
	'/sys/class/net/lan1/statistics/tx_bytes': 40 };
let samples = wired_samples({ a: 'lan1', b: 'lan2' }, path => files[path]);
assert(length(samples) == 1 && samples.a.rx == 40 && samples.a.tx == 90, 'port TX is download');
files['/sys/class/net/lan1/carrier'] = 0;
assert(!wired_samples({ a: 'lan1' }, path => files[path]).a, 'unplugged port');

let state = {}, older = { stations: {}, wired: {} };
function step(t, port, ct, nl, sta) {
	let current = {
		stations: sta ? { a: sta } : {},
		wired: port ? { a: { device: port[2] ?? 'lan1', rx: port[0], tx: port[1] } } : {},
		nlbw: nl ? { a: { rx: nl[0], tx: nl[1] } } : null
	};
	let delta = reconcile_clients(state, t, 12, ct ? { a: ct } : {}, older, current);
	older = current;
	return delta.a ?? [0, 0];
}
check(step(0, [5000000000, 5000], null, [1500, 900]), 0, 0, 'establish baselines');
check(step(12, [5000000100, 5020], [30, 70], [1500, 900]), 100, 70, 'different leaders per direction');
check(step(24, [5000000100, 5070], [70, 0], [1600, 970]), 0, 0, 'three overlapping reports exactly once');
check(step(36, [5000000100, 5070], [90, 60], [1600, 970]), 90, 60, 'stationary hardware does not mask CT');
check(step(48, [5000000210, 5140], [20, 10], [1690, 1030]), 20, 10, 'late hardware overlaps current CT');
check(step(60, [5000000210, 5140], null, [1750, 1060]), 40, 20, 'nlbwmon fills remaining gap');
check(step(72, [5000000250, 5160], [40, 20], [1750, 1060]), 0, 0, 'CT and port catch up');
check(step(84, [6000000000, 9999, 'lan2'], [25, 5], [100, 10]), 25, 5, 'new port and billing baseline');
check(step(96, [6000000040, 9999, 'lan2'], null, [100, 10]), 40, 0, 'new port increments');
check(step(108, [10, 10, 'lan2'], [52, 20]), 12, 20, 'hardware reset and delayed CT');
check(step(120, null, [12, 3]), 12, 3, 'source removed');
check(step(132, [1000, 1000], null, [7000, 6000]), 0, 0, 'reappearing source establishes fresh baseline');
check(step(144, [1025, 1005]), 25, 5, 'port works without CT or nlbwmon');
check(step(156, [1025, 1005], [25, 5]), 0, 0, 'late conntrack');
check(step(168, [1025, 1005], [200, 0]), 200, 0, 'download remains active');
check(step(277, [1025, 1008], [0, 9]), 0, 9, 'independent upload idle boundary');
check(step(288, [1225, 1014]), 0, 0, 'download catch-up at idle boundary');
check(step(304, null, [30, 20], null, first), 0, 0, 'station replaces wired fallback');
check(step(316, null, [20, 40]), 0, 0, 're-baseline when leaving Wi-Fi');
check(step(328, null, [20, 40]), 20, 40, 'fresh CT after station');
step(460);
assert(!length(state), 'expired per-client comparison state is pruned');
step(472, [100, 100]);
check(step(484, [1100, 100]), 1000, 0, 'port counters alone');
check(step(496, null, [1000, 0]), 0, 0, 'late CT on loss of exclusivity cannot replay traffic');
step(617);
assert(!length(state), 'one-way traffic expires too');
step(630, [0, 0]);
check(step(642, [9000, 0]), 9000, 0, 'initial hardware lead');
check(step(702, [9000, 0], [15, 0]), 0, 0, 'do not double-count a slow catch-up');
check(step(763, [9000, 0], [15, 0]), 15, 0, 'stalled leader stops masking CT after prolonged inactivity');
print('client traffic tests passed\n');
