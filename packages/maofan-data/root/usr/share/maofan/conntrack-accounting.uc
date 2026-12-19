'use strict';

const MISSING_FLOW_TTL = 120;
const MAX_MISSING_FLOWS = 4096;

// New flows and reset counters (e.g. nlbwmon) can contribute their current
// bytes after warmup. Keep the existing 2 GiB sanity limit for those cases.
function counter_delta(value, prior, count_new) {
	if (prior != null && value >= prior)
		return value - prior;
	return count_new && value > 0 && value <= 2147483648 ? value : 0;
}

export function sample_conntrack_flow(baselines, key, rx, tx, mono, count_new) {
	let prior = baselines[key];
	baselines[key] = [rx, tx, mono];

	return [
		counter_delta(rx, prior?.[0], count_new),
		counter_delta(tx, prior?.[1], count_new)
	];
};

// Flow baselines always follow the original and reply directions, even
// when a second LAN endpoint is discovered after the flow started.
export function attribute_flow(deltas, src, dst, bytes) {
	if (src) {
		let pair = deltas[src] ??= [0, 0];
		pair[0] += bytes[1];
		pair[1] += bytes[0];
	}
	if (dst && dst != src) {
		let pair = deltas[dst] ??= [0, 0];
		pair[0] += bytes[0];
		pair[1] += bytes[1];
	}
};

export function prune_conntrack_flows(baselines, mono) {
	let missing_count = 0;
	for (let key, baseline in baselines) {
		if (baseline[2] == mono)
			continue;
		if (mono - baseline[2] >= MISSING_FLOW_TTL || missing_count >= MAX_MISSING_FLOWS)
			delete baselines[key];
		else
			missing_count++;
	}
};
