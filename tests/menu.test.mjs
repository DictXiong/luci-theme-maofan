// SPDX-License-Identifier: Apache-2.0
// This file was generated entirely by AI.
// It has not been reviewed line by line by a human.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const source = new URL('../packages/luci-app-maofan/htdocs/luci-static/resources/view/maofan/overview.js', import.meta.url);
const create = Function('view', 'rpc', 'ui', 'L', 'E', 'dashboard', readFileSync(source, 'utf8'));

function dashboard(tree) {
	let api;
	const ui = { menu: {
		getChildren(node) {
			// Like LuCI, keep unsatisfied nodes in the raw tree but out of the UI.
			return Object.entries(node.children || {})
				.filter(([, child]) => child.satisfied && child.title)
				.map(([name, child]) => ({ ...child, name }));
		}
	} };
	const view = create({ extend: x => x }, { declare: () => () => {} }, ui,
		{ url: path => '/mount/' + path }, () => ({}), { mount: (_, options) => { api = options; } });
	view.render(tree);
	return api;
}
const item = (children = {}, satisfied = true) => ({ satisfied, title: 'Item', children });

test('AP and gateway respect the visible menu and custom LuCI URL prefix', () => {
	const wisp = item({}, false);
	const network = item({ wisp, wrtmesh: item(), dhcp: item(), wireless: item(), firewall: item({}, false) });
	const reboot = item();
	const tree = item({ admin: item({ network, system: item({ reboot, opkg: item() }) }) });
	let api = dashboard(tree);
	assert.equal(api.urls.wisp, null);
	assert.equal(api.urls.wireless, '/mount/admin/network/wireless');
	assert.equal(api.urls.mesh, '/mount/admin/network/wrtmesh');
	assert.equal(api.dhcpUrl, '/mount/admin/network/dhcp');
	assert.equal(api.urls.software, '/mount/admin/system/opkg');
	assert.equal(api.urls.firewall, null);
	assert.equal(api.urls.syslog, null);
	assert.equal(api.canReboot, true);

	wisp.satisfied = true;
	assert.equal(dashboard(tree).urls.wisp, '/mount/admin/network/wisp');
	network.satisfied = false;
	reboot.readonly = true;
	api = dashboard(tree);
	assert.equal(api.urls.wisp, null);
	assert.equal(api.dhcpUrl, null);
	assert.equal(api.urls.mesh, null);
	assert.equal(api.canReboot, false);
});

test('missing menu does not recreate links or fail the dashboard', () => {
	const api = dashboard(null);
	assert.equal(api.canReboot, false);
	assert.equal(api.dhcpUrl, null);
	assert.ok(Object.values(api.urls).every(url => url === null));
});
