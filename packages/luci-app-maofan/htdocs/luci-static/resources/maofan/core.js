'use strict';
'require baseclass';

function public4(ip) {
	if (typeof ip !== 'string' || !/^\d+\.\d+\.\d+\.\d+$/.test(ip))
		return false;
	var a = ip.split('.').map(Number);
	if (a.some(function(n) { return n > 255; }))
		return false;
	var n = ((a[0] * 16777216) + (a[1] * 65536) + (a[2] * 256) + a[3]) >>> 0;
	var reserved = [
		[0, 8],
		[0x0a000000, 8],
		[0x64400000, 10],
		[0x7f000000, 8],
		[0xa9fe0000, 16],
		[0xac100000, 12],
		[0xc0000000, 24],
		[0xc0000200, 24],
		[0xc0586300, 24],
		[0xc0a80000, 16],
		[0xc6120000, 15],
		[0xc6336400, 24],
		[0xcb007100, 24],
		[0xe0000000, 3]
	];
	return !reserved.some(function(r) {
		return (n >>> (32 - r[1])) === (r[0] >>> (32 - r[1]));
	});
}

function uplinkName(w) {
	if (w && w.role === 'lan') return 'LAN';
	if (w && w.cellular) return 'CPE';
	return w && w.name === 'wwan' ? 'WWAN' : 'WAN';
}

function ipStatus(wan, nat, now) {
	var name = uplinkName(wan);
	if (!wan || !wan.up || !wan.ip)
		return { kind: 'muted', text: name + (' ' + _('IPv4 disconnected', 'maofan')) };
	if (!nat || !nat.public_ip)
		return { kind: 'muted', text: _('Public IPv4 not tested', 'maofan') };
	if (nat.wan_ip !== wan.ip || nat.device !== wan.device || now - nat.time > 86400)
		return { kind: 'muted', text: _('Result expired. Run the test again.', 'maofan') };
	if (wan.ip === nat.public_ip && public4(wan.ip))
		return { kind: 'ok', text: _('Public IPv4 detected', 'maofan') };
	if (wan.ip !== nat.public_ip && public4(nat.public_ip))
		return { kind: 'warn', text: _('Possible upstream NAT', 'maofan') };
	return { kind: 'muted', text: _('Could not verify public IPv4', 'maofan') };
}

// A bridged AP can have its default route on LAN. This only describes
// the link, not the router's operating mode or public Internet reachability.
function uplink(wan, rateDevice) {
	var w = wan || {};
	var role = w.role === 'lan' ? 'lan' : 'wan';
	var bypass = role === 'lan' && !!w.bypass;
	var name = uplinkName(w);
	var rateLabel = rateDevice || name;
	var up = !!w.up;
	return {
		role: role,
		bypass: bypass,
		up: up,
		name: name,
		status: up
			? (bypass ? _('LAN uplink online', 'maofan') : (role === 'lan' ? _('LAN connected', 'maofan') : _('Connected', 'maofan')))
			: (role === 'lan' ? _('LAN disconnected', 'maofan') : (w.cellular ? _('CPE disconnected', 'maofan') : _('WAN disconnected', 'maofan'))),
		rxNote: rateLabel + (' ' + _('receive rate', 'maofan')),
		txNote: rateLabel + (' ' + _('transmit rate', 'maofan')),
		ipLabel: name + ' IPv4',
		proto: bypass ? _('LAN uplink', 'maofan') : (role === 'lan' ? _('LAN access', 'maofan') : null),
		natTitle: bypass ? _('Upstream NAT', 'maofan') : _('NAT type', 'maofan'),
		natNote: name === 'WAN' ? _('WAN port', 'maofan') : (name === 'CPE' ? name : _('Uplink', 'maofan'))
	};
}

function wanRateKey(s) {
	if (!s || (!s.wan && !Array.isArray(s.wans)))
		return null;
	if (s.wan && s.wan.rate_device)
		return 'device:' + s.wan.rate_device;
	if (Array.isArray(s.wans) && s.wans.length > 1)
		return 'wans:' + s.wans.map(function(w) { return w.name + ':' + (w.up ? w.device : ''); }).join(',');
	return s.wan && s.wan.device != null ? ('wan:' + s.wan.device) : null;
}

function delta(now, before, seconds, maxWindow) {
	var limit = maxWindow == null ? 35 : maxWindow;
	if (!Number.isFinite(now) || !Number.isFinite(before) || seconds <= 0 || seconds > limit || now < before)
		return null;
	return (now - before) / seconds;
}

function currentRate(s, point) {
	var collector = s.collector;
	return !!(collector && collector.running && point &&
	    Number.isFinite(point.rx) && Number.isFinite(point.tx) &&
	    Number.isFinite(point.time) && point.time === collector.updated &&
	    point.time <= s.time && s.time - point.time <= 2 * (collector.interval || 3));
}

// The collector reconciles PPPoE and its lower layers. A raw snapshot
// delta is only meaningful when both reads used the same counter tree.
function uplinkRate(s, prev) {
	var point = s.latest_rate;
	if (currentRate(s, point))
		return { time: point.time, rx: point.rx, tx: point.tx };

	var cur = s.counters;
	var old = prev && prev.counters;
	if (!cur || !old || cur.source !== old.source)
		return { time: s.time, rx: null, tx: null };
	var dt = s.uptime - prev.uptime;
	return { time: s.time, rx: delta(cur.rx, old.rx, dt), tx: delta(cur.tx, old.tx, dt) };
}

// Use the existing station samples independently of leases and daily totals.
// AP TX is a download from the client's perspective. Rates are bytes/s.
function stationRates(snapshot, previous) {
	var rates = Object.create(null);
	(snapshot.clients || []).forEach(function(client) {
		var w = client.wireless;
		if (!w || !Number.isSafeInteger(w.tx_bytes) || !Number.isSafeInteger(w.rx_bytes) ||
		    w.rx_bytes < 0 || w.tx_bytes < 0 || !Number.isFinite(w.sample_ms))
			return;

		var prev = previous && previous[client.mac];
		var entry = rates[client.mac] = { sample: w, rx: null, tx: null, h: [] };
		if (!prev) return;
		var p = prev.sample;
		var dt = (w.sample_ms - p.sample_ms) / 1000;
		if (w.device !== p.device || w.ssid !== p.ssid || dt < 0.5 || dt > 35 ||
		    (Number.isFinite(w.connected_time) && Number.isFinite(p.connected_time) &&
		     w.connected_time + 1 < p.connected_time + dt) ||
		    w.tx_bytes < p.tx_bytes || w.rx_bytes < p.rx_bytes)
			return;

		// Keep the dump interval for session checks. For batched hardware
		// counters, divide the byte delta by the interval between batches.
		if (Number.isFinite(w.counter_ms) && Number.isFinite(p.counter_ms)) {
			dt = (w.counter_ms - p.counter_ms) / 1000;
			if (dt <= 0 || dt > 35)
				return;
		}
		entry.rx = delta(w.tx_bytes, p.tx_bytes, dt);
		entry.tx = delta(w.rx_bytes, p.rx_bytes, dt);
		entry.h = prev.h.slice(-29);
		entry.h.push([entry.rx, entry.tx]);
	});
	return rates;
}

function cpu(now, before) {
	if (!now || !before || now.length !== before.length)
		return null;
	var d = now.map(function(v, i) { return v - before[i]; });
	if (d.some(function(v) { return v < 0; }))
		return null;
	var total = d.slice(0, 8).reduce(function(a, b) { return a + b; }, 0);
	return total > 0 ? 100 * (1 - (d[3] + (d[4] || 0)) / total) : null;
}

function normalizeSample(pt) {
	if (Array.isArray(pt) && pt.length >= 3) {
		var t = Number(pt[0]);
		var rx = pt[1] == null ? null : Number(pt[1]);
		var tx = pt[2] == null ? null : Number(pt[2]);
		if (!Number.isFinite(t))
			return null;
		return {
			time: t,
			rx: Number.isFinite(rx) ? rx : null,
			tx: Number.isFinite(tx) ? tx : null
		};
	}
	if (pt && typeof pt === 'object' && Number.isFinite(Number(pt.time))) {
		return {
			time: Number(pt.time),
			rx: pt.rx == null || !Number.isFinite(Number(pt.rx)) ? null : Number(pt.rx),
			tx: pt.tx == null || !Number.isFinite(Number(pt.tx)) ? null : Number(pt.tx)
		};
	}
	return null;
}

function mergeHistory(existing, incoming, now, maxAge) {
	var age = maxAge == null ? 900 : maxAge;
	var cutoff = now - age;
	var byTime = Object.create(null);

	(existing || []).forEach(function(item) {
		var s = normalizeSample(item);
		if (s && s.time >= cutoff && s.time <= now + 10)
			byTime[s.time] = s;
	});

	(incoming || []).forEach(function(item) {
		var s = normalizeSample(item);
		if (s && s.time >= cutoff && s.time <= now + 10)
			byTime[s.time] = s;
	});

	return Object.keys(byTime)
		.map(Number)
		.sort(function(a, b) { return a - b; })
		.map(function(k) { return byTime[k]; });
}

function rateParts(v) {
	if (v == null || !Number.isFinite(v))
		return { num: '—', unit: '' };
	var n = v * 8;
	if (n >= 1e9)
		return { num: (n / 1e9).toFixed(2), unit: 'Gbps' };
	if (n >= 1e6)
		return { num: (n / 1e6).toFixed(1), unit: 'Mbps' };
	if (n >= 1e3)
		return { num: (n / 1e3).toFixed(0), unit: 'Kbps' };
	return { num: n.toFixed(0), unit: 'bps' };
}

function rate(v) {
	var p = rateParts(v);
	return p.unit ? (p.num + ' ' + p.unit) : p.num;
}

// iwinfo reports the AP's perspective. Snapshot rates are already in Mbps,
// unlike the byte counters used for the live traffic column.
function wirelessMetrics(wifi) {
	function link(v) {
		return Number.isFinite(v) && v > 0 ? v.toFixed(1) + ' Mbps' : '—';
	}
	var dbm = wifi && wifi.signal;
	return {
		signal: Number.isFinite(dbm) && dbm >= -127 && dbm < 0 ? dbm : null,
		down: link(wifi && wifi.tx_rate),
		up: link(wifi && wifi.rx_rate)
	};
}

function bytes(v) {
	if (v == null || !Number.isFinite(v))
		return '—';
	if (v >= 1073741824)
		return (v / 1073741824).toFixed(1) + ' GB';
	if (v >= 1048576)
		return (v / 1048576).toFixed(1) + ' MB';
	return (v / 1024).toFixed(0) + ' KB';
}

function summarizeWans(wans, fallbackWan, selectedName) {
	var list = Array.isArray(wans) && wans.length
		? wans
		: (fallbackWan ? [fallbackWan] : []);
	var online = 0;
	var offlineNames = [];
	var primary = null;
	var selected = null;
	list.forEach(function(w) {
		if (!w)
			return;
		if (list.length > 1 && selectedName && w.name === selectedName)
			selected = w;
		if (w.up) {
			online++;
			if (!primary)
				primary = w;
		} else {
			offlineNames.push(w.label || w.name || 'WAN');
		}
	});
	if (!primary && list.length)
		primary = list[0];
	var total = list.length;
	var state = 'down';
	if (online > 0)
		state = (total > 1 && online < total) ? 'partial' : 'ok';
	return {
		list: list,
		total: total,
		online: online,
		offlineNames: offlineNames,
		state: state,
		primary: primary,
		// Only a click can pin a tab. Auto follows the current metric order.
		selectedName: selected ? selected.name : null,
		active: selected || primary
	};
}

// UCI expresses intent. Only a HW_OFFLOAD entry is positive evidence of traffic.
function offloadStatus(off) {
	var labels = {
		hw: _('HW configured', 'maofan'),
		sfe: _('SFE configured', 'maofan'),
		sw: _('SW configured', 'maofan')
	};
	if (off.hw_flows === true)
		return {
			text: _('HW flow seen', 'maofan'),
			tone: 'is-on',
			hint: _('At least one connection is hardware-offloaded. Other flows may use software.', 'maofan')
		};
	return {
		text: labels[off.mode] || _('Not configured', 'maofan'),
		tone: off.enabled ? 'is-info' : 'is-off',
		hint: off.hw_flows == null
			? _('Connection tracking is unavailable', 'maofan')
			: _('No hardware-offloaded flows observed', 'maofan')
	};
}

// Preserve the radio identity even when two AP interfaces share an SSID.
// A link ID of zero is valid. Older snapshots have only a scalar band.
function wirelessLinks(radio) {
	if (Array.isArray(radio.links))
		return radio.links;
	if (radio.band || radio.channel != null || radio.frequency)
		return [{ band: radio.band, channel: radio.channel, frequency: radio.frequency }];
	return [];
}

function wifiMatches(w, filter) {
	if (!w || !filter)
		return false;
	if (filter.device && w.device) {
		if (w.device !== filter.device) return false;
	} else if (!filter.ssid || filter.ssid !== w.ssid) {
		return false;
	}
	if (filter.ssid && w.ssid && w.ssid !== filter.ssid)
		return false;
	if (filter.id == null && !filter.band)
		return true;
	return wirelessLinks(w).some(function(link) {
		return (filter.id == null || link.id === filter.id) && (!filter.band || link.band === filter.band);
	});
}

function clientAccess(client) {
	var access = client.access || '';
	if (access === 'History' || (!access && client.online === false))
		return { icon: 'clock', label: _('History', 'maofan') };
	if (access === 'Wired')
		return { icon: 'wired', label: _('Wired', 'maofan') };
	if (access.indexOf('Wi-Fi') === 0 || (!access && client.wireless))
		return { icon: 'wifi', label: access || 'Wi-Fi' };
	return { icon: 'devices', label: _('Other LAN', 'maofan') };
}

function stationBand(w) {
	return w && Array.isArray(w.bands) && w.bands.length > 1
		? 'MLO · ' + w.bands.map(function(band) { return band.replace(/ GHz$/, ''); }).join(' + ') + ' GHz'
		: (w && w.band || '');
}

return baseclass.extend({
	wirelessLinks: wirelessLinks,
	wifiMatches: wifiMatches,
	stationBand: stationBand,
	clientAccess: clientAccess,
	offloadStatus: offloadStatus,
	public4: public4,
	ipStatus: ipStatus,
	wanRateKey: wanRateKey,
	uplink: uplink,
	delta: delta,
	currentRate: currentRate,
	uplinkRate: uplinkRate,
	stationRates: stationRates,
	cpu: cpu,
	mergeHistory: mergeHistory,
	rateParts: rateParts,
	rate: rate,
	wirelessMetrics: wirelessMetrics,
	bytes: bytes,
	summarizeWans: summarizeWans
});
