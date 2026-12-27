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

export function wired_samples(exclusive, read) {
	let samples = {};
	for (let mac, device in exclusive) {
		let base = '/sys/class/net/' + device + '/';
		if (read(base + 'carrier') != 1)
			continue;
		let rx = read(base + 'statistics/tx_bytes');
		let tx = read(base + 'statistics/rx_bytes');
		if (type(rx) == 'int' && type(tx) == 'int' && rx >= 0 && tx >= 0)
			samples[mac] = { device, rx, tx };
	}
	return samples;
};

// Hardware, conntrack and nlbwmon can report the same transfer several
// samples apart. Book only net progress of the largest cumulative counter
// per direction, retaining comparisons across midnight but not long gaps.
const IDLE = 120;
export function reconcile_clients(ledger, mono, elapsed, ct, previous, current) {
	let deltas = {};
	for (let mac, pair in ledger)
		if ((!pair[0] || mono - pair[0].active > IDLE) && (!pair[1] || mono - pair[1].active > IDLE))
			delete ledger[mac];

	for (let mac in keys({ ...ct, ...current.wired, ...(current.nlbw ?? {}) })) {
		if (current.stations[mac] || previous.stations[mac]) {
			delete ledger[mac];
			continue;
		}
		let port = current.wired[mac], last = previous.wired[mac];
		let hw = port && last && port.device == last.device &&
			port.rx >= last.rx && port.tx >= last.tx &&
			port.rx - last.rx <= elapsed * 2147483648 &&
			port.tx - last.tx <= elapsed * 2147483648;
		let cur = current.nlbw?.[mac], prev = previous.nlbw?.[mac];
		let added = [0, 0];
		for (let i, key in ['rx', 'tx']) {
			let hd = hw ? port[key] - last[key] : 0;
			let cd = ct[mac]?.[i] ?? 0;
			let nd = cur && prev && cur[key] >= prev[key] ? cur[key] - prev[key] : 0;
			let s = ledger[mac]?.[i];
			if (!s || mono - s.active > IDLE) {
				if (!hd && !cd && !nd)
					continue;
				ledger[mac] ??= [null, null];
				s = ledger[mac][i] = { hw: 0, ct: 0, nlbw: 0, booked: 0 };
			}
			s.ct += cd;
			s.hw += hd;
			s.nlbw += nd;
			let target = s.hw > s.ct ? s.hw : s.ct;
			if (s.nlbw > target) target = s.nlbw;
			added[i] = target - s.booked;
			// A stalled leader must not suppress slower sources forever.
			if (added[i] > 0) s.active = mono;
			s.booked = target;
			// Only rebase the new or reset source. A late CT dump can
			// still cover previously booked bytes from a vanished port.
			if (port && !hw) s.hw = target;
			if (cur && (!prev || cur[key] < prev[key])) s.nlbw = target;
		}
		if (added[0] || added[1])
			deltas[mac] = added;
	}
	return deltas;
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

// Some PPE/NSS reports include simultaneous 32-bit wraps in the packet
// and byte columns. Never infer a wrap just from a large byte count.
const WRAP = 4294967296;
function clean_bytes(bytes, packets) {
	let b = +bytes, p = +packets;
	if (type(b) != 'int' || b <= 0)
		return 0;
	// Even an empty IPv4 packet has a 20-byte header.
	if (p >= WRAP && b >= WRAP && b / p < 20) {
		let excess = int(p / WRAP) * WRAP;
		return excess <= b ? b - excess : b % WRAP;
	}
	return b;
}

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
		total.rx += clean_bytes(row[cols.rx_bytes], row[cols.rx_pkts]);
		total.tx += clean_bytes(row[cols.tx_bytes], row[cols.tx_pkts]);
	}
	return totals;
};
