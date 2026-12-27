// SPDX-License-Identifier: Apache-2.0
'use strict';

import { usb_ports_for } from '../packages/maofan-data/root/usr/share/maofan/usb.uc';

function check(ok, msg) {
	if (!ok) {
		warn('FAIL: ' + msg + '\n');
		exit(1);
	}
}

let hubs = [
	{ bus: 1, speed: 480, maxchild: 2, link: '../xhci-a/usb1', description: '' },
	{ bus: 2, speed: 5000, maxchild: 1, link: '../xhci-a/usb2', description: '' },
	{ bus: 3, speed: 5000, maxchild: 1, link: '../xhci-b/usb3', description: '' },
	{ bus: 4, speed: 5000, maxchild: 8, link: '../vhci_hcd.0/usb4', description: '' }
];
let devs = [
	{ bus: 1, port: 1, product: 'keyboard', speed: 12 },
	{ bus: 3, port: 1, product: 'disk', speed: 5000 },
	{ bus: 4, port: 1, product: 'virtual', speed: 5000 }
];
let ports = usb_ports_for(hubs, devs);
check(length(ports) == 2 && ports[0].product == 'keyboard' && ports[1].product == 'disk', 'controller-specific xHCI companions and virtual buses');
check(ports[0].usb_gen == 'USB 2.0' && ports[1].usb_gen == 'USB 3.0', 'negotiated speed per port');
push(devs, { bus: 1, port: 2, product: 'mouse', speed: 12 });
check(usb_ports_for(hubs, devs)[1].product == 'mouse', 'occupied higher-numbered USB2 port retained');
push(hubs, { bus: 5, speed: 480, maxchild: 5, link: '../ehci/usb5', description: '' });
push(devs, { bus: 5, port: 5, product: 'printer', speed: 12 });
ports = usb_ports_for(hubs, devs);
check(length(ports) == 4 && length(filter(ports, p => p.up)) == 4, 'occupied ports take priority over empty slots');
print('USB_TESTS_PASSED\n');
