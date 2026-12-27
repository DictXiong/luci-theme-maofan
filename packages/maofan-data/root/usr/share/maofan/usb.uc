// SPDX-License-Identifier: Apache-2.0
'use strict';

// USB 2 and USB 3 root hubs can describe the same receptacle on xHCI.
// Port numbers alone are ambiguous across distinct controllers.
export function usb_ports_for(hubs, attached) {
	let by_bus = {}, by_controller = {}, groups = [];
	let has_ehci = false;
	for (let hub in hubs) {
		let desc = lc(hub.link + ' ' + hub.description);
		if (match(desc, /vhci_hcd|dummy_hcd|virtual host controller/))
			continue;
		let key = replace(hub.link, /\/usb[0-9]+$/, '');
		if (!by_controller[key]) {
			by_controller[key] = { usb2: 0, usb3: 0, devices: {}, highest: 0, companion: true };
			push(groups, by_controller[key]);
		}
		let group = by_controller[key];
		by_bus[hub.bus] = group;
		if (match(desc, /ehci/))
			has_ehci = true;
		if (hub.speed > 12 || !match(desc, /[ou]hci/))
			group.companion = false;
		let gen = hub.speed >= 5000 ? 'usb3' : 'usb2';
		let count = hub.maxchild > 0 ? hub.maxchild : 1;
		if (count > group[gen])
			group[gen] = count;
	}
	for (let dev in attached) {
		let group = by_bus[dev.bus];
		if (group && !group.devices[dev.port]) {
			group.devices[dev.port] = dev;
			if (dev.port > group.highest)
				group.highest = dev.port;
		}
	}

	let slots = [];
	for (let group in groups) {
		if (has_ehci && group.companion && !group.highest)
			continue;
		let count = group.usb3 || group.usb2;
		if (group.highest > count)
			count = group.highest;
		for (let i = 1; i <= count; i++)
			push(slots, { usb3: i <= group.usb3, device: group.devices[i] });
	}
	// When the display is full, show connected devices before empty slots.
	if (length(slots) > 4) {
		let rank = s => s.device ? 0 : (s.usb3 ? 1 : 2);
		sort(slots, (a, b) => rank(a) - rank(b));
		slots = slice(slots, 0, 4);
	}
	let result = [];
	for (let slot in slots) {
		let dev = slot.device;
		let id = length(result) + 1;
		let gen = slot.usb3 ? 'USB 3.0' : 'USB 2.0';
		push(result, {
			name: 'usb' + id,
			label: length(slots) == 1 ? gen : 'USB ' + id,
			role: 'usb',
			media: 'usb',
			up: dev != null,
			speed: dev?.speed,
			usb_gen: dev ? (dev.speed >= 5000 ? 'USB 3.0' : 'USB 2.0') : gen,
			product: dev?.product
		});
	}
	return result;
}
