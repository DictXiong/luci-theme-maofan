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

function ipStatus(wan, nat, now) {
	var name = wan && wan.role === 'lan' ? 'LAN' : 'WAN';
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

// A bypass router (旁路由) has no WAN link; the LAN interface carries the
// uplink instead. Keep every WAN-labelled string in one place so the
// dashboard can follow the effective uplink role.
function uplink(wan) {
	var w = wan || {};
	var role = w.role === 'lan' ? 'lan' : 'wan';
	var bypass = role === 'lan' && !!w.bypass;
	var name = role === 'lan' ? 'LAN' : 'WAN';
	var up = !!w.up;
	return {
		role: role,
		bypass: bypass,
		up: up,
		name: name,
		status: up
			? (bypass ? _('LAN uplink online', 'maofan') : (role === 'lan' ? _('LAN connected', 'maofan') : _('Connected', 'maofan')))
			: (role === 'lan' ? _('LAN disconnected', 'maofan') : _('WAN disconnected', 'maofan')),
		rxNote: name + (' ' + _('receive rate', 'maofan')),
		txNote: name + (' ' + _('transmit rate', 'maofan')),
		ipLabel: name + ' IPv4',
		proto: bypass ? _('LAN uplink', 'maofan') : (role === 'lan' ? _('LAN access', 'maofan') : null),
		natTitle: bypass ? _('Upstream NAT', 'maofan') : _('NAT type', 'maofan'),
		natNote: bypass ? _('Uplink', 'maofan') : _('WAN port', 'maofan')
	};
}

function delta(now, before, seconds, maxWindow) {
	var limit = maxWindow == null ? 35 : maxWindow;
	if (!Number.isFinite(now) || !Number.isFinite(before) || seconds <= 0 || seconds > limit || now < before)
		return null;
	return (now - before) / seconds;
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

function bytes(v) {
	if (v == null || !Number.isFinite(v))
		return '—';
	if (v >= 1073741824)
		return (v / 1073741824).toFixed(1) + ' GB';
	if (v >= 1048576)
		return (v / 1048576).toFixed(1) + ' MB';
	return (v / 1024).toFixed(0) + ' KB';
}

function summarizeWans(wans, fallbackWan) {
	var list = Array.isArray(wans) && wans.length
		? wans
		: (fallbackWan ? [fallbackWan] : []);
	var online = 0;
	var offlineNames = [];
	var primary = null;
	list.forEach(function(w) {
		if (!w)
			return;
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
		primary: primary
	};
}

function pickActiveWan(wans, selectedName, fallbackWan) {
	var list = Array.isArray(wans) && wans.length
		? wans
		: (fallbackWan ? [fallbackWan] : []);
	if (!list.length)
		return fallbackWan || null;
	if (selectedName) {
		for (var i = 0; i < list.length; i++) {
			if (list[i] && list[i].name === selectedName)
				return list[i];
		}
	}
	for (var j = 0; j < list.length; j++) {
		if (list[j] && list[j].up)
			return list[j];
	}
	return list[0];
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

return baseclass.extend({
	offloadStatus: offloadStatus,
	public4: public4,
	ipStatus: ipStatus,
	uplink: uplink,
	delta: delta,
	cpu: cpu,
	mergeHistory: mergeHistory,
	rateParts: rateParts,
	rate: rate,
	bytes: bytes,
	summarizeWans: summarizeWans,
	pickActiveWan: pickActiveWan
});
