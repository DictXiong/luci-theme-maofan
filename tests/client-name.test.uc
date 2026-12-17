// SPDX-License-Identifier: Apache-2.0
'use strict';

import { client_name, host_hints, local_devices } from '../packages/maofan-data/root/usr/share/maofan/client-name.uc';

const mac = '02:00:00:00:00:ab';
const hint = { name: 'device', name_source: 'dns', vendor: 'Vendor' };
const lease = { hostname: 'assigned', expires: false };
const fixed = { name: 'fixed' };
const custom = local_devices({ foreach: (pkg, kind, emit) => {
	if (pkg != 'maofan' || kind != 'device') die('unexpected config');
	emit({ mac: uc(mac), name: '  本机名 ', icon: 'laptop', access: '5G' });
} })[mac];
const hints = host_hints(() => ({ [uc(mac)]: hint }));
if (custom.icon != 'laptop' || custom.access != '5g' || hints[mac].name != 'device')
	die('MAC normalization or local device settings');

function check(info, name, source, original, origin) {
	let row = client_name(mac, info);
	if (row.name !== name || row.name_source !== source ||
	    row.hostname !== original || row.hostname_source !== origin)
		die(sprintf('unexpected client name: %J', row));
}

check({ custom, hint, lease, fixed }, '本机名', 'custom', 'fixed', 'static');
check({ hint, lease, fixed }, 'fixed', 'static', 'fixed', 'static');
check({ hint: { name: 'fixed', name_source: 'static' }, lease }, 'fixed', 'static', 'fixed', 'static');
check({ hint, lease }, 'assigned', 'dhcp', 'assigned', 'dhcp');
check({ custom, hint }, '本机名', 'custom', 'device', 'dns');
check({ custom: { name: ' ' }, hint }, 'device', 'dns', 'device', 'dns');
check({ hint, lease: { ...lease, expires: 0 } }, 'device', 'dns', 'device', 'dns');
for (let hostname in ['', '*', "bad\nname"])
	check({ hint, lease: { ...lease, hostname } }, 'device', 'dns', 'device', 'dns');
check({ hint: { name: 'legacy' } }, 'legacy', 'hint', 'legacy', 'hint');
check({ hint: { name: 'tablet', name_source: 'mdns' } }, 'tablet', 'mdns', 'tablet', 'mdns');
check({ known: { name: 'old' }, hint: { vendor: 'Vendor' } }, 'old', 'history', 'old', 'history');
check({ hint: { vendor: 'Vendor' } }, 'Vendor', 'vendor', null, null);
check({ custom }, '本机名', 'custom', null, null);
check({}, mac, 'mac', null, null);
print('MaoFan client names and sources passed\n');
