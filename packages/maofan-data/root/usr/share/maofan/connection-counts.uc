import * as fs from 'fs';

const CONNECTION_COUNTS_TTL = 9;

// Include the current address bindings so a reassigned IP invalidates the sample.
export function count_connections(owners, now, conntrack_path, cache_path) {
	let bindings = map(sort(keys(owners)), ip => [ip, owners[ip]]);
	let binding_key = sprintf('%J', bindings);
	let count_sample = null;
	try {
		let age = now - (fs.stat(cache_path)?.mtime ?? 0);
		if (age >= 0 && age < CONNECTION_COUNTS_TTL) {
			let stored = json(fs.readfile(cache_path) ?? '');
			if (stored?.bindings == binding_key && type(stored.counts) == 'object' &&
			    type(stored.hw_flows) == 'bool')
				count_sample = stored;
		}
	} catch (e) {}

	let connection_counts = count_sample?.counts ?? {};
	let has_hw_offload_flows = count_sample?.hw_flows ?? false;
	let ct_file = count_sample ? null : fs.open(conntrack_path, 'r');
	if (ct_file) {
		let line;
		while ((line = ct_file.read('line')) != null && length(line)) {
			if (!has_hw_offload_flows && index(line, '[HW_OFFLOAD]') >= 0)
				has_hw_offload_flows = true;
			let m = match(line, /\bsrc=([0-9a-fA-F:.]+)\s+dst=([0-9a-fA-F:.]+)/);
			if (!m)
				continue;
			let src = owners[m[1]], dst = owners[m[2]];
			if (src)
				connection_counts[src] = (connection_counts[src] ?? 0) + 1;
			if (dst && dst != src)
				connection_counts[dst] = (connection_counts[dst] ?? 0) + 1;
		}
		ct_file.close();
		let tmp_dir = fs.mkdtemp(cache_path + '.XXXXXX');
		if (tmp_dir) {
			let tmp_path = tmp_dir + '/sample';
			try {
				let sample = { bindings: binding_key, counts: connection_counts,
					hw_flows: has_hw_offload_flows };
				let data = sprintf('%J', sample);
				if (fs.writefile(tmp_path, data) == length(data) && fs.chmod(tmp_path, 0600))
					fs.rename(tmp_path, cache_path);
			} catch (e) {}
			try { fs.unlink(tmp_path); } catch (e) {}
			try { fs.rmdir(tmp_dir); } catch (e) {}
		}
	}
	return {
		counts: connection_counts,
		hw_flows: count_sample || ct_file ? has_hw_offload_flows : null
	};
}
