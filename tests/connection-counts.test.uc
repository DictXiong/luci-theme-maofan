import * as fs from 'fs';
import { count_connections } from '../packages/maofan-data/root/usr/share/maofan/connection-counts.uc';

function assert(cond, msg) {
	if (!cond)
		die('ASSERTION FAILED: ' + msg);
}

let dir = fs.mkdtemp('maofan-ct-test');
let ct = dir + '/conntrack';
let cache = dir + '/cache';
let v6 = '2001:0db8:0000:0000:0000:0000:0000:0002';
let own = { [v6]: 'a', '192.0.2.3': 'b' };
let flow = 'tcp src=' + v6 + ' dst=192.0.2.3 [HW_OFFLOAD]\n';
try {
	fs.writefile(ct, flow);
	let first = count_connections(own, time(), ct, cache);
	assert(first.counts.a == 1 && first.counts.b == 1 && first.hw_flows, 'both peers and HW offload');
	let created = fs.stat(cache).mtime;
	fs.writefile(ct, flow + flow);
	assert(count_connections(own, created + 8, ct, cache).counts.a == 1, 'fresh cache reused');
	assert(count_connections(own, created + 9, ct, cache).counts.a == 2, 'expired cache refreshed');
	own[v6] = 'new';
	let reassigned = count_connections(own, time(), ct, cache);
	assert(reassigned.counts.a == null && reassigned.counts.new == 2, 'IPv6 reassignment invalidates cache');
	fs.writefile(cache, '{invalid');
	assert(count_connections(own, time(), ct, cache).counts.new == 2, 'malformed cache ignored');
	assert(count_connections(own, time(), ct, dir + '/absent/cache').counts.new == 2, 'write failure keeps counts');
	assert(count_connections(own, time(), dir + '/absent/ct', dir + '/absent/cache').hw_flows == null, 'missing table');
} catch (e) {
	fs.unlink(ct);
	fs.unlink(cache);
	fs.rmdir(dir);
	die(e);
}
fs.unlink(ct);
fs.unlink(cache);
fs.rmdir(dir);
print('MaoFan connection count cache passed\n');
