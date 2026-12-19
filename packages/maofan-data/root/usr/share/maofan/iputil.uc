'use strict';

// Match netifd and LuCI addresses to the eight groups in nf_conntrack.
function ipv6_bytes(s) {
	let bytes = iptoarr(replace(s, /[%\/].*$/, ''));
	return length(bytes) == 16 ? bytes : null;
}

export function canon_ip(raw) {
	let ip = type(raw) == 'string' ? trim(raw) : '';
	if (index(ip, ':') < 0)
		return ip;
	let bytes = ipv6_bytes(ip);
	if (!bytes)
		return lc(ip);
	return sprintf('%02x%02x:%02x%02x:%02x%02x:%02x%02x:%02x%02x:%02x%02x:%02x%02x:%02x%02x', ...bytes);
}

// Keep one cache per conntrack scan. Expanded kernel addresses need no parsing.
export function cached_canon() {
	let cache = {};
	return ip => {
		if (!ip || index(ip, ':') < 0)
			return ip ?? '';
		if (length(ip) == 39 && index(ip, '::') < 0 && index(ip, '%') < 0 && index(ip, '/') < 0)
			return lc(ip);
		return cache[ip] ??= canon_ip(ip);
	};
}

export function format_display_ip(raw) {
	let ip = type(raw) == 'string' ? trim(raw) : '';
	if (index(ip, ':') < 0)
		return ip;
	let bytes = ipv6_bytes(ip);
	if (!bytes)
		return ip;
	let display = arrtoip(bytes);
	// Keep mapped addresses in the same hexadecimal notation as graph filters.
	if (index(display, '.') >= 0)
		return replace(display, /\d+(\.\d+){3}$/, sprintf('%x:%x',
			(bytes[12] << 8) | bytes[13], (bytes[14] << 8) | bytes[15]));
	return display;
}
