'use strict';
import * as fs from 'fs';
import { cursor } from 'uci';
import { connect } from 'ubus';
import { discover_wans, stun_endpoint } from './wan.uc';

const STUN_BIN = '/usr/libexec/maofan-stun';

const c = cursor();
const endpoint = stun_endpoint(c);
if (!endpoint)
	die('Invalid STUN endpoint');
const host = endpoint.host;
const port = endpoint.port;
const bus = connect();

function ubus_call(obj, method, args) {
	try {
		return bus.call(obj, method, args ?? {}) ?? {};
	} catch (e) {
		return {};
	}
}

function is_ipv4_literal(s) {
	if (type(s) != 'string' || !match(s, /^\d+\.\d+\.\d+\.\d+$/))
		return false;
	for (let p in split(s, '.')) {
		if (+p > 255)
			return false;
	}
	return true;
}

function probe_single_wan(w) {
	let result = {
		server: host,
		port,
		time: time(),
		wan_ip: w?.ip ?? null,
		device: w?.device ?? null,
		type: 'unknown'
	};

	if (!w?.up || !is_ipv4_literal(w.ip) || !match(w.device ?? '', /^[A-Za-z0-9_.:-]{1,32}$/)) {
		result.error = 'No active IPv4 uplink';
		return result;
	}

	// Values have been validated above and in stun_endpoint(). Only the
	// packaged native helper probes the selected server on the chosen uplink.
	let cmd = sprintf("%s -h '%s' -p %d -b '%s' -i '%s'", STUN_BIN, host, port, w.ip, w.device);
	let proc = fs.popen(cmd + ' 2>/dev/null', 'r');
	let response = proc?.read(8192);
	proc?.close();
	try {
		let data = json(response ?? '');
		if (data.server != host || data.port != port)
			die('Unexpected response');
		result.method = 'maofan-stun';
		for (let key in ['resolved_ip', 'public_ip', 'public_port', 'type', 'note', 'error'])
			if (data[key] != null)
				result[key] = data[key];
	} catch (e) {
		result.error = 'Invalid STUN result';
	}
	result.time = time();
	return result;
}

let wan_info = discover_wans(c, ubus_call);
let wans_result = {};
for (let w in wan_info.wans)
	wans_result[w.name] = probe_single_wan(w);

let primary = wans_result[wan_info.primary?.name] ?? probe_single_wan(null);
let result = { ...primary, version: 2, wans: wans_result };
if (fs.writefile('/tmp/maofan-nat.json.new', sprintf('%J', result)))
	fs.rename('/tmp/maofan-nat.json.new', '/tmp/maofan-nat.json');
print(result, '\n');
