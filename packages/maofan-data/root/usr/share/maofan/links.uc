// SPDX-License-Identifier: Apache-2.0
// This file was generated entirely by AI.
// It has not been reviewed line by line by a human.
'use strict';

// A single iwinfo record describes one netdev, not every BSS link or station.
function band(freq) {
	if (type(freq) != 'int')
		return null;
	if (freq >= 2412 && freq <= 2484) return '2.4 GHz';
	if (freq >= 4910 && freq <= 5895) return '5 GHz';
	if (freq >= 5935 && freq <= 7115) return '6 GHz';
	if (freq >= 58320 && freq <= 70200) return '60 GHz';
	return null;
}

function channel(freq) {
	if (freq == 2484) return 14;
	if (freq == 5935) return 2;
	let base = freq >= 2412 && freq <= 2472 ? 2407 :
		freq >= 4910 && freq <= 4980 ? 4000 :
		freq >= 5005 && freq <= 5895 ? 5000 :
		freq >= 5955 && freq <= 7115 ? 5950 : null;
	return base != null && (freq - base) % 5 == 0 ? int((freq - base) / 5) : null;
}

function mac(s) {
	return type(s) == 'string' && match(s, /^([0-9a-fA-F]{2}:){5}[0-9a-fA-F]{2}$/) ? lc(s) : null;
}

function link_id(id) {
	return type(id) == 'int' && id >= 0 && id < 16;
}

// Read all operational widths in one pass. The configured width may differ
// from the running width, and NOHT on an AP MLD is not a per-link mode.
function channel_widths(output) {
	let widths = {}, dev;
	for (let line in split(output ?? '', '\n')) {
		let row = match(line, /^\s*Interface\s+(\S+)\s*$/);
		if (row) {
			dev = row[1];
			widths[dev] = {};
			continue;
		}
		let ch = match(line, /^\s*channel \d+ \((\d+) MHz\), width: (\d+) MHz/);
		if (dev && ch && index([5, 10, 20, 40, 80, 160, 320], +ch[2]) >= 0)
			widths[dev][ch[1]] = +ch[2];
	}
	return widths;
}

function ap_links(status, info, widths) {
	let links = [], seen = {};
	for (let item in (type(status?.links) == 'array' ? status.links : [])) {
		let id = item?.link_id, freq = item?.freq;
		if (!link_id(id) || seen[id] || !band(freq))
			continue;
		seen[id] = true;
		push(links, { id, frequency: freq, channel: channel(freq), band: band(freq),
			width: widths?.[freq], bssid: mac(item.bssid) });
	}
	if (!length(links) && !length(status?.links ?? [])) {
		// iw can still describe a multi-band AP when hostapd is unavailable.
		// Do not attribute a station to iwinfo's arbitrary first/last link.
		let freqs = filter(keys(widths ?? {}), f => !!band(+f));
		if (length(freqs) > 1) {
			for (let f in freqs)
				push(links, { id: null, frequency: +f, channel: channel(+f), band: band(+f), width: widths[f] });
		} else {
			let freq = status?.freq ?? info?.frequency;
			if (band(freq))
				push(links, { id: null, frequency: freq, channel: channel(freq) ?? info?.channel,
					band: band(freq), width: widths?.[freq], bssid: mac(status?.bssid ?? info?.bssid) });
		}
	}
	sort(links, (a, b) => a.frequency - b.frequency || a.id - b.id);
	return links;
}

function band_names(links) {
	let names = [];
	for (let link in links)
		if (link.band && index(names, link.band) < 0)
			push(names, link.band);
	return names;
}

// Full hostapd returns accepted links for an MLD. Match the AP's link ID
// and BSSID together so a stale station cannot inherit a different BSS.
function station_links(links, client) {
	let selected = [];
	for (let record in (type(client?.links) == 'array' ? client.links : [])) {
		for (let ap in links) {
			if (link_id(ap.id) && ap.id === record?.link_id && ap.bssid &&
			    ap.bssid == mac(record.bssid) && index(selected, ap) < 0)
				push(selected, ap);
		}
	}
	sort(selected, (a, b) => a.frequency - b.frequency);
	return selected;
}

// list_sta is per BSS. A station seen on multiple BSSs without an accepted
// MLD record may be moving between them. Do not infer MLO from that.
function assign_stations(links, assoc, clients, read_link) {
	let pending = {}, mapped = {}, result = [];
	for (let key, client in (clients ?? {})) {
		if (!mac(key) || !client?.authorized)
			continue;
		let accepted = station_links(links, client);
		if (length(accepted)) {
			mapped[lc(key)] = { mac: lc(key), links: accepted };
			for (let item in client.links)
				if (mac(item.address) && length(station_links(accepted, { links: [item] })))
					mapped[mac(item.address)] = mapped[lc(key)];
		}
	}
	let seen = {};
	for (let st in assoc) {
		let addr = mac(st?.mac);
		if (!addr || (st.authorized != null && !st.authorized))
			continue;
		let mld = mapped[addr];
		// Some iwinfo builds expose only an MLD address alongside each link.
		// Prefer the authorized hostapd mapping and never infer extra bands.
		let hint = mac(st.mld_mac), hinted = hint && clients?.[hint];
		if (mld)
			addr = mld.mac;
		else if (hint && hint != '00:00:00:00:00:00' && match(hint, /^[0-9a-f][02468ace]:/) &&
		         !clients?.[addr] && (!hinted || (hinted.authorized && !length(hinted.links ?? []))))
			addr = hint;
		if (seen[addr])
			continue;
		seen[addr] = true;
		let station = { ...st, mac: addr, links: [] };
		push(result, station);
		if (mld)
			station.links = mld.links;
		else if (length(links) == 1)
			station.links = links;
		else if (length(links))
			pending[addr] = station;
	}
	if (length(pending) && read_link) {
		let found = {};
		for (let link in links) {
			if (!link_id(link.id))
				continue;
			for (let line in split(read_link(link.id) ?? '', '\n')) {
				let addr = mac(trim(line));
				if (addr && pending[addr])
					found[addr] = (addr in found && found[addr] !== link) ? null : link;
			}
		}
		for (let addr, st in pending)
			if (found[addr])
				st.links = [found[addr]];
	}
	for (let st in result)
		st.bands = band_names(st.links);
	return result;
}

// Use the same values to validate edits, backups and dashboard overrides.
function format_custom_access(val) {
	if (val == 'wired') return 'Wired';
	if (val == 'wifi') return 'Wi-Fi';
	if (val == '2.4g') return 'Wi-Fi · 2.4 GHz';
	if (val == '5g') return 'Wi-Fi · 5 GHz';
	if (val == '6g') return 'Wi-Fi · 6 GHz';
	return null;
}

function station_access(st) {
	let names = st?.bands ?? [];
	return length(names) ? 'Wi-Fi · ' + join(' + ', names) : 'Wi-Fi';
}

export { band, channel, channel_widths, ap_links, band_names, station_links, assign_stations, station_access, format_custom_access };
