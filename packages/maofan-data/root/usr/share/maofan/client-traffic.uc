// SPDX-License-Identifier: Apache-2.0
'use strict';

// The AP sends downloads and receives uploads. Keep only the most recent
// association for each MAC, independently of IP discovery and device labels.
export function station_sample(entry, st) {
	if (type(st.tx_bytes) != 'int' || type(st.rx_bytes) != 'int' ||
	    st.tx_bytes < 0 || st.rx_bytes < 0)
		return null;
	return {
		device: entry.device, ssid: entry.info.ssid, connected: st.connected_time,
		rx: st.tx_bytes, tx: st.rx_bytes
	};
};

function add_bytes(bucket, mac, rx, tx) {
	let pair = bucket[mac] ??= [0, 0];
	pair[0] += rx;
	pair[1] += tx;
}

// Flow samples can straddle a roster refresh. Only use their deltas when
// neither end of this accounting interval has station counters.
export function account_clients(bucket, previous, stations, elapsed, fallback) {
	for (let mac, cur in stations) {
		let prev = previous[mac];
		if (!prev || prev.device != cur.device || prev.ssid != cur.ssid ||
		    cur.rx < prev.rx || cur.tx < prev.tx ||
		    (cur.connected != null && prev.connected != null &&
		     cur.connected + 1 < prev.connected + elapsed))
			continue;
		add_bytes(bucket, mac, cur.rx - prev.rx, cur.tx - prev.tx);
	}
	for (let mac, pair in fallback)
		if (!stations[mac] && !previous[mac] && (pair[0] || pair[1]))
			add_bytes(bucket, mac, pair[0], pair[1]);
};

export function nlbw_totals(usage) {
	if (type(usage?.columns) != 'array')
		return null;
	let cols = {};
	for (let i, k in usage.columns)
		cols[k] = +i;
	let totals = {};
	for (let row in usage.data ?? []) {
		let mac = lc(row[cols.mac] ?? '');
		if (!mac || mac == '00:00:00:00:00:00')
			continue;
		let total = totals[mac] ??= { rx: 0, tx: 0 };
		total.rx += +row[cols.rx_bytes] || 0;
		total.tx += +row[cols.tx_bytes] || 0;
	}
	return totals;
};
