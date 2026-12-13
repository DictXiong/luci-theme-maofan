'use strict';
'require view';
'require rpc';
'require poll';
'require ui';
'require maofan.dashboard as dashboard';

var snapshot = rpc.declare({
	object: 'maofan',
	method: 'snapshot',
	params: ['history'],
	expect: {}
});

var connections = rpc.declare({
	object: 'maofan',
	method: 'connections',
	params: ['ip', 'proto', 'state', 'q', 'limit', 'group_by', 'scope', 'weight', 'view'],
	expect: {}
});

var deviceSave = rpc.declare({
	object: 'maofan',
	method: 'device_save',
	params: ['mac', 'name', 'icon', 'access'],
	expect: {}
});

var settingsSave = rpc.declare({
	object: 'maofan',
	method: 'settings_save',
	params: ['wan', 'nav_layout', 'temp_layout', 'brand_title', 'wallpaper_mode'],
	expect: {}
});

var configExport = rpc.declare({
	object: 'maofan',
	method: 'config_export',
	expect: {}
});

var configImport = rpc.declare({
	object: 'maofan',
	method: 'config_import',
	params: ['payload'],
	expect: {}
});

var nat = rpc.declare({
	object: 'maofan',
	method: 'nat_start',
	expect: {}
});

var reboot = rpc.declare({
	object: 'system',
	method: 'reboot',
	expect: {}
});

function hasMenuPath(tree, path) {
	if (!tree || typeof tree !== 'object' || !path)
		return false;
	var parts = String(path).split('/');
	var node = tree;
	for (var i = 0; i < parts.length; i++) {
		if (!node || !node.children || !node.children[parts[i]])
			return false;
		node = node.children[parts[i]];
	}
	return true;
}

function resolveMenuUrl(tree, candidates, fallback) {
	var picked = fallback;
	if (tree && Array.isArray(candidates)) {
		for (var i = 0; i < candidates.length; i++) {
			if (hasMenuPath(tree, candidates[i])) {
				picked = candidates[i];
				break;
			}
		}
	}
	return (typeof L !== 'undefined' && L.url) ? L.url(picked) : ('/cgi-bin/luci/' + picked);
}

// Reuse wrtmesh's own client grouping, access checks and topology renderer.
// A missing optional module must not break the rest of the dashboard.
async function mountMesh(container) {
	var mesh = await L.resolveDefault(L.require('view.status.include.65_wrtmesh'), null);
	if (!mesh)
		return;
	var body = E('div');
	container.appendChild(E('section', { 'class': 'cbi-section mf-mesh' }, [
		E('h3', {}, E('a', { 'href': L.url('admin/network/wrtmesh') }, _('Mesh'))),
		body
	]));
	async function refresh() {
		var result = await L.resolveDefault(mesh.load(), null);
		body.replaceChildren(mesh.render(result));
	}
	await refresh();
	poll.add(refresh, 10);
}

return view.extend({
	load: function() {
		if (ui && ui.menu && typeof ui.menu.load === 'function') {
			return ui.menu.load().catch(function() { return null; });
		}
		return Promise.resolve(null);
	},
	render: function(menuTree) {
		var root = E('div', { 'id': 'maofan-root' });
		dashboard.mount(root, {
			snapshot: function(includeHistory) {
				return snapshot(!!includeHistory);
			},
			connections: function(opts) {
				opts = opts || {};
				return connections(
					opts.ip || '',
					opts.proto || '',
					opts.state || '',
					opts.q || '',
					opts.limit || 200,
					opts.group_by || 'ip',
					opts.scope || 'external',
					opts.weight || 'rate',
					opts.view || ''
				);
			},
			deviceSave: function(mac, name, icon, access) {
				return deviceSave(mac || '', name || '', icon || 'auto', access || 'auto');
			},
			settingsSave: function(opts) {
				opts = opts || {};
				return settingsSave(
					opts.wan != null ? String(opts.wan) : 'auto',
					opts.nav_layout === 'top' ? 'top' : 'side',
					opts.temp_layout === 'stack' ? 'stack' : 'grid',
					opts.brand_title != null ? String(opts.brand_title) : '',
					opts.wallpaper_mode != null ? String(opts.wallpaper_mode) : 'gradient'
				);
			},
			configExport: function() {
				return configExport();
			},
			configImport: function(payload) {
				return configImport(typeof payload === 'string' ? payload : JSON.stringify(payload || {}));
			},
			dhcpUrl: hasMenuPath(menuTree, 'admin/network/dhcp') ? L.url('admin/network/dhcp') : null,
			urls: {
				wisp: hasMenuPath(menuTree, 'admin/network/wisp') ? L.url('admin/network/wisp') : null,
				wireless: resolveMenuUrl(menuTree, ['admin/network/wireless'], 'admin/network/wireless'),
				network: resolveMenuUrl(menuTree, ['admin/network/network'], 'admin/network/network'),
				firewall: resolveMenuUrl(menuTree, ['admin/network/firewall'], 'admin/network/firewall'),
				syslog: resolveMenuUrl(menuTree, ['admin/status/logs/syslog', 'admin/status/logs', 'admin/status/syslog'], 'admin/status/syslog'),
				software: resolveMenuUrl(menuTree, ['admin/system/package-manager', 'admin/system/opkg'], 'admin/system/package-manager')
			},
			nat: nat,
			reboot: function() {
				return new Promise(function(resolve, reject) {
					ui.showModal(_('Reboot', 'maofan'), [
						E('p', {}, _('Network access will be interrupted. Reboot now?', 'maofan')),
						E('div', { 'class': 'right' }, [
							E('button', {
								'class': 'btn',
								'click': function() {
									ui.hideModal();
									resolve(false);
								}
							}, _('Cancel', 'maofan')),
							E('button', {
								'class': 'btn cbi-button-negative',
								'click': function() {
									ui.hideModal();
									reboot().then(function() {
										ui.awaitReconnect();
										resolve(true);
									}, reject);
								}
							}, _('Confirm reboot', 'maofan'))
						])
					]);
				});
			}
		});
		if (!hasMenuPath(menuTree, 'admin/network/wrtmesh'))
			return root;
		var container = E('div', {}, [root]);
		mountMesh(container).catch(function(err) { console.warn('Mesh', err); });
		return container;
	},
	handleSaveApply: null,
	handleSave: null,
	handleReset: null
});
