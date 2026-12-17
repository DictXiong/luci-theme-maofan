'use strict';
'require baseclass';
'require maofan.core as core';

var SVG_NS = 'http://www.w3.org/2000/svg';

var ICON_CHOICES = [
	{ key: 'auto', label: _('Automatic', 'maofan') },
	{ key: 'phone', label: _('Phone', 'maofan') },
	{ key: 'laptop', label: _('Laptop', 'maofan') },
	{ key: 'desktop', label: _('Desktop', 'maofan') },
	{ key: 'tablet', label: _('Tablet', 'maofan') },
	{ key: 'tv', label: _('TV', 'maofan') },
	{ key: 'nas', label: 'NAS' },
	{ key: 'router', label: _('Router / AP', 'maofan') },
	{ key: 'speaker', label: _('Speaker', 'maofan') },
	{ key: 'game', label: _('Console', 'maofan') },
	{ key: 'camera', label: _('Camera', 'maofan') },
	{ key: 'printer', label: _('Printer', 'maofan') },
	{ key: 'ac', label: _('Appliance', 'maofan') },
	{ key: 'docker', label: _('Container / VM', 'maofan') },
	{ key: 'iot', label: _('Smart home', 'maofan') }
];

var EXTRA_ICONS = {
	close: 'M6 6l12 12M18 6L6 18',
	copy: 'M9 9h10v11H9zM5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1',
	edit: 'M4 20h4l10.5-10.5a2.1 2.1 0 0 0-3-3L5 17v3zM13.5 6.5l4 4',
	pause: 'M8 5v14M16 5v14',
	play: 'M7 5l12 7-12 7V5z',
	search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM20 20l-4.2-4.2',
	settings: 'M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7zM19.4 15a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-1.8-.3 1.6 1.6 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.6 1.6 0 0 0-1-1.5 1.6 1.6 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.6 1.6 0 0 0 .3-1.8 1.6 1.6 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.6 1.6 0 0 0 1.5-1 1.6 1.6 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.6 1.6 0 0 0 1.8.3h.1a1.6 1.6 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.6 1.6 0 0 0 1 1.5 1.6 1.6 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0-.3 1.8v.1a1.6 1.6 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.6 1.6 0 0 0-1.5 1z',
	sparkles: 'M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3z',
	desktop: 'M3 5a1.5 1.5 0 0 1 1.5-1.5h10A1.5 1.5 0 0 1 16 5v7a1.5 1.5 0 0 1-1.5 1.5h-10A1.5 1.5 0 0 1 3 12V5zM7 17.5h5M9.5 13.5v4M19 4h1.5a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H19a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1zM19.8 8h.01',
	camera: 'M3 8a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8zM16 10l5-3v10l-5-3M9.5 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4z',
	printer: 'M6 9V4h12v5M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2M6 14h12v6H6v-6zM17 12h.01',
	ac: 'M3 6a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6zM6 9h12M8 16c0 1.4-1 2.2-1 3.5M12 16c0 1.4-1 2.2-1 3.5M16 16c0 1.4-1 2.2-1 3.5',
	docker: 'M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3zM12 12l8-4.5M12 12v9M12 12L4 7.5',
	game: 'M6 9h12a4 4 0 0 1 3.9 4.8l-.8 3.6A2.5 2.5 0 0 1 18.7 19c-.9 0-1.7-.4-2.2-1.1L15 16H9l-1.5 1.9A2.7 2.7 0 0 1 5.3 19a2.5 2.5 0 0 1-2.4-1.6l-.8-3.6A4 4 0 0 1 6 9zM8 12v3M6.5 13.5h3M15.5 12.5h.01M17.5 14.5h.01',
	iot: 'M4 10.5L12 4l8 6.5V19a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 19v-8.5zM9.5 15a3.5 3.5 0 0 1 5 0M12 17.5h.01',
	graph: 'M4 5.5A1.5 1.5 0 0 1 5.5 4h3A1.5 1.5 0 0 1 10 5.5v3A1.5 1.5 0 0 1 8.5 10h-3A1.5 1.5 0 0 1 4 8.5v-3zM4 15.5A1.5 1.5 0 0 1 5.5 14h3A1.5 1.5 0 0 1 10 15.5v3A1.5 1.5 0 0 1 8.5 20h-3A1.5 1.5 0 0 1 4 18.5v-3zM14 10.5A1.5 1.5 0 0 1 15.5 9h3A1.5 1.5 0 0 1 20 10.5v3a1.5 1.5 0 0 1-1.5 1.5h-3a1.5 1.5 0 0 1-1.5-1.5v-3zM10 7c2 0 2 5 4 5M10 17c2 0 2-5 4-5',
	list: 'M4 6h16M4 12h16M4 18h16',
	sliders: 'M4 7h16M4 17h16M9 4v6M15 14v6',
	chevDown: 'M6 9l6 6 6-6'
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

function setChildren(parent, children) {
	parent.replaceChildren.apply(parent, (children || []).filter(Boolean));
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

function copyText(text, triggerEl) {
	if (!text)
		return;
	function showCopied() {
		if (!triggerEl)
			return;
		triggerEl.classList.add('is-copied');
		clearTimeout(triggerEl._copyTimer);
		triggerEl._copyTimer = setTimeout(function() {
			triggerEl.classList.remove('is-copied');
		}, 1400);
	}
	if (navigator.clipboard && navigator.clipboard.writeText) {
		navigator.clipboard.writeText(text).then(showCopied, fallbackCopy);
	} else {
		fallbackCopy();
	}
	function fallbackCopy() {
		var ta = document.createElement('textarea');
		ta.value = text;
		ta.style.position = 'fixed';
		ta.style.opacity = '0';
		document.body.appendChild(ta);
		ta.select();
		try {
			document.execCommand('copy');
			showCopied();
		} catch (e) {}
		ta.remove();
	}
}

function formatLastSeenText(ts, nowSec) {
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

function formatDuration(sec) {
	if (sec == null || !Number.isFinite(sec) || sec < 0)
		return '—';
	var d = Math.floor(sec / 86400);
	var h = Math.floor((sec % 86400) / 3600);
	var m = Math.floor((sec % 3600) / 60);
	if (d > 0)
		return d + (' ' + _('d', 'maofan') + ' ') + h + (' ' + _('h', 'maofan'));
	if (h > 0)
		return h + (' ' + _('h', 'maofan') + ' ') + m + (' ' + _('min', 'maofan'));
	return Math.max(1, m) + (' ' + _('min', 'maofan'));
}

function formatStateLabel(entry) {
	var s = String(entry.state || '').toUpperCase();
	if (s === 'ESTABLISHED')
		return { text: _('Established', 'maofan'), cls: 'ok' };
	if (s === 'ASSURED' || s === 'ACTIVE')
		return { text: _('Active', 'maofan'), cls: 'ok' };
	if (s === 'TIME_WAIT' || s === 'CLOSE_WAIT' || s === 'FIN_WAIT' || s === 'LAST_ACK' || s === 'CLOSE')
		return { text: _('Closing', 'maofan'), cls: 'warn' };
	if (s === 'SYN_SENT' || s === 'SYN_RECV')
		return { text: _('Connecting', 'maofan'), cls: 'info' };
	return { text: s || _('Active', 'maofan'), cls: 'muted' };
}

function signalQuality(dbm) {
	if (dbm == null)
		return { bars: 0, text: _('Unknown', 'maofan'), cls: 'muted' };
	if (dbm >= -60)
		return { bars: 4, text: _('Excellent', 'maofan'), cls: 'ok' };
	if (dbm >= -70)
		return { bars: 3, text: _('Good', 'maofan'), cls: 'ok' };
	if (dbm >= -80)
		return { bars: 2, text: _('Fair', 'maofan'), cls: 'warn' };
	return { bars: 1, text: _('Weak', 'maofan'), cls: 'danger' };
}

function createSignalBarsSvg(bars, cls) {
	var svg = svgNode('svg', { viewBox: '0 0 20 16', 'aria-hidden': 'true', class: 'mf-sig-bars tone-' + cls });
	var heights = [4, 7, 10, 14];
	heights.forEach(function(h, idx) {
		svg.appendChild(svgNode('rect', {
			x: 1 + idx * 5,
			y: 15 - h,
			width: 3.4,
			height: h,
			rx: 1,
			class: idx < bars ? 'is-on' : 'is-off'
		}));
	});
	return svg;
}

function signalReading(dbm) {
	if (dbm == null)
		return el('span', 'mf-note', '—');
	var q = signalQuality(dbm);
	var node = add(el('span', 'mf-signal'), [
		createSignalBarsSvg(q.bars, q.cls), el('span', '', dbm + ' dBm')
	]);
	node.title = q.text;
	return node;
}

function createMiniAreaChart(history) {
	var W = 388, H = 96, X0 = 8, X1 = 380, Y0 = 10, Y1 = 86;
	var svg = svgNode('svg', { viewBox: '0 0 ' + W + ' ' + H, role: 'img', 'aria-label': _('Recent device traffic', 'maofan'), class: 'mf-drawer-chart-svg' });

	var defs = svgNode('defs');
	var gD = svgNode('linearGradient', { id: 'mf-dev-gd', x1: '0', y1: '0', x2: '0', y2: '1' });
	gD.appendChild(svgNode('stop', { offset: '0%', 'stop-color': 'var(--mf-down)', 'stop-opacity': '0.28' }));
	gD.appendChild(svgNode('stop', { offset: '100%', 'stop-color': 'var(--mf-down)', 'stop-opacity': '0.01' }));
	var gU = svgNode('linearGradient', { id: 'mf-dev-gu', x1: '0', y1: '0', x2: '0', y2: '1' });
	gU.appendChild(svgNode('stop', { offset: '0%', 'stop-color': 'var(--mf-up)', 'stop-opacity': '0.18' }));
	gU.appendChild(svgNode('stop', { offset: '100%', 'stop-color': 'var(--mf-up)', 'stop-opacity': '0.01' }));
	defs.appendChild(gD);
	defs.appendChild(gU);
	svg.appendChild(defs);

	for (var i = 0; i < 3; i++) {
		var gy = Y0 + (i / 2) * (Y1 - Y0);
		svg.appendChild(svgNode('line', {
			x1: X0, x2: X1, y1: gy.toFixed(1), y2: gy.toFixed(1),
			stroke: 'var(--mf-border)', 'stroke-dasharray': i === 2 ? '' : '3,3', 'stroke-width': 1
		}));
	}

	var pts = (history || []).filter(function(p) { return Array.isArray(p) && p.length >= 2; });
	if (pts.length < 2) {
		var empty = svgNode('text', { x: W / 2, y: 52, 'font-size': 11, 'text-anchor': 'middle', fill: 'var(--mf-muted)' });
		empty.textContent = _('Gathering traffic samples…', 'maofan');
		svg.appendChild(empty);
		return svg;
	}

	var max = 1;
	pts.forEach(function(p) {
		if (p[0] > max) max = p[0];
		if (p[1] > max) max = p[1];
	});

	[0, 1].forEach(function(idx) {
		var lineD = '';
		var firstX = X0, lastX = X1;
		pts.forEach(function(p, k) {
			var x = X0 + (k / (pts.length - 1)) * (X1 - X0);
			var y = Y1 - ((p[idx] || 0) / max) * (Y1 - Y0);
			if (k === 0) firstX = x;
			lastX = x;
			lineD += (k === 0 ? 'M' : 'L') + x.toFixed(1) + ',' + y.toFixed(1);
		});
		var areaD = lineD + 'L' + lastX.toFixed(1) + ',' + Y1 + 'L' + firstX.toFixed(1) + ',' + Y1 + 'Z';
		svg.appendChild(svgNode('path', {
			d: areaD,
			fill: idx === 0 ? 'url(#mf-dev-gd)' : 'url(#mf-dev-gu)'
		}));
		svg.appendChild(svgNode('path', {
			d: lineD,
			fill: 'none',
			stroke: idx === 0 ? 'var(--mf-down)' : 'var(--mf-up)',
			'stroke-width': 2,
			'stroke-linecap': 'round',
			'stroke-linejoin': 'round'
		}));
	});

	return svg;
}

function createDailyBarChart(dates, series) {
	var W = 388, H = 114, X0 = 8, X1 = 380, Y0 = 12, Y1 = 88;
	var wrap = el('div', 'mf-daily-chart-box');
	var svg = svgNode('svg', { viewBox: '0 0 ' + W + ' ' + H, role: 'img', 'aria-label': _('Daily traffic over the last 7 days', 'maofan'), class: 'mf-drawer-chart-svg mf-daily-svg' });
	var tip = el('div', 'mf-chart-tip mf-daily-tip');
	tip.style.display = 'none';

	for (var g = 0; g < 3; g++) {
		var gy = Y0 + (g / 2) * (Y1 - Y0);
		svg.appendChild(svgNode('line', {
			x1: X0, x2: X1, y1: gy.toFixed(1), y2: gy.toFixed(1),
			stroke: 'var(--mf-border)', 'stroke-dasharray': g === 2 ? '' : '3,3', 'stroke-width': 1
		}));
	}

	var rows = (series && series.length === 7)
		? series
		: [[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0]];
	var maxBytes = 0;
	rows.forEach(function(pair) {
		var rx = pair[0] || 0, tx = pair[1] || 0;
		if (rx > maxBytes) maxBytes = rx;
		if (tx > maxBytes) maxBytes = tx;
	});

	var hasAny = maxBytes > 0;
	if (!hasAny)
		maxBytes = 1;

	var slotW = (X1 - X0) / 7;
	var barW = 12;

	var hoverRect = svgNode('rect', {
		y: Y0 - 4,
		width: (slotW - 6).toFixed(1),
		height: (Y1 - Y0 + 8).toFixed(1),
		rx: 6,
		class: 'mf-daily-hover-bg'
	});
	hoverRect.style.display = 'none';
	svg.appendChild(hoverRect);

	function showDayTip(i, cx, dStr, shortLabel, rx, tx) {
		hoverRect.setAttribute('x', (X0 + slotW * i + 3).toFixed(1));
		hoverRect.style.display = '';

		var dateTitle = i === 6 && dStr ? ((_('Today ·', 'maofan') + ' ') + dStr.slice(5)) : (dStr || shortLabel);
		tip.replaceChildren(
			el('div', 'mf-tip-time', dateTitle),
			add(el('div', 'mf-tip-row'), [el('i', 'mf-tip-dot down'), el('span', '', _('Download', 'maofan')), el('strong', '', core.bytes(rx))]),
			add(el('div', 'mf-tip-row'), [el('i', 'mf-tip-dot up'), el('span', '', _('Upload', 'maofan')), el('strong', '', core.bytes(tx))]),
			add(el('div', 'mf-tip-row mf-tip-total'), [el('span', '', _('Total', 'maofan')), el('strong', '', core.bytes(rx + tx))])
		);
		tip.style.display = '';
		var pct = (cx / W) * 100;
		if (pct > 54) {
			tip.style.left = '';
			tip.style.right = ((100 - pct) + 2) + '%';
			tip.classList.add('is-right');
		} else {
			tip.style.right = '';
			tip.style.left = (pct + 2) + '%';
			tip.classList.remove('is-right');
		}
	}

	function hideDayTip() {
		hoverRect.style.display = 'none';
		tip.style.display = 'none';
	}

	rows.forEach(function(pair, i) {
		var rx = pair[0] || 0;
		var tx = pair[1] || 0;
		var cx = X0 + slotW * (i + 0.5);
		var dStr = (dates && dates[i]) ? dates[i] : '';
		var shortLabel = i === 6 ? _('Today', 'maofan') : (dStr.length >= 10 ? dStr.slice(5) : dStr);

		var group = svgNode('g', { class: 'mf-daily-slot' });

		var rxH = rx > 0 ? Math.max(3, (rx / maxBytes) * (Y1 - Y0)) : 2;
		var txH = tx > 0 ? Math.max(3, (tx / maxBytes) * (Y1 - Y0)) : 2;

		group.appendChild(svgNode('rect', {
			x: (cx - barW - 1.5).toFixed(1),
			y: (Y1 - rxH).toFixed(1),
			width: barW,
			height: rxH.toFixed(1),
			rx: 3,
			fill: rx > 0 ? 'var(--mf-down)' : 'var(--mf-border)',
			opacity: rx > 0 ? '0.92' : '0.45'
		}));
		group.appendChild(svgNode('rect', {
			x: (cx + 1.5).toFixed(1),
			y: (Y1 - txH).toFixed(1),
			width: barW,
			height: txH.toFixed(1),
			rx: 3,
			fill: tx > 0 ? 'var(--mf-up)' : 'var(--mf-border)',
			opacity: tx > 0 ? '0.88' : '0.45'
		}));

		var lbl = svgNode('text', {
			x: cx.toFixed(1),
			y: 106,
			'font-size': 10,
			'text-anchor': 'middle',
			fill: i === 6 ? 'var(--mf-ink)' : 'var(--mf-muted)',
			'font-weight': i === 6 ? '600' : '400'
		});
		lbl.textContent = shortLabel;
		group.appendChild(lbl);

		// Full-column hit area so hovering anywhere over a day triggers the tooltip immediately
		var hit = svgNode('rect', {
			x: (X0 + slotW * i).toFixed(1),
			y: 0,
			width: slotW.toFixed(1),
			height: H,
			fill: 'transparent'
		});
		hit.addEventListener('mouseenter', function() {
			showDayTip(i, cx, dStr, shortLabel, rx, tx);
		});
		hit.addEventListener('click', function() {
			showDayTip(i, cx, dStr, shortLabel, rx, tx);
		});
		group.appendChild(hit);

		svg.appendChild(group);
	});

	svg.addEventListener('mouseleave', hideDayTip);

	if (!hasAny) {
		var note = svgNode('text', { x: W / 2, y: 48, 'font-size': 11, 'text-anchor': 'middle', fill: 'var(--mf-muted)' });
		note.textContent = _('Collecting daily statistics for the last 7 days…', 'maofan');
		svg.appendChild(note);
	}

	add(wrap, [svg, tip]);
	return wrap;
}

/* ============================================================================
 * 1. Real-time Connections Monitor Modal (iKuai-inspired)
 * ============================================================================ */
function createConnectionsModal(hostRoot, api, helpers) {
	var isOpen = false;
	var paused = false;
	var loading = false;
	var timer = null;
	var searchTimer = null;
	var requestSeq = 0;
	var refetchQueued = false;
	var viewMode = (typeof window !== 'undefined' && window.innerWidth < 768) ? 'list' : 'graph';
	try {
		var savedView = localStorage.getItem('maofan.connView');
		if (savedView === 'list' || savedView === 'graph')
			viewMode = savedView;
	} catch (e) {}
	var lockedFocus = null; // { type: 'left'|'right'|'edge', id, ... }
	var clearGraphFocusFn = null;
	var warmupUsed = false;
	var lastPollMs = 3000;
	var lastRes = null;
	var stickyLayout = {
		left: { slots: [], cache: Object.create(null), misses: Object.create(null) },
		right: { slots: [], cache: Object.create(null), misses: Object.create(null) },
		initialized: false,
		rateSynced: false
	};
	function resetStickyLayout() {
		stickyLayout.left = { slots: [], cache: Object.create(null), misses: Object.create(null) };
		stickyLayout.right = { slots: [], cache: Object.create(null), misses: Object.create(null) };
		stickyLayout.initialized = false;
		stickyLayout.rateSynced = false;
	}
	var state = {
		ip: '',
		proto: 'all',
		status: 'all',
		q: '',
		group_by: 'ip',
		scope: 'external',
		weight: 'rate'
	};

	var backdrop = el('div', 'mf-overlay-backdrop mf-modal-backdrop');
	backdrop.style.display = 'none';
	var modal = el('div', 'mf-modal mf-cm-modal');
	modal.setAttribute('role', 'dialog');
	modal.setAttribute('aria-modal', 'true');
	modal.setAttribute('aria-label', _('Live connections', 'maofan'));

	// Header
	var totalPill = el('span', 'mf-pill-muted', _('Total —', 'maofan'));
	var viewSeg = el('div', 'mf-seg mf-cm-view-seg');
	var viewBtns = {};
	[['graph', _('Graph', 'maofan'), 'graph'], ['list', _('List', 'maofan'), 'list']].forEach(function(item) {
		var b = el('button', 'mf-seg-btn' + (item[0] === viewMode ? ' is-active' : ''));
		b.type = 'button';
		add(b, [helpers.icon(item[2], 'mf-btn-ico'), el('span', '', item[1])]);
		b.onclick = function() {
			if (viewMode === item[0])
				return;
			viewMode = item[0];
			try {
				localStorage.setItem('maofan.connView', viewMode);
			} catch (e) {}
			lockedFocus = null;
			closeFilterMenu();
			resetStickyLayout();
			updateViewMode();
			updateFilterButtons();
			fetchData();
		};
		viewBtns[item[0]] = b;
		viewSeg.appendChild(b);
	});

	var pauseBtn = el('button', 'mf-btn mf-btn-sm');
	pauseBtn.type = 'button';
	var refreshBtn = el('button', 'mf-btn mf-btn-sm');
	refreshBtn.type = 'button';
	add(refreshBtn, [helpers.icon('refresh', 'mf-btn-ico'), el('span', '', _('Refresh', 'maofan'))]);
	var closeBtn = el('button', 'mf-icon-btn');
	closeBtn.type = 'button';
	closeBtn.setAttribute('aria-label', _('Close', 'maofan'));
	closeBtn.appendChild(helpers.icon('close', 'mf-ico'));

	var header = add(el('div', 'mf-modal-head'), [
		add(el('div', 'mf-modal-title-wrap'), [
			helpers.icon('link', 'mf-card-ico'),
			el('h3', '', _('Live connections', 'maofan')),
			totalPill
		]),
		add(el('div', 'mf-modal-actions'), [viewSeg, pauseBtn, refreshBtn, closeBtn])
	]);

	// 4 protocol summary mini-cards
	function makeSummaryBox(title) {
		var val = el('div', 'mf-cm-val', '—');
		var sub = el('div', 'mf-cm-sub', '');
		var box = add(el('div', 'mf-cm-box'), [el('div', 'mf-cm-label', title), val, sub]);
		return { box: box, val: val, sub: sub };
	}
	var tcpBox = makeSummaryBox(_('TCP connections', 'maofan'));
	var udpBox = makeSummaryBox(_('UDP connections', 'maofan'));
	var otherBox = makeSummaryBox(_('Other protocols', 'maofan'));
	var poolBox = makeSummaryBox(_('Connection table usage', 'maofan'));
	poolBox.box.classList.add('is-pool');
	var poolFill = el('div', 'mf-bar-fill mf-bar-down');
	var poolBar = add(el('div', 'mf-bar-track mf-cm-bar'), [poolFill]);
	poolBox.box.insertBefore(poolBar, poolBox.sub);

	var summaryRow = add(el('div', 'mf-cm-summary'), [
		tcpBox.box, udpBox.box, otherBox.box, poolBox.box
	]);

	// Slim single-row device pill strip (list mode; in graph mode left column already acts as device filter)
	var devChipsWrap = el('div', 'mf-cm-devices');
	devChipsWrap.setAttribute('role', 'group');
	devChipsWrap.setAttribute('aria-label', _('Filter by device', 'maofan'));
	var devSection = add(el('div', 'mf-cm-dev-section'), [devChipsWrap]);
	var allDeviceCount = el('strong', 'mf-cm-chip-cnt');
	var allChip = add(el('button', 'mf-cm-chip'), [
		helpers.icon('devices', 'mf-cm-chip-ico'),
		el('span', 'mf-cm-chip-name', _('All devices', 'maofan')),
		allDeviceCount
	]);
	allChip.type = 'button';
	allChip.onclick = function() {
		state.ip = '';
		resetStickyLayout();
		fetchData();
	};
	devChipsWrap.appendChild(allChip);
	var deviceChips = new Map();

	function updateDeviceFade() {
		if (!devChipsWrap.clientWidth)
			return;
		var overflow = devChipsWrap.scrollWidth > devChipsWrap.clientWidth + 1;
		var scrollLeft = devChipsWrap.scrollLeft;
		var remaining = devChipsWrap.scrollWidth - devChipsWrap.clientWidth - scrollLeft;
		devChipsWrap.classList.toggle('can-scroll-left', overflow && scrollLeft > 1);
		devChipsWrap.classList.toggle('can-scroll-right', overflow && remaining > 1);
	}

	devChipsWrap.addEventListener('scroll', updateDeviceFade, { passive: true });
	window.addEventListener('resize', updateDeviceFade);

	// Single-row compact toolbar: protocol seg + unified filter popover + active device chip + search
	var protoSeg = el('div', 'mf-seg');
	var protoBtns = {};
	[['all', _('All', 'maofan')], ['tcp', 'TCP'], ['udp', 'UDP']].forEach(function(item) {
		var b = el('button', 'mf-seg-btn' + (item[0] === 'all' ? ' is-active' : ''), item[1]);
		b.type = 'button';
		b.onclick = function() {
			state.proto = item[0];
			lockedFocus = null;
			resetStickyLayout();
			updateFilterButtons();
			fetchData();
		};
		protoBtns[item[0]] = b;
		protoSeg.appendChild(b);
	});

	function makeOptionGroup(label, items, stateKey) {
		var seg = el('div', 'mf-seg mf-seg-sm');
		var btns = {};
		items.forEach(function(item) {
			var b = el('button', 'mf-seg-btn' + (state[stateKey] === item[0] ? ' is-active' : ''), item[1]);
			b.type = 'button';
			b.onclick = function() {
				if (state[stateKey] === item[0])
					return;
				state[stateKey] = item[0];
				lockedFocus = null;
				resetStickyLayout();
				updateFilterButtons();
				fetchData();
			};
			btns[item[0]] = b;
			seg.appendChild(b);
		});
		return {
			wrap: add(el('div', 'mf-cm-pop-row'), [el('span', 'mf-cm-pop-label', label), seg]),
			btns: btns
		};
	}

	var statusGrp = makeOptionGroup(_('Connection state', 'maofan'), [['all', _('All', 'maofan')], ['established', _('Established', 'maofan')], ['closing', _('Closing', 'maofan')]], 'status');
	var groupByGrp = makeOptionGroup(_('Group destinations by', 'maofan'), [['ip', _('Destination IP', 'maofan')], ['ip_port', _('IP:port', 'maofan')], ['subnet', _('/24 subnet', 'maofan')]], 'group_by');
	var weightGrp = makeOptionGroup(_('Line weight', 'maofan'), [['rate', _('Rate', 'maofan')], ['count', _('Connections', 'maofan')], ['bytes', _('Traffic', 'maofan')]], 'weight');
	var scopeGrp = makeOptionGroup(_('Scope', 'maofan'), [['external', _('Internet only', 'maofan')], ['all', _('Include LAN', 'maofan')]], 'scope');

	var resortBtn = el('button', 'mf-cm-pop-link', _('Rearrange nodes', 'maofan'));
	resortBtn.type = 'button';
	resortBtn.onclick = function() {
		lockedFocus = null;
		resetStickyLayout();
		closeFilterMenu();
		if (lastRes && lastRes.graph)
			renderConnectionsGraph(lastRes.graph);
		else
			fetchData();
	};
	var resetOptBtn = el('button', 'mf-cm-pop-link', _('Reset to defaults', 'maofan'));
	resetOptBtn.type = 'button';
	resetOptBtn.onclick = function() {
		state.status = 'all';
		state.group_by = 'ip';
		state.weight = 'rate';
		state.scope = 'external';
		lockedFocus = null;
		resetStickyLayout();
		updateFilterButtons();
		closeFilterMenu();
		fetchData();
	};
	var popFoot = add(el('div', 'mf-cm-pop-foot'), [resortBtn, resetOptBtn]);
	var graphOnlyPopRows = add(el('div', 'mf-cm-pop-graph-only'), [
		groupByGrp.wrap,
		weightGrp.wrap,
		scopeGrp.wrap
	]);

	var filterLabelEl = el('span', '', _('Filter', 'maofan'));
	var filterBadgeEl = el('span', 'mf-cm-filter-badge', '');
	filterBadgeEl.style.display = 'none';
	var filterBtn = el('button', 'mf-cm-filter-btn');
	filterBtn.type = 'button';
	filterBtn.setAttribute('aria-haspopup', 'true');
	filterBtn.setAttribute('aria-expanded', 'false');
	add(filterBtn, [
		helpers.icon('sliders', 'mf-btn-ico'),
		filterLabelEl,
		filterBadgeEl,
		helpers.icon('chevDown', 'mf-cm-filter-chev')
	]);

	var filterMenu = add(el('div', 'mf-cm-filter-menu'), [
		statusGrp.wrap,
		graphOnlyPopRows,
		popFoot
	]);
	var filterWrap = add(el('div', 'mf-cm-filter-wrap'), [filterBtn, filterMenu]);

	function closeFilterMenu() {
		filterWrap.classList.remove('is-open');
		filterBtn.setAttribute('aria-expanded', 'false');
	}
	filterBtn.onclick = function(ev) {
		ev.stopPropagation();
		var opening = !filterWrap.classList.contains('is-open');
		filterWrap.classList.toggle('is-open', opening);
		filterBtn.setAttribute('aria-expanded', opening ? 'true' : 'false');
	};
	filterMenu.onclick = function(ev) {
		ev.stopPropagation();
	};
	function onDocClick(ev) {
		if (filterWrap.classList.contains('is-open') && !filterWrap.contains(ev.target))
			closeFilterMenu();
	}
	document.addEventListener('click', onDocClick);

	var graphFilterChip = el('button', 'mf-cm-gfilter-chip');
	graphFilterChip.type = 'button';
	graphFilterChip.style.display = 'none';
	graphFilterChip.title = _('Show all devices', 'maofan');
	graphFilterChip.onclick = function() {
		state.ip = '';
		lockedFocus = null;
		resetStickyLayout();
		fetchData();
	};

	var searchInput = el('input', 'mf-cm-search-input');
	searchInput.type = 'search';
	searchInput.placeholder = _('Search by device, IP or port…', 'maofan');
	searchInput.oninput = function() {
		state.q = searchInput.value.trim();
		lockedFocus = null;
		resetStickyLayout();
		clearTimeout(searchTimer);
		searchTimer = setTimeout(fetchData, 220);
	};
	var searchBox = add(el('div', 'mf-cm-search'), [
		helpers.icon('search', 'mf-cm-search-ico'),
		searchInput
	]);

	var toolbar = add(el('div', 'mf-cm-toolbar'), [
		add(el('div', 'mf-cm-filters'), [protoSeg, filterWrap, graphFilterChip]),
		searchBox
	]);

	// Graph view container (with clean floating focus bar instead of jittery hover tooltips)
	var graphStage = el('div', 'mf-cm-graph-stage');
	var focusBar = el('div', 'mf-cg-focus-bar');
	focusBar.style.display = 'none';
	var graphLegend = el('div', 'mf-cm-graph-legend');
	var graphWrap = add(el('div', 'mf-cm-graph-wrap'), [focusBar, graphStage, graphLegend]);

	// Connections table
	var table = el('table', 'mf-table mf-cm-table');
	var theadRow = el('tr');
	[_('Protocol', 'maofan'), _('Source device', 'maofan'), _('Destination', 'maofan'), _('State', 'maofan'), _('Timeout', 'maofan'), _('Traffic', 'maofan')].forEach(function(t, idx) {
		theadRow.appendChild(el('th', idx >= 4 ? 'is-right' : '', t));
	});
	table.appendChild(add(el('thead'), [theadRow]));
	var tbody = el('tbody');
	table.appendChild(tbody);
	var tableWrap = add(el('div', 'mf-cm-table-wrap'), [table]);

	var footerNote = el('div', 'mf-cm-footer', _('Loading live connections…', 'maofan'));

	add(modal, [header, summaryRow, devSection, toolbar, graphWrap, tableWrap, footerNote]);
	backdrop.appendChild(modal);
	hostRoot.appendChild(backdrop);

	function updatePauseBtn() {
		pauseBtn.replaceChildren(
			helpers.icon(paused ? 'play' : 'pause', 'mf-btn-ico'),
			el('span', '', paused ? _('Resume', 'maofan') : _('Pause', 'maofan'))
		);
		pauseBtn.classList.toggle('is-paused', paused);
	}
	updatePauseBtn();

	function updateViewMode() {
		Object.keys(viewBtns).forEach(function(k) {
			viewBtns[k].classList.toggle('is-active', viewMode === k);
		});
		var isGraph = viewMode === 'graph';
		modal.classList.toggle('is-graph', isGraph);
		devSection.style.display = isGraph ? 'none' : '';
		graphOnlyPopRows.style.display = isGraph ? '' : 'none';
		resortBtn.style.display = isGraph ? '' : 'none';
		graphWrap.style.display = isGraph ? 'flex' : 'none';
		tableWrap.style.display = isGraph ? 'none' : '';
	}
	updateViewMode();

	function updateFilterButtons() {
		Object.keys(protoBtns).forEach(function(k) {
			protoBtns[k].classList.toggle('is-active', state.proto === k);
		});
		Object.keys(statusGrp.btns).forEach(function(k) {
			statusGrp.btns[k].classList.toggle('is-active', state.status === k);
		});
		Object.keys(groupByGrp.btns).forEach(function(k) {
			groupByGrp.btns[k].classList.toggle('is-active', state.group_by === k);
		});
		Object.keys(weightGrp.btns).forEach(function(k) {
			weightGrp.btns[k].classList.toggle('is-active', state.weight === k);
		});
		Object.keys(scopeGrp.btns).forEach(function(k) {
			scopeGrp.btns[k].classList.toggle('is-active', state.scope === k);
		});
		var activeCnt = 0;
		if (state.status !== 'all') activeCnt++;
		if (viewMode === 'graph') {
			if (state.group_by !== 'ip') activeCnt++;
			if (state.weight !== 'rate') activeCnt++;
			if (state.scope !== 'external') activeCnt++;
		}
		filterBtn.classList.toggle('has-active', activeCnt > 0);
		if (activeCnt > 0) {
			setText(filterBadgeEl, String(activeCnt));
			filterBadgeEl.style.display = '';
		} else {
			filterBadgeEl.style.display = 'none';
		}
	}
	updateFilterButtons();

	pauseBtn.onclick = function() {
		paused = !paused;
		updatePauseBtn();
		if (paused) {
			clearTimeout(timer);
		} else {
			fetchData();
		}
	};

	refreshBtn.onclick = function() {
		fetchData();
	};

	closeBtn.onclick = close;
	backdrop.onclick = function(ev) {
		if (ev.target === backdrop)
			close();
	};

	function onVisibilityChange() {
		if (!isOpen || paused)
			return;
		if (document.hidden) {
			clearTimeout(timer);
		} else {
			fetchData();
		}
	}
	document.addEventListener('visibilitychange', onVisibilityChange);

	function clipText(str, maxChars) {
		var s = String(str || '');
		if (s.length <= maxChars)
			return s;
		return s.slice(0, Math.max(1, maxChars - 1)) + '…';
	}

	function edgeStrokeStyle(status) {
		if (status === 'connecting')
			return '6 4';
		if (status === 'closing')
			return '2 4';
		return '';
	}

	function edgeColor(status) {
		if (status === 'downloading')
			return 'var(--mf-down)';
		if (status === 'uploading')
			return 'var(--mf-up)';
		if (status === 'connecting')
			return 'var(--mf-warn)';
		if (status === 'closing')
			return 'var(--mf-muted)';
		return 'var(--mf-ok-fg)';
	}

	function edgeOpacity(status) {
		if (status === 'downloading' || status === 'uploading')
			return '0.84';
		if (status === 'connecting')
			return '0.72';
		if (status === 'closing')
			return '0.24';
		return '0.40';
	}

	function edgeWidth(edge, meta) {
		var mode = (meta && meta.weight) || 'rate';
		if (mode === 'rate' && meta && meta.has_rate) {
			var bps = edge.bps || 0;
			if (bps >= 10485760) return 7.5;
			if (bps >= 1048576) return 5.6;
			if (bps >= 102400) return 4.0;
			if (bps >= 10240) return 2.8;
			if (bps >= 128) return 1.9;
			return edge.count >= 25 ? 2.5 : (edge.count >= 8 ? 2.0 : (edge.count >= 3 ? 1.6 : 1.3));
		}
		if (mode === 'bytes' && meta && meta.has_bytes) {
			var b = edge.bytes || 0;
			if (b >= 104857600) return 7.5;
			if (b >= 10485760) return 5.8;
			if (b >= 1048576) return 4.4;
			if (b >= 102400) return 3.0;
			if (b > 0) return 2.0;
			return 1.3;
		}
		var cnt = edge.count || 0;
		if (cnt > 60) return 7.5;
		if (cnt >= 26) return 6.2;
		if (cnt >= 11) return 4.6;
		if (cnt >= 5) return 3.2;
		if (cnt >= 2) return 2.2;
		return 1.3;
	}

	function edgeFlowDuration(bps) {
		if (bps >= 10485760) return '0.75s';
		if (bps >= 1048576) return '1.05s';
		if (bps >= 102400) return '1.4s';
		if (bps >= 10240) return '1.8s';
		return '2.2s';
	}

	function formatEdgePill(e) {
		if (e.bps >= 128) {
			return e.status === 'uploading'
				? ('↑ ' + core.rate(e.tx_bps))
				: ('↓ ' + core.rate(e.rx_bps));
		}
		if (e.offload > 0)
			return _('Offloaded ×', 'maofan') + e.count;
		if (e.status === 'connecting')
			return _('Connecting ×', 'maofan') + e.count;
		return '×' + e.count;
	}

	function evalCubic(t, x0, y0, x1, y1, x2, y2, x3, y3) {
		var u = 1 - t;
		var uu = u * u, tt = t * t;
		var uuu = uu * u, ttt = tt * t;
		return {
			x: uuu * x0 + 3 * uu * t * x1 + 3 * u * tt * x2 + ttt * x3,
			y: uuu * y0 + 3 * uu * t * y1 + 3 * u * tt * y2 + ttt * y3
		};
	}

	function dartCycleDuration(bps, pathLen) {
		// Match exact px/s velocity of the original 35px stroke-dashoffset flow animation
		var baseSec = parseFloat(edgeFlowDuration(bps)) || 1.8;
		var pxPerSec = 35 / baseSec;
		return Math.max(4, pathLen / pxPerSec);
	}

	function createInlineIcon(name, x, y, size) {
		var svgEl = helpers.icon(name, 'mf-cg-node-ico');
		svgEl.setAttribute('x', x);
		svgEl.setAttribute('y', y);
		svgEl.setAttribute('width', size);
		svgEl.setAttribute('height', size);
		return svgEl;
	}

	function reconcileSide(incoming, side, maxSlots, isFresh) {
		if (isFresh) {
			side.slots = incoming.map(function(n) { return n.id; });
			side.cache = Object.create(null);
			side.misses = Object.create(null);
			return incoming.map(function(n, idx) {
				side.cache[n.id] = n;
				side.misses[n.id] = 0;
				return { slotIdx: idx, node: n, fading: false };
			});
		}

		var inMap = Object.create(null);
		incoming.forEach(function(n) { inMap[n.id] = n; });

		var present = Object.create(null);
		for (var i = 0; i < side.slots.length; i++) {
			var id = side.slots[i];
			if (!id)
				continue;
			if (inMap[id]) {
				side.cache[id] = inMap[id];
				side.misses[id] = 0;
				present[id] = true;
			} else {
				var m = (side.misses[id] || 0) + 1;
				if (m <= 1 && side.cache[id]) {
					side.misses[id] = m;
					present[id] = true;
				} else {
					side.slots[i] = null;
					delete side.cache[id];
					delete side.misses[id];
				}
			}
		}

		var newcomers = incoming.filter(function(n) { return !present[n.id]; });
		for (var k = 0; k < side.slots.length && newcomers.length; k++) {
			if (!side.slots[k]) {
				var nw = newcomers.shift();
				side.slots[k] = nw.id;
				side.cache[nw.id] = nw;
				side.misses[nw.id] = 0;
			}
		}
		while (newcomers.length && side.slots.length < maxSlots) {
			var tail = newcomers.shift();
			side.slots.push(tail.id);
			side.cache[tail.id] = tail;
			side.misses[tail.id] = 0;
		}
		if (newcomers.length) {
			var seated = Object.create(null);
			for (var fIdx = side.slots.length - 1; fIdx >= 0 && newcomers.length; fIdx--) {
				var fid = side.slots[fIdx];
				if (fid && !inMap[fid]) {
					var rep = newcomers.shift();
					delete side.cache[fid];
					delete side.misses[fid];
					side.slots[fIdx] = rep.id;
					side.cache[rep.id] = rep;
					side.misses[rep.id] = 0;
					seated[fIdx] = true;
				}
			}
			for (var nIdx = 0; nIdx < newcomers.length; nIdx++) {
				var hotNew = newcomers[nIdx];
				if ((hotNew.bps || 0) < 8192)
					continue;
				for (var sIdx = side.slots.length - 1; sIdx >= 0; sIdx--) {
					if (seated[sIdx])
						continue;
					var curId = side.slots[sIdx];
					var curNode = curId && side.cache[curId];
					if (curNode && (curNode.bps || 0) < 128) {
						delete side.cache[curId];
						delete side.misses[curId];
						side.slots[sIdx] = hotNew.id;
						side.cache[hotNew.id] = hotNew;
						side.misses[hotNew.id] = 0;
						seated[sIdx] = true;
						break;
					}
				}
			}
		}
		while (side.slots.length && !side.slots[side.slots.length - 1])
			side.slots.pop();

		var out = [];
		for (var j = 0; j < side.slots.length; j++) {
			var sid = side.slots[j];
			if (!sid || !side.cache[sid])
				continue;
			out.push({
				slotIdx: j,
				node: side.cache[sid],
				fading: !inMap[sid]
			});
		}
		return out;
	}

	function renderConnectionsGraph(graph) {
		clearGraphFocusFn = null;

		var nodes = (graph && graph.nodes) || {};
		var left = nodes.left || [];
		var right = nodes.right || [];
		var edges = (graph && graph.edges) || [];
		var meta = (graph && graph.meta) || {};

		if (!left.length || !right.length || !edges.length) {
			lockedFocus = null;
			focusBar.style.display = 'none';
			var emptyBox = el('div', 'mf-cg-empty');
			emptyBox.appendChild(el('div', 'mf-cg-empty-title', _('No matching connections to display', 'maofan')));
			emptyBox.appendChild(el('div', 'mf-cg-empty-sub', _('Try another protocol, filter or search', 'maofan')));
			if (state.scope === 'external') {
				var swBtn = el('button', 'mf-btn mf-btn-sm', _('Include LAN connections', 'maofan'));
				swBtn.type = 'button';
				swBtn.onclick = function() {
					state.scope = 'all';
					lockedFocus = null;
					resetStickyLayout();
					updateFilterButtons();
					fetchData();
				};
				emptyBox.appendChild(swBtn);
			}
			graphStage.replaceChildren(emptyBox);
			graphLegend.replaceChildren();
			return;
		}

		var isFresh = false;
		if (!stickyLayout.initialized) {
			isFresh = true;
			stickyLayout.initialized = true;
			stickyLayout.rateSynced = !!(meta.rate_ready && meta.has_rate);
		} else if (!stickyLayout.rateSynced && meta.rate_ready && meta.has_rate) {
			isFresh = true;
			stickyLayout.rateSynced = true;
		}

		var leftSlots = reconcileSide(left, stickyLayout.left, Math.max(14, left.length), isFresh);
		var rightSlots = reconcileSide(right, stickyLayout.right, Math.max(22, right.length), isFresh);

		// Unified modal width (1080px) -> 1:1 crisp SVG coordinate space
		var W = 990;
		var leftX = 14, leftW = 248;
		var rightX = 724, rightW = 252;
		var nodeH = 44, gap = 8, headerH = 30, padBottom = 14;
		var maxRows = Math.max(stickyLayout.left.slots.length, stickyLayout.right.slots.length, 1);
		var H = Math.max(336, headerH + maxRows * (nodeH + gap) + padBottom - gap);

		var leftMap = Object.create(null);
		var leftPos = Object.create(null);
		var leftFading = Object.create(null);
		leftSlots.forEach(function(item) {
			var d = item.node;
			var y = headerH + item.slotIdx * (nodeH + gap);
			leftMap[d.id] = d;
			leftPos[d.id] = { x: leftX, y: y, cy: y + nodeH / 2 };
			leftFading[d.id] = item.fading;
		});

		var rightMap = Object.create(null);
		var rightPos = Object.create(null);
		var rightFading = Object.create(null);
		rightSlots.forEach(function(item) {
			var r = item.node;
			var y = headerH + item.slotIdx * (nodeH + gap);
			rightMap[r.id] = r;
			rightPos[r.id] = { x: rightX, y: y, cy: y + nodeH / 2 };
			rightFading[r.id] = item.fading;
		});

		var activeEdges = edges.filter(function(e) {
			return leftPos[e.source] && rightPos[e.target];
		});
		var edgeById = Object.create(null);
		activeEdges.forEach(function(e) { edgeById[e.id] = e; });

		// Distribute edge anchors smoothly around node center sorted by opposite node Y
		var outByLeft = Object.create(null);
		var inByRight = Object.create(null);
		activeEdges.forEach(function(e) {
			(outByLeft[e.source] || (outByLeft[e.source] = [])).push(e);
			(inByRight[e.target] || (inByRight[e.target] = [])).push(e);
		});

		var syMap = Object.create(null);
		var tyMap = Object.create(null);
		Object.keys(outByLeft).forEach(function(sid) {
			var list = outByLeft[sid];
			list.sort(function(a, b) {
				return ((rightPos[a.target] && rightPos[a.target].cy) || 0) - ((rightPos[b.target] && rightPos[b.target].cy) || 0);
			});
			var base = leftPos[sid].cy;
			var span = Math.min(24, (list.length - 1) * 5);
			list.forEach(function(e, i) {
				var off = list.length === 1 ? 0 : (-span / 2 + (i / (list.length - 1)) * span);
				syMap[e.id] = base + off;
			});
		});
		Object.keys(inByRight).forEach(function(tid) {
			var list = inByRight[tid];
			list.sort(function(a, b) {
				return ((leftPos[a.source] && leftPos[a.source].cy) || 0) - ((leftPos[b.source] && leftPos[b.source].cy) || 0);
			});
			var base = rightPos[tid].cy;
			var span = Math.min(24, (list.length - 1) * 5);
			list.forEach(function(e, i) {
				var off = list.length === 1 ? 0 : (-span / 2 + (i / (list.length - 1)) * span);
				tyMap[e.id] = base + off;
			});
		});

		// Cap directional flow animation to top 8 active edges for smooth 60fps on low-spec clients
		var flowSet = Object.create(null);
		activeEdges.filter(function(e) { return e.bps >= 128; })
			.sort(function(a, b) { return b.bps - a.bps; })
			.slice(0, 8)
			.forEach(function(e) { flowSet[e.id] = true; });

		var svg = svgNode('svg', {
			viewBox: '0 0 ' + W + ' ' + H,
			width: W,
			height: H,
			class: 'mf-cg-svg',
			role: 'img',
			'aria-label': _('Device and server connections', 'maofan')
		});

		var headerLayer = svgNode('g', { class: 'mf-cg-col-heads' });
		var leftColHead = svgNode('text', { x: leftX + 4, y: 19, class: 'mf-cg-col-head' });
		leftColHead.textContent = (_('LAN devices ·', 'maofan') + ' ') + (meta.shown_devices || left.length);
		var rightColHead = svgNode('text', { x: rightX + 4, y: 19, class: 'mf-cg-col-head' });
		rightColHead.textContent = (_('Destinations ·', 'maofan') + ' ') + (meta.shown_targets || right.length);
		headerLayer.appendChild(leftColHead);
		headerLayer.appendChild(rightColHead);

		var edgeLayer = svgNode('g', { class: 'mf-cg-edges' });
		var defaultPillLayer = svgNode('g', { class: 'mf-cg-pills' });
		var focusPillLayer = svgNode('g', { class: 'mf-cg-pills-focus' });
		var nodeLayer = svgNode('g', { class: 'mf-cg-nodes' });

		var nodeElsById = Object.create(null);
		var edgeElsById = Object.create(null);
		var edgeGeomById = Object.create(null);

		function placePills(edgeList, targetLayer, maxPills) {
			var placed = [];
			var candidates = [0.50, 0.38, 0.62, 0.28, 0.72];
			for (var i = 0; i < edgeList.length && placed.length < maxPills; i++) {
				var e = edgeList[i];
				var g = edgeGeomById[e.id];
				if (!g)
					continue;
				var chosen = null;
				for (var c = 0; c < candidates.length; c++) {
					var pt = evalCubic(candidates[c], g.x1, g.sy, g.cx1, g.sy, g.cx2, g.ty, g.x2, g.ty);
					var clash = false;
					for (var p = 0; p < placed.length; p++) {
						if (Math.abs(pt.y - placed[p].y) < 20 && Math.abs(pt.x - placed[p].x) < 86) {
							clash = true;
							break;
						}
					}
					if (!clash) {
						chosen = pt;
						break;
					}
				}
				if (!chosen)
					continue;
				placed.push(chosen);
				var label = formatEdgePill(e);
				var estW = 0;
				for (var li = 0; li < label.length; li++)
					estW += label.charCodeAt(li) > 127 ? 10.6 : 6.3;
				var pw = Math.max(40, Math.min(126, estW + 18));
				var tone = e.status === 'downloading' ? 'down'
					: (e.status === 'uploading' ? 'up'
					: (e.status === 'connecting' ? 'warn'
					: (e.status === 'closing' ? 'muted' : 'ok')));
				var pg = svgNode('g', {
					class: 'mf-cg-pill tone-' + tone,
					transform: 'translate(' + chosen.x.toFixed(1) + ',' + chosen.y.toFixed(1) + ')'
				});
				pg.appendChild(svgNode('rect', {
					x: (-pw / 2).toFixed(1),
					y: -9.5,
					width: pw.toFixed(1),
					height: 19,
					rx: 9.5
				}));
				var ptxt = svgNode('text', {
					x: 0,
					y: 3.5,
					'text-anchor': 'middle'
				});
				ptxt.textContent = label;
				pg.appendChild(ptxt);
				targetLayer.appendChild(pg);
			}
		}

		function drillIntoDetails(focus) {
			if (!focus)
				return;
			lockedFocus = null;
			focusBar.style.display = 'none';
			if (focus.type === 'left') {
				state.ip = focus.id;
			} else if (focus.type === 'right') {
				var rNode = rightMap[focus.id];
				state.q = (rNode && (rNode.filter_q || rNode.ip)) || focus.filter_q || '';
				searchInput.value = state.q;
			} else if (focus.type === 'edge') {
				var eNode = edgeById[focus.id];
				state.ip = (eNode && eNode.source) || focus.source || '';
				state.q = (eNode && eNode.target_filter_q) || focus.target_filter_q || '';
				searchInput.value = state.q;
			}
			viewMode = 'list';
			updateViewMode();
			updateFilterButtons();
			fetchData();
		}

		function clearFocus() {
			lockedFocus = null;
			svg.classList.remove('is-focusing');
			svg.querySelectorAll('.is-hot, .is-locked').forEach(function(n) {
				n.classList.remove('is-hot');
				n.classList.remove('is-locked');
			});
			focusPillLayer.replaceChildren();
			defaultPillLayer.style.display = '';
			focusBar.style.display = 'none';
		}
		clearGraphFocusFn = clearFocus;

		function renderFocusBar(title, metaParts, focusObj) {
			var detailBtn = el('button', 'mf-cg-fb-detail');
			detailBtn.type = 'button';
			add(detailBtn, [el('span', '', _('Details', 'maofan')), el('span', 'mf-cg-fb-arrow', '→')]);
			detailBtn.onclick = function(ev) {
				ev.stopPropagation();
				drillIntoDetails(focusObj);
			};
			var cancelBtn = el('button', 'mf-cg-fb-close');
			cancelBtn.type = 'button';
			cancelBtn.setAttribute('aria-label', _('Clear highlight', 'maofan'));
			cancelBtn.appendChild(helpers.icon('close', 'mf-cg-fb-close-ico'));
			cancelBtn.onclick = function(ev) {
				ev.stopPropagation();
				clearFocus();
			};
			focusBar.replaceChildren(
				add(el('div', 'mf-cg-fb-main'), [
					el('span', 'mf-cg-fb-dot'),
					el('strong', 'mf-cg-fb-title', title),
					el('span', 'mf-cg-fb-meta', metaParts.filter(Boolean).join(' · '))
				]),
				add(el('div', 'mf-cg-fb-actions'), [
					el('span', 'mf-cg-fb-hint', _('Click again for details ·', 'maofan')),
					detailBtn,
					cancelBtn
				])
			);
			focusBar.style.display = '';
		}

		function applyFocus(focusObj) {
			svg.querySelectorAll('.is-hot, .is-locked').forEach(function(n) {
				n.classList.remove('is-hot');
				n.classList.remove('is-locked');
			});
			focusPillLayer.replaceChildren();

			var hotLeft = Object.create(null);
			var hotRight = Object.create(null);
			var hotEdges = [];
			var valid = false;

			if (focusObj.type === 'left' && leftMap[focusObj.id]) {
				valid = true;
				var d = leftMap[focusObj.id];
				hotLeft[d.id] = true;
				hotEdges = outByLeft[d.id] || [];
				hotEdges.forEach(function(ce) { hotRight[ce.target] = true; });
				if (nodeElsById['L:' + d.id])
					nodeElsById['L:' + d.id].classList.add('is-locked');
				var dMeta = [
					d.ip || '',
					d.count + (' ' + _('connections', 'maofan')),
					(d.targets || hotEdges.length) + (' ' + _('destinations', 'maofan'))
				];
				if (d.bps >= 128)
					dMeta.push('↓ ' + core.rate(d.rx_bps) + ' / ↑ ' + core.rate(d.tx_bps));
				renderFocusBar(deviceLabel(d), dMeta, focusObj);
			} else if (focusObj.type === 'right' && rightMap[focusObj.id]) {
				valid = true;
				var r = rightMap[focusObj.id];
				hotRight[r.id] = true;
				hotEdges = inByRight[r.id] || [];
				hotEdges.forEach(function(ce) { hotLeft[ce.source] = true; });
				if (nodeElsById['R:' + r.id])
					nodeElsById['R:' + r.id].classList.add('is-locked');
				var rMeta = [
					r.devices + (' ' + _('clients', 'maofan')),
					r.count + (' ' + _('connections', 'maofan'))
				];
				if (r.bps >= 128)
					rMeta.push('↓ ' + core.rate(r.rx_bps) + ' / ↑ ' + core.rate(r.tx_bps));
				if (r.services && r.services.length)
					rMeta.push(r.services.slice(0, 2).map(function(s) { return s.label; }).join(' / '));
				renderFocusBar(r.label, rMeta, focusObj);
			} else if (focusObj.type === 'edge' && edgeById[focusObj.id]) {
				valid = true;
				var e = edgeById[focusObj.id];
				hotLeft[e.source] = true;
				hotRight[e.target] = true;
				hotEdges = [e];
				if (edgeElsById[e.id])
					edgeElsById[e.id].classList.add('is-locked');
				var srcN = leftMap[e.source];
				var dstN = rightMap[e.target];
				var eMeta = [
					e.count + (' ' + _('flows (TCP', 'maofan') + ' ') + e.tcp + ' / UDP ' + e.udp + ')'
				];
				if (e.bps >= 128)
					eMeta.push('↓ ' + core.rate(e.rx_bps) + ' / ↑ ' + core.rate(e.tx_bps));
				if (e.bytes > 0)
					eMeta.push((_('Total', 'maofan') + ' ') + core.bytes(e.bytes));
				renderFocusBar((srcN ? deviceLabel(srcN) : e.source) + ' → ' + (dstN ? dstN.label : e.target), eMeta, focusObj);
			}

			if (!valid) {
				clearFocus();
				return;
			}

			lockedFocus = focusObj;
			svg.classList.add('is-focusing');
			Object.keys(hotLeft).forEach(function(id) {
				if (nodeElsById['L:' + id])
					nodeElsById['L:' + id].classList.add('is-hot');
			});
			Object.keys(hotRight).forEach(function(id) {
				if (nodeElsById['R:' + id])
					nodeElsById['R:' + id].classList.add('is-hot');
			});
			hotEdges.forEach(function(e) {
				if (edgeElsById[e.id])
					edgeElsById[e.id].classList.add('is-hot');
			});
			defaultPillLayer.style.display = 'none';
			placePills(hotEdges, focusPillLayer, 10);
		}

		// Render edges (lower priority first so active lines sit on top)
		var x1 = leftX + leftW;
		var x2 = rightX;
		var cOffset = (x2 - x1) * 0.46;
		var reduceMotion = typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		var drawOrder = activeEdges.slice().reverse();

		drawOrder.forEach(function(e) {
			var sy = syMap[e.id];
			var ty = tyMap[e.id];
			var cx1 = x1 + cOffset;
			var cx2 = x2 - cOffset;
			var dPath = 'M' + x1 + ',' + sy.toFixed(1) +
				' C' + cx1.toFixed(1) + ',' + sy.toFixed(1) +
				' ' + cx2.toFixed(1) + ',' + ty.toFixed(1) +
				' ' + x2 + ',' + ty.toFixed(1);

			edgeGeomById[e.id] = { x1: x1, sy: sy, cx1: cx1, cx2: cx2, x2: x2, ty: ty };

			var eg = svgNode('g', { class: 'mf-cg-edge-group status-' + e.status });
			var sw = edgeWidth(e, meta);
			var dash = edgeStrokeStyle(e.status);
			var col = edgeColor(e.status);
			var op = edgeOpacity(e.status);

			var pathAttrs = {
				d: dPath,
				fill: 'none',
				stroke: col,
				'stroke-width': sw.toFixed(1),
				'stroke-opacity': op,
				'stroke-linecap': 'round',
				class: 'mf-cg-edge'
			};
			if (dash)
				pathAttrs['stroke-dasharray'] = dash;
			eg.appendChild(svgNode('path', pathAttrs));

			if (flowSet[e.id]) {
				// Option A2: thick lines (>= 3.2px) get sleek white moving micro-arrows nested strictly inside the stroke;
				// thin lines (< 3.2px) stay clean pure flowing segments with zero external protrusion.
				if (sw >= 3.2 && !reduceMotion && (e.status === 'downloading' || e.status === 'uploading')) {
					var isUp = e.status === 'uploading';
					var motionPath = isUp ? dPath : (
						'M' + x2 + ',' + ty.toFixed(1) +
						' C' + cx2.toFixed(1) + ',' + ty.toFixed(1) +
						' ' + cx1.toFixed(1) + ',' + sy.toFixed(1) +
						' ' + x1 + ',' + sy.toFixed(1)
					);
					var halfH = Math.max(1.3, Math.min(2.15, sw * 0.34));
					var dartStroke = Math.max(1.1, Math.min(1.65, sw * 0.27)).toFixed(2);
					var dartD = 'M -9.2,0 L 1.9,0 M -0.6,' + (-halfH).toFixed(2) + ' L 3.1,0 L -0.6,' + halfH.toFixed(2);
					var approxLen = Math.hypot(x2 - x1, ty - sy) * 1.05;
					var durSec = dartCycleDuration(e.bps, approxLen);
					var dartCount = Math.max(6, Math.min(10, Math.round(approxLen / 74)));
					var dartLayer = svgNode('g', { class: 'mf-cg-darts' });
					for (var di = 0; di < dartCount; di++) {
						var dart = svgNode('path', {
							d: dartD,
							fill: 'none',
							stroke: 'rgba(255,255,255,0.92)',
							'stroke-width': dartStroke,
							'stroke-linecap': 'round',
							'stroke-linejoin': 'round'
						});
						dart.appendChild(svgNode('animateMotion', {
							path: motionPath,
							dur: durSec.toFixed(2) + 's',
							begin: (-durSec * (di / dartCount)).toFixed(2) + 's',
							repeatCount: 'indefinite',
							rotate: 'auto'
						}));
						dartLayer.appendChild(dart);
					}
					eg.appendChild(dartLayer);
				} else {
					var flowPath = svgNode('path', {
						d: dPath,
						fill: 'none',
						stroke: 'rgba(255,255,255,0.78)',
						'stroke-width': Math.max(1.4, Math.min(2.6, sw * 0.44)).toFixed(1),
						'stroke-linecap': 'round',
						class: 'mf-cg-flow ' + (e.status === 'uploading' ? 'is-up' : 'is-down')
					});
					flowPath.style.animationDuration = edgeFlowDuration(e.bps);
					eg.appendChild(flowPath);
				}
			}

			if (e.bps >= 128 || e.status === 'connecting') {
				eg.appendChild(svgNode('circle', {
					cx: x1, cy: sy.toFixed(1), r: 2.6, fill: col, class: 'mf-cg-port-dot'
				}));
				eg.appendChild(svgNode('circle', {
					cx: x2, cy: ty.toFixed(1), r: 2.6, fill: col, class: 'mf-cg-port-dot'
				}));
			}

			eg.appendChild(svgNode('path', {
				d: dPath,
				fill: 'none',
				stroke: 'transparent',
				'stroke-width': 14,
				class: 'mf-cg-hit'
			}));

			eg.addEventListener('click', function(ev) {
				ev.stopPropagation();
				var focusObj = { type: 'edge', id: e.id, source: e.source, target: e.target, target_filter_q: e.target_filter_q || '' };
				if (lockedFocus && lockedFocus.type === 'edge' && lockedFocus.id === e.id) {
					drillIntoDetails(focusObj);
				} else {
					applyFocus(focusObj);
				}
			});

			edgeElsById[e.id] = eg;
			edgeLayer.appendChild(eg);
		});

		// Place default non-overlapping pills (up to 8); use 1 KB/s threshold to avoid micro-blip flicker
		var pillCandidates = activeEdges.filter(function(e) {
			return e.bps >= 1024 || e.status === 'connecting' || activeEdges.length <= 12;
		});
		if (!pillCandidates.length)
			pillCandidates = activeEdges.slice(0, 8);
		placePills(pillCandidates, defaultPillLayer, 8);

		// Render left device nodes
		leftSlots.forEach(function(item) {
			var d = item.node;
			var isFading = item.fading;
			var pos = leftPos[d.id];
			var ng = svgNode('g', {
				class: 'mf-cg-node mf-cg-node-left' + (isFading ? ' is-fading' : '') + (state.ip && (state.ip === d.id || state.ip === d.ip) ? ' is-selected' : ''),
				transform: 'translate(' + pos.x + ',' + pos.y + ')'
			});

			ng.appendChild(svgNode('rect', {
				x: 0, y: 0, width: leftW, height: nodeH, rx: 10, class: 'mf-cg-card'
			}));

			var accentColor = isFading
				? 'var(--mf-muted)'
				: (d.bps >= 128 ? (d.rx_bps >= d.tx_bps ? 'var(--mf-down)' : 'var(--mf-up)') : 'var(--mf-ok-fg)');
			ng.appendChild(svgNode('rect', {
				x: leftW - 4, y: 8, width: 3, height: nodeH - 16, rx: 1.5, fill: accentColor
			}));

			var icName = d.icon || (d.is_router ? 'router' : helpers.guessIcon(d.name));
			ng.appendChild(createInlineIcon(icName, 10, 14, 16));

			var nameTxt = svgNode('text', { x: 32, y: 18, class: 'mf-cg-node-title' });
			nameTxt.textContent = clipText(deviceLabel(d), 21);
			ng.appendChild(nameTxt);

			var subParts = isFading
				? [d.ip || '', _('Idle', 'maofan')]
				: [d.ip || '', d.count + (' ' + _('flows', 'maofan'))];
			if (!isFading && d.bps >= 128)
				subParts.push(d.rx_bps >= d.tx_bps ? ('↓' + core.rate(d.rx_bps)) : ('↑' + core.rate(d.tx_bps)));
			var subTxt = svgNode('text', { x: 32, y: 34, class: 'mf-cg-node-sub' });
			subTxt.textContent = clipText(subParts.join(' · '), 35);
			ng.appendChild(subTxt);

			ng.addEventListener('click', function(ev) {
				ev.stopPropagation();
				var focusObj = { type: 'left', id: d.id };
				if (lockedFocus && lockedFocus.type === 'left' && lockedFocus.id === d.id) {
					drillIntoDetails(focusObj);
				} else {
					applyFocus(focusObj);
				}
			});

			nodeElsById['L:' + d.id] = ng;
			nodeLayer.appendChild(ng);
		});

		// Render right server nodes
		rightSlots.forEach(function(item) {
			var r = item.node;
			var isFading = item.fading;
			var pos = rightPos[r.id];
			var ng = svgNode('g', {
				class: 'mf-cg-node mf-cg-node-right' + (isFading ? ' is-fading' : ''),
				transform: 'translate(' + pos.x + ',' + pos.y + ')'
			});

			ng.appendChild(svgNode('rect', {
				x: 0, y: 0, width: rightW, height: nodeH, rx: 10, class: 'mf-cg-card'
			}));

			var dotColor = isFading
				? 'var(--mf-muted)'
				: (r.bps >= 128
					? (r.rx_bps >= r.tx_bps ? 'var(--mf-down)' : 'var(--mf-up)')
					: (r.scope === 'fakeip' ? 'var(--mf-warn)' : (r.scope === 'lan' || r.scope === 'router' ? 'var(--mf-info-fg)' : 'var(--mf-ok-fg)')));
			ng.appendChild(svgNode('rect', {
				x: 1, y: 8, width: 3, height: nodeH - 16, rx: 1.5, fill: dotColor
			}));

			var rTitle = svgNode('text', { x: 12, y: 18, class: 'mf-cg-node-title' });
			rTitle.textContent = clipText(r.label, 24);
			ng.appendChild(rTitle);

			var rMeta = [];
			if (r.sublabel && r.sublabel !== r.label)
				rMeta.push(_(r.sublabel, 'maofan'));
			else if (r.services && r.services.length)
				rMeta.push(r.services[0].label);
			if (isFading) {
				rMeta.push(_('Idle', 'maofan'));
			} else {
				rMeta.push(r.count + (' ' + _('flows', 'maofan')));
				rMeta.push(r.devices + (' ' + _('devices', 'maofan')));
				if (r.bps >= 128)
					rMeta.push(r.rx_bps >= r.tx_bps ? ('↓' + core.rate(r.rx_bps)) : ('↑' + core.rate(r.tx_bps)));
			}

			var rSub = svgNode('text', { x: 12, y: 34, class: 'mf-cg-node-sub' });
			rSub.textContent = clipText(rMeta.join(' · '), 35);
			ng.appendChild(rSub);

			ng.addEventListener('click', function(ev) {
				ev.stopPropagation();
				var focusObj = { type: 'right', id: r.id, filter_q: r.filter_q || r.ip || '' };
				if (lockedFocus && lockedFocus.type === 'right' && lockedFocus.id === r.id) {
					drillIntoDetails(focusObj);
				} else {
					applyFocus(focusObj);
				}
			});

			nodeElsById['R:' + r.id] = ng;
			nodeLayer.appendChild(ng);
		});

		svg.addEventListener('click', function() {
			if (lockedFocus)
				clearFocus();
		});
		add(svg, [headerLayer, edgeLayer, defaultPillLayer, focusPillLayer, nodeLayer]);
		var prevScrollTop = graphStage.scrollTop;
		var prevScrollLeft = graphStage.scrollLeft;
		graphStage.replaceChildren(svg);
		graphStage.scrollTop = prevScrollTop;
		graphStage.scrollLeft = prevScrollLeft;

		// Preserve user's click-locked highlight seamlessly across 3s refreshes
		if (lockedFocus)
			applyFocus(lockedFocus);
		else
			focusBar.style.display = 'none';

		// Render legend bar with explicit directional arrow indicators for down/up
		var weightTxt = (meta.weight === 'rate' && meta.has_rate)
			? _('Width = rate', 'maofan')
			: (meta.weight === 'bytes' && meta.has_bytes ? _('Width = traffic', 'maofan') : _('Width = connections', 'maofan'));
		var summaryTxt = (meta.shown_devices || left.length) + (' ' + _('clients →', 'maofan') + ' ') + (meta.shown_targets || right.length) + (' ' + _('destinations', 'maofan'));
		if (meta.hidden_targets > 0)
			summaryTxt += ' · ' + _('Hidden %d', 'maofan').format(meta.hidden_targets);
		if (meta.requested_scope === 'external' && meta.effective_scope === 'all')
			summaryTxt += (' ' + _('· LAN included', 'maofan'));

		graphLegend.replaceChildren(
			add(el('div', 'mf-cg-legend-items'), [
				add(el('span', 'mf-cg-leg-item'), [el('span', 'mf-cg-leg-arrow is-down', '←'), el('i', 'mf-cg-leg-line is-down'), el('span', '', _('Download', 'maofan'))]),
				add(el('span', 'mf-cg-leg-item'), [el('i', 'mf-cg-leg-line is-up'), el('span', 'mf-cg-leg-arrow is-up', '→'), el('span', '', _('Upload', 'maofan'))]),
				add(el('span', 'mf-cg-leg-item'), [el('i', 'mf-cg-leg-line is-ok'), el('span', '', _('Established', 'maofan'))]),
				add(el('span', 'mf-cg-leg-item'), [el('i', 'mf-cg-leg-line is-warn'), el('span', '', _('Connecting', 'maofan'))]),
				add(el('span', 'mf-cg-leg-item'), [el('i', 'mf-cg-leg-line is-muted'), el('span', '', _('Closing', 'maofan'))]),
				el('span', 'mf-cg-leg-weight', weightTxt)
			]),
			el('span', 'mf-cg-legend-meta', summaryTxt + (' ' + _('· Click to highlight, click again for details', 'maofan')))
		);
	}

	function updateFooter(data) {
		var sec = Math.max(1, Math.round(lastPollMs / 1000));
		var statusNote = paused ? _('Automatic refresh paused', 'maofan') : ((_('Every', 'maofan') + ' ') + sec + (' ' + _('seconds', 'maofan')));
		if (viewMode === 'graph') {
			var g = data.graph || {};
			var m = g.meta || {};
			var gNote = (_('Matched', 'maofan') + ' ') + (data.matched || 0) + (' ' + _('connections', 'maofan'));
			if (m.has_bytes && !m.rate_ready)
				gNote += (' ' + _('· Collecting initial rates…', 'maofan'));
			else if (!m.has_bytes)
				gNote += (' ' + _('· Kernel counters disabled, showing connection counts', 'maofan'));
			setText(footerNote, statusNote + ' · ' + gNote);
			return;
		}
		var entries = data.entries || [];
		var countNote = data.matched > entries.length
			? ((_('Matched', 'maofan') + ' ') + data.matched + (' ' + _('flows, showing first', 'maofan') + ' ') + entries.length + (' ' + _('flows', 'maofan')))
			: ((_('Showing', 'maofan') + ' ') + entries.length + (' ' + _('matching connections', 'maofan')));
		setText(footerNote, statusNote + ' · ' + countNote);
	}

	function renderData(data) {
		var sum = data.summary || {};
		var total = sum.total || 0;
		var max = sum.max || 0;
		setText(totalPill, (_('Total', 'maofan') + ' ') + total.toLocaleString() + (' ' + _('flows', 'maofan')));

		setText(tcpBox.val, (sum.tcp || 0).toLocaleString());
		setText(tcpBox.sub, (_('Established', 'maofan') + ' ') + (sum.tcp_established || 0) + (' ' + _('· Closing', 'maofan') + ' ') + (sum.tcp_closing || 0));

		setText(udpBox.val, (sum.udp || 0).toLocaleString());
		setText(udpBox.sub, (_('Active sessions', 'maofan') + ' ') + (sum.udp_assured || 0));

		setText(otherBox.val, (sum.other || 0).toLocaleString());
		setText(otherBox.sub, _('ICMP / other', 'maofan'));

		var pct = max > 0 ? Math.min(100, (total / max) * 100) : 0;
		setText(poolBox.val, pct < 1 && pct > 0 ? pct.toFixed(1) + '%' : Math.round(pct) + '%');
		poolFill.style.width = Math.max(pct > 0 ? 2 : 0, pct).toFixed(1) + '%';
		setText(poolBox.sub, total.toLocaleString() + ' / ' + max.toLocaleString());

		var devices = data.devices || [];
		if (state.ip) {
			var activeDevice = devices.find(matchesSelectedDevice);
			var fLbl = activeDevice ? deviceLabel(activeDevice) : (state.ip === '__router__' ? _('This router', 'maofan') : state.ip);
			graphFilterChip.replaceChildren(
				el('span', '', (_('Filter:', 'maofan') + ' ') + fLbl),
				el('span', 'mf-cm-gfilter-x', '×')
			);
			graphFilterChip.style.display = '';
		} else {
			graphFilterChip.style.display = 'none';
		}

		if (viewMode === 'graph') {
			renderConnectionsGraph(data.graph);
			updateFooter(data);
			return;
		}

		renderDeviceChips(devices, total, data.devices_total);

		// Render connection rows
		var entries = data.entries || [];
		if (!entries.length) {
			var emptyRow = el('tr', 'mf-cm-empty-row');
			var td = el('td', 'mf-note', _('No active connections match these filters', 'maofan'));
			td.colSpan = 6;
			emptyRow.appendChild(td);
			tbody.replaceChildren(emptyRow);
		} else {
			var rows = entries.map(function(e) {
				var tr = el('tr');
				var protoCls = e.proto === 'tcp' ? 'info' : (e.proto === 'udp' ? 'ok' : 'muted');
				var protoTd = add(el('td'), [el('span', 'mf-badge-sm ' + protoCls, String(e.proto || '').toUpperCase())]);

				var srcAddr = e.src_ip + (e.src_port != null ? (':' + e.src_port) : '');
				var srcTd = add(el('td', 'mf-cm-src'), [
					el('strong', 'mf-cm-dev', e.device_name || e.src_ip),
					el('span', 'mf-cm-addr', srcAddr)
				]);

				var dstAddr = e.dst_ip + (e.dst_port != null ? (':' + e.dst_port) : '');
				var dstChildren = [el('span', 'mf-cm-addr-main', dstAddr)];
				if (e.service)
					dstChildren.push(el('span', 'mf-svc-tag', e.service));
				var dstTd = add(el('td', 'mf-cm-dst'), dstChildren);

				var st = formatStateLabel(e);
				var stateTd = add(el('td'), [el('span', 'mf-badge-sm ' + st.cls, st.text)]);

				var timeoutTd = el('td', 'is-right mf-cm-mono', e.timeout + 's');
				var bytesTd = el('td', 'is-right mf-cm-mono', e.bytes > 0 ? core.bytes(e.bytes) : '—');

				add(tr, [protoTd, srcTd, dstTd, stateTd, timeoutTd, bytesTd]);
				return tr;
			});
			tbody.replaceChildren.apply(tbody, rows);
		}

		updateFooter(data);
	}

	function deviceKey(device) {
		return device.is_router ? '__router__' : (device.mac || device.ip);
	}

	function matchesSelectedDevice(device) {
		return !!state.ip && (state.ip === deviceKey(device) ||
			state.ip === device.ip ||
			(!!device.mac && state.ip.toLowerCase() === device.mac.toLowerCase()));
	}

	function deviceLabel(device) {
		if (device.is_router) return _('This router', 'maofan');
		return device.is_remote ? (_('Remote', 'maofan') + ' ') + device.name : device.name;
	}

	function setChipActive(button, active) {
		button.classList.toggle('is-active', active);
		button.setAttribute('aria-pressed', String(active));
	}

	function createDeviceChip(key) {
		var name = el('span', 'mf-cm-chip-name');
		var count = el('strong', 'mf-cm-chip-cnt');
		var bar = el('span', 'mf-cm-chip-bar-fill');
		var top = add(el('span', 'mf-cm-chip-top'), [name, count]);
		var button = add(el('button', 'mf-cm-chip'), [top, add(el('span', 'mf-cm-chip-bar'), [bar])]);
		button.type = 'button';
		button.onclick = function() {
			state.ip = button.getAttribute('aria-pressed') === 'true' ? '' : key;
			resetStickyLayout();
			fetchData();
		};
		return { button: button, top: top, name: name, count: count, bar: bar, icon: null, iconName: '' };
	}

	function renderDeviceChips(devices, connectionsTotal, devicesTotal) {
		var scrollLeft = devChipsWrap.scrollLeft;
		var focused = devChipsWrap.contains(document.activeElement) ? document.activeElement : null;
		var viewportRight = scrollLeft + devChipsWrap.clientWidth;
		function isVisible(button) {
			return button.offsetLeft < viewportRight && button.offsetLeft + button.offsetWidth > scrollLeft;
		}
		var anchor = focused && isVisible(focused) ? focused :
			scrollLeft > 0 && Array.prototype.find.call(devChipsWrap.children, isVisible);
		var anchorOffset = anchor ? anchor.offsetLeft - scrollLeft : 0;
		var deviceCount = typeof devicesTotal === 'number' ? devicesTotal : devices.length;
		setChipActive(allChip, !state.ip);
		setText(allDeviceCount, deviceCount.toLocaleString() + (' ' + _('devices', 'maofan')));
		allChip.title = (_('View all', 'maofan') + ' ') + deviceCount.toLocaleString() + (' ' + _('active devices (', 'maofan') + ' ') + connectionsTotal.toLocaleString() + (' ' + _('connections)', 'maofan'));

		var nextChips = new Map();
		var maxCount = devices.reduce(function(max, device) { return Math.max(max, device.count); }, 1);
		var previous = allChip;
		devices.forEach(function(device) {
			var key = deviceKey(device);
			var chip = deviceChips.get(key) || createDeviceChip(key);
			var label = deviceLabel(device);
			var iconName = device.is_remote ? 'globe' : (device.icon || (device.is_router ? 'router' : helpers.guessIcon(device.name)));
			if (iconName !== chip.iconName) {
				if (chip.icon)
					chip.icon.remove();
				chip.icon = helpers.icon(iconName, 'mf-cm-chip-ico');
				chip.top.prepend(chip.icon);
				chip.iconName = iconName;
			}
			chip.button.classList.toggle('is-remote', !!device.is_remote);
			chip.button.title = label;
			setChipActive(chip.button, matchesSelectedDevice(device));
			setText(chip.name, label);
			setText(chip.count, device.count);
			chip.bar.style.width = Math.max(8, Math.round((device.count / maxCount) * 100)) + '%';

			if (previous.nextElementSibling !== chip.button)
				devChipsWrap.insertBefore(chip.button, previous.nextElementSibling);
			previous = chip.button;
			nextChips.set(key, chip);
		});
		deviceChips.forEach(function(chip, key) {
			if (!nextChips.has(key))
				chip.button.remove();
		});
		deviceChips = nextChips;
		updateDeviceFade();

		if (anchor && anchor.parentNode === devChipsWrap)
			scrollLeft = anchor.offsetLeft - anchorOffset;
		if (Math.abs(devChipsWrap.scrollLeft - scrollLeft) > 1)
			devChipsWrap.scrollLeft = scrollLeft;
		if (focused && focused !== document.activeElement) {
			var focusTarget = focused.parentNode === devChipsWrap ? focused : allChip;
			focusTarget.focus({ preventScroll: focusTarget === focused });
		}
		updateDeviceFade();
	}

	async function fetchData() {
		if (!isOpen)
			return;
		if (loading) {
			refetchQueued = true;
			requestSeq++;
			return;
		}
		loading = true;
		refetchQueued = false;
		var seq = ++requestSeq;
		refreshBtn.classList.add('is-spinning');
		clearTimeout(timer);
		var t0 = Date.now();
		try {
			var res = await api.connections({
				ip: state.ip,
				proto: state.proto === 'all' ? '' : state.proto,
				state: state.status === 'all' ? '' : state.status,
				q: state.q,
				limit: 200,
				group_by: state.group_by,
				scope: state.scope,
				weight: state.weight,
				view: viewMode
			});
			if (isOpen && seq === requestSeq && res && res.summary) {
				lastRes = res;
				renderData(res);
			}
		} catch (e) {
			if (isOpen && seq === requestSeq)
				setText(footerNote, (_('Failed to load connections:', 'maofan') + ' ') + (e.message || e));
		} finally {
			loading = false;
			refreshBtn.classList.remove('is-spinning');
			if (isOpen && refetchQueued) {
				refetchQueued = false;
				fetchData();
				return;
			}
			var elapsed = Math.max(0, Date.now() - t0);
			var total = (lastRes && lastRes.summary && lastRes.summary.total) || 0;
			var baseMs = total > 6000 ? 8000 : (total > 2000 ? 5000 : 3000);
			var nextMs = Math.max(baseMs, Math.min(12000, elapsed * 4));
			var gmeta = lastRes && lastRes.graph && lastRes.graph.meta;
			if (viewMode === 'graph' && !warmupUsed && gmeta && gmeta.has_bytes && !gmeta.rate_ready) {
				warmupUsed = true;
				nextMs = Math.max(1200, elapsed * 3);
			}
			lastPollMs = nextMs;
			if (isOpen && lastRes && lastRes.summary)
				updateFooter(lastRes);
			if (isOpen && !paused && !document.hidden)
				timer = setTimeout(fetchData, nextMs);
		}
	}

	function open(initialIp) {
		state.ip = initialIp || '';
		state.proto = 'all';
		state.status = 'all';
		state.q = '';
		searchInput.value = '';
		paused = false;
		warmupUsed = false;
		lockedFocus = null;
		closeFilterMenu();
		focusBar.style.display = 'none';
		resetStickyLayout();
		lastPollMs = 3000;
		lastRes = null;
		updatePauseBtn();
		updateViewMode();
		updateFilterButtons();
		isOpen = true;
		backdrop.style.display = 'flex';
		devChipsWrap.scrollLeft = 0;
		requestAnimationFrame(function() {
			backdrop.classList.add('is-open');
		});
		fetchData();
	}

	function close() {
		if (!isOpen)
			return;
		isOpen = false;
		refetchQueued = false;
		requestSeq++;
		lockedFocus = null;
		closeFilterMenu();
		focusBar.style.display = 'none';
		clearTimeout(timer);
		clearTimeout(searchTimer);
		backdrop.classList.remove('is-open');
		setTimeout(function() {
			if (!isOpen)
				backdrop.style.display = 'none';
		}, 180);
	}

	function handleEscape() {
		if (filterWrap.classList.contains('is-open')) {
			closeFilterMenu();
			return;
		}
		if (viewMode === 'graph' && lockedFocus && clearGraphFocusFn) {
			clearGraphFocusFn();
			return;
		}
		close();
	}

	function destroy() {
		close();
		window.removeEventListener('resize', updateDeviceFade);
		document.removeEventListener('visibilitychange', onVisibilityChange);
		document.removeEventListener('click', onDocClick);
	}

	return {
		open: open,
		close: close,
		handleEscape: handleEscape,
		destroy: destroy,
		isOpen: function() { return isOpen; }
	};
}

/* ============================================================================
 * 2. Device Detail Right Slide-Over Drawer (ASUS + Ruijie + Sunflower)
 * ============================================================================ */
function createDeviceDrawer(hostRoot, api, helpers, callbacks) {
	var isOpen = false;
	var currentMac = null;
	var currentData = null;
	var editOpen = false;
	var selectedIcon = 'auto';
	var saving = false;
	var chartMode = 'realtime'; // 'realtime' | 'daily'
	var lastDailySig = null;

	var backdrop = el('div', 'mf-overlay-backdrop mf-drawer-backdrop');
	backdrop.style.display = 'none';
	var drawer = el('aside', 'mf-drawer');
	drawer.setAttribute('role', 'dialog');
	drawer.setAttribute('aria-modal', 'true');
	drawer.setAttribute('aria-label', _('Device details', 'maofan'));

	// Top bar
	var closeBtn = el('button', 'mf-icon-btn');
	closeBtn.type = 'button';
	closeBtn.setAttribute('aria-label', _('Close', 'maofan'));
	closeBtn.appendChild(helpers.icon('close', 'mf-ico'));
	var topBar = add(el('div', 'mf-drawer-top'), [
		el('h3', '', _('Device details', 'maofan')),
		closeBtn
	]);

	// Scrollable body
	var body = el('div', 'mf-drawer-body');

	// Identity block
	var bigIconBox = el('div', 'mf-dr-big-ico');
	var nameEl = el('div', 'mf-dr-name', '—');
	var editBtn = el('button', 'mf-icon-btn mf-dr-edit-btn');
	editBtn.type = 'button';
	editBtn.title = _('Edit name, access type and icon', 'maofan');
	editBtn.setAttribute('aria-label', _('Edit name, access type and icon', 'maofan'));
	editBtn.appendChild(helpers.icon('edit', 'mf-ico'));
	var statusBadge = el('span', 'mf-badge-sm ok', _('Active', 'maofan'));

	var accessBadge = el('span', 'mf-badge-sm info', '');
	var durationBadge = el('span', 'mf-pill-muted', '');

	var ipChipText = el('span', '', '—');
	var ipChip = add(el('button', 'mf-copy-chip'), [
		el('span', 'mf-copy-k', 'IPv4'),
		ipChipText,
		helpers.icon('copy', 'mf-copy-ico'),
		el('span', 'mf-copy-done', _('Copied', 'maofan'))
	]);
	ipChip.type = 'button';
	ipChip.onclick = function() {
		if (currentData && currentData.client.ip)
			copyText(currentData.client.ip, ipChip);
	};

	var macChipText = el('span', '', '—');
	var macChip = add(el('button', 'mf-copy-chip'), [
		el('span', 'mf-copy-k', 'MAC'),
		macChipText,
		helpers.icon('copy', 'mf-copy-ico'),
		el('span', 'mf-copy-done', _('Copied', 'maofan'))
	]);
	macChip.type = 'button';
	macChip.onclick = function() {
		if (currentData && currentData.client.mac)
			copyText(currentData.client.mac, macChip);
	};

	var identityBlock = add(el('div', 'mf-dr-identity'), [
		add(el('div', 'mf-dr-id-row'), [
			bigIconBox,
			add(el('div', 'mf-dr-id-main'), [
				add(el('div', 'mf-dr-name-row'), [nameEl, editBtn, statusBadge]),
				add(el('div', 'mf-dr-sub-row'), [accessBadge, durationBadge])
			])
		]),
		add(el('div', 'mf-dr-copy-row'), [ipChip, macChip])
	]);

	// Inline Edit Name & Icon Panel
	var editNameInput = el('input', 'mf-dr-input');
	editNameInput.type = 'text';
	editNameInput.maxLength = 48;
	editNameInput.placeholder = _('Custom name (leave empty to reset)', 'maofan');

	var iconGrid = el('div', 'mf-icon-picker');
	var iconPickerBtns = {};
	ICON_CHOICES.forEach(function(choice) {
		var b = el('button', 'mf-icon-opt');
		b.type = 'button';
		var icKey = choice.key === 'auto' ? 'sparkles' : choice.key;
		add(b, [
			helpers.icon(icKey, 'mf-icon-opt-svg'),
			el('span', '', choice.label)
		]);
		b.onclick = function() {
			selectedIcon = choice.key;
			updateIconPickerSelection();
		};
		iconPickerBtns[choice.key] = b;
		iconGrid.appendChild(b);
	});

	var editAccessSelect = el('select', 'mf-dr-select');
	var accessOptions = [
		['auto', _('Detect automatically (default)', 'maofan')],
		['wired', _('Wired', 'maofan')],
		['wifi', _('Wi-Fi (AP / Mesh)', 'maofan')],
		['2.4g', 'Wi-Fi · 2.4 GHz'],
		['5g', 'Wi-Fi · 5 GHz'],
		['6g', 'Wi-Fi · 6 GHz']
	];
	accessOptions.forEach(function(pair) {
		var opt = el('option', '', pair[1]);
		opt.value = pair[0];
		editAccessSelect.appendChild(opt);
	});

	var editErrorEl = el('div', 'mf-dr-edit-err', '');
	editErrorEl.style.display = 'none';

	var cancelEditBtn = el('button', 'mf-btn mf-btn-sm', _('Cancel', 'maofan'));
	cancelEditBtn.type = 'button';
	cancelEditBtn.onclick = function() {
		toggleEdit(false);
	};

	var saveEditBtn = el('button', 'mf-btn mf-btn-sm mf-primary', _('Save', 'maofan'));
	saveEditBtn.type = 'button';
	saveEditBtn.onclick = saveDeviceCustomization;

	var editPanel = add(el('div', 'mf-dr-edit-panel'), [
		el('div', 'mf-dr-edit-label', _('Device name', 'maofan')),
		editNameInput,
		el('div', 'mf-dr-edit-label', _('Access', 'maofan')),
		editAccessSelect,
		el('div', 'mf-dr-edit-label', _('Device icon', 'maofan')),
		iconGrid,
		editErrorEl,
		add(el('div', 'mf-dr-edit-actions'), [cancelEditBtn, saveEditBtn])
	]);
	editPanel.style.display = 'none';

	editBtn.onclick = function() {
		toggleEdit(!editOpen);
	};

	// Section 1: Real-time traffic & 7-day history toggle
	var drDownVal = el('strong', 'mf-down', '—');
	var drUpVal = el('strong', 'mf-up', '—');
	var drRateBar = add(el('div', 'mf-dr-rate-bar'), [
		add(el('div', 'mf-dr-rate-item'), [el('span', 'mf-note', _('↓ Download', 'maofan')), drDownVal]),
		add(el('div', 'mf-dr-rate-item'), [el('span', 'mf-note', _('↑ Upload', 'maofan')), drUpVal])
	]);
	var drChartWrap = el('div', 'mf-dr-chart-wrap');
	var drTotLabel1 = el('span', 'mf-note', _('Monthly download', 'maofan'));
	var drTotLabel2 = el('span', 'mf-note', _('Monthly upload', 'maofan'));
	var drTotLabel3 = el('span', 'mf-note', _('Monthly total', 'maofan'));
	var drTotDown = el('strong', '', '—');
	var drTotUp = el('strong', '', '—');
	var drTotAll = el('strong', '', '—');

	var tabRtBtn = el('button', 'mf-seg-btn is-active', _('Live trend', 'maofan'));
	tabRtBtn.type = 'button';
	tabRtBtn.onclick = function() {
		chartMode = 'realtime';
		if (currentData) renderTrafficCard(currentData);
	};
	var tab7dBtn = el('button', 'mf-seg-btn', _('Last 7 days', 'maofan'));
	tab7dBtn.type = 'button';
	tab7dBtn.onclick = function() {
		chartMode = 'daily';
		if (currentData) renderTrafficCard(currentData);
	};
	var trafficHead = add(el('div', 'mf-dr-sec-head'), [
		el('div', 'mf-dr-sec-title', _('Traffic statistics', 'maofan')),
		add(el('div', 'mf-seg mf-seg-xs'), [tabRtBtn, tab7dBtn])
	]);

	var trafficSection = add(el('div', 'mf-dr-section'), [
		trafficHead,
		add(el('div', 'mf-dr-traffic-card'), [
			drRateBar,
			drChartWrap,
			add(el('div', 'mf-dr-totals'), [
				add(el('div', 'mf-dr-tot-col'), [drTotLabel1, drTotDown]),
				add(el('div', 'mf-dr-tot-col'), [drTotLabel2, drTotUp]),
				add(el('div', 'mf-dr-tot-col'), [drTotLabel3, drTotAll])
			])
		])
	]);

	// Section 2: Wireless / Connection Quality Grid (2x2 for Wi-Fi, 2x1 for Wired)
	var qualityTitle = el('div', 'mf-dr-sec-title', _('Link quality', 'maofan'));
	var qualityGrid = el('div', 'mf-dr-qgrid');
	var qualitySection = add(el('div', 'mf-dr-section'), [qualityTitle, qualityGrid]);

	// Section 3: Network info
	var ipv6Val = el('strong', 'mf-dr-kv-val', '—');
	var ipv6Row = add(el('div', 'mf-dr-kv'), [el('span', 'mf-note', _('IPv6 address', 'maofan')), ipv6Val]);
	ipv6Row.onclick = function() {
		if (currentData && currentData.client.ipv6)
			copyText(currentData.client.ipv6, ipv6Row);
	};

	var allocVal = el('strong', 'mf-dr-kv-val', '—');
	var allocRow = add(el('div', 'mf-dr-kv'), [el('span', 'mf-note', _('Assignment', 'maofan')), allocVal]);

	var sourceVal = el('strong', 'mf-dr-kv-val', '—');
	var sourceRow = add(el('div', 'mf-dr-kv'), [el('span', 'mf-note', _('Name source', 'maofan')), sourceVal]);
	var sourceNames = {
		custom: _('Local name', 'maofan'),
		static: _('Static DHCP lease', 'maofan'), dhcp: _('Dynamic DHCP lease', 'maofan'),
		dns: 'DNS PTR', mdns: 'mDNS', ethers: '/etc/ethers',
		hint: _('Host hint', 'maofan'), history: _('History', 'maofan'),
		vendor: _('MAC vendor', 'maofan'), mac: 'MAC'
	};

	var origHostVal = el('strong', 'mf-dr-kv-val', '—');
	var origHostRow = add(el('div', 'mf-dr-kv'), [el('span', 'mf-note', _('Original hostname', 'maofan')), origHostVal]);

	var netSection = add(el('div', 'mf-dr-section'), [
		el('div', 'mf-dr-sec-title', _('Network information', 'maofan')),
		add(el('div', 'mf-dr-kv-list'), [ipv6Row, allocRow, sourceRow, origHostRow])
	]);

	add(body, [identityBlock, editPanel, trafficSection, qualitySection, netSection]);

	// Sticky Footer
	var viewConnsText = el('span', '', _('Device connections', 'maofan'));
	var viewConnsBtn = add(el('button', 'mf-btn mf-primary mf-dr-foot-btn'), [
		helpers.icon('link', 'mf-btn-ico'),
		viewConnsText
	]);
	viewConnsBtn.type = 'button';
	viewConnsBtn.onclick = function() {
		if (!currentData)
			return;
		var target = currentData.client.mac || currentData.client.ip;
		close();
		if (callbacks && callbacks.onViewConnections)
			callbacks.onViewConnections(target);
	};

	var dhcpBtn = add(el('button', 'mf-btn mf-dr-foot-btn'), [
		helpers.icon('settings', 'mf-btn-ico'),
		el('span', '', _('DHCP settings', 'maofan'))
	]);
	dhcpBtn.type = 'button';
	dhcpBtn.hidden = !api.dhcpUrl;
	dhcpBtn.onclick = function() {
		if (api.dhcpUrl)
			location.href = api.dhcpUrl;
	};

	var footer = add(el('div', 'mf-drawer-foot'), [viewConnsBtn, dhcpBtn]);

	add(drawer, [topBar, body, footer]);
	backdrop.appendChild(drawer);
	hostRoot.appendChild(backdrop);

	closeBtn.onclick = close;
	backdrop.onclick = function(ev) {
		if (ev.target === backdrop)
			close();
	};

	function updateIconPickerSelection() {
		Object.keys(iconPickerBtns).forEach(function(k) {
			iconPickerBtns[k].classList.toggle('is-active', selectedIcon === k);
		});
	}

	function toggleEdit(show) {
		editOpen = !!show;
		editPanel.style.display = editOpen ? '' : 'none';
		editBtn.classList.toggle('is-active', editOpen);
		editErrorEl.style.display = 'none';
		if (editOpen && currentData) {
			var c = currentData.client;
			editNameInput.value = c.custom_name || '';
			editNameInput.placeholder = (_('Name (default:', 'maofan') + ' ') + (c.hostname || c.vendor || c.mac) + ')';
			editAccessSelect.value = c.custom_access || 'auto';
			selectedIcon = c.icon || 'auto';
			updateIconPickerSelection();
			setTimeout(function() { editNameInput.focus(); }, 50);
		}
	}

	async function saveDeviceCustomization() {
		if (!currentData || saving)
			return;
		saving = true;
		saveEditBtn.disabled = true;
		saveEditBtn.textContent = _('Saving…', 'maofan');
		editErrorEl.style.display = 'none';
		try {
			var res = await api.deviceSave(
				currentData.client.mac,
				editNameInput.value.trim(),
				selectedIcon,
				editAccessSelect.value
			);
			if (!res || !res.ok)
				throw Error((res && res.error && _(res.error, 'maofan')) || _('Save failed', 'maofan'));
			toggleEdit(false);
			if (callbacks && callbacks.onSaved)
				callbacks.onSaved();
		} catch (e) {
			setText(editErrorEl, (_('Save failed:', 'maofan') + ' ') + (e.message || e));
			editErrorEl.style.display = '';
		} finally {
			saving = false;
			saveEditBtn.disabled = false;
			saveEditBtn.textContent = _('Save', 'maofan');
		}
	}

	editNameInput.addEventListener('keydown', function(ev) {
		if (ev.key === 'Enter') {
			ev.preventDefault();
			saveDeviceCustomization();
		}
	});

	function makeQualityTile(label, mainNodes, subText, clickableFn) {
		var tile = el('div', 'mf-dr-qtile' + (clickableFn ? ' is-clickable' : ''));
		var mainWrap = add(el('div', 'mf-dr-qmain'), mainNodes);
		add(tile, [
			el('div', 'mf-dr-qlabel', label),
			mainWrap,
			el('div', 'mf-dr-qsub', subText || '')
		]);
		if (clickableFn)
			tile.onclick = clickableFn;
		return tile;
	}

	function renderTrafficCard(item) {
		tabRtBtn.classList.toggle('is-active', chartMode === 'realtime');
		tab7dBtn.classList.toggle('is-active', chartMode === 'daily');

		setText(drDownVal, core.rate(item.rx));
		setText(drUpVal, core.rate(item.tx));

		if (chartMode === 'daily') {
			drRateBar.style.display = 'none';
			var dates = item.dailyDates || [];
			var series = item.dailySeries || [];
			var sig = (item.client && item.client.mac ? item.client.mac : '') + '|' + JSON.stringify(dates) + '|' + JSON.stringify(series);
			if (lastDailySig !== sig) {
				lastDailySig = sig;
				drChartWrap.replaceChildren(createDailyBarChart(dates, series));
			}
			var sumRx = 0, sumTx = 0;
			series.forEach(function(p) {
				sumRx += (p[0] || 0);
				sumTx += (p[1] || 0);
			});
			setText(drTotLabel1, _('7-day download', 'maofan'));
			setText(drTotLabel2, _('7-day upload', 'maofan'));
			setText(drTotLabel3, _('7-day total', 'maofan'));
			setText(drTotDown, core.bytes(sumRx));
			setText(drTotUp, core.bytes(sumTx));
			setText(drTotAll, core.bytes(sumRx + sumTx));
		} else {
			lastDailySig = null;
			drRateBar.style.display = '';
			drChartWrap.replaceChildren(createMiniAreaChart(item.history));
			var pLabel = item.periodLabel || _('This month', 'maofan');
			setText(drTotLabel1, _('Download (%s)', 'maofan').format(pLabel));
			setText(drTotLabel2, _('Upload (%s)', 'maofan').format(pLabel));
			setText(drTotLabel3, _('Total (%s)', 'maofan').format(pLabel));
			setText(drTotDown, item.t ? core.bytes(item.t.rx) : '—');
			setText(drTotUp, item.t ? core.bytes(item.t.tx) : '—');
			setText(drTotAll, item.t ? core.bytes(item.t.rx + item.t.tx) : '—');
		}
	}

	function render(item) {
		currentData = item;
		var c = item.client;
		var icKey = c.icon || helpers.guessIcon(c.name);
		bigIconBox.replaceChildren(helpers.icon(icKey, 'mf-dr-big-svg'));

		setText(nameEl, c.name);
		var isOffline = c.online === false || c.state === 'OFFLINE';
		var isReachable = !isOffline && (c.state === 'REACHABLE' || c.state === 'DELAY' || c.state === 'PROBE');
		statusBadge.className = 'mf-badge-sm ' + (isOffline ? 'muted' : (isReachable ? 'ok' : 'muted'));
		setText(statusBadge, isOffline ? _('● Offline', 'maofan') : (isReachable ? _('● Active', 'maofan') : _('● Idle', 'maofan')));

		var w = c.wireless;
		if (isOffline) {
			accessBadge.className = 'mf-badge-sm muted';
			var lastAcc = (c.access && c.access !== 'History') ? _(c.access, 'maofan').replace(/^Wi-Fi\s*·\s*/i, 'Wi-Fi ') : _('Offline device', 'maofan');
			setText(accessBadge, lastAcc);
			durationBadge.style.display = '';
			setText(durationBadge, (_('Last seen:', 'maofan') + ' ') + formatLastSeenText(c.last_seen, item.nowSec));
		} else if (w) {
			accessBadge.className = 'mf-badge-sm info';
			var band = core.stationBand(w);
			setText(accessBadge, (w.wifi_gen || 'Wi-Fi') + (band ? ' · ' + band : ''));
			if (w.connected_time != null) {
				durationBadge.style.display = '';
				setText(durationBadge, (_('Connected', 'maofan') + ' ') + formatDuration(w.connected_time));
			} else {
				durationBadge.style.display = 'none';
			}
		} else if (c.custom_access && c.custom_access !== 'wired') {
			accessBadge.className = 'mf-badge-sm info';
			var spec = accessOptions.find(function(pair) { return pair[0] === c.custom_access; });
			setText(accessBadge, spec ? spec[1] : _('Wireless access', 'maofan'));
			durationBadge.style.display = 'none';
		} else {
			accessBadge.className = 'mf-badge-sm muted';
			setText(accessBadge, _('Wired access', 'maofan'));
			durationBadge.style.display = 'none';
		}

		setText(ipChipText, c.ip || '—');
		setText(macChipText, c.mac || '—');

		// Traffic & 7-day history
		renderTrafficCard(item);

		// Quality 2x2 grid
		var connsCount = c.conns != null ? c.conns : 0;
		var dhcpSub = c.dhcp_expires != null
			? ((_('DHCP time left', 'maofan') + ' ') + formatDuration(c.dhcp_expires))
			: (c.dhcp_static ? _('Static lease configured', 'maofan') : _('No DHCP lease', 'maofan'));
		var openConnsFn = function() {
			var target = c.mac || c.ip;
			close();
			if (callbacks && callbacks.onViewConnections)
				callbacks.onViewConnections(target);
		};

		var tiles = [];
		if (isOffline) {
			setText(qualityTitle, _('Offline status', 'maofan'));
			tiles.push(makeQualityTile(_('Last seen', 'maofan'), [
				el('strong', 'mf-dr-qval', formatLastSeenText(c.last_seen, item.nowSec))
			], (_('Last access:', 'maofan') + ' ') + (c.access ? _(c.access, 'maofan') : _('History', 'maofan'))));
			tiles.push(makeQualityTile(_('DHCP status', 'maofan'), [
				el('strong', 'mf-dr-qval', c.dhcp_static ? _('Static lease', 'maofan') : (c.dhcp_expires != null ? _('Valid lease', 'maofan') : _('No active lease', 'maofan')))
			], dhcpSub));
		} else if (w) {
			setText(qualityTitle, _('Wireless quality', 'maofan'));
			var link = core.wirelessMetrics(w);
			var sq = signalQuality(link.signal);
			tiles.push(makeQualityTile(_('Signal strength', 'maofan'), [
				add(el('strong', 'mf-dr-qval'), [signalReading(link.signal)]),
				el('span', 'mf-badge-sm ' + sq.cls, sq.text)
			], w.noise != null ? ((_('Noise', 'maofan') + ' ') + w.noise + ' dBm') : _('Wireless signal', 'maofan')));

			var specMain = w.wifi_gen || 'Wi-Fi';
			var specSubParts = [];
			if (w.mhz) specSubParts.push(w.mhz + ' MHz');
			if (w.nss) specSubParts.push(w.nss + '×' + w.nss + ' MIMO');
			if (!specSubParts.length && w.band) specSubParts.push(w.band);
			tiles.push(makeQualityTile(_('Wireless standard', 'maofan'), [
				el('strong', 'mf-dr-qval', specMain)
			], specSubParts.join(' · ')));

			tiles.push(makeQualityTile(_('Negotiated rate', 'maofan'), [
				el('strong', 'mf-dr-qval', '↓ ' + link.down)
			], '↑ ' + link.up));

			tiles.push(makeQualityTile(_('Active connections', 'maofan'), [
				el('strong', 'mf-dr-qval', connsCount + (' ' + _('flows', 'maofan'))),
				el('span', 'mf-dr-qlink', _('Details ›', 'maofan'))
			], dhcpSub, openConnsFn));
		} else {
			setText(qualityTitle, _('Connection state', 'maofan'));
			tiles.push(makeQualityTile(_('Access', 'maofan'), [
				helpers.icon('wired', 'mf-ico'),
				el('strong', 'mf-dr-qval', _('Wired access', 'maofan'))
			], (_('Interface', 'maofan') + ' ') + (c.device || 'br-lan')));

			tiles.push(makeQualityTile(_('Active connections', 'maofan'), [
				el('strong', 'mf-dr-qval', connsCount + (' ' + _('flows', 'maofan'))),
				el('span', 'mf-dr-qlink', _('Details ›', 'maofan'))
			], dhcpSub, openConnsFn));
		}
		qualityGrid.replaceChildren.apply(qualityGrid, tiles);

		// Network info
		if (c.ipv6) {
			ipv6Row.style.display = '';
			setText(ipv6Val, c.ipv6);
			ipv6Row.title = _('Copy IPv6 address', 'maofan');
		} else {
			ipv6Row.style.display = 'none';
		}
		setText(allocVal, c.dhcp_static ? _('Static DHCP lease', 'maofan') : (c.dhcp_expires != null ? _('Dynamic DHCP lease', 'maofan') : _('Static address / unknown', 'maofan')));
		var source = sourceNames[c.name_source];
		sourceRow.style.display = source ? '' : 'none';
		setText(sourceVal, source || '');
		if (c.hostname && c.hostname !== c.mac && c.hostname !== c.name) {
			origHostRow.style.display = '';
			var origin = sourceNames[c.hostname_source];
			setText(origHostVal, c.hostname + (origin ? ' (' + origin + ')' : ''));
		} else {
			origHostRow.style.display = 'none';
		}

		setText(viewConnsText, _('Device connections (', 'maofan') + connsCount + ')');
	}

	function open(item) {
		currentMac = item.client.mac;
		lastDailySig = null;
		toggleEdit(false);
		render(item);
		isOpen = true;
		backdrop.style.display = 'flex';
		requestAnimationFrame(function() {
			backdrop.classList.add('is-open');
		});
		if (callbacks && callbacks.onChange)
			callbacks.onChange(currentMac);
	}

	function sync(list) {
		if (!isOpen || !currentMac)
			return;
		var found = (list || []).find(function(d) { return d.client.mac === currentMac; });
		if (found)
			render(found);
	}

	function close() {
		if (!isOpen)
			return;
		isOpen = false;
		currentMac = null;
		toggleEdit(false);
		backdrop.classList.remove('is-open');
		setTimeout(function() {
			if (!isOpen)
				backdrop.style.display = 'none';
		}, 200);
		if (callbacks && callbacks.onChange)
			callbacks.onChange(null);
	}

	return {
		open: open,
		sync: sync,
		close: close,
		isOpen: function() { return isOpen; },
		currentMac: function() { return currentMac; }
	};
}

return baseclass.extend({
	signalReading: signalReading,
	EXTRA_ICONS: EXTRA_ICONS,
	createConnectionsModal: createConnectionsModal,
	createDeviceDrawer: createDeviceDrawer
});
