// SPDX-License-Identifier: Apache-2.0
'use strict';

import { format_custom_access } from './links.uc';

function text(value) {
	if (type(value) != 'string' || length(value) > 192 || index(value, '\x00') >= 0 || match(value, /[[:cntrl:]]/))
		return null;
	return trim(value) || null;
}

function hostname(value) {
	let s = text(value);
	return s == '*' || s == '-' ? null : s;
}

// luci-rpc uses uppercase MACs. Keep the collector and both RPCs on the
// same keys without ever overlaying local edits on the recorded hostnames.
export function host_hints(call) {
	let hints = {};
	for (let mac, row in call('luci-rpc', 'getHostHints'))
		hints[lc(mac)] = row;
	return hints;
}

export function local_devices(cfg) {
	let devices = {};
	cfg.foreach('maofan', 'device', s => {
		if (type(s.mac) != 'string') return;
		let access = lc(text(s.access) ?? '');
		devices[lc(s.mac)] = {
			name: s.name, icon: text(s.icon),
			access: format_custom_access(access) ? access : null
		};
	});
	return devices;
}

// Older luci-rpc versions supply a name without its source. A static
// reservation still wins over a client-supplied DHCP hostname.
export function client_name(mac, info) {
	let local = text(info.custom?.name), vendor = text(info.hint?.vendor);
	let hint = hostname(info.hint?.name), source = text(info.hint?.name_source);
	let host = hostname(info.fixed?.name) ?? (source == 'static' ? hint : null);
	let origin = 'static';
	if (!host && info.lease?.expires !== 0) {
		host = hostname(info.lease?.hostname);
		origin = 'dhcp';
	}
	if (!host) {
		host = hint;
		origin = source ?? 'hint';
	}
	if (!host && info.known?.name != mac) {
		host = hostname(info.known?.name);
		origin = 'history';
	}
	return {
		name: local ?? host ?? vendor ?? mac,
		name_source: local ? 'custom' : host ? origin : vendor ? 'vendor' : 'mac',
		custom_name: local,
		hostname: host, hostname_source: host ? origin : null, vendor
	};
}
