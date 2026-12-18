'use strict';
'require baseclass';
'require maofan.core as core';
'require maofan.overlays as overlays';

var VERSION = '1.3.0-13';
var SVG_NS = 'http://www.w3.org/2000/svg';
var DEFAULT_VISIBLE_DEVICES = 6;

var ICONS = {
	down: 'M12 5v14M6 13l6 6 6-6',
	up: 'M12 19V5M6 11l6-6 6 6',
	link: 'M10 13a5 5 0 0 0 7.07 0l2.12-2.12a5 5 0 0 0-7.07-7.07L10.7 5.2M14 11a5 5 0 0 0-7.07 0L4.8 13.12a5 5 0 0 0 7.07 7.07l1.4-1.4',
	nat: 'M12 3a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zM5 16a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zM19 16a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zM10.5 7.5L6.5 16M13.5 7.5l4 8.5',
	refresh: 'M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8M3 3v5h5M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16M16 16h5v5',
	reboot: 'M12 3v7M6.8 6.2a8 8 0 1 0 10.4 0',
	chart: 'M4 19V11M9.5 19V6M15 19v-8M20.5 19V4',
	globe: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3.6 9h16.8M3.6 15h16.8M12 3a13 13 0 0 1 0 18M12 3a13 13 0 0 0 0 18',
	devices: 'M3 5.5A1.5 1.5 0 0 1 4.5 4h15A1.5 1.5 0 0 1 21 5.5v9A1.5 1.5 0 0 1 19.5 16h-15A1.5 1.5 0 0 1 3 14.5v-9zM8 20h8M12 16v4',
	router: 'M4 14h16a2 2 0 0 1 2 2v2a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-2a2 2 0 0 1 2-2zM7 17h.01M11 17h.01M16 14V6M12 14V9M8 14v-3',
	clock: 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM12 8v4l3 2',
	wifi: 'M5 12.5a10 10 0 0 1 14 0M8.2 15.8a5.5 5.5 0 0 1 7.6 0M12 19h.01',
	wired: 'M9 3h6v5H9zM3 16h6v5H3zM15 16h6v5h-6zM12 8v4M6 16v-4h12v4',
	tv: 'M3 6.5A1.5 1.5 0 0 1 4.5 5h15A1.5 1.5 0 0 1 21 6.5v9A1.5 1.5 0 0 1 19.5 17h-15A1.5 1.5 0 0 1 3 15.5v-9zM8 20h8',
	laptop: 'M4 6a1.5 1.5 0 0 1 1.5-1.5h13A1.5 1.5 0 0 1 20 6v9H4V6zM2 18h20',
	phone: 'M7.5 3h9A1.5 1.5 0 0 1 18 4.5v15a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 6 19.5v-15A1.5 1.5 0 0 1 7.5 3zM12 17.5h.01',
	tablet: 'M5.5 3.5h13A1.5 1.5 0 0 1 20 5v14a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 19V5a1.5 1.5 0 0 1 1.5-1.5zM12 17.5h.01',
	nas: 'M4 4h16v6H4zM4 14h16v6H4zM7.5 7h.01M7.5 17h.01',
	speaker: 'M7 3h10a1.5 1.5 0 0 1 1.5 1.5v15A1.5 1.5 0 0 1 17 21H7a1.5 1.5 0 0 1-1.5-1.5v-15A1.5 1.5 0 0 1 7 3zM12 7.5h.01M12 12a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
	thermometer: 'M14 14.8V5a2 2 0 0 0-4 0v9.8a3.5 3.5 0 1 0 4 0z',
	disk: 'M4 6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6zM4 15h16M8 17.5h.01',
	check: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM8.5 12.5l2.3 2.3 4.7-4.8',
	alert: 'M12 3L2.5 19.5h19L12 3zM12 9.5v4.5M12 17h.01',
	info: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 11v5M12 8h.01',
	exclaim: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 8v5M12 16.3h.01',
	sort: 'M7 4v16M7 4l-3 3M7 4l3 3M17 20V4M17 20l-3-3M17 20l3-3',
	chevDown: 'M6 9l6 6 6-6',
	settings: 'M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7zM19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.08a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51h.08a1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.08a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z'
};

function el(tag, cls, text) {
	var n = document.createElement(tag);
	if (cls)
		n.className = cls;
	if (text != null)
		n.textContent = String(text);
	return n;
}

function add(parent, children) {
	children.forEach(function(n) {
		if (n)
			parent.appendChild(n);
	});
	return parent;
}

function setText(node, value) {
	var text = value == null ? '—' : String(value);
	if (node.textContent !== text)
		node.textContent = text;
}

function svgNode(tag, attrs) {
	var n = document.createElementNS(SVG_NS, tag);
	Object.keys(attrs || {}).forEach(function(k) {
		n.setAttribute(k, attrs[k]);
	});
	return n;
}

function icon(name, cls) {
	var svg = svgNode('svg', {
		viewBox: '0 0 24 24',
		'aria-hidden': 'true',
		class: 'mf-ico' + (cls ? ' ' + cls : '')
	});
	var d = ICONS[name] || (overlays.EXTRA_ICONS && overlays.EXTRA_ICONS[name]) || ICONS.info;
	svg.appendChild(svgNode('path', { d: d }));
	return svg;
}

function button(text, fn, cls, iconName) {
	var b = el('button', cls || 'mf-btn');
	b.type = 'button';
	if (iconName)
		b.appendChild(icon(iconName, 'mf-btn-ico'));
	b.appendChild(el('span', '', text));
	b.onclick = fn;
	return b;
}

function cardHeader(iconName, title, iconCls, extra) {
	var left = add(el('div', 'mf-card-title-left'), [
		iconName ? icon(iconName, 'mf-card-ico ' + (iconCls || '')) : null,
		el('h3', '', title)
	]);
	var head = add(el('div', 'mf-card-head'), [left]);
	if (extra)
		head.appendChild(extra);
	return head;
}

function formatUptime(v) {
	if (v == null)
		return '—';
	var d = Math.floor(v / 86400);
	var h = Math.floor((v % 86400) / 3600);
	var m = Math.floor((v % 3600) / 60);
	if (d > 0)
		return d + (' ' + _('d', 'maofan') + ' ') + h + (' ' + _('h', 'maofan'));
	return h + (' ' + _('h', 'maofan') + ' ') + m + (' ' + _('min', 'maofan'));
}

function formatClock(unixSec, withSeconds) {
	var d = new Date(unixSec * 1000);
	var hh = String(d.getHours()).padStart(2, '0');
	var mm = String(d.getMinutes()).padStart(2, '0');
	if (!withSeconds)
		return hh + ':' + mm;
	var ss = String(d.getSeconds()).padStart(2, '0');
	return hh + ':' + mm + ':' + ss;
}

function formatLastSeen(ts, nowSec) {
	if (!ts || !Number.isFinite(ts))
		return _('Recently online', 'maofan');
	var diff = Math.max(0, (nowSec || Math.floor(Date.now() / 1000)) - ts);
	var d = new Date(ts * 1000);
	var hh = String(d.getHours()).padStart(2, '0');
	var mm = String(d.getMinutes()).padStart(2, '0');
	if (diff < 120)
		return _('Just disconnected', 'maofan');
	if (diff < 3600)
		return Math.floor(diff / 60) + (' ' + _('min ago ·', 'maofan') + ' ') + hh + ':' + mm;
	if (diff < 86400)
		return Math.floor(diff / 3600) + (' ' + _('h ago ·', 'maofan') + ' ') + hh + ':' + mm;
	var days = Math.floor(diff / 86400);
	if (days === 1)
		return (_('Yesterday', 'maofan') + ' ') + hh + ':' + mm;
	return days + (' ' + _('days ago ·', 'maofan') + ' ') + (d.getMonth() + 1) + '-' + d.getDate();
}

function guessDeviceIcon(name) {
	var s = String(name || '').toLowerCase();
	if (/tv|appletv|mitv|sony|lg|bravia|roku|firetv|chromecast/.test(s))
		return 'tv';
	if (/ps5|ps4|playstation|xbox|switch|nintendo|steamdeck/.test(s))
		return 'game';
	if (/camera|ipc|ezviz|tapo|imou|hikvision|dahua|cam\b/.test(s))
		return 'camera';
	if (/printer|epson|canon|brother|hp-?laser|hp-?desk|hp-?envy/.test(s))
		return 'printer';
	if (/gree|midea|haier|daikin|aircon|washer|fridge|hisense-?ac/.test(s))
		return 'ac';
	if (/docker|proxmox|pve|qemu|esxi|lxc|k8s|ubuntu|debian|centos|alpine|vm-/.test(s))
		return 'docker';
	if (/ipad|tablet|pad/.test(s))
		return 'tablet';
	if (/iphone|xiaomi|redmi|huawei|honor|oppo|vivo|oneplus|pixel|galaxy|phone|android/.test(s))
		return 'phone';
	if (/nas|synology|qnap|fnos|truenas|unraid|ds\d+/.test(s))
		return 'nas';
	if (/soundbox|homepod|echo|speaker|xiaoai|mi?ai/.test(s))
		return 'speaker';
	if (/router|openwrt|immortalwrt|mesh|ap-|ax\d+|be\d+/.test(s))
		return 'router';
	if (/lumi|aqara|mijia|yeelight|plug|sensor|esp|tuya|iot|smart/.test(s))
		return 'iot';
	if (/desktop|imac|workstation|win-|pc\b/.test(s))
		return 'desktop';
	if (/mac|macbook|laptop|thinkpad|surface|book/.test(s))
		return 'laptop';
	return 'devices';
}

function formatCores(n) {
	if (!n)
		return '';
	var zh = { 1: _('Single core', 'maofan'), 2: _('Dual core', 'maofan'), 4: _('Quad core', 'maofan'), 6: _('Six cores', 'maofan'), 8: _('Eight cores', 'maofan'), 12: _('Twelve cores', 'maofan'), 16: _('Sixteen cores', 'maofan') };
	return zh[n] || (n + (' ' + _('cores', 'maofan')));
}

function formatWanProto(proto) {
	var p = String(proto || '').toLowerCase();
	if (p === 'pppoe')
		return _('PPPoE', 'maofan');
	if (p === 'dhcp')
		return _('DHCP', 'maofan');
	if (p === 'static')
		return _('Static IP', 'maofan');
	if (p === 'dhcpv6')
		return 'DHCPv6';
	return p ? p.toUpperCase() : _('Unknown protocol', 'maofan');
}

function formatHtmode(mode) {
	var s = String(mode || '').trim().toUpperCase();
	if (!s)
		return '';
	var m = s.match(/^(EHT|HE|VHT|HT)(\d+)/);
	if (m) {
		var genMap = { EHT: 'Wi-Fi 7', HE: 'Wi-Fi 6', VHT: 'Wi-Fi 5', HT: 'Wi-Fi 4' };
		return genMap[m[1]] + ' · ' + m[2] + ' MHz';
	}
	return mode;
}

function formatPortSpeed(speed, up) {
	if (!up)
		return _('Disconnected', 'maofan');
	if (speed == null || speed <= 0)
		return _('Connected', 'maofan');
	if (speed >= 10000)
		return (speed / 1000).toFixed(0) + 'G';
	if (speed >= 1000)
		return (speed % 1000 === 0 ? (speed / 1000).toFixed(0) : (speed / 1000).toFixed(1)) + 'G';
	return speed + 'M';
}

function createPortSvg(media) {
	var svg = svgNode('svg', { viewBox: '0 0 28 24', 'aria-hidden': 'true', class: 'mf-port-svg' });
	if (media === 'usb') {
		svg.appendChild(svgNode('line', { x1: 14, y1: 19.5, x2: 14, y2: 5.5, stroke: 'currentColor', 'stroke-width': 1.8, 'stroke-linecap': 'round' }));
		svg.appendChild(svgNode('path', { d: 'M11.5 7.5L14 4.5l2.5 3', fill: 'none', stroke: 'currentColor', 'stroke-width': 1.8, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
		svg.appendChild(svgNode('path', { d: 'M14 15.5l-5-3.2V9.8', fill: 'none', stroke: 'currentColor', 'stroke-width': 1.7, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
		svg.appendChild(svgNode('circle', { cx: 9, cy: 9, r: 1.6, fill: 'currentColor' }));
		svg.appendChild(svgNode('path', { d: 'M14 13.5l5-2.6V9.2', fill: 'none', stroke: 'currentColor', 'stroke-width': 1.7, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
		svg.appendChild(svgNode('rect', { x: 17.5, y: 7.4, width: 3, height: 3, rx: 0.6, fill: 'currentColor' }));
		svg.appendChild(svgNode('circle', { cx: 14, cy: 19.5, r: 2, fill: 'currentColor' }));
	} else if (media === 'sfp') {
		svg.appendChild(svgNode('rect', { x: 2, y: 4, width: 24, height: 16, rx: 2.5, fill: 'none', stroke: 'currentColor', 'stroke-width': 1.8 }));
		svg.appendChild(svgNode('rect', { x: 6, y: 8, width: 6, height: 8, rx: 1, fill: 'currentColor', opacity: '0.85' }));
		svg.appendChild(svgNode('rect', { x: 16, y: 8, width: 6, height: 8, rx: 1, fill: 'currentColor', opacity: '0.85' }));
		svg.appendChild(svgNode('line', { x1: 14, y1: 5, x2: 14, y2: 19, stroke: 'currentColor', 'stroke-width': 1.3, opacity: '0.5' }));
	} else {
		svg.appendChild(svgNode('path', {
			d: 'M4 5.5C4 4.4 4.9 3.5 6 3.5h16c1.1 0 2 .9 2 2v10c0 1.1-.9 2-2 2h-3.5l-1.5 2.5h-6L9.5 17.5H6c-1.1 0-2-.9-2-2v-10z',
			fill: 'none',
			stroke: 'currentColor',
			'stroke-width': 1.8,
			'stroke-linejoin': 'round'
		}));
		[8.5, 11.5, 14.5, 17.5, 19.5].forEach(function(px) {
			svg.appendChild(svgNode('line', { x1: px, y1: 6.5, x2: px, y2: 11, stroke: 'currentColor', 'stroke-width': 1.4, 'stroke-linecap': 'round' }));
		});
	}
	return svg;
}

function createSparkline(values, colorVar) {
	var w = 60, h = 17;
	var svg = svgNode('svg', { viewBox: '0 0 ' + w + ' ' + h, 'aria-hidden': 'true', class: 'mf-spark' });
	var pts = (values || []).filter(function(v) { return v != null && Number.isFinite(v); });
	if (pts.length < 2) {
		svg.appendChild(svgNode('line', {
			x1: 2,
			x2: w - 2,
			y1: h - 3,
			y2: h - 3,
			stroke: 'var(--mf-border)',
			'stroke-width': 1.4,
			'stroke-linecap': 'round'
		}));
		return svg;
	}
	var max = Math.max.apply(null, pts);
	if (max <= 0)
		max = 1;
	var d = '';
	pts.forEach(function(v, idx) {
		var x = 2 + (idx / (pts.length - 1)) * (w - 4);
		var y = (h - 2.5) - (v / max) * (h - 5);
		d += (idx === 0 ? 'M' : 'L') + x.toFixed(1) + ',' + y.toFixed(1);
	});
	svg.appendChild(svgNode('path', {
		d: d,
		fill: 'none',
		stroke: colorVar,
		'stroke-width': 1.6,
		'stroke-linecap': 'round',
		'stroke-linejoin': 'round'
	}));
	return svg;
}

function buildDetailText(client) {
	var parts = ['MAC ' + client.mac, (_('Status', 'maofan') + ' ') + client.state];
	if (client.ipv6 && client.ipv6 !== client.ip)
		parts.push('IPv6 ' + client.ipv6);
	if (client.signal != null)
		parts.push((_('Wi-Fi signal', 'maofan') + ' ') + client.signal + ' dBm');
	parts.push(_('Rates are estimated over 30 seconds and can be affected by offloading.', 'maofan'));
	return parts.join('　·　');
}

function createTrafficChart(container) {
	var state = { mode: 'line', samples: [], seconds: 300, start: 0, end: 0, max: 10, hoverX: null, barSig: null };
	var svg = svgNode('svg', { viewBox: '0 0 720 218', role: 'img', class: 'mf-chart-svg' });
	var tooltip = el('div', 'mf-chart-tip');
	tooltip.style.display = 'none';
	add(container, [svg, tooltip]);

	var width = 720, X0 = 58, X1 = 706, W = X1 - X0, Y0 = 18, Y1 = 178, H = Y1 - Y0;

	// Keep labels legible when the plot shares a small phone screen.
	function fitChart() {
		var next = Math.min(720, Math.max(300, container.clientWidth || 720));
		if (width === next)
			return;
		width = next;
		X1 = width - 14;
		svg.setAttribute('viewBox', '0 0 ' + width + ' 218');
	}

	function setAxisLeft(val) {
		X0 = val;
		W = X1 - X0;
	}

	// Build reusable defs & layers
	var defs = svgNode('defs');
	var gDown = svgNode('linearGradient', { id: 'mf-grad-down', x1: '0', y1: '0', x2: '0', y2: '1' });
	gDown.appendChild(svgNode('stop', { offset: '0%', 'stop-color': 'var(--mf-down)', 'stop-opacity': '0.26' }));
	gDown.appendChild(svgNode('stop', { offset: '100%', 'stop-color': 'var(--mf-down)', 'stop-opacity': '0.01' }));
	var gUp = svgNode('linearGradient', { id: 'mf-grad-up', x1: '0', y1: '0', x2: '0', y2: '1' });
	gUp.appendChild(svgNode('stop', { offset: '0%', 'stop-color': 'var(--mf-up)', 'stop-opacity': '0.16' }));
	gUp.appendChild(svgNode('stop', { offset: '100%', 'stop-color': 'var(--mf-up)', 'stop-opacity': '0.01' }));
	defs.appendChild(gDown);
	defs.appendChild(gUp);

	var gridLayer = svgNode('g');
	var areaLayer = svgNode('g');
	var lineLayer = svgNode('g');
	var axisLayer = svgNode('g');
	var hoverLayer = svgNode('g');

	var hoverLine = svgNode('line', { y1: Y0, y2: Y1, stroke: 'var(--mf-muted)', 'stroke-width': 1, 'stroke-dasharray': '3,3', opacity: '0.65' });
	var dotDown = svgNode('circle', { r: 4, fill: 'var(--mf-down)', stroke: 'var(--mf-card)', 'stroke-width': 2 });
	var dotUp = svgNode('circle', { r: 4, fill: 'var(--mf-up)', stroke: 'var(--mf-card)', 'stroke-width': 2 });
	hoverLayer.style.display = 'none';
	hoverLayer.appendChild(hoverLine);
	hoverLayer.appendChild(dotDown);
	hoverLayer.appendChild(dotUp);

	svg.appendChild(defs);
	svg.appendChild(gridLayer);
	svg.appendChild(areaLayer);
	svg.appendChild(lineLayer);
	svg.appendChild(axisLayer);
	svg.appendChild(hoverLayer);

	function calcY(bytesPerSec) {
		var mbps = Math.min(state.max, Math.max(0, (bytesPerSec || 0) * 8 / 1e6));
		return Y1 - (mbps / state.max) * H;
	}

	function updateHover(clientX) {
		if (state.mode !== 'line')
			return;
		var rect = svg.getBoundingClientRect();
		if (!rect.width)
			return;
		var svgX = ((clientX - rect.left) / rect.width) * width;
		if (svgX < X0 || svgX > X1 || !state.samples.length) {
			hideHover();
			return;
		}
		var targetTime = state.start + ((svgX - X0) / W) * state.seconds;
		var best = null;
		var bestDist = Infinity;
		state.samples.forEach(function(s) {
			if (s.time < state.start || s.rx == null)
				return;
			var dist = Math.abs(s.time - targetTime);
			if (dist < bestDist) {
				bestDist = dist;
				best = s;
			}
		});
		if (!best || bestDist > Math.max(15, state.seconds / 25)) {
			hideHover();
			return;
		}
		var px = X0 + ((best.time - state.start) / state.seconds) * W;
		var yDown = calcY(best.rx);
		var yUp = calcY(best.tx);

		hoverLine.setAttribute('x1', px.toFixed(1));
		hoverLine.setAttribute('x2', px.toFixed(1));
		dotDown.setAttribute('cx', px.toFixed(1));
		dotDown.setAttribute('cy', yDown.toFixed(1));
		dotUp.setAttribute('cx', px.toFixed(1));
		dotUp.setAttribute('cy', yUp.toFixed(1));
		hoverLayer.style.display = '';

		tooltip.replaceChildren(
			el('div', 'mf-tip-time', formatClock(best.time, true)),
			add(el('div', 'mf-tip-row'), [el('i', 'mf-tip-dot down'), el('span', '', _('Download', 'maofan')), el('strong', '', core.rate(best.rx))]),
			add(el('div', 'mf-tip-row'), [el('i', 'mf-tip-dot up'), el('span', '', _('Upload', 'maofan')), el('strong', '', core.rate(best.tx))])
		);
		tooltip.style.display = '';
		var leftPct = (px / width) * 100;
		tooltip.style.left = leftPct > 72 ? '' : (leftPct + '%');
		tooltip.style.right = leftPct > 72 ? ((100 - leftPct) + '%') : '';
		tooltip.classList.toggle('is-right', leftPct > 72);
	}

	function hideHover() {
		state.hoverX = null;
		hoverLayer.style.display = 'none';
		tooltip.style.display = 'none';
	}

	svg.addEventListener('mousemove', function(e) {
		if (state.mode !== 'line')
			return;
		state.hoverX = e.clientX;
		updateHover(e.clientX);
	});
	svg.addEventListener('mouseleave', hideHover);

	function niceByteCeiling(peakBytes) {
		if (peakBytes <= 0)
			return 8 * 1048576;
		// Leave ~12% headroom above peak and pick 4-divisible nice ticks so charts stay full & readable
		var targetMb = (peakBytes * 1.12) / 1048576;
		var steps = [
			4, 8, 12, 20, 40, 80, 120, 200, 400, 600, 800,
			1024, 2048, 4096, 6144, 8192, 10240, 12288, 16384, 20480,
			28672, 32768, 40960, 49152, 61440, 81920, 102400,
			122880, 163840, 204800, 286720, 409600, 614400, 819200, 1024000
		];
		for (var i = 0; i < steps.length; i++) {
			if (targetMb <= steps[i])
				return steps[i] * 1048576;
		}
		return Math.ceil(targetMb / 204800) * 204800 * 1048576;
	}

	function formatAxisBytes(b) {
		if (b <= 0)
			return '0 MB';
		if (b >= 1073741824) {
			var g = b / 1073741824;
			var gs = (g >= 10 || Math.abs(g - Math.round(g)) < 0.05) ? String(Math.round(g)) : g.toFixed(1);
			return gs + ' GB';
		}
		var m = b / 1048576;
		var ms = (m >= 10 || Math.abs(m - Math.round(m)) < 0.05) ? String(Math.round(m)) : m.toFixed(1);
		return ms + ' MB';
	}

	function updateBars(mode, stats) {
		fitChart();
		var rows = [];
		var labels = [];
		var tipTitles = [];
		var curIdx = -1;
		if (mode === 'today') {
			var hourly = (stats && Array.isArray(stats.hourly) && stats.hourly.length === 24) ? stats.hourly : [];
			curIdx = stats && stats.current_hour != null ? stats.current_hour : -1;
			for (var h = 0; h < 24; h++) {
				var pair = hourly[h] || [0, 0];
				var hh = String(h).padStart(2, '0');
				var hhNext = String((h + 1) % 24).padStart(2, '0');
				rows.push([pair[0] || 0, pair[1] || 0]);
				labels.push(h % 3 === 0 || h === 23 ? (hh + ':00') : '');
				tipTitles.push((_('Today', 'maofan') + ' ') + hh + ':00 - ' + hhNext + ':00');
			}
		} else {
			var dates = (stats && Array.isArray(stats.dates)) ? stats.dates : [];
			var daily = (stats && Array.isArray(stats.daily)) ? stats.daily : [];
			curIdx = 6;
			for (var d = 0; d < 7; d++) {
				var dp = daily[d] || [0, 0];
				var ds = dates[d] || '';
				rows.push([dp[0] || 0, dp[1] || 0]);
				labels.push(d === 6 ? _('Today', 'maofan') : (ds.length >= 10 ? ds.slice(5) : ds));
				tipTitles.push(d === 6 && ds ? ((_('Today ·', 'maofan') + ' ') + ds.slice(5)) : (ds || (_('Day %d', 'maofan').format(d + 1))));
			}
		}

		var sig = width + '|' + mode + '|' + curIdx + '|' + JSON.stringify(rows) + '|' + JSON.stringify(labels);
		if (state.mode === mode && state.barSig === sig)
			return;
		state.mode = mode;
		state.barSig = sig;
		hideHover();

		svg.setAttribute('aria-label', mode === 'today' ? _('Hourly download and upload totals today', 'maofan') : _('Daily download and upload totals over the last 7 days', 'maofan'));
		gridLayer.replaceChildren();
		areaLayer.replaceChildren();
		lineLayer.replaceChildren();
		axisLayer.replaceChildren();

		var peak = 0;
		rows.forEach(function(r) {
			if (r[0] > peak) peak = r[0];
			if (r[1] > peak) peak = r[1];
		});
		var maxBytes = niceByteCeiling(peak);
		setAxisLeft(formatAxisBytes(maxBytes).length >= 7 ? 62 : 58);

		for (var i = 0; i < 5; i++) {
			var y = Y0 + (i / 4) * H;
			gridLayer.appendChild(svgNode('line', {
				x1: X0, x2: X1, y1: y.toFixed(1), y2: y.toFixed(1),
				stroke: 'var(--mf-border)', 'stroke-dasharray': i === 4 ? '' : '3,3', 'stroke-width': 1
			}));
			var val = maxBytes * (1 - i / 4);
			var yt = svgNode('text', { x: X0 - 8, y: (y + 4).toFixed(1), 'font-size': 11, 'text-anchor': 'end', fill: 'var(--mf-muted)' });
			yt.textContent = formatAxisBytes(val);
			axisLayer.appendChild(yt);
		}

		var n = rows.length;
		var slotW = W / n;

		function showTipAt(idx, cx, rx, tx) {
			tooltip.replaceChildren(
				el('div', 'mf-tip-time', tipTitles[idx]),
				add(el('div', 'mf-tip-row'), [el('i', 'mf-tip-dot down'), el('span', '', _('Download', 'maofan')), el('strong', '', core.bytes(rx))]),
				add(el('div', 'mf-tip-row'), [el('i', 'mf-tip-dot up'), el('span', '', _('Upload', 'maofan')), el('strong', '', core.bytes(tx))]),
				add(el('div', 'mf-tip-row mf-tip-total'), [el('span', '', _('Total', 'maofan')), el('strong', '', core.bytes(rx + tx))])
			);
			tooltip.style.display = '';
			var leftPct = (cx / width) * 100;
			tooltip.style.left = leftPct > 68 ? '' : (leftPct + '%');
			tooltip.style.right = leftPct > 68 ? ((100 - leftPct) + '%') : '';
			tooltip.classList.toggle('is-right', leftPct > 68);
		}

		// Monotone cubic Hermite spline (Fritsch-Carlson): silky smooth and never overshoots below 0
		function buildSmoothPath(pts) {
			if (!pts.length) return '';
			if (pts.length === 1) return 'M' + pts[0].x.toFixed(1) + ',' + pts[0].y.toFixed(1);
			var m = [];
			var d = [];
			for (var i = 0; i < pts.length - 1; i++) {
				var dx = pts[i + 1].x - pts[i].x || 1;
				d.push((pts[i + 1].y - pts[i].y) / dx);
			}
			m.push(d[0]);
			for (var j = 1; j < pts.length - 1; j++) {
				if (d[j - 1] * d[j] <= 0)
					m.push(0);
				else
					m.push((d[j - 1] + d[j]) / 2);
			}
			m.push(d[d.length - 1]);
			for (var k = 0; k < d.length; k++) {
				if (d[k] === 0) {
					m[k] = 0;
					m[k + 1] = 0;
				} else {
					var a = m[k] / d[k], b = m[k + 1] / d[k];
					var s = a * a + b * b;
					if (s > 9) {
						var t = 3 / Math.sqrt(s);
						m[k] = t * a * d[k];
						m[k + 1] = t * b * d[k];
					}
				}
			}
			var path = 'M' + pts[0].x.toFixed(1) + ',' + pts[0].y.toFixed(1);
			for (var p = 0; p < pts.length - 1; p++) {
				var step = (pts[p + 1].x - pts[p].x) / 3;
				var cp1x = pts[p].x + step;
				var cp1y = Math.max(Y0, Math.min(Y1, pts[p].y + m[p] * step));
				var cp2x = pts[p + 1].x - step;
				var cp2y = Math.max(Y0, Math.min(Y1, pts[p + 1].y - m[p + 1] * step));
				path += 'C' + cp1x.toFixed(1) + ',' + cp1y.toFixed(1) +
					' ' + cp2x.toFixed(1) + ',' + cp2y.toFixed(1) +
					' ' + pts[p + 1].x.toFixed(1) + ',' + pts[p + 1].y.toFixed(1);
			}
			return path;
		}

		var isToday = mode === 'today';
		var lastActive = isToday ? ((curIdx >= 0 && curIdx < n) ? curIdx : (n - 1)) : (n - 1);
		if (isToday) {
			for (var hi = n - 1; hi > lastActive; hi--) {
				if (rows[hi][0] > 0 || rows[hi][1] > 0) {
					lastActive = hi;
					break;
				}
			}
		}
		var rxPts = [], txPts = [];
		for (var idx = 0; idx <= lastActive; idx++) {
			var cx = X0 + slotW * (idx + 0.5);
			var ry = Y1 - (rows[idx][0] / maxBytes) * H;
			var ty = Y1 - (rows[idx][1] / maxBytes) * H;
			rxPts.push({ x: cx, y: Math.max(Y0, Math.min(Y1, ry)) });
			txPts.push({ x: cx, y: Math.max(Y0, Math.min(Y1, ty)) });
		}

		var guideLine = svgNode('line', {
			y1: Y0, y2: Y1, stroke: 'var(--mf-muted)', 'stroke-dasharray': '3,3', 'stroke-width': 1, opacity: '0.6'
		});
		guideLine.style.display = 'none';
		var hoverR = isToday ? 4 : 5.2;
		var dotRx = svgNode('circle', { r: hoverR, fill: 'var(--mf-down)', stroke: 'var(--mf-card)', 'stroke-width': 2 });
		var dotTx = svgNode('circle', { r: hoverR, fill: 'var(--mf-up)', stroke: 'var(--mf-card)', 'stroke-width': 2 });
		dotRx.style.display = 'none';
		dotTx.style.display = 'none';

		[[rxPts, 'url(#mf-grad-down)', 'var(--mf-down)'], [txPts, 'url(#mf-grad-up)', 'var(--mf-up)']].forEach(function(series) {
			var pts = series[0];
			if (!pts.length) return;
			var lineD = buildSmoothPath(pts);
			if (pts.length >= 2) {
				var areaD = lineD + 'L' + pts[pts.length - 1].x.toFixed(1) + ',' + Y1 + 'L' + pts[0].x.toFixed(1) + ',' + Y1 + 'Z';
				areaLayer.appendChild(svgNode('path', { d: areaD, fill: series[1] }));
			}
			lineLayer.appendChild(svgNode('path', {
				d: lineD,
				fill: 'none',
				stroke: series[2],
				'stroke-width': 2.2,
				'stroke-linejoin': 'round',
				'stroke-linecap': 'round'
			}));
			if (!isToday) {
				// 7-day curve: show crisp anchor dots on every day for effortless date alignment
				pts.forEach(function(pt) {
					lineLayer.appendChild(svgNode('circle', {
						cx: pt.x.toFixed(1),
						cy: pt.y.toFixed(1),
						r: 3.6,
						fill: series[2],
						stroke: 'var(--mf-card)',
						'stroke-width': 2
					}));
				});
			} else if (pts.length === 1) {
				lineLayer.appendChild(svgNode('circle', { cx: pts[0].x.toFixed(1), cy: pts[0].y.toFixed(1), r: 3.2, fill: series[2] }));
			}
		});
		lineLayer.appendChild(guideLine);
		lineLayer.appendChild(dotRx);
		lineLayer.appendChild(dotTx);

		rows.forEach(function(pair, i) {
			var cx = X0 + slotW * (i + 0.5);
			if (labels[i] && (slotW >= 18 || i % 6 === 0)) {
				var xl = svgNode('text', {
					x: cx.toFixed(1),
					y: 204,
					'font-size': 11,
					'text-anchor': 'middle',
					fill: i === curIdx ? 'var(--mf-ink)' : 'var(--mf-muted)',
					'font-weight': i === curIdx ? '650' : '400'
				});
				xl.textContent = labels[i];
				axisLayer.appendChild(xl);
			}
			var hit = svgNode('rect', {
				x: (X0 + slotW * i).toFixed(1),
				y: Y0 - 4,
				width: slotW.toFixed(1),
				height: H + 30,
				fill: 'transparent',
				class: 'mf-bar-hover-slot'
			});
			function focusSlot() {
				guideLine.setAttribute('x1', cx.toFixed(1));
				guideLine.setAttribute('x2', cx.toFixed(1));
				guideLine.style.display = '';
				if (i <= lastActive) {
					dotRx.setAttribute('cx', cx.toFixed(1));
					dotRx.setAttribute('cy', rxPts[i].y.toFixed(1));
					dotTx.setAttribute('cx', cx.toFixed(1));
					dotTx.setAttribute('cy', txPts[i].y.toFixed(1));
					dotRx.style.display = '';
					dotTx.style.display = '';
				} else {
					dotRx.style.display = 'none';
					dotTx.style.display = 'none';
				}
				showTipAt(i, cx, pair[0], pair[1]);
			}
			hit.addEventListener('mouseenter', focusSlot);
			hit.addEventListener('click', focusSlot);
			lineLayer.appendChild(hit);
		});

		if (peak <= 0) {
			var emptyNote = svgNode('text', { x: width / 2, y: 102, 'font-size': 12, 'text-anchor': 'middle', fill: 'var(--mf-muted)' });
			emptyNote.textContent = isToday ? _('Collecting hourly totals for today…', 'maofan') : _('Collecting daily totals for the last 7 days…', 'maofan');
			axisLayer.appendChild(emptyNote);
		}

		svg.onmouseleave = function() {
			guideLine.style.display = 'none';
			dotRx.style.display = 'none';
			dotTx.style.display = 'none';
			tooltip.style.display = 'none';
		};
	}

	function update(samples, seconds) {
		fitChart();
		state.mode = 'line';
		state.barSig = null;
		svg.onmouseleave = null;
		state.samples = samples;
		state.seconds = seconds;
		svg.setAttribute('aria-label', (_('Last', 'maofan') + ' ') + (seconds / 60) + (' ' + _('min of traffic', 'maofan')));

		gridLayer.replaceChildren();
		areaLayer.replaceChildren();
		lineLayer.replaceChildren();
		axisLayer.replaceChildren();

		var valid = samples.filter(function(s) { return s.rx != null; });
		if (!valid.length) {
			var emptyText = svgNode('text', { x: width / 2, y: 108, 'font-size': 13, 'text-anchor': 'middle', fill: 'var(--mf-muted)' });
			emptyText.textContent = _('Collecting traffic data…', 'maofan');
			axisLayer.appendChild(emptyText);
			hideHover();
			return;
		}

		var end = samples[samples.length - 1].time;
		var start = end - seconds;
		var inWindow = valid.filter(function(s) { return s.time >= start; });
		var peakBytes = inWindow.length
			? Math.max.apply(null, inWindow.map(function(s) { return Math.max(s.rx || 0, s.tx || 0); }))
			: 0;
		var peakMbps = peakBytes * 8 / 1e6;
		var max = peakMbps <= 0.5 ? 1
			: peakMbps <= 2 ? 2
			: peakMbps <= 5 ? 5
			: peakMbps <= 10 ? 10
			: peakMbps <= 100 ? Math.ceil(peakMbps / 10) * 10
			: peakMbps <= 400 ? Math.ceil(peakMbps / 40) * 40
			: Math.ceil(peakMbps / 100) * 100;

		state.start = start;
		state.end = end;
		state.max = max;
		setAxisLeft(max >= 1000 ? 62 : (max >= 100 ? 65 : 58));

		// Horizontal dashed grid + Y labels
		for (var i = 0; i < 5; i++) {
			var y = Y0 + (i / 4) * H;
			gridLayer.appendChild(svgNode('line', {
				x1: X0,
				x2: X1,
				y1: y.toFixed(1),
				y2: y.toFixed(1),
				stroke: 'var(--mf-border)',
				'stroke-dasharray': i === 4 ? '' : '3,3',
				'stroke-width': 1
			}));
			var labelVal = max * (1 - i / 4);
			var labelText;
			if (labelVal >= 1000) {
				var gbps = labelVal / 1000;
				labelText = (gbps >= 10 ? Math.round(gbps) : gbps.toFixed(1).replace(/\.0$/, '')) + ' Gbps';
			} else {
				labelText = (max <= 2 ? labelVal.toFixed(1) : Math.round(labelVal)) + ' Mbps';
			}
			var t = svgNode('text', { x: X0 - 8, y: (y + 4).toFixed(1), 'font-size': 11, 'text-anchor': 'end', fill: 'var(--mf-muted)' });
			t.textContent = labelText;
			axisLayer.appendChild(t);
		}

		// Split into continuous segments and render area + stroke
		var gapLimit = Math.max(15, seconds / 20);
		['rx', 'tx'].forEach(function(key) {
			var segments = [];
			var seg = [];
			samples.forEach(function(s) {
				if (s.time < start || s[key] == null) {
					if (seg.length) {
						segments.push(seg);
						seg = [];
					}
					return;
				}
				if (seg.length && (s.time - seg[seg.length - 1].time) > gapLimit) {
					segments.push(seg);
					seg = [];
				}
				seg.push(s);
			});
			if (seg.length)
				segments.push(seg);

			segments.forEach(function(pts) {
				var lineD = '';
				var firstX = 0, lastX = 0;
				pts.forEach(function(s, idx) {
					var x = X0 + ((s.time - start) / seconds) * W;
					var y = calcY(s[key]);
					if (idx === 0)
						firstX = x;
					lastX = x;
					lineD += (idx === 0 ? 'M' : 'L') + x.toFixed(1) + ',' + y.toFixed(1);
				});
				if (pts.length >= 2) {
					var areaD = lineD + 'L' + lastX.toFixed(1) + ',' + Y1 + 'L' + firstX.toFixed(1) + ',' + Y1 + 'Z';
					areaLayer.appendChild(svgNode('path', {
						d: areaD,
						fill: key === 'rx' ? 'url(#mf-grad-down)' : 'url(#mf-grad-up)'
					}));
				}
				lineLayer.appendChild(svgNode('path', {
					d: lineD,
					fill: 'none',
					stroke: key === 'rx' ? 'var(--mf-down)' : 'var(--mf-up)',
					'stroke-width': 2.2,
					'stroke-linejoin': 'round',
					'stroke-linecap': 'round'
				}));
			});
		});

		// X-axis clock labels
		var ticks = Math.min(5, Math.max(2, Math.floor(W / 76)));
		for (var k = 0; k <= ticks; k++) {
			var txPos = X0 + (k / ticks) * W;
			var ts = Math.round(start + (k / ticks) * seconds);
			var anchor = k === 0 ? 'start' : (k === ticks ? 'end' : 'middle');
			var xLabel = svgNode('text', {
				x: txPos.toFixed(1),
				y: 204,
				'font-size': 11,
				'text-anchor': anchor,
				fill: 'var(--mf-muted)'
			});
			xLabel.textContent = formatClock(ts, false);
			axisLayer.appendChild(xLabel);
		}

		if (state.hoverX != null)
			updateHover(state.hoverX);
	}

	return { update: update, updateBars: updateBars };
}

function mount(root, api) {
	var deviceBase = null;
	var fallbackDeviceRates = {};
	var last = null;
	var lastWanDevice = null;
	var selectedWanName = null;
	var samples = [];
	var trafficView = '15m'; // '15m' | 'today' | '7d'
	var showAllDevices = false;
	var clientTabMode = 'online'; // 'online' | 'offline'
	var clientSortMode = 'rate'; // 'rate' | 'traffic' | 'name' (#36)
	try {
		var savedSort = localStorage.getItem('maofan.clientSort');
		if (savedSort === 'rate' || savedSort === 'traffic' || savedSort === 'name')
			clientSortMode = savedSort;
	} catch (e) {}
	var wifiFilter = null; // { device, ssid, band, id } or null
	var radioSignature = null;
	var showAuxiliary = false;
	var trafficPeriodMode = 'today'; // 'today' | 'period' (month)
	var stopped = false;
	var busy = false;
	var first = true;
	var needHistory = true;
	var lastTickTime = 0;
	var timer = null;
	var latest = null;
	var errorText = '';
	var ui = null;
	var rowMap = new Map();
	var latestDeviceList = [];
	var allDeviceList = [];
	var selectedMac = null;
	var connModal = null;
	var deviceDrawer = null;
	var settingsModal = null;
	var settingsEpoch = 0;

	var css = document.createElement('link');
	css.rel = 'stylesheet';
	css.href = (typeof L !== 'undefined' ? L.resource('maofan/dashboard.css') : '/resources/maofan/dashboard.css') + '?v=' + VERSION;
	document.head.appendChild(css);
	root.classList.add('mf-dashboard');

	var observer = new MutationObserver(function() {
		if (!root.isConnected && !first)
			cleanup();
	});
	observer.observe(document.body, { childList: true, subtree: true });

	function closeSortMenu() {
		if (ui && ui.sortWrap)
			ui.sortWrap.classList.remove('is-open');
	}

	function onDocClick(ev) {
		if (ui && ui.sortWrap && ui.sortWrap.classList.contains('is-open') && !ui.sortWrap.contains(ev.target))
			closeSortMenu();
	}
	document.addEventListener('click', onDocClick);

	function onKeyDown(ev) {
		if (ev.key === 'Escape') {
			closeSortMenu();
			if (settingsModal && settingsModal.isOpen())
				(settingsModal.handleEscape ? settingsModal.handleEscape() : settingsModal.close());
			else if (connModal && connModal.isOpen())
				(connModal.handleEscape ? connModal.handleEscape() : connModal.close());
			else if (deviceDrawer && deviceDrawer.isOpen())
				deviceDrawer.close();
		}
	}
	document.addEventListener('keydown', onKeyDown);

	function onVisibilityChange() {
		if (stopped || document.hidden)
			return;
		var nowSec = Math.floor(Date.now() / 1000);
		if (lastTickTime && (nowSec - lastTickTime) > 15)
			needHistory = true;
		schedule(100);
	}
	document.addEventListener('visibilitychange', onVisibilityChange);

	function onOpenSettingsEvent(ev) {
		if (ev && typeof ev.preventDefault === 'function')
			ev.preventDefault();
		if (settingsModal)
			settingsModal.open();
	}
	window.addEventListener('maofan-open-settings', onOpenSettingsEvent);

	function cleanup() {
		stopped = true;
		clearTimeout(timer);
		observer.disconnect();
		document.removeEventListener('visibilitychange', onVisibilityChange);
		document.removeEventListener('keydown', onKeyDown);
		document.removeEventListener('click', onDocClick);
		window.removeEventListener('maofan-open-settings', onOpenSettingsEvent);
		if (settingsModal)
			settingsModal.close();
		if (connModal && connModal.destroy)
			connModal.destroy();
		else if (connModal)
			connModal.close();
		if (deviceDrawer)
			deviceDrawer.close();
	}

	function copyText(text) {
		var str = String(text || '');
		if (!str)
			return Promise.resolve(false);
		function fallbackCopy() {
			try {
				var ta = document.createElement('textarea');
				ta.value = str;
				ta.setAttribute('readonly', '');
				ta.style.position = 'fixed';
				ta.style.top = '0';
				ta.style.left = '-9999px';
				ta.style.fontSize = '16px';
				ta.style.opacity = '0';
				document.body.appendChild(ta);
				ta.focus({ preventScroll: true });
				ta.select();
				ta.setSelectionRange(0, str.length);
				var ok = false;
				try {
					ok = document.execCommand('copy');
				} catch (e) {
					ok = false;
				}
				document.body.removeChild(ta);
				return ok;
			} catch (e) {
				return false;
			}
		}
		if (window.isSecureContext && navigator.clipboard && navigator.clipboard.writeText) {
			return navigator.clipboard.writeText(str).then(function() {
				return true;
			}).catch(function() {
				return fallbackCopy();
			});
		}
		return Promise.resolve(fallbackCopy());
	}

	function createSettingsModal() {
		var openState = false;
		var saving = false;
		var importing = false;
		var backdrop = el('div', 'mf-overlay-backdrop mf-modal-backdrop');
		backdrop.style.display = 'none';
		var modal = el('div', 'mf-modal mf-settings-dialog mf-set-modal');
		modal.setAttribute('role', 'dialog');
		modal.setAttribute('aria-modal', 'true');
		modal.setAttribute('aria-label', _('MaoFan theme and dashboard', 'maofan'));

		var closeBtn = el('button', 'mf-icon-btn');
		closeBtn.type = 'button';
		closeBtn.setAttribute('aria-label', _('Close', 'maofan'));
		closeBtn.appendChild(icon('close', 'mf-ico'));
		var head = add(el('div', 'mf-modal-head'), [
			add(el('div', 'mf-modal-title-wrap'), [
				icon('settings', 'mf-ico'),
				el('h3', '', _('MaoFan theme and dashboard', 'maofan'))
			]),
			closeBtn
		]);

		var wanSelect = el('select', 'mf-set-input');
		var wanCustomInput = el('input', 'mf-set-input mf-set-sub-input');
		wanCustomInput.type = 'text';
		wanCustomInput.placeholder = _('e.g. wan1,wan2 or the interface associated with eth0', 'maofan');
		wanCustomInput.style.display = 'none';
		var wanHint = el('p', 'mf-set-hint', _('Detect WAN interfaces automatically, fall back to a LAN uplink or specify the interfaces below.', 'maofan'));

		wanSelect.onchange = function() {
			wanCustomInput.style.display = wanSelect.value === '__custom__' ? '' : 'none';
		};

		var navSelect = el('select', 'mf-set-input');
		[
			['side', _('Sidebar (default, collapsible)', 'maofan')],
			['top', _('Top navigation (full page width on desktop)', 'maofan')]
		].forEach(function(opt) {
			var o = document.createElement('option');
			o.value = opt[0];
			o.textContent = opt[1];
			navSelect.appendChild(o);
		});

		var tempSelect = el('select', 'mf-set-input');
		[
			['grid', _('Two columns (default)', 'maofan')],
			['stack', _('Stacked (aligned with CPU, memory and storage)', 'maofan')]
		].forEach(function(opt) {
			var o = document.createElement('option');
			o.value = opt[0];
			o.textContent = opt[1];
			tempSelect.appendChild(o);
		});

		var brandInput = el('input', 'mf-set-input');
		brandInput.type = 'text';
		brandInput.maxLength = 48;
		brandInput.placeholder = _('Leave empty to use the firmware name', 'maofan');

		var wpSelect = el('select', 'mf-set-input');
		[
			['local', _('Local images (/www/luci-static/maofan/background/)', 'maofan')],
			['gradient', _('Built-in gradient (offline)', 'maofan')]
		].forEach(function(opt) {
			var o = document.createElement('option');
			o.value = opt[0];
			o.textContent = opt[1];
			wpSelect.appendChild(o);
		});

		var exportBtn = el('button', 'mf-set-link-btn', _('Download backup', 'maofan'));
		exportBtn.type = 'button';
		var importBtn = el('button', 'mf-set-link-btn', _('Restore from backup', 'maofan'));
		importBtn.type = 'button';
		var importInput = document.createElement('input');
		importInput.type = 'file';
		importInput.accept = '.json,application/json';
		importInput.style.display = 'none';

		var backupInfoBtn = el('button', 'mf-set-help-btn');
		backupInfoBtn.type = 'button';
		backupInfoBtn.setAttribute('aria-label', _('About backups', 'maofan'));
		backupInfoBtn.setAttribute('aria-expanded', 'false');
		backupInfoBtn.setAttribute('aria-controls', 'mf-set-backup-pop');
		backupInfoBtn.title = _('Backup help', 'maofan');
		backupInfoBtn.appendChild(icon('exclaim', 'mf-set-help-ico'));

		var backupPop = el('div', 'mf-set-help-pop', _('Use this JSON file to restore custom device names, icons, access types, theme and dashboard settings.', 'maofan'));
		backupPop.id = 'mf-set-backup-pop';
		backupPop.setAttribute('role', 'note');
		backupPop.hidden = true;

		function setBackupPop(show) {
			var next = !!show;
			backupPop.hidden = !next;
			backupInfoBtn.setAttribute('aria-expanded', String(next));
			backupInfoBtn.classList.toggle('is-active', next);
		}

		backupInfoBtn.onclick = function(ev) {
			ev.stopPropagation();
			setBackupPop(backupPop.hidden);
		};
		backupPop.onclick = function(ev) {
			ev.stopPropagation();
		};
		modal.addEventListener('click', function() {
			if (!backupPop.hidden)
				setBackupPop(false);
		});

		var backupRow = add(el('div', 'mf-set-backup-row'), [
			add(el('span', 'mf-set-backup-title'), [
				el('span', 'mf-set-label', _('Backup and restore', 'maofan')),
				backupInfoBtn
			]),
			exportBtn,
			el('span', 'mf-set-sep', '·'),
			importBtn,
			importInput,
			backupPop
		]);

		var msgEl = el('div', 'mf-set-msg', '');
		msgEl.style.display = 'none';
		msgEl.setAttribute('role', 'status');

		exportBtn.onclick = async function() {
			if (!api.configExport) {
				setMsg(_('Export is unavailable', 'maofan'), true);
				return;
			}
			exportBtn.disabled = true;
			try {
				var res = await api.configExport();
				if (!res || !res.ok)
					throw Error((res && res.error && _(res.error, 'maofan')) || _('Export failed', 'maofan'));
				var payload = {
					schema: res.schema || 'maofan-backup-v1',
					exported_at: res.exported_at || Math.floor(Date.now() / 1000),
					settings: res.settings || {},
					devices: res.devices || []
				};
				var blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
				var url = URL.createObjectURL(blob);
				var a = document.createElement('a');
				var dt = new Date();
				var stamp = dt.getFullYear() + String(dt.getMonth() + 1).padStart(2, '0') + String(dt.getDate()).padStart(2, '0');
				a.href = url;
				a.download = 'maofan-backup-' + stamp + '.json';
				document.body.appendChild(a);
				a.click();
				document.body.removeChild(a);
				setTimeout(function() { URL.revokeObjectURL(url); }, 1000);
				setMsg((_('Exported settings and', 'maofan') + ' ') + payload.devices.length + (' ' + _('custom device records', 'maofan')), false);
			} catch (e) {
				setMsg((_('Export failed:', 'maofan') + ' ') + (e.message || e), true);
			} finally {
				exportBtn.disabled = false;
			}
		};

		importBtn.onclick = function() {
			if (saving || importing)
				return;
			importInput.value = '';
			importInput.click();
		};
		importInput.onchange = async function() {
			var file = importInput.files && importInput.files[0];
			if (!file || saving || importing)
				return;
			if (file.size > 65536) {
				setMsg(_('File too large (64 KB maximum)', 'maofan'), true);
				return;
			}
			if (!api.configImport) {
				setMsg(_('Import is unavailable', 'maofan'), true);
				return;
			}
			importing = true;
			importBtn.disabled = true;
			var canSave = !saveBtn.disabled;
			saveBtn.disabled = true;
			setMsg('', false);
			try {
				var parsed = JSON.parse(await file.text());
				if (!parsed || (!Array.isArray(parsed.devices) &&
					(!parsed.settings || typeof parsed.settings !== 'object' || Array.isArray(parsed.settings))))
					throw Error(_('Missing devices or settings in the JSON file', 'maofan'));
				var res = await api.configImport(JSON.stringify(parsed));
				if (!res || !res.ok)
					throw Error((res && res.error && _(res.error, 'maofan')) || _('Import failed', 'maofan'));
				settingsEpoch++;
				needHistory = true;
				schedule(120);
				var note = (_('Restored', 'maofan') + ' ') + (res.imported_devices || 0) + (' ' + _('custom device records', 'maofan'));
				if (res.updated_settings) {
					canSave = false;
					var st = res.settings;
					if (!st && api.configExport) {
						try {
							var exported = await api.configExport();
							st = exported && exported.ok && exported.settings;
						} catch (e) {}
					}
					note += (' ' + _('and theme settings', 'maofan'));
					if (st) {
						applySettings(st);
						populateForm(Object.assign({}, latest && latest.settings, st));
						canSave = true;
					} else {
						note += _('. Reopen settings to see the restored values.', 'maofan');
					}
				}
				setMsg(note, false);
			} catch (e) {
				setMsg((_('Import failed:', 'maofan') + ' ') + (e.message || e), true);
			} finally {
				importing = false;
				importBtn.disabled = false;
				saveBtn.disabled = !canSave;
			}
		};

		function makeField(title, nodes) {
			var f = el('div', 'mf-set-field');
			f.appendChild(el('label', 'mf-set-label', title));
			nodes.forEach(function(n) { f.appendChild(n); });
			return f;
		}

		var body = add(el('div', 'mf-settings-body mf-set-body'), [
			makeField(_('Monitored uplink', 'maofan'), [wanSelect, wanCustomInput, wanHint]),
			makeField(_('Navigation', 'maofan'), [navSelect]),
			makeField(_('Temperature layout', 'maofan'), [tempSelect]),
			makeField(_('Brand name', 'maofan'), [brandInput]),
			makeField(_('Login background', 'maofan'), [wpSelect]),
			backupRow,
			msgEl
		]);

		var verMeta = el('span', 'mf-set-ver', 'v' + VERSION);
		var ghSvg = svgNode('svg', { viewBox: '0 0 16 16', 'aria-hidden': 'true', class: 'mf-gh-ico' });
		ghSvg.appendChild(svgNode('path', {
			fill: 'currentColor',
			d: 'M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8z'
		}));
		var ghLink = el('a', 'mf-set-link mf-set-gh');
		ghLink.href = 'https://github.com/DictXiong/luci-theme-maofan';
		ghLink.target = '_blank';
		ghLink.rel = 'noreferrer';
		ghLink.title = _('MaoFan on GitHub', 'maofan');
		ghLink.setAttribute('aria-label', _('GitHub project', 'maofan'));
		ghLink.appendChild(ghSvg);

		var footMeta = add(el('div', 'mf-set-foot-meta'), [
			add(el('span', 'mf-set-ver-group'), [ghLink, verMeta])
		]);

		var cancelBtn = el('button', 'mf-btn mf-btn-sm', _('Cancel', 'maofan'));
		cancelBtn.type = 'button';
		var saveBtn = el('button', 'mf-btn mf-btn-sm mf-primary', _('Save & Apply', 'maofan'));
		saveBtn.type = 'button';
		var foot = add(el('div', 'mf-settings-footer mf-set-foot'), [
			footMeta,
			add(el('div', 'mf-set-foot-actions'), [cancelBtn, saveBtn])
		]);

		add(modal, [head, body, foot]);
		backdrop.appendChild(modal);
		root.appendChild(backdrop);

		function close() {
			setBackupPop(false);
			if (!openState)
				return;
			openState = false;
			backdrop.classList.remove('is-open');
			setTimeout(function() {
				if (!openState)
					backdrop.style.display = 'none';
			}, 180);
		}

		function populateWanOptions(curWan, ifaces) {
			wanSelect.replaceChildren();
			var known = {};
			function addOpt(val, label) {
				if (known[val])
					return;
				known[val] = true;
				var o = document.createElement('option');
				o.value = val;
				o.textContent = label;
				wanSelect.appendChild(o);
			}
			addOpt('auto', _('Automatic (one or more WANs, or LAN uplink)', 'maofan'));
			(ifaces || []).forEach(function(it) {
				if (!it || !it.name)
					return;
				var meta = [];
				if (it.proto) meta.push(formatWanProto(it.proto));
				meta.push(it.up ? _('Online', 'maofan') : _('Disconnected', 'maofan'));
				var suffix = it.name === 'lan' ? (' ' + _('(LAN uplink ·', 'maofan') + ' ') + meta.join(' / ') + ')' : ('（' + meta.join(' / ') + ')');
				addOpt(it.name, it.name + ' ' + suffix);
			});
			addOpt('lan', _('lan (force LAN uplink)', 'maofan'));
			addOpt('__custom__', _('Custom list (e.g. wan1,wan2)…', 'maofan'));

			var val = String(curWan || 'auto').trim() || 'auto';
			if (known[val] && val !== '__custom__') {
				wanSelect.value = val;
				wanCustomInput.value = '';
				wanCustomInput.style.display = 'none';
			} else {
				wanSelect.value = '__custom__';
				wanCustomInput.value = val;
				wanCustomInput.style.display = '';
			}
		}

		function setMsg(text, isErr) {
			if (!text) {
				msgEl.style.display = 'none';
				return;
			}
			msgEl.className = 'mf-set-msg ' + (isErr ? 'is-err' : 'is-ok');
			setText(msgEl, text);
			msgEl.style.display = '';
		}

		function populateForm(st) {
			populateWanOptions(st.wan || 'auto', st.interfaces || []);
			navSelect.value = st.nav_layout === 'top' ? 'top' : 'side';
			tempSelect.value = st.temp_layout === 'stack' ? 'stack' : 'grid';
			brandInput.value = st.brand_title || '';
			var wm = st.wallpaper_mode || 'gradient';
			wpSelect.value = wm === 'local' ? 'local' : 'gradient';
		}

		function applySettings(st) {
			if (latest)
				latest.settings = Object.assign({}, latest.settings || {}, st);
			if (st.nav_layout === 'top') {
				document.documentElement.setAttribute('data-nav', 'top');
				document.querySelectorAll('#topmenu li.mf-branch.mf-open').forEach(function(b) {
					b.classList.remove('mf-open');
				});
			} else {
				document.documentElement.removeAttribute('data-nav');
			}
			if (typeof st.brand_title === 'string') {
				var nextBrand = st.brand_title || (latest && latest.board && latest.board.release && latest.board.release.distribution) || 'OpenWrt';
				document.querySelectorAll('.mf-brand-name').forEach(function(n) {
					setText(n, nextBrand);
				});
			}
			if (latest)
				updateView(latest);
		}

		closeBtn.onclick = close;
		cancelBtn.onclick = close;
		backdrop.onclick = function(ev) {
			if (ev.target === backdrop)
				close();
		};

		saveBtn.onclick = async function() {
			if (saving || importing || saveBtn.disabled || !api.settingsSave)
				return;
			var wanVal = wanSelect.value === '__custom__'
				? String(wanCustomInput.value || '').trim()
				: wanSelect.value;
			if (!wanVal)
				wanVal = 'auto';
			saving = true;
			saveBtn.disabled = true;
			setText(saveBtn, _('Saving…', 'maofan'));
			setMsg('', false);
			try {
				var res = await api.settingsSave({
					wan: wanVal,
					nav_layout: navSelect.value === 'top' ? 'top' : 'side',
					temp_layout: tempSelect.value === 'stack' ? 'stack' : 'grid',
					brand_title: String(brandInput.value || '').trim(),
					wallpaper_mode: wpSelect.value || 'gradient'
				});
				if (!res || res.ok === false)
					throw Error((res && res.error && _(res.error, 'maofan')) || _('Save failed', 'maofan'));
				settingsEpoch++;
				setMsg(_('Settings applied', 'maofan') + (res.restarted ? _('. Collecting uplink statistics…', 'maofan') : ''), false);
				if (res.settings)
					applySettings(res.settings);
				selectedWanName = null;
				needHistory = true;
				samples = [];
				schedule(300);
				setTimeout(close, 700);
			} catch (e) {
				setMsg((_('Save failed:', 'maofan') + ' ') + (e.message || e), true);
			} finally {
				saving = false;
				saveBtn.disabled = false;
				setText(saveBtn, _('Save & Apply', 'maofan'));
			}
		};

		return {
			open: function() {
				populateForm((latest && latest.settings) || {});
				saveBtn.disabled = saving || importing;
				setBackupPop(false);
				setMsg('', false);
				openState = true;
				backdrop.style.display = 'flex';
				requestAnimationFrame(function() {
					backdrop.classList.add('is-open');
				});
			},
			close: close,
			handleEscape: function() {
				if (!backupPop.hidden) {
					setBackupPop(false);
					return;
				}
				close();
			},
			isOpen: function() { return openState; }
		};
	}

	async function triggerNat() {
		try {
			var target = latest && latest.stun;
			if (!target || !window.confirm(_('Test active uplinks using STUN server %s?', 'maofan').format(target.host + ':' + target.port)))
				return;
			await api.nat();
			errorText = '';
			schedule(300);
		} catch (e) {
			errorText = (_('Could not start test:', 'maofan') + ' ') + (e.message || e);
			if (latest)
				updateView(latest);
		}
	}

	function ensureSkeleton() {
		if (ui)
			return ui;

		root.replaceChildren();

		// Top bar: Model + Reboot
		var modelEl = el('strong', 'mf-model', 'OpenWrt');
		var topLeft = add(el('div', 'mf-top-left'), [modelEl]);
		if (api.urls.wisp) {
			var uplinkLink = el('a', 'mf-card-link', _('Wireless uplink ›', 'maofan'));
			uplinkLink.href = api.urls.wisp;
			topLeft.appendChild(uplinkLink);
		}
		var rebootBtn = button(_('Reboot', 'maofan'), async function() {
			try {
				await api.reboot();
			} catch (e) {
				errorText = (_('Reboot failed:', 'maofan') + ' ') + (e.message || e);
				if (latest)
					updateView(latest);
			}
		}, 'mf-btn mf-primary mf-reboot-btn', 'reboot');
		var top = add(el('div', 'mf-top'), [topLeft, api.canReboot ? rebootBtn : null]);

		// Status banner
		var statusDot = el('span', 'mf-pulse-dot');
		var statusWanText = el('strong', '', _('Checking connection', 'maofan'));
		var statusDevText = el('span', '', _('No devices found', 'maofan'));
		var statusUptimeText = el('span', '', _('Uptime —', 'maofan'));
		var statusEl = add(el('div', 'mf-status'), [
			add(el('span', 'mf-status-item'), [statusDot, statusWanText]),
			el('span', 'mf-status-sep', ''),
			add(el('span', 'mf-status-item'), [icon('devices', 'mf-status-ico'), statusDevText]),
			el('span', 'mf-status-sep', ''),
			add(el('span', 'mf-status-item'), [icon('clock', 'mf-status-ico'), statusUptimeText])
		]);

		var errorEl = el('div', 'mf-notice warn', '');
		errorEl.style.display = 'none';

		// 4 KPI metric cards
		function makeRateCard(title, iconName, colorCls, noteText) {
			var c = el('section', 'mf-card mf-kpi');
			var head = add(el('div', 'mf-kpi-head'), [
				icon(iconName, 'mf-kpi-ico ' + colorCls),
				el('span', 'mf-kpi-title', title)
			]);
			var numEl = el('span', 'mf-kpi-num ' + colorCls, '—');
			var unitEl = el('span', 'mf-kpi-unit', '');
			var valWrap = add(el('div', 'mf-kpi-val'), [numEl, unitEl]);
			var noteEl = el('div', 'mf-note', noteText);
			add(c, [head, valWrap, noteEl]);
			return { card: c, numEl: numEl, unitEl: unitEl, noteEl: noteEl };
		}

		var downCard = makeRateCard(_('Download rate', 'maofan'), 'down', 'mf-down', _('WAN receive rate', 'maofan'));
		var upCard = makeRateCard(_('Upload rate', 'maofan'), 'up', 'mf-up', _('WAN transmit rate', 'maofan'));

		// Connections KPI card (clickable to open live connections monitor)
		var connCard = el('section', 'mf-card mf-kpi mf-kpi-clickable');
		connCard.setAttribute('role', 'button');
		connCard.setAttribute('tabindex', '0');
		connCard.title = _('View live connections', 'maofan');
		var connHead = add(el('div', 'mf-kpi-head'), [
			icon('link', 'mf-kpi-ico'),
			el('span', 'mf-kpi-title', _('Connections', 'maofan')),
			el('span', 'mf-kpi-link', _('Details ›', 'maofan'))
		]);
		var connNumEl = el('span', 'mf-kpi-num', '—');
		var connMaxEl = el('span', 'mf-kpi-max', '');
		var connValWrap = add(el('div', 'mf-kpi-val'), [connNumEl, connMaxEl]);
		var connFill = el('div', 'mf-bar-fill mf-bar-down');
		var connPctEl = el('span', 'mf-bar-pct', '0%');
		var connBarWrap = add(el('div', 'mf-bar-row'), [
			add(el('div', 'mf-bar-track'), [connFill]),
			connPctEl
		]);
		add(connCard, [connHead, connValWrap, connBarWrap]);
		connCard.onclick = function() {
			if (connModal)
				connModal.open('');
		};
		connCard.onkeydown = function(ev) {
			if (ev.key === 'Enter' || ev.key === ' ') {
				ev.preventDefault();
				if (connModal)
					connModal.open('');
			}
		};

		// NAT KPI card with capsule badge + compact refresh button
		var natCard = el('section', 'mf-card mf-kpi mf-nat-card');
		var natBtn = button(_('Test', 'maofan'), triggerNat, 'mf-btn mf-btn-xs', 'refresh');
		natBtn.title = _('Test NAT using an external STUN server', 'maofan');
		var natTitleEl = el('span', 'mf-kpi-title', _('NAT type', 'maofan'));
		var natHead = add(el('div', 'mf-kpi-head'), [
			icon('nat', 'mf-kpi-ico'),
			natTitleEl,
			natBtn
		]);
		var natBadge = el('span', 'mf-badge muted', _('Not tested', 'maofan'));
		var natValWrap = add(el('div', 'mf-kpi-val mf-kpi-badge-wrap'), [natBadge]);
		var natNote = el('span', 'mf-note', _('Awaiting test', 'maofan'));
		add(natCard, [natHead, natValWrap, natNote]);

		var metrics = add(el('div', 'mf-metrics'), [
			downCard.card,
			upCard.card,
			connCard,
			natCard
		]);

		// Physical ports (Ethernet + USB)
		var portsCard = el('section', 'mf-card mf-ports-bar-card');
		var portsActivePill = el('span', 'mf-pill-muted', '');
		var portsHeadLeft = add(el('div', 'mf-card-title-left'), [
			icon('wired', 'mf-card-ico'),
			el('h3', '', _('Physical ports', 'maofan')),
			portsActivePill
		]);
		var portsLegend = add(el('span', 'mf-ports-legend'), [
			add(el('span', 'mf-legend-item'), [el('i', 'mf-dot is-up'), document.createTextNode(_('Connected', 'maofan'))]),
			add(el('span', 'mf-legend-item'), [el('i', 'mf-dot is-down'), document.createTextNode(_('Disconnected', 'maofan'))])
		]);
		var portsCardHead = add(el('div', 'mf-card-head mf-ports-card-head'), [portsHeadLeft, portsLegend]);
		var ethStripEl = el('div', 'mf-eth-strip');
		var portsDivider = el('div', 'mf-ports-divider');
		var usbStripEl = el('div', 'mf-usb-strip');
		var hwPortsRow = add(el('div', 'mf-hwports-row'), [ethStripEl, portsDivider, usbStripEl]);
		add(portsCard, [portsCardHead, hwPortsRow]);

		// Traffic chart card (5m / 15m real-time rate + Today 24h / 7-day whole-home totals)
		var trafficCard = el('section', 'mf-card mf-equal-card');
		var trafficSubEl = el('span', 'mf-title-sub', '');
		trafficSubEl.style.display = 'none';
		var trafficHeadLeft = add(el('div', 'mf-card-title-left'), [
			icon('chart', 'mf-card-ico mf-down'),
			el('h3', '', _('Traffic', 'maofan')),
			trafficSubEl
		]);
		var trafficViewBtns = {};
		function makeTrafficBtn(key, label) {
			var b = el('button', 'mf-seg-btn' + (key === '15m' ? ' is-active' : ''), label);
			b.type = 'button';
			b.onclick = function() {
				trafficView = key;
				renderTrafficChart();
			};
			trafficViewBtns[key] = b;
			return b;
		}
		var trafficTools = add(el('div', 'mf-traffic-tools'), [
			add(el('span', 'mf-legend-pair'), [
				add(el('span', 'mf-legend-chip'), [el('i', 'mf-line-mark down'), document.createTextNode(_('Download', 'maofan'))]),
				add(el('span', 'mf-legend-chip'), [el('i', 'mf-line-mark up'), document.createTextNode(_('Upload', 'maofan'))])
			]),
			add(el('div', 'mf-seg'), [
				makeTrafficBtn('15m', _('15 min', 'maofan')),
				makeTrafficBtn('today', _('Today', 'maofan')),
				makeTrafficBtn('7d', _('7 days', 'maofan'))
			])
		]);
		var chartWrap = el('div', 'mf-chart-wrap');
		var chartCtrl = createTrafficChart(chartWrap);
		add(trafficCard, [add(el('div', 'mf-card-head'), [trafficHeadLeft, trafficTools]), chartWrap]);

		// Internet info card (aligned strictly to match Traffic chart height)
		var internetCard = el('section', 'mf-card mf-equal-card mf-internet-card');
		var wanTabsEl = el('div', 'mf-seg mf-seg-xs mf-wan-tabs');
		wanTabsEl.style.display = 'none';
		var wanProtoDot = el('i', 'mf-proto-dot');
		var wanProtoText = el('span', '', '');
		var wanProtoPill = add(el('span', 'mf-inet-pill'), [wanProtoDot, wanProtoText]);
		var internetHeadExtra = add(el('div', 'mf-inet-head-extra'), [wanTabsEl, wanProtoPill]);

		function makeInfoRow(label) {
			var labelEl = el('span', 'mf-row-label', label);
			var valEl = el('strong', 'mf-row-val', '—');
			var rowEl = add(el('div', 'mf-row'), [labelEl, valEl]);
			return { row: rowEl, labelEl: labelEl, valEl: valEl };
		}
		var wanIpRow = makeInfoRow('WAN IPv4');
		var pubIpRow = makeInfoRow(_('Public IPv4', 'maofan'));
		var gwRow = makeInfoRow(_('Default gateway', 'maofan'));
		var gwLatPill = el('span', 'mf-badge-sm muted mf-gw-lat-pill', '—');
		var gwLatRow = add(el('div', 'mf-row'), [
			el('span', 'mf-row-label', _('Gateway latency', 'maofan')),
			gwLatPill
		]);
		var dnsValEl = el('div', 'mf-dns-list');
		var dnsRow = {
			row: add(el('div', 'mf-row'), [el('span', 'mf-row-label', _('DNS servers', 'maofan')), dnsValEl]),
			valEl: dnsValEl
		};
		var ipv6ValEl = el('div', 'mf-ipv6-val');
		var ipv6Row = {
			row: add(el('div', 'mf-row mf-row-ipv6'), [el('span', 'mf-row-label', 'IPv6'), ipv6ValEl]),
			valEl: ipv6ValEl
		};
		var internetRows = add(el('div', 'mf-internet-rows'), [
			wanIpRow.row,
			pubIpRow.row,
			gwRow.row,
			gwLatRow,
			dnsRow.row,
			ipv6Row.row
		]);

		add(internetCard, [
			cardHeader('globe', _('Uplink details', 'maofan'), '', internetHeadExtra),
			internetRows
		]);

		// Clients card (Online / Offline tabs + Month / Today traffic period switch)
		var devicesCard = el('section', 'mf-card mf-devices-card');
		var tabOnlineBtn = el('button', 'mf-seg-btn is-active', _('Online 0', 'maofan'));
		tabOnlineBtn.type = 'button';
		tabOnlineBtn.onclick = function() {
			clientTabMode = 'online';
			showAllDevices = false;
			if (latest) updateView(latest);
		};
		var tabOfflineBtn = el('button', 'mf-seg-btn', _('Offline 0', 'maofan'));
		tabOfflineBtn.type = 'button';
		tabOfflineBtn.onclick = function() {
			clientTabMode = 'offline';
			wifiFilter = null;
			showAllDevices = false;
			if (latest) updateView(latest);
		};
		// #36: Compact sort dropdown button (replaces bulky 3-segment strip)
		var SORT_OPTS = [
			['rate', _('Rate', 'maofan'), _('Current rate', 'maofan'), _('Active devices first, stable order for idle devices', 'maofan')],
			['traffic', _('Traffic', 'maofan'), _('Total traffic', 'maofan'), _('Daily or monthly totals, highest first', 'maofan')],
			['name', _('Name', 'maofan'), _('Device name', 'maofan'), _('Alphabetical order', 'maofan')]
		];
		var sortLabelEl = el('span', '', _('Rate', 'maofan'));
		var sortTrigger = add(el('button', 'mf-sort-trigger'), [
			icon('sort', 'mf-sort-ico'),
			sortLabelEl,
			icon('chevDown', 'mf-sort-chev')
		]);
		sortTrigger.type = 'button';
		sortTrigger.title = _('Sort clients', 'maofan');
		var sortMenu = el('div', 'mf-sort-menu');
		var sortWrap = add(el('div', 'mf-sort-wrap'), [sortTrigger, sortMenu]);
		var sortBtns = {};
		SORT_OPTS.forEach(function(item) {
			var checkMark = el('span', 'mf-sort-check', '✓');
			var optBtn = add(el('button', 'mf-sort-opt' + (clientSortMode === item[0] ? ' is-active' : '')), [
				add(el('span', 'mf-sort-opt-main'), [
					el('strong', '', item[2]),
					el('span', 'mf-sort-opt-sub', item[3])
				]),
				checkMark
			]);
			optBtn.type = 'button';
			optBtn.onclick = function(ev) {
				ev.stopPropagation();
				clientSortMode = item[0];
				try { localStorage.setItem('maofan.clientSort', clientSortMode); } catch (e) {}
				sortWrap.classList.remove('is-open');
				if (latest) updateView(latest);
			};
			sortBtns[item[0]] = { btn: optBtn, shortLabel: item[1] };
			sortMenu.appendChild(optBtn);
		});
		sortTrigger.onclick = function(ev) {
			ev.stopPropagation();
			sortWrap.classList.toggle('is-open');
		};

		var periodBtnToday = el('button', 'mf-seg-btn is-active', _('Today', 'maofan'));
		periodBtnToday.type = 'button';
		periodBtnToday.onclick = function() {
			trafficPeriodMode = 'today';
			if (latest) updateView(latest);
		};
		var periodBtnMonth = el('button', 'mf-seg-btn', _('This month', 'maofan'));
		periodBtnMonth.type = 'button';
		periodBtnMonth.onclick = function() {
			trafficPeriodMode = 'period';
			if (latest) updateView(latest);
		};
		var devHeadRight = add(el('div', 'mf-dev-head-right'), [
			sortWrap,
			add(el('div', 'mf-seg mf-seg-xs'), [periodBtnToday, periodBtnMonth])
		]);
		var wifiFilterText = el('span', 'mf-wf-label', '');
		var wifiFilterClear = el('button', 'mf-wf-filter-clear', _('Clear filter ×', 'maofan'));
		wifiFilterClear.type = 'button';
		wifiFilterClear.onclick = function() {
			wifiFilter = null;
			showAllDevices = false;
			tabOnlineBtn.focus({ preventScroll: true });
			if (latest) updateView(latest);
		};
		var wifiFilterBar = add(el('div', 'mf-wf-filter-bar'), [
			icon('wifi', 'mf-wf-filter-ico'),
			wifiFilterText,
			wifiFilterClear
		]);
		wifiFilterBar.style.display = 'none';
		var devHeaderLeft = add(el('div', 'mf-card-title-left'), [
			icon('devices', 'mf-card-ico'),
			el('h3', '', _('Clients', 'maofan')),
			add(el('div', 'mf-seg mf-seg-xs mf-client-tabs'), [tabOnlineBtn, tabOfflineBtn])
		]);
		var devHead = add(el('div', 'mf-card-head'), [devHeaderLeft, devHeadRight]);

		var tableWrap = el('div', 'mf-table-wrap');
		var table = el('table', 'mf-table');
		var headRow = el('tr');
		var colAccessTh = el('th', '', _('Access', 'maofan'));
		var colSignalTh = el('th', '', _('Signal', 'maofan'));
		var colLinkTh = el('th', '', _('Link rate', 'maofan'));
		var colLiveTh = el('th', '', _('Live rate', 'maofan'));
		var colLastSeenTh = el('th', '', _('Last seen', 'maofan'));
		colLastSeenTh.style.display = 'none';
		var totalColTh = el('th', 'is-right', _('Traffic today', 'maofan'));
		add(headRow, [el('th', '', _('Device', 'maofan')), colAccessTh, colSignalTh, colLinkTh, colLiveTh, colLastSeenTh, totalColTh]);
		table.appendChild(add(el('thead'), [headRow]));
		var tableBody = el('tbody');
		table.appendChild(tableBody);
		tableWrap.appendChild(table);

		var emptyClientsEl = el('p', 'mf-note mf-empty', _('No devices detected', 'maofan'));
		emptyClientsEl.style.display = 'none';
		var toggleMoreBtn = el('button', 'mf-more-btn', '');
		toggleMoreBtn.type = 'button';
		toggleMoreBtn.style.display = 'none';
		toggleMoreBtn.onclick = function() {
			showAllDevices = !showAllDevices;
			if (latest)
				updateView(latest);
		};
		var nlbwNoticeEl = add(el('div', 'mf-notice warn'), [
			icon('alert', 'mf-notice-svg'),
			el('span', '', _('Wired rates and totals need connection tracking counters or nlbwmon. Wi-Fi rates and totals can use station counters.', 'maofan'))
		]);
		nlbwNoticeEl.style.display = 'none';

		var offloadDismissed = false;
		try { offloadDismissed = sessionStorage.getItem('maofan-offload-notice-dismissed') === '1'; } catch (e) {}
		var offloadCloseBtn = el('button', 'mf-notice-close', '×');
		offloadCloseBtn.type = 'button';
		offloadCloseBtn.title = _('Dismiss for this session', 'maofan');
		offloadCloseBtn.setAttribute('aria-label', _('Dismiss', 'maofan'));
		var offloadNoticeText = el('span', '', '');
		var offloadNoticeEl = add(el('div', 'mf-notice info mf-notice-dismissible'), [
			icon('info', 'mf-notice-svg'),
			offloadNoticeText,
			offloadCloseBtn
		]);
		offloadNoticeEl.style.display = 'none';
		offloadCloseBtn.onclick = function() {
			offloadDismissed = true;
			offloadNoticeEl.style.display = 'none';
			try { sessionStorage.setItem('maofan-offload-notice-dismissed', '1'); } catch (e) {}
		};

		add(devicesCard, [devHead, wifiFilterBar, tableWrap, emptyClientsEl, toggleMoreBtn, nlbwNoticeEl, offloadNoticeEl]);

		// Router hardware status card (strict 4-column alignment for bar metrics)
		var hwCard = el('section', 'mf-card mf-hw-card');

		var cpuPctEl = el('strong', 'mf-hw-pct', '—');
		var cpuSegs = [];
		var cpuSegBox = el('div', 'mf-cpu-segs');
		for (var ci = 0; ci < 6; ci++) {
			var seg = el('span', 'mf-cpu-seg');
			cpuSegs.push(seg);
			cpuSegBox.appendChild(seg);
		}
		var cpuSpecEl = el('span', 'mf-note mf-hw-right', '');
		var hwCpuRow = add(el('div', 'mf-hw-row mf-hw-metric-grid'), [
			el('span', 'mf-hw-label', 'CPU'),
			cpuPctEl,
			cpuSegBox,
			cpuSpecEl
		]);

		var memPctEl = el('strong', 'mf-hw-pct', '—');
		var memBarFill = el('div', 'mf-bar-fill mf-bar-down');
		var memDetailEl = el('span', 'mf-note mf-hw-right', '');
		var hwMemRow = add(el('div', 'mf-hw-row mf-hw-metric-grid'), [
			el('span', 'mf-hw-label', _('Memory', 'maofan')),
			memPctEl,
			add(el('div', 'mf-bar-track mf-hw-bar'), [memBarFill]),
			memDetailEl
		]);

		var storagePctEl = el('strong', 'mf-hw-pct', '—');
		var storageFill = el('div', 'mf-bar-fill mf-bar-down');
		var storageValEl = el('span', 'mf-note mf-hw-right', '—');
		var hwStorageRow = add(el('div', 'mf-hw-row mf-hw-metric-grid'), [
			el('span', 'mf-hw-label', _('Storage', 'maofan')),
			storagePctEl,
			add(el('div', 'mf-bar-track mf-hw-bar'), [storageFill]),
			storageValEl
		]);

		var tempGrid = el('div', 'mf-temp-grid');
		var hwTempBlock = add(el('div', 'mf-hw-row mf-hw-temp-grid'), [
			el('span', 'mf-hw-label', _('Temp.', 'maofan')),
			tempGrid
		]);

		var featuresWrap = el('div', 'mf-features-row');

		add(hwCard, [
			cardHeader('router', _('System status', 'maofan'), ''),
			hwCpuRow,
			hwMemRow,
			hwStorageRow,
			hwTempBlock,
			featuresWrap
		]);

		// Wireless Summary Card (auto falls back to Quick Links on wired/x86 routers)
		var urls = api.urls || {};
		var wifiCard = el('section', 'mf-card mf-wifi-card');
		var wifiManageLink = el('a', 'mf-card-link', _('Manage ›', 'maofan'));
		if (urls.wireless)
			wifiManageLink.href = urls.wireless;
		var wifiCardHead = cardHeader('wifi', _('Wi-Fi', 'maofan'), 'mf-down', urls.wireless ? wifiManageLink : null);
		var wifiListEl = el('div', 'mf-wifi-groups');
		add(wifiCard, [wifiCardHead, wifiListEl]);

		var quickCard = el('section', 'mf-card mf-quick-card');
		var quickGrid = el('div', 'mf-quick-grid');
		function shortcut(url, iconName, title) {
			if (!url)
				return;
			var link = add(el('a', 'mf-quick-item'), [icon(iconName, 'mf-ico'), el('span', '', title)]);
			link.href = url;
			quickGrid.appendChild(link);
		}
		shortcut(urls.network, 'wired', _('Interfaces', 'maofan'));
		shortcut(urls.firewall, 'alert', _('Firewall', 'maofan'));
		shortcut(urls.syslog, 'clock', _('System log', 'maofan'));
		shortcut(urls.software, 'disk', _('Software', 'maofan'));
		quickCard.hidden = !quickGrid.childElementCount;
		add(quickCard, [cardHeader('devices', _('Shortcuts', 'maofan'), ''), quickGrid]);
		quickCard.style.display = 'none';

		var rightBottomCol = add(el('div', 'mf-col-right-bottom'), [
			hwCard,
			portsCard,
			quickCard
		]);

		var rowMid = add(el('div', 'mf-row-mid'), [
			trafficCard,
			internetCard
		]);
		var rowBottom = add(el('div', 'mf-row-bottom is-aligned'), [
			devicesCard,
			rightBottomCol
		]);

		add(root, [top, statusEl, errorEl, metrics, rowMid, rowBottom, wifiCard]);
		if (urls.mesh && api.mountMesh) {
			var meshBody = el('div');
			var meshLink = el('a', 'mf-card-link', _('Manage ›', 'maofan'));
			meshLink.href = urls.mesh;
			var meshCard = add(el('section', 'mf-card mf-mesh'), [
				cardHeader('wired', _('Mesh'), 'mf-down', meshLink), meshBody
			]);
			meshCard.hidden = true;
			root.appendChild(meshCard);
			api.mountMesh(meshBody).then(function(loaded) {
				meshCard.hidden = !loaded;
			}).catch(function(err) { console.warn('Mesh', err); });
		}

		var overlayHelpers = {
			icon: icon,
			guessIcon: guessDeviceIcon
		};
		settingsModal = createSettingsModal();
		connModal = overlays.createConnectionsModal(root, api, overlayHelpers);
		deviceDrawer = overlays.createDeviceDrawer(root, api, overlayHelpers, {
			onViewConnections: function(target) {
				if (connModal)
					connModal.open(target);
			},
			onSaved: function() {
				schedule(80);
			},
			onChange: function(mac) {
				selectedMac = mac;
				rowMap.forEach(function(entry, key) {
					entry.tr.classList.toggle('is-selected', key === selectedMac);
				});
			}
		});

		ui = {
			modelEl: modelEl,
			statusEl: statusEl,
			statusDot: statusDot,
			statusWanText: statusWanText,
			statusDevText: statusDevText,
			statusUptimeText: statusUptimeText,
			errorEl: errorEl,
			downNum: downCard.numEl,
			downUnit: downCard.unitEl,
			downNote: downCard.noteEl,
			upNum: upCard.numEl,
			upUnit: upCard.unitEl,
			upNote: upCard.noteEl,
			connNum: connNumEl,
			connMax: connMaxEl,
			connFill: connFill,
			connPct: connPctEl,
			natBadge: natBadge,
			natNote: natNote,
			natBtn: natBtn,
			natCard: natCard,
			natTitleEl: natTitleEl,
			portsCard: portsCard,
			portsActivePill: portsActivePill,
			hwPortsRow: hwPortsRow,
			ethStripEl: ethStripEl,
			portsDivider: portsDivider,
			usbStripEl: usbStripEl,
			trafficSubEl: trafficSubEl,
			trafficViewBtns: trafficViewBtns,
			chart: chartCtrl,
			wanTabsEl: wanTabsEl,
			wanProtoPill: wanProtoPill,
			wanProtoDot: wanProtoDot,
			wanProtoText: wanProtoText,
			wanIpLabel: wanIpRow.labelEl,
			wanIpEl: wanIpRow.valEl,
			pubIpEl: pubIpRow.valEl,
			gwEl: gwRow.valEl,
			gwLatPill: gwLatPill,
			dnsEl: dnsRow.valEl,
			ipv6El: ipv6Row.valEl,
			devicesCard: devicesCard,
			tabOnlineBtn: tabOnlineBtn,
			tabOfflineBtn: tabOfflineBtn,
			sortWrap: sortWrap,
			sortLabelEl: sortLabelEl,
			sortBtns: sortBtns,
			wifiFilterBar: wifiFilterBar,
			wifiFilterText: wifiFilterText,
			periodBtnMonth: periodBtnMonth,
			periodBtnToday: periodBtnToday,
			colAccessTh: colAccessTh,
			colSignalTh: colSignalTh,
			colLinkTh: colLinkTh,
			colLiveTh: colLiveTh,
			colLastSeenTh: colLastSeenTh,
			totalColTh: totalColTh,
			tableBody: tableBody,
			emptyClientsEl: emptyClientsEl,
			toggleMoreBtn: toggleMoreBtn,
			nlbwNoticeEl: nlbwNoticeEl,
			offloadNoticeEl: offloadNoticeEl,
			offloadNoticeText: offloadNoticeText,
			isOffloadDismissed: function() { return offloadDismissed; },
			rowBottom: rowBottom,
			hwCard: hwCard,
			cpuPctEl: cpuPctEl,
			cpuSegs: cpuSegs,
			cpuSpecEl: cpuSpecEl,
			memPctEl: memPctEl,
			memBarFill: memBarFill,
			memDetailEl: memDetailEl,
			storagePctEl: storagePctEl,
			storageValEl: storageValEl,
			storageFill: storageFill,
			tempGrid: tempGrid,
			featuresWrap: featuresWrap,
			wifiCard: wifiCard,
			wifiListEl: wifiListEl,
			quickCard: quickCard
		};
		return ui;
	}

	function renderTrafficChart() {
		if (!ui)
			return;
		Object.keys(ui.trafficViewBtns).forEach(function(k) {
			ui.trafficViewBtns[k].classList.toggle('is-active', trafficView === k);
		});
		var stats = latest && latest.traffic_stats;
		if (trafficView === 'today' || trafficView === '7d') {
			var arr = trafficView === 'today'
				? ((stats && stats.hourly) || [])
				: ((stats && stats.daily) || []);
			var sumAll = 0;
			arr.forEach(function(p) { sumAll += (p[0] || 0) + (p[1] || 0); });
			setText(ui.trafficSubEl, (trafficView === 'today' ? (_('Today', 'maofan') + ' ') : (_('Last 7 days', 'maofan') + ' ')) + core.bytes(sumAll));
			ui.trafficSubEl.style.display = '';
			ui.chart.updateBars(trafficView, stats);
		} else {
			ui.trafficSubEl.style.display = 'none';
			ui.chart.update(samples, 900);
		}
	}

	function deviceTrafficLine(down, spark) {
		var label = down ? _('Download (AP TX)', 'maofan') : _('Upload (AP RX)', 'maofan');
		var value = el('span', 'mf-rate-num', '—');
		var line = add(el('span', 'mf-rate-cell'), [
			icon(down ? 'down' : 'up', down ? 'mf-down' : 'mf-up'),
			el('span', 'mf-rate-label', label + ' '), value, spark
		]);
		line.title = label;
		return { line: line, value: value };
	}

	function createDeviceRow(mac, initialIconKey) {
		var tr = el('tr');

		var devIcoBox = add(el('span', 'mf-dev-ico-box'), [icon(initialIconKey, 'mf-dev-ico')]);
		var nameStrong = el('strong', 'mf-dev-name', '');
		var ipSmall = el('small', 'mf-note', '');
		var nameTd = el('td');
		var details = el('button', 'mf-dev-cell');
		details.type = 'button';
		details.setAttribute('aria-haspopup', 'dialog');
		nameTd.appendChild(add(details, [
			devIcoBox,
			add(el('span', 'mf-dev-meta'), [nameStrong, ipSmall])
		]));

		var accessIcoWrap = el('span', 'mf-access-ico');
		var accessText = el('span', '', '');
		var accessSSID = el('bdi', 'mf-access-ssid');
		var accessTd = add(el('td', 'mf-access-td'), [
			add(el('div', 'mf-access-cell'), [accessIcoWrap, accessText]), accessSSID
		]);

		var signalTd = el('td', 'mf-signal-td');
		var linkDown = deviceTrafficLine(true), linkUp = deviceTrafficLine(false);
		var linkTd = add(el('td', 'mf-link-td'), [linkDown.line, linkUp.line]);
		var downSpark = el('span', 'mf-spark-wrap'), upSpark = el('span', 'mf-spark-wrap');
		var down = deviceTrafficLine(true, downSpark), up = deviceTrafficLine(false, upSpark);
		var liveTd = add(el('td', 'mf-live-td'), [down.line, up.line]);

		var lastSeenTd = el('td', 'mf-lastseen-cell', '—');
		lastSeenTd.style.display = 'none';

		var totalDown = deviceTrafficLine(true), totalUp = deviceTrafficLine(false);
		var totalTd = add(el('td', 'is-right mf-total-cell'), [
			add(el('span', 'mf-total-pair'), [totalDown.line, totalUp.line])
		]);

		linkTd.dataset.label = ui.colLinkTh.textContent;
		liveTd.dataset.label = ui.colLiveTh.textContent;
		lastSeenTd.dataset.label = ui.colLastSeenTh.textContent;
		add(tr, [nameTd, accessTd, signalTd, linkTd, liveTd, lastSeenTd, totalTd]);

		tr.onclick = function() {
			var found = allDeviceList.find(function(item) { return item.client.mac === mac; });
			if (found && deviceDrawer)
				deviceDrawer.open(found);
		};

		return {
			tr: tr,
			iconKey: initialIconKey,
			devIcoBox: devIcoBox,
			nameStrong: nameStrong,
			ipSmall: ipSmall,
			accessType: null,
			accessIcoWrap: accessIcoWrap,
			accessText: accessText,
			accessSSID: accessSSID,
			signalTd: signalTd,
			linkTd: linkTd,
			linkDown: linkDown.value,
			linkUp: linkUp.value,
			liveTd: liveTd,
			downSpark: downSpark,
			downText: down.value,
			upSpark: upSpark,
			upText: up.value,
			lastSeenTd: lastSeenTd,
			totalTd: totalTd,
			totalDown: totalDown.value,
			totalUp: totalUp.value
		};
	}

	function updateDevicesTable(list, isOfflineTab, nowSec) {
		latestDeviceList = list;
		var tbody = ui.tableBody;
		var limit = showAllDevices ? list.length : DEFAULT_VISIBLE_DEVICES;
		var visible = list.slice(0, limit);
		var activeMacs = new Set();
		var desiredNodes = [];

		setText(ui.colAccessTh, isOfflineTab ? _('Last access', 'maofan') : _('Access', 'maofan'));
		ui.colSignalTh.hidden = ui.colLinkTh.hidden = ui.colLiveTh.hidden = isOfflineTab;
		ui.colLastSeenTh.style.display = isOfflineTab ? '' : 'none';

		visible.forEach(function(d) {
			var mac = d.client.mac;
			activeMacs.add(mac);
			var newIconKey = d.client.icon || guessDeviceIcon(d.client.name);
			var entry = rowMap.get(mac);
			if (!entry) {
				entry = createDeviceRow(mac, newIconKey);
				rowMap.set(mac, entry);
			}

			if (entry.iconKey !== newIconKey) {
				entry.iconKey = newIconKey;
				entry.devIcoBox.replaceChildren(icon(newIconKey, 'mf-dev-ico'));
			}

			entry.tr.classList.toggle('is-selected', mac === selectedMac);
			entry.tr.classList.toggle('mf-row-offline', isOfflineTab);
			setText(entry.nameStrong, d.client.name);
			entry.nameStrong.title = d.client.name;
			entry.totalTd.dataset.label = trafficPeriodMode === 'today' ? ui.totalColTh.textContent : _('Traffic', 'maofan');
			setText(entry.ipSmall, d.client.ip || d.client.mac);

			var access = core.clientAccess(d.client);
			if (entry.accessType !== access.icon) {
				entry.accessType = access.icon;
				entry.accessIcoWrap.replaceChildren(icon(access.icon, 'mf-acc-svg'));
			}
			var accessLabel = access.label.replace(/^Wi-Fi\s*·?\s*/i, '') || 'Wi-Fi';
			var wifi = !isOfflineTab && access.icon === 'wifi' && d.client.wireless;
			if (wifi && !d.client.custom_access && wifi.bands && wifi.bands.length > 1)
				accessLabel = 'MLO';
			var ssid = (wifi && wifi.ssid) || '';
			setText(entry.accessText, accessLabel);
			setText(entry.accessSSID, ssid);
			entry.accessSSID.hidden = !ssid;
			entry.accessSSID.parentNode.title = ssid ? access.label + '\n' + ssid : access.label;

			entry.signalTd.hidden = entry.linkTd.hidden = entry.liveTd.hidden = isOfflineTab;
			entry.liveTd.title = d.stationRate
				? _('Wi-Fi traffic includes local transfers and protocol overhead. Retransmissions can make this rate higher than the speed an app reports.', 'maofan') : '';
			entry.lastSeenTd.style.display = isOfflineTab ? '' : 'none';

			if (isOfflineTab) {
				setText(entry.lastSeenTd, formatLastSeen(d.client.last_seen, nowSec));
			} else {
				var link = core.wirelessMetrics(d.client.wireless);
				if (entry.signal !== link.signal) {
					entry.signal = link.signal;
					entry.signalTd.replaceChildren(overlays.signalReading(link.signal));
				}
				setText(entry.linkDown, link.down);
				setText(entry.linkUp, link.up);
				entry.linkTd.classList.toggle('is-empty', link.down === '—' && link.up === '—');
				var hist = d.history || [];
				var rxHist = hist.map(function(pt) { return pt[0]; });
				var txHist = hist.map(function(pt) { return pt[1]; });
				entry.downSpark.replaceChildren(createSparkline(rxHist, 'var(--mf-down)'));
				entry.upSpark.replaceChildren(createSparkline(txHist, 'var(--mf-up)'));
				setText(entry.downText, core.rate(d.rx));
				setText(entry.upText, core.rate(d.tx));
			}

			var showT = trafficPeriodMode === 'today' ? d.todayT : d.t;
			setText(entry.totalDown, showT ? core.bytes(showT.rx) : '—');
			setText(entry.totalUp, showT ? core.bytes(showT.tx) : '—');

			desiredNodes.push(entry.tr);
		});

		Array.from(rowMap.keys()).forEach(function(mac) {
			if (!activeMacs.has(mac)) {
				var old = rowMap.get(mac);
				if (old.tr.parentNode)
					old.tr.remove();
				rowMap.delete(mac);
			}
		});

		var cursor = tbody.firstChild;
		desiredNodes.forEach(function(node) {
			if (cursor === node) {
				cursor = cursor.nextSibling;
			} else {
				tbody.insertBefore(node, cursor);
			}
		});
		while (cursor) {
			var next = cursor.nextSibling;
			tbody.removeChild(cursor);
			cursor = next;
		}

		if (list.length > DEFAULT_VISIBLE_DEVICES) {
			ui.toggleMoreBtn.style.display = '';
			setText(
				ui.toggleMoreBtn,
				showAllDevices ? _('Show less', 'maofan') :
					(isOfflineTab ? _('Show all offline clients (%d)', 'maofan') : _('Show all online clients (%d)', 'maofan')).format(list.length)
			);
		} else {
			ui.toggleMoreBtn.style.display = 'none';
		}

		if (ui.rowBottom)
			ui.rowBottom.classList.toggle('is-aligned', !showAllDevices);

		if (deviceDrawer)
			deviceDrawer.sync(allDeviceList);
	}

	function makePortNode(p) {
		var up = !!p.up;
		var isUsb = p.media === 'usb';
		var slow = !isUsb && up && p.speed > 0 && p.speed <= 100;
		var item = el('div', 'mf-port-item ' + (up ? 'is-up' : 'is-down') + (slow ? ' is-slow' : ''));
		var iconBox = el('div', 'mf-port-icon');
		iconBox.appendChild(createPortSvg(p.media));
		if (p.role === 'wan')
			iconBox.appendChild(el('span', 'mf-port-wan-badge', 'W'));
		var label = p.label || p.name;
		if (p.role === 'lan' && /^wan\d*$/i.test(label))
			label += ' · LAN';
		var duplexText = p.duplex === 'full' ? _('Full duplex', 'maofan') : (p.duplex === 'half' ? _('Half duplex', 'maofan') : '');
		var speedText = isUsb
			? (up ? (p.usb_gen || _('Connected', 'maofan')) : _('Disconnected', 'maofan'))
			: formatPortSpeed(p.speed, up);
		if (isUsb) {
			item.title = label + ' · ' + (up ? ((_('Connected ·', 'maofan') + ' ') + (p.product || _('USB devices', 'maofan'))) : _('No devices connected', 'maofan'));
		} else {
			item.title = label + ' (' + p.name + ') · ' + (up ? _('Connected', 'maofan') : _('Disconnected', 'maofan')) +
				(p.speed > 0 ? (' · ' + p.speed + ' Mbps') : '') +
				(duplexText ? (' · ' + duplexText) : '');
		}
		add(item, [
			iconBox,
			el('span', 'mf-port-name', label),
			el('span', 'mf-port-speed', speedText)
		]);
		return item;
	}

	function updatePorts(ports, usbPorts) {
		var ethList = ports || [];
		var usbList = usbPorts || [];
		var total = ethList.length + usbList.length;
		if (!total) {
			ui.portsCard.style.display = 'none';
			return;
		}
		ui.portsCard.style.display = '';
		var upCnt = ethList.filter(function(p) { return p.up; }).length +
			usbList.filter(function(p) { return p.up; }).length;
		setText(ui.portsActivePill, (_('Connected', 'maofan') + ' ') + upCnt + ' / ' + total);

		ui.ethStripEl.replaceChildren.apply(ui.ethStripEl, ethList.map(makePortNode));
		ui.ethStripEl.style.setProperty('--mf-port-cnt', String(Math.max(1, ethList.length)));
		ui.ethStripEl.style.display = ethList.length ? '' : 'none';
		if (usbList.length) {
			ui.portsDivider.style.display = ethList.length ? '' : 'none';
			ui.usbStripEl.style.display = '';
			ui.usbStripEl.style.setProperty('--mf-port-cnt', String(usbList.length));
			ui.usbStripEl.replaceChildren.apply(ui.usbStripEl, usbList.map(makePortNode));
		} else {
			ui.portsDivider.style.display = 'none';
			ui.usbStripEl.style.display = 'none';
			ui.usbStripEl.style.removeProperty('--mf-port-cnt');
		}
	}

	function wifiCount(radio, link) {
		var count = (link || radio).clients || 0;
		var scope = { device: radio.device, ssid: radio.ssid, band: link && link.band, id: link && link.id };
		var active = wifiFilter && scope.device === wifiFilter.device && scope.ssid === wifiFilter.ssid &&
			scope.band === wifiFilter.band && scope.id === wifiFilter.id;
		var fullLabel = count === 1 ? _('1 client', 'maofan') : _('%d clients', 'maofan').format(count);
		var label = link ? String(count) : fullLabel;
		if (!count && !active) {
			var empty = el('span', 'mf-wifi-cnt', label);
			if (link) empty.title = fullLabel;
			return empty;
		}

		var button = el('button', 'mf-wifi-cnt is-clickable' + (active ? ' is-active' : ''), label + ' ›');
		button.type = 'button';
		button.setAttribute('aria-pressed', active ? 'true' : 'false');
		button.title = active ? _('Show all online devices', 'maofan') :
			_('Show clients on', 'maofan') + ' ' + (radio.ssid || radio.device) + (link ? ' · ' + link.band : '');
		button.setAttribute('aria-label', button.title + ' · ' + fullLabel);
		button.onclick = function() {
			clientTabMode = 'online';
			showAllDevices = !active;
			wifiFilter = active ? null : scope;
			if (latest) updateView(latest);
			if (!active && ui.devicesCard) {
				var clear = ui.wifiFilterBar.querySelector('button');
				if (clear) clear.focus({ preventScroll: true });
				ui.devicesCard.scrollIntoView({ block: 'nearest' });
			}
		};
		return button;
	}

	function wifiRow(r) {
		var links = core.wirelessLinks(r);
		var multi = links.length > 1;
		var encryption = r.encryption === 'No encryption' ? _('No encryption', 'maofan')
			: (r.encryption === 'Encrypted' ? _('Encrypted', 'maofan') : r.encryption);
		var identity = add(el('div', 'mf-wifi-ssid-row'), [
			el('strong', 'mf-wifi-ssid', r.ssid || r.device),
			encryption ? el('span', 'mf-wifi-enc' + (r.encryption === 'No encryption' ? ' is-open' : ''), encryption) : null,
			r.hidden ? el('span', 'mf-wifi-enc', _('Hidden SSID', 'maofan')) : null,
			multi && links.every(function(l) { return l.id != null; }) ? el('span', 'mf-wifi-enc is-mlo', 'MLO') : null
		]);
		var row = el('div', 'mf-wifi-row');
		row.title = r.device || '';
		row.appendChild(add(el('div', 'mf-wifi-head'), [identity, wifiCount(r, null)]));
		links.forEach(function(link) {
			var tone = { '2.4 GHz': 'ok', '5 GHz': 'info', '6 GHz': 'warn' }[link.band] || 'muted';
			var details = [];
			if (link.channel != null) details.push(_('Ch. %d', 'maofan').format(link.channel));
			if (link.width) details.push(link.width + '\u00a0MHz');
			else if (!multi && r.htmode && r.htmode !== 'NOHT') details.push(formatHtmode(r.htmode));
			var line = add(el('div', 'mf-wifi-link'), [
				el('span', 'mf-badge-sm ' + tone, link.band || 'Wi-Fi'),
				el('span', 'mf-note', details.join(' · ')),
				multi && link.id != null && link.clients != null ? wifiCount(r, link) : null
			]);
			if (link.frequency) line.title = link.frequency + ' MHz';
			row.appendChild(line);
		});
		return row;
	}

	function updateRadios(radios) {
		// A telemetry tick must not replace focused buttons or close <details>.
		var signature = JSON.stringify([radios, wifiFilter]);
		if (radioSignature === signature) return;
		radioSignature = signature;
		var main = [], extra = [];
		(radios || []).forEach(function(r) {
			if (r.is_backhaul && !r.clients) return;
			if (r.auxiliary && !r.clients && !core.wifiMatches(r, wifiFilter))
				extra.push(r);
			else
				main.push(r);
		});
		var empty = !main.length && !extra.length;
		ui.wifiCard.style.display = empty ? 'none' : '';
		ui.quickCard.style.display = empty ? '' : 'none';
		var groupExtra = extra.length > 1 && main.length;
		var networks = groupExtra ? main : main.concat(extra);
		var rows = [add(el('div', 'mf-wifi-list'), networks.map(wifiRow))];
		if (groupExtra) {
			var group = el('details', 'mf-wifi-extra');
			group.open = showAuxiliary;
			group.ontoggle = function() { if (group.isConnected) showAuxiliary = group.open; };
			group.appendChild(el('summary', '', _('Additional networks (%d)', 'maofan').format(extra.length)));
			group.appendChild(add(el('div', 'mf-wifi-list'), extra.map(wifiRow)));
			rows.push(group);
		}
		ui.wifiListEl.replaceChildren.apply(ui.wifiListEl, rows);
	}

	function ingestSamples(s) {
		var wanKey = (Array.isArray(s.wans) && s.wans.length > 1)
			? s.wans.map(function(w) { return w.name; }).join(',')
			: (s.wan && s.wan.device);
		if (lastWanDevice != null && wanKey != null && wanKey !== lastWanDevice)
			samples = [];
		if (wanKey != null)
			lastWanDevice = wanKey;

		if (s.history && Array.isArray(s.history.wan)) {
			samples = core.mergeHistory(samples, s.history.wan, s.time, 900);
			needHistory = false;
		}

		var prev = s._previous || null;
		var dt = prev ? s.uptime - prev.uptime : 0;
		var rx = core.delta(s.counters && s.counters.rx, prev && prev.counters && prev.counters.rx, dt);
		var tx = core.delta(s.counters && s.counters.tx, prev && prev.counters && prev.counters.tx, dt);

		var pointTime = s.time;
		if (rx == null && s.latest_rate && s.latest_rate.rx != null) {
			rx = s.latest_rate.rx;
			tx = s.latest_rate.tx;
			if (s.latest_rate.time)
				pointTime = s.latest_rate.time;
		}

		if (rx != null || !samples.length)
			samples = core.mergeHistory(samples, [{ time: pointTime, rx: rx, tx: tx }], s.time, 900);

		return { rx: rx, tx: tx };
	}

	function resolveDeviceRates(s) {
		var totals = (s.accounting && s.accounting.totals) || {};
		var cachedRates = s.accounting && s.accounting.rates;

		if (cachedRates && typeof cachedRates === 'object' && Object.keys(cachedRates).length > 0)
			return cachedRates;

		if (!deviceBase || s.uptime < deviceBase.uptime) {
			deviceBase = s;
			fallbackDeviceRates = {};
		} else if (s.uptime - deviceBase.uptime >= 30) {
			var sec = s.uptime - deviceBase.uptime;
			var prevTotals = (deviceBase.accounting && deviceBase.accounting.totals) || {};
			(s.clients || []).forEach(function(client) {
				var t = totals[client.mac];
				var p = prevTotals[client.mac];
				fallbackDeviceRates[client.mac] = {
					rx: core.delta(t && t.rx, p && p.rx, sec, 120),
					tx: core.delta(t && t.tx, p && p.tx, sec, 120),
					h: []
				};
			});
			deviceBase = s;
		}
		return fallbackDeviceRates;
	}

	function updateView(s) {
		ensureSkeleton();
		var rates = (s === latest)
			? (samples.length ? samples[samples.length - 1] : { rx: null, tx: null })
			: ingestSamples(s);

		latest = s;

		var modelName = (s.board && s.board.model) || 'OpenWrt';
		setText(ui.modelEl, modelName);
		ui.modelEl.title = modelName;

		var wanSummary = core.summarizeWans(s.wans, s.wan, selectedWanName);
		var isMultiWan = wanSummary.total > 1;
		var activeWan = wanSummary.active;
		selectedWanName = wanSummary.selectedName;
		var activeNat = isMultiWan
			? (activeWan && activeWan.nat)
			: ((activeWan && activeWan.nat !== undefined) ? activeWan.nat : s.nat);
		var uplink = core.uplink(activeWan || s.wan);

		ui.statusEl.classList.toggle('is-down', wanSummary.state === 'down');
		ui.statusEl.classList.toggle('is-warn', wanSummary.state === 'partial');
		ui.statusDot.classList.toggle('is-down', wanSummary.state === 'down');
		ui.statusDot.classList.toggle('is-warn', wanSummary.state === 'partial');
		var statusWanText;
		if (isMultiWan) {
			if (wanSummary.state === 'ok')
				statusWanText = wanSummary.total === 2 ? _('Both WANs online', 'maofan') : (_('WANs online (', 'maofan') + wanSummary.online + '/' + wanSummary.total + ')');
			else if (wanSummary.state === 'partial')
				statusWanText = _('Some WANs online (', 'maofan') + wanSummary.online + '/' + wanSummary.total + ' · ' + wanSummary.offlineNames.join(', ') + (' ' + _('offline)', 'maofan'));
			else
				statusWanText = _('All WANs disconnected', 'maofan');
		} else {
			statusWanText = uplink.status;
		}
		setText(ui.statusWanText, statusWanText);
		setText(ui.wanIpLabel, uplink.ipLabel);
		setText(ui.natTitleEl, isMultiWan ? _('NAT type', 'maofan') : uplink.natTitle);
		setText(ui.statusDevText, _('Online clients: %d', 'maofan').format((s.clients || []).length));
		setText(ui.statusUptimeText, (_('Uptime', 'maofan') + ' ') + formatUptime(s.uptime));

		if (errorText) {
			setText(ui.errorEl, errorText);
			ui.errorEl.style.display = '';
		} else {
			ui.errorEl.style.display = 'none';
		}

		// KPI: Download & Upload with separated numeric/unit typography
		var downP = core.rateParts(rates.rx);
		setText(ui.downNum, downP.num);
		setText(ui.downUnit, downP.unit);

		var upP = core.rateParts(rates.tx);
		setText(ui.upNum, upP.num);
		setText(ui.upUnit, upP.unit);

		if (!isMultiWan) {
			ui.downNote.className = 'mf-note';
			ui.upNote.className = 'mf-note';
			setText(ui.downNote, uplink.rxNote);
			setText(ui.upNote, uplink.txNote);
			ui.downNote.removeAttribute('title');
			ui.upNote.removeAttribute('title');
		} else {
			var downParts = [];
			var upParts = [];
			var hasPerWanRate = false;
			wanSummary.list.forEach(function(w) {
				var lbl = w.label || w.name;
				if (!w.up) {
					downParts.push(lbl + (' ' + _('offline', 'maofan')));
					upParts.push(lbl + (' ' + _('offline', 'maofan')));
				} else if (w.rate && w.rate.rx != null) {
					hasPerWanRate = true;
					downParts.push(lbl + ' ' + core.rate(w.rate.rx));
					upParts.push(lbl + ' ' + core.rate(w.rate.tx));
				}
			});
			ui.downNote.className = 'mf-note mf-kpi-note-multi';
			ui.upNote.className = 'mf-note mf-kpi-note-multi';
			var downNoteText = hasPerWanRate ? downParts.join(' · ') : _('Combined WAN receive rate', 'maofan');
			var upNoteText = hasPerWanRate ? upParts.join(' · ') : _('Combined WAN transmit rate', 'maofan');
			setText(ui.downNote, downNoteText);
			setText(ui.upNote, upNoteText);
			ui.downNote.title = downNoteText;
			ui.upNote.title = upNoteText;
		}

		// KPI: Connections with progress bar
		var cCount = s.connections && s.connections.count;
		var cMax = s.connections && s.connections.max;
		setText(ui.connNum, cCount == null ? '—' : cCount.toLocaleString());
		setText(ui.connMax, cMax ? (' / ' + cMax.toLocaleString()) : '');
		var cPct = (cCount != null && cMax > 0) ? Math.min(100, (cCount / cMax) * 100) : 0;
		ui.connFill.style.width = Math.max(cPct > 0 ? 2 : 0, cPct).toFixed(1) + '%';
		ui.connFill.className = 'mf-bar-fill ' + (cPct >= 85 ? 'mf-bar-danger' : (cPct >= 65 ? 'mf-bar-warn' : 'mf-bar-down'));
		setText(ui.connPct, cPct < 1 && cPct > 0 ? cPct.toFixed(1) + '%' : Math.round(cPct) + '%');

		// KPI: NAT badge (unified Chinese labels, no hover tooltip)
		var natMap = {
			open: { text: _('Public IP', 'maofan'), cls: 'ok' },
			'full-cone': { text: _('NAT1 · Full cone', 'maofan'), cls: 'ok' },
			restricted: { text: _('NAT2 · Restricted cone', 'maofan'), cls: 'info' },
			'port-restricted': { text: _('NAT3 · Port restricted', 'maofan'), cls: 'warn' },
			symmetric: { text: _('NAT4 · Symmetric', 'maofan'), cls: 'danger' },
			unknown: { text: _('Inconclusive', 'maofan'), cls: 'muted' }
		};
		var natInfo;
		if (s.nat_running)
			natInfo = { text: _('Testing…', 'maofan'), cls: 'info' };
		else if (activeNat && s.time - activeNat.time > 86400)
			natInfo = { text: _('Test expired', 'maofan'), cls: 'muted' };
		else
			natInfo = natMap[(activeNat || {}).type] || { text: _('Not tested', 'maofan'), cls: 'muted' };

		var longNatBadge = natInfo.text.length >= 16;
		ui.natBadge.className = 'mf-badge ' + natInfo.cls + (longNatBadge ? ' is-compact' : '');
		setText(ui.natBadge, natInfo.text);
		var natScope = isMultiWan ? (activeWan.label || activeWan.name) : uplink.natNote;
		var natNote = natScope + ' · ' + (s.nat_running ? _('Testing', 'maofan') : ((!activeWan || !activeWan.up) ? _('No connection', 'maofan') : _('Not run', 'maofan')));
		if (activeNat && activeNat.time) {
			var ageMin = Math.max(0, Math.floor((s.time - activeNat.time) / 60));
			var ageText = ageMin < 1 ? _('Just now', 'maofan') : (ageMin < 60 ? (ageMin + (' ' + _('min ago', 'maofan'))) : (Math.floor(ageMin / 60) + (' ' + _('h ago', 'maofan'))));
			natNote = natScope + ' · ' + ageText;
		}
		setText(ui.natNote, natNote);
		ui.natBtn.disabled = !s.stun || !wanSummary.online || !!s.nat_running;
		ui.natBtn.classList.toggle('is-spinning', !!s.nat_running);
		ui.natCard.removeAttribute('title');

		renderTrafficChart();

		// Hardware ports full-width bar
		updatePorts(s.ports, s.usb_ports);

		// An active DHCP or static uplink is as healthy as PPPoE.
		if (isMultiWan) {
			var tabsSig = wanSummary.list.map(function(w) {
				return w.name + ':' + (w.up ? 1 : 0) + ':' + (w === activeWan ? 1 : 0);
			}).join('|');
			if (ui.wanTabsEl.dataset.sig !== tabsSig) {
				ui.wanTabsEl.dataset.sig = tabsSig;
				ui.wanTabsEl.replaceChildren.apply(ui.wanTabsEl, wanSummary.list.map(function(w) {
					var active = w === activeWan;
					var btn = el('button', 'mf-seg-btn mf-wan-tab-btn' + (active ? ' is-active' : ''));
					btn.type = 'button';
					btn.title = w.name + (w.up ? (' ' + _('(online)', 'maofan')) : (' ' + _('(offline)', 'maofan')));
					add(btn, [
						el('i', 'mf-wan-tab-dot ' + (w.up ? 'is-up' : 'is-down')),
						el('span', '', w.label || w.name)
					]);
					btn.onclick = function() {
						selectedWanName = w === wanSummary.primary ? null : w.name;
						if (latest)
							updateView(latest);
					};
					return btn;
				}));
			}
			ui.wanTabsEl.style.display = '';
		} else {
			ui.wanTabsEl.style.display = 'none';
		}

		var wanUp = !!(activeWan && activeWan.up);
		ui.wanProtoPill.classList.toggle('is-down', !wanUp);
		ui.wanProtoDot.classList.toggle('is-up', wanUp);
		setText(ui.wanProtoText, !wanUp ? _('No connection', 'maofan') : (uplink.proto || formatWanProto(activeWan && activeWan.proto)));
		ui.wanProtoPill.title = uplink.role === 'lan'
			? ((_('LAN uplink ·', 'maofan') + ' ') + formatWanProto(activeWan && activeWan.proto))
			: ((_('Protocol:', 'maofan') + ' ') + formatWanProto(activeWan && activeWan.proto));
		setText(ui.wanIpEl, activeWan && activeWan.ip);
		setText(ui.pubIpEl, activeNat && activeNat.public_ip);
		setText(ui.gwEl, activeWan && activeWan.gateway);
		var lat = activeWan && activeWan.gateway_latency_ms;
		var miss = activeWan && activeWan.gateway_latency_miss;
		ui.gwLatPill.parentNode.style.display = !wanUp || (lat == null && miss == null) ? 'none' : '';
		if (lat != null && Number.isFinite(lat)) {
			var latText = lat < 1 ? '<1 ms' : (Math.round(lat) + ' ms');
			var latCls = lat <= 15 ? 'ok' : (lat <= 50 ? 'warn' : 'danger');
			ui.gwLatPill.className = 'mf-badge-sm mf-gw-lat-pill ' + latCls;
			setText(ui.gwLatPill, latText);
			ui.gwLatPill.title = _('ICMP round trip to gateway %s', 'maofan').format(activeWan.gateway);
		} else {
			ui.gwLatPill.className = 'mf-badge-sm muted mf-gw-lat-pill';
			var noReply = miss >= 3;
			setText(ui.gwLatPill, noReply ? _('No reply', 'maofan') : _('Testing', 'maofan'));
			ui.gwLatPill.title = noReply
				? _('Gateway did not respond to ICMP probes', 'maofan')
				: _('Awaiting gateway latency measurement', 'maofan');
		}
		var dnsList = ((activeWan && activeWan.dns) || []).slice(0, 2);
		var dnsKey = dnsList.join(',');
		if (ui.dnsEl.dataset.dnsKey !== dnsKey) {
			ui.dnsEl.dataset.dnsKey = dnsKey;
			if (dnsList.length) {
				ui.dnsEl.replaceChildren.apply(ui.dnsEl, dnsList.map(function(ip) {
					return el('span', 'mf-dns-chip', ip);
				}));
			} else {
				ui.dnsEl.replaceChildren(el('span', 'mf-row-val is-muted', '—'));
			}
		}
		var v6Addr = (activeWan && activeWan.ipv6_addr) || null;
		var v6Prefix = (activeWan && activeWan.ipv6_prefix) || null;
		var v6Primary = v6Addr || v6Prefix || (activeWan && activeWan.ipv6) || null;
		var v6Key = (v6Primary || '') + '|' + (v6Prefix || '');
		if (ui.ipv6El.dataset.v6Key !== v6Key) {
			ui.ipv6El.dataset.v6Key = v6Key;
			if (v6Primary) {
				var addrBtn = el('button', 'mf-ipv6-addr', v6Primary);
				addrBtn.type = 'button';
				addrBtn.title = _('Copy IPv6 address', 'maofan');
				addrBtn.onclick = function() {
					copyText(v6Primary).then(function(ok) {
						if (!ok) return;
						var orig = v6Primary;
						addrBtn.classList.add('is-copied');
						setText(addrBtn, _('Copied ✓', 'maofan'));
						setTimeout(function() {
							addrBtn.classList.remove('is-copied');
							setText(addrBtn, orig);
						}, 1400);
					});
				};
				var nodes = [addrBtn];
				if (v6Prefix && v6Prefix !== v6Primary) {
					var prefBtn = el('button', 'mf-ipv6-prefix', 'PD ' + v6Prefix);
					prefBtn.type = 'button';
					prefBtn.title = _('Copy delegated IPv6 prefix', 'maofan');
					prefBtn.onclick = function() {
						copyText(v6Prefix).then(function(ok) {
							if (!ok) return;
							var origP = 'PD ' + v6Prefix;
							prefBtn.classList.add('is-copied');
							setText(prefBtn, _('Prefix copied ✓', 'maofan'));
							setTimeout(function() {
								prefBtn.classList.remove('is-copied');
								setText(prefBtn, origP);
							}, 1400);
						});
					};
					nodes.push(prefBtn);
				}
				ui.ipv6El.replaceChildren.apply(ui.ipv6El, nodes);
			} else {
				ui.ipv6El.replaceChildren(el('span', 'mf-row-val is-muted', _('No address', 'maofan')));
			}
		}

		var status = core.ipStatus(activeWan, activeNat, s.time);
		ui.pubIpEl.title = status.text;

		// Clients (Online & Offline)
		var acc = s.accounting || {};
		var wiredAccounting = acc.available && acc.source !== 'station';
		var periodLabel = acc.period ? _(acc.period, 'maofan') : _('This month', 'maofan');
		setText(ui.periodBtnMonth, periodLabel);
		ui.periodBtnMonth.classList.toggle('is-active', trafficPeriodMode === 'period');
		ui.periodBtnToday.classList.toggle('is-active', trafficPeriodMode === 'today');
		setText(ui.totalColTh, trafficPeriodMode === 'today' ? _('Traffic today', 'maofan') : _('Traffic (%s)', 'maofan').format(periodLabel));

		var totals = acc.totals || {};
		var todayTotals = acc.today || {};
		var dailyDates = (acc.daily && acc.daily.dates) || [];
		var dailyByMac = (acc.daily && acc.daily.by_mac) || {};
		var deviceRates = resolveDeviceRates(s);

		function wrapClientItem(client, isOff) {
			var t = totals[client.mac];
			var r = isOff ? {} : (s._stationRates[client.mac] || deviceRates[client.mac] || {});
			return {
				client: client,
				t: t,
				todayT: todayTotals[client.mac] || (wiredAccounting ? { rx: 0, tx: 0 } : null),
				nowSec: s.time,
				periodLabel: periodLabel,
				dailyDates: dailyDates,
				dailySeries: dailyByMac[client.mac] || [],
				rx: r.rx,
				tx: r.tx,
				stationRate: !!r.sample,
				history: r.h || []
			};
		}

		function itemTrafficBytes(item) {
			var total = trafficPeriodMode === 'today' ? item.todayT : item.t;
			return total ? total.rx + total.tx : 0;
		}
		function compareClientName(a, b) {
			var na = String((a.client && a.client.name) || '').toLowerCase();
			var nb = String((b.client && b.client.name) || '').toLowerCase();
			if (na !== nb) return na < nb ? -1 : 1;
			var ia = String((a.client && a.client.ip) || '');
			var ib = String((b.client && b.client.ip) || '');
			return ia < ib ? -1 : (ia > ib ? 1 : 0);
		}

		// #36: Sort modes (rate with 10 KB/s idle anti-jitter floor, traffic, or fixed name)
		var IDLE_RATE_FLOOR = 10240;
		var onlineList = (s.clients || []).map(function(c) { return wrapClientItem(c, false); }).sort(function(a, b) {
			if (clientSortMode === 'name')
				return compareClientName(a, b);
			if (clientSortMode === 'traffic') {
				var td = itemTrafficBytes(b) - itemTrafficBytes(a);
				return td !== 0 ? td : compareClientName(a, b);
			}
			var ra = (a.rx || 0) + (a.tx || 0);
			var rb = (b.rx || 0) + (b.tx || 0);
			var effA = ra >= IDLE_RATE_FLOOR ? ra : 0;
			var effB = rb >= IDLE_RATE_FLOOR ? rb : 0;
			if (effB !== effA)
				return effB - effA;
			var diffT = itemTrafficBytes(b) - itemTrafficBytes(a);
			return diffT !== 0 ? diffT : compareClientName(a, b);
		});

		var offlineList = (s.offline_clients || []).map(function(c) { return wrapClientItem(c, true); });
		allDeviceList = onlineList.concat(offlineList);

		setText(ui.tabOnlineBtn, (_('Online', 'maofan') + ' ') + onlineList.length);
		setText(ui.tabOfflineBtn, (_('Offline', 'maofan') + ' ') + offlineList.length);
		ui.tabOnlineBtn.classList.toggle('is-active', clientTabMode === 'online');
		ui.tabOfflineBtn.classList.toggle('is-active', clientTabMode === 'offline');
		Object.keys(ui.sortBtns).forEach(function(k) {
			ui.sortBtns[k].btn.classList.toggle('is-active', clientSortMode === k);
		});
		if (ui.sortBtns[clientSortMode])
			setText(ui.sortLabelEl, ui.sortBtns[clientSortMode].shortLabel);

		var isOfflineTab = clientTabMode === 'offline';
		ui.sortWrap.style.display = isOfflineTab ? 'none' : '';
		var activeList = isOfflineTab ? offlineList : onlineList;
		if (wifiFilter && !(s.radios || []).some(function(r) { return core.wifiMatches(r, wifiFilter); }))
			wifiFilter = null;
		if (!isOfflineTab && wifiFilter) {
			activeList = onlineList.filter(function(item) {
				return core.wifiMatches(item.client && item.client.wireless, wifiFilter);
			});
			setText(ui.wifiFilterText, _('Showing clients on', 'maofan') + ' ' + (wifiFilter.ssid || wifiFilter.device) +
				(wifiFilter.band ? ' · ' + wifiFilter.band : '') + ' · ' +
				(activeList.length === 1 ? _('1 client', 'maofan') : _('%d clients', 'maofan').format(activeList.length)));
			ui.wifiFilterBar.style.display = '';
		} else {
			ui.wifiFilterBar.style.display = 'none';
		}
		updateDevicesTable(activeList, isOfflineTab, s.time);
		setText(ui.emptyClientsEl, isOfflineTab ? _('No offline clients', 'maofan') : (wifiFilter ? _('No online clients on this wireless network', 'maofan') : _('No online clients', 'maofan')));
		ui.emptyClientsEl.style.display = activeList.length ? 'none' : '';
		ui.nlbwNoticeEl.style.display = wiredAccounting ? 'none' : '';
		var offFeat = (s.features && s.features.offload) || {};
		var hasBypassAccel = offFeat.mode === 'hw' || offFeat.mode === 'sfe' || !!offFeat.hw_flows;
		if (hasBypassAccel && !ui.isOffloadDismissed()) {
			setText(ui.offloadNoticeText, _('Offloading may affect per-device rates and totals. Statistics are kept in RAM until reboot.', 'maofan'));
			ui.offloadNoticeEl.style.display = '';
		} else {
			ui.offloadNoticeEl.style.display = 'none';
		}

		// Router hardware status
		var prev = s._previous || null;
		var cpuVal = core.cpu(s.cpu, prev && prev.cpu);
		if (cpuVal == null && s.cpu_percent != null)
			cpuVal = s.cpu_percent;
		setText(ui.cpuPctEl, cpuVal == null ? '—' : cpuVal.toFixed(0) + '%');
		var activeSegs = cpuVal == null ? 0 : Math.max(cpuVal > 0 ? 1 : 0, Math.round((cpuVal / 100) * ui.cpuSegs.length));
		var cpuTone = cpuVal >= 80 ? 'danger' : (cpuVal >= 60 ? 'warn' : 'down');
		ui.cpuSegs.forEach(function(seg, idx) {
			seg.className = 'mf-cpu-seg' + (idx < activeSegs ? (' is-on tone-' + cpuTone) : '');
		});
		var cpuSpecParts = [];
		if (s.cpu_cores) cpuSpecParts.push(s.cpu_cores + (' ' + _('cores', 'maofan')));
		if (s.cpu_freq_mhz) {
			cpuSpecParts.push(s.cpu_freq_mhz >= 1000
				? (s.cpu_freq_mhz / 1000).toFixed(1) + ' GHz'
				: s.cpu_freq_mhz + ' MHz');
		}
		setText(ui.cpuSpecEl, cpuSpecParts.join(' · ') || '—');

		function formatUsedTotal(used, total) {
			if (used == null || total == null)
				return '—';
			var uStr = core.bytes(used);
			var tStr = core.bytes(total);
			var um = /^([0-9.]+)\s*(\S+)$/.exec(uStr);
			var tm = /^([0-9.]+)\s*(\S+)$/.exec(tStr);
			if (um && tm && um[2] === tm[2])
				return um[1] + ' / ' + tm[1] + ' ' + tm[2];
			return uStr + ' / ' + tStr;
		}

		var memory = s.memory || {};
		var memAvail = memory.available == null ? memory.free : memory.available;
		var memUsedBytes = memory.total && memAvail != null ? Math.max(0, memory.total - memAvail) : null;
		var memPct = (memory.total && memUsedBytes != null) ? (memUsedBytes / memory.total) * 100 : null;
		setText(ui.memPctEl, memPct == null ? '—' : memPct.toFixed(0) + '%');
		ui.memBarFill.style.width = memPct == null ? '0%' : Math.min(100, memPct).toFixed(1) + '%';
		ui.memBarFill.className = 'mf-bar-fill ' + (memPct >= 85 ? 'mf-bar-danger' : (memPct >= 70 ? 'mf-bar-warn' : 'mf-bar-down'));
		setText(ui.memDetailEl, formatUsedTotal(memUsedBytes, memory.total));
		if (memUsedBytes != null && memory.total)
			ui.memDetailEl.title = (_('Used', 'maofan') + ' ') + core.bytes(memUsedBytes) + (' ' + _('· Free', 'maofan') + ' ') + core.bytes(memAvail) + (' ' + _('· Total', 'maofan') + ' ') + core.bytes(memory.total);

		var storage = s.storage;
		var availBytes = storage ? storage.bavail * storage.frsize : null;
		var totalBytes = (storage && storage.btotal) ? storage.btotal * storage.frsize : null;
		var usedStorageBytes = (totalBytes != null && availBytes != null) ? Math.max(0, totalBytes - availBytes) : null;
		var storageLow = availBytes != null && availBytes < 2 * 1048576;
		var usedStoragePct = (totalBytes && usedStorageBytes != null)
			? Math.min(100, Math.max(2, (usedStorageBytes / totalBytes) * 100))
			: null;
		setText(ui.storagePctEl, usedStoragePct != null ? usedStoragePct.toFixed(0) + '%' : '—');
		ui.storageFill.style.width = usedStoragePct != null ? usedStoragePct.toFixed(1) + '%' : '0%';
		ui.storageFill.className = 'mf-bar-fill ' + (storageLow ? 'mf-bar-danger' : (usedStoragePct >= 80 ? 'mf-bar-warn' : 'mf-bar-down'));
		var storageText = (usedStorageBytes != null && totalBytes)
			? (formatUsedTotal(usedStorageBytes, totalBytes) + (storageLow ? (' ' + _('(low space)', 'maofan')) : ''))
			: (availBytes != null ? ((_('Free', 'maofan') + ' ') + core.bytes(availBytes)) : '—');
		setText(ui.storageValEl, storageText);
		ui.storageValEl.className = 'mf-note mf-hw-right' + (storageLow ? ' is-warn' : '');
		if (usedStorageBytes != null && totalBytes)
			ui.storageValEl.title = (_('Used', 'maofan') + ' ') + core.bytes(usedStorageBytes) + (' ' + _('· Free', 'maofan') + ' ') + core.bytes(availBytes) + (' ' + _('· Total', 'maofan') + ' ') + core.bytes(totalBytes);

		// Temperature display: 'grid' (default classic 2-col) or 'stack' (B-mode aligned with CPU/Mem/Storage)
		var tempLayout = (s.settings && s.settings.temp_layout === 'stack') ? 'stack' : 'grid';
		var temps = s.temperatures || { cpu: s.temperature, wifi: null, wifi_details: [] };
		var tempNodes = [];
		function makeTempGauge(gridLabel, stackLabel, val, tip) {
			var lvl = val >= 75 ? 'danger' : (val >= 62 ? 'warn' : 'ok');
			var pct = Math.max(8, Math.min(100, ((val - 20) / 70) * 100));
			var fill = el('div', 'mf-temp-fill');
			fill.style.clipPath = 'inset(0 ' + (100 - pct).toFixed(1) + '% 0 0 round 999px)';
			var gauge;
			if (tempLayout === 'stack') {
				gauge = add(el('div', 'mf-temp-gauge tone-' + lvl), [
					el('strong', 'mf-temp-v', val.toFixed(1) + '℃'),
					add(el('div', 'mf-temp-track'), [fill]),
					el('span', 'mf-temp-k', stackLabel)
				]);
			} else {
				gauge = add(el('div', 'mf-temp-gauge tone-' + lvl), [
					add(el('div', 'mf-temp-g-head'), [
						el('span', 'mf-temp-k', gridLabel),
						el('strong', 'mf-temp-v', val.toFixed(1) + '℃')
					]),
					add(el('div', 'mf-temp-track'), [fill])
				]);
			}
			if (tip) gauge.title = tip;
			return gauge;
		}
		if (temps.cpu != null)
			tempNodes.push(makeTempGauge('CPU', _('CPU cores', 'maofan'), temps.cpu, _('CPU temperature', 'maofan')));
		if (temps.wifi != null) {
			var wTip = (temps.wifi_details || []).map(function(d) {
				return d.band + ': ' + d.temp + '℃';
			}).join(' · ');
			tempNodes.push(makeTempGauge('Wi-Fi', _('Wi-Fi radio', 'maofan'), temps.wifi, (wTip ? (wTip + ' · ') : '') + _('Radio temperature', 'maofan')));
		}
		if (!tempNodes.length)
			tempNodes.push(el('span', 'mf-note', _('No temperature sensor', 'maofan')));
		ui.hwCard.classList.toggle('is-temp-stack', tempLayout === 'stack');
		ui.tempGrid.className = 'mf-temp-grid' + (tempLayout === 'stack' ? ' is-stack' : (tempNodes.length <= 1 ? ' is-single' : ''));
		ui.tempGrid.replaceChildren.apply(ui.tempGrid, tempNodes);

		// 3-column Acceleration, Congestion Control & FullCone status tiles (hw=green, sw/sfe=yellow, off=dashed gray)
		var feat = s.features || {};
		function makeFeatTile(title, valueText, stateCls, tip) {
			var tile = add(el('div', 'mf-feat-tile ' + stateCls), [
				el('span', 'mf-feat-k', title),
				add(el('div', 'mf-feat-v-row'), [
					el('i', 'mf-feat-dot'),
					el('span', 'mf-feat-v', valueText)
				])
			]);
			if (tip) tile.title = tip;
			return tile;
		}
		var off = feat.offload || {};
		var status = core.offloadStatus(off);
		var cca = feat.congestion || {};
		var ccaAlgoRaw = cca.algo ? String(cca.algo).toLowerCase() : '';
		var ccaAlgo = ccaAlgoRaw ? ccaAlgoRaw.toUpperCase() : _('Unknown', 'maofan');
		var ccaCls = cca.enabled ? 'is-on' : (ccaAlgoRaw === 'cubic' ? 'is-info' : 'is-off');
		var fc = feat.fullcone || {};
		var fcOn = !!fc.enabled;

		ui.featuresWrap.replaceChildren(
			makeFeatTile(_('Flow offload', 'maofan'), status.text, status.tone, status.hint),
			makeFeatTile(_('Congestion control', 'maofan'), ccaAlgo, ccaCls, _('TCP congestion control algorithm', 'maofan')),
			makeFeatTile('FullCone NAT', fcOn ? _('Configured', 'maofan') : _('Not configured', 'maofan'), fcOn ? 'is-info' : 'is-off', _('IPv4 full-cone NAT configuration', 'maofan'))
		);
		ui.featuresWrap.style.display = '';

		updateRadios(s.radios);
	}

	function schedule(ms) {
		clearTimeout(timer);
		if (!stopped)
			timer = setTimeout(tick, ms);
	}

	async function tick() {
		if (stopped || busy)
			return;
		if (document.hidden) {
			schedule(5000);
			return;
		}
		busy = true;
		var myEpoch = settingsEpoch;
		var t0 = Date.now();
		try {
			var askHistory = needHistory;
			var s = await api.snapshot(askHistory);
			if (myEpoch !== settingsEpoch)
				return;
			if (!s || !s.board || !s.wan)
				throw Error(_('Data service unavailable', 'maofan'));
			errorText = '';
			s._previous = last;
			s._stationRates = core.stationRates(s, last && last._stationRates);
			updateView(s);
			last = Object.assign({}, s, { _previous: null, history: null });
			lastTickTime = s.time || Math.floor(Date.now() / 1000);
			if (first && window.location && window.location.hash === '#settings') {
				if (window.history && window.history.replaceState)
					window.history.replaceState(null, '', window.location.pathname + window.location.search);
				if (settingsModal)
					settingsModal.open();
			}
			first = false;
		} catch (e) {
			if (myEpoch !== settingsEpoch)
				return;
			errorText = (_('Refresh failed:', 'maofan') + ' ') + (e.message || e);
			if (latest) {
				updateView(latest);
			} else {
				root.replaceChildren(el('div', 'mf-notice warn', errorText));
			}
		} finally {
			busy = false;
			// #39: keep 3s refresh on fast routers, gently adapt on slower CPUs
			var elapsed = Math.max(0, Date.now() - t0);
			var nextMs = Math.max(3000, Math.min(10000, Math.round(elapsed * 2.5)));
			schedule(myEpoch !== settingsEpoch ? 80 : nextMs);
		}
	}

	root.appendChild(el('p', 'mf-note', _('Loading router data…', 'maofan')));
	tick();
	return cleanup;
}

return baseclass.extend({ mount: mount });
