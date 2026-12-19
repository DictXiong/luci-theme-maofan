// SPDX-License-Identifier: Apache-2.0
'use strict';

import { station_sample, account_clients, nlbw_totals } from '../packages/maofan-data/root/usr/share/maofan/client-traffic.uc';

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
print('client traffic tests passed\n');
