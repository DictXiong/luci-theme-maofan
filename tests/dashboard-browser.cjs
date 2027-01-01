// SPDX-License-Identifier: Apache-2.0
// This file was generated entirely by AI.
// It has not been reviewed line by line by a human.
'use strict';

// Offline DOM regression. Load the actual LuCI modules with synthetic RPC data.
// No device, credentials, package installation or external server is required.
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

const root = path.join(__dirname, '../packages/luci-app-maofan/htdocs/luci-static/resources/maofan');
const media = path.join(__dirname, '../packages/luci-theme-maofan/htdocs/luci-static/maofan');
const read = name => readFileSync(path.join(root, name), 'utf8');
const bands = ['2.4 GHz', '5 GHz', '6 GHz'];
const links = bands.map((band, id) => ({
	band, id, channel: [6, 44, 101][id], width: [20, 160, 320][id], clients: 1
}));
const network = { device: 'ap0', ssid: 'Lab & <test> · 网络', encryption: 'WPA3', clients: 2, links };

function station(name, index, selected) {
	const bands = selected.map(id => links[id].band);
	const band = bands.join(' + ');
	return {
		name, mac: '02:00:00:00:00:0' + index, ip: '192.0.2.' + index, online: true, access: 'Wi-Fi · ' + band,
		wireless: { device: network.device, ssid: network.ssid, band, bands,
			links: selected.map(id => links[id]), signal: -51, wifi_gen: 'Wi-Fi 7',
			tx_rate: index === 1 ? 288.2 : 5764.8, rx_rate: index === 1 ? null : 4323.5 }
	};
}

async function checkNativeControls(page) {
	// Mirrors the relevant LuCI markup. form.js pins action cells to a measured
	// desktop width that can outlive a resize, even when the buttons wrap.
	const diagnostics = ['IPv4 Ping', 'IPv4 Traceroute', 'Nslookup', 'Arp-scan'];
	const controls = diagnostics.map(text => `<td class="td"><input type="text" value="example.net">
		<span class="diag-action"><button class="cbi-button">${text}</button></span></td>`).join('');
	const actions = {
		'network-interface': ['Edit', 'Delete'],
		'network-device': ['Edit', 'Delete'],
		'firewall-zone': ['Edit', 'Delete'],
		'wireless-wifi-device': ['Restart', 'Scan', 'Add', 'Device Configuration'],
		'wireless-wifi-iface': ['Edit', 'Delete']
	};
	const sections = Object.entries(actions).map(([name, buttons]) => `
		<div class="cbi-section cbi-tblsection" id="cbi-${name}">
			<table class="table cbi-section-table"><tr class="tr cbi-section-table-row">
				<td class="td cbi-value-field" data-title="Device">br-lan</td>
				<td class="td cbi-section-actions" style="width: 700px; min-width: 700px"><div>
					${['firewall-zone', 'wireless-wifi-iface'].includes(name) ? '<span class="drag-handle">↕</span>' : ''}
					${buttons.map(label => `<button class="cbi-button">${label}</button>`).join('')}
				</div></td>
			</tr></table>
		</div>`).join('');
	const summary = `<div data-mlo-summary-box><h3>MLO</h3><div>
		<div style="background:#fff"><div style="color:#777">Radios</div>3</div>
	</div></div>`;
	await page.goto('http://dashboard.invalid/native');
	await page.locator('#view').evaluate((view, html) => { view.innerHTML = html; },
		`<table class="table"><tr class="tr">${controls}</tr></table>${sections}${summary}`);
	assert.equal(await page.locator('#view button').count(), 16);
	// Simulate a suspended tab where the old MediaQueryList stays stale
	// and the browser never delivers a change event.
	await page.evaluate(() => {
		window._ = text => text;
		window.systemDark = false;
		window.matchMedia = () => ({ matches: window.systemDark, addEventListener() {} });
		document.body.insertAdjacentHTML('beforeend', '<div id="mf-theme-toggle"><button data-mode="light"></button></div>');
	});
	await page.addScriptTag({ content: readFileSync(path.join(media, 'theme.js'), 'utf8') });
	const html = page.locator('html');
	assert.equal(await html.getAttribute('data-darkmode'), 'false');
	await page.evaluate(() => { window.systemDark = true; window.dispatchEvent(new Event('focus')); });
	assert.equal(await html.getAttribute('data-darkmode'), 'true', 'focus refreshes system dark mode');
	await page.locator('#mf-theme-toggle button').evaluate(button => button.click());
	await page.evaluate(() => window.dispatchEvent(new Event('focus')));
	assert.equal(await html.getAttribute('data-darkmode'), 'false', 'focus preserves a manual override');
	await page.evaluate(() => {
		document.getElementById('mf-theme-toggle').remove();
		document.documentElement.dataset.darkmode = 'true';
	});
	const metric = page.locator('[data-mlo-summary-box] > div > div');
	assert.equal(await metric.evaluate(el => {
		const ref = document.createElement('div');
		ref.style.background = 'var(--mf-card-subtle)';
		document.body.append(ref);
		const matches = getComputedStyle(el).backgroundColor === getComputedStyle(ref).backgroundColor;
		ref.remove();
		return matches;
	}), true, 'the MLO card follows the dark theme even with a legacy white background');
	for (const width of [1024, 801, 530, 390, 320]) {
		await page.setViewportSize({ width, height: 860 });
		const clipped = await page.evaluate(() => {
			const failed = [];
			if (document.documentElement.scrollWidth > innerWidth) failed.push('viewport');
			for (const el of document.querySelectorAll('#view button, #view input, #view .cbi-section')) {
				const box = el.getBoundingClientRect();
				if (!box.width || box.left < 0 || box.right > innerWidth || el.scrollWidth > el.clientWidth + 2)
					failed.push(el.id || el.textContent || el.tagName);
			}
			return failed;
		});
		assert.deepEqual(clipped, [], 'native controls at ' + width);
	}
}

async function checkCompactAlignment(row) {
	const offsets = await row.evaluate(tr => {
		const mid = selector => {
			const box = tr.querySelector(selector).getBoundingClientRect();
			return box.top + box.height / 2;
		};
		return {
			band: mid('.mf-access-cell') - mid('.mf-dev-name'),
			signal: mid('.mf-signal') - mid('.mf-dev-meta small'),
			linkDown: mid('.mf-link-td .mf-down') - mid('.mf-live-td .mf-down'),
			linkUp: mid('.mf-link-td .mf-up') - mid('.mf-live-td .mf-up'),
			totalDown: mid('.mf-total-cell .mf-down') - mid('.mf-live-td .mf-down'),
			totalUp: mid('.mf-total-cell .mf-up') - mid('.mf-live-td .mf-up')
		};
	});
	for (const [key, value] of Object.entries(offsets))
		assert.ok(Math.abs(value) <= 1, key + ' misaligned by ' + value + 'px');
}

async function run(browser) {
	const page = await browser.newPage();
	page.setDefaultTimeout(5000);
	const errors = [];
	page.on('pageerror', e => errors.push(e.message));
	await page.route('**/*', route => {
		const url = new URL(route.request().url());
		if (url.href === 'http://dashboard.invalid/')
			return route.fulfill({ contentType: 'text/html', body: '<main id="maincontent"></main>' });
		if (url.href === 'http://dashboard.invalid/native')
			return route.fulfill({ contentType: 'text/html', body: `<!doctype html><link rel="stylesheet" href="/cascade.css">
				<body data-page="admin-network-diagnostics"><div id="maincontent" class="container"><div id="view"></div></div></body>` });
		if (['/cascade.css', '/bootstrap.css'].includes(url.pathname))
			return route.fulfill({ contentType: 'text/css', body: readFileSync(path.join(media, url.pathname)) });
		if (url.pathname === '/resources/maofan/dashboard.css')
			return route.fulfill({ contentType: 'text/css', body: read('dashboard.css') });
		errors.push(url.origin + url.pathname);
		return route.abort();
	});
	await page.goto('http://dashboard.invalid/');
	const data = {
		time: 10000, uptime: 700, board: { model: 'Test AP' }, wan: { role: 'lan', up: true, gateway: '192.0.2.254' },
		ports: [{ name: 'wan', role: 'lan', label: 'WAN', speed: 10000, up: true }],
		usb_ports: [{ name: 'usb1', label: 'USB', media: 'usb', up: true, usb_gen: 'USB 2.0' }],
		radios: [network, ...['ap1', 'ap2'].map(device => ({
			device, ssid: 'Extra ' + device, auxiliary: true, clients: 0, links: [links[2]]
		}))],
		clients: [station('Legacy', 1, [0]), { ...station('Multi', 2, [1, 2]),
			hostname: 'laptop<test>', hostname_source: 'dns', custom_name: 'Multi', name_source: 'custom' }],
		accounting: {
			available: true, source: 'station',
			today: { '02:00:00:00:00:02': { rx: 512 * 2 ** 20, tx: 0 } },
			totals: {
				'02:00:00:00:00:02': { rx: 2 ** 30, tx: 32 * 2 ** 20 },
				'02:00:00:00:00:03': { rx: 0, tx: 77 * 1024 }
			}
		},
		offline_clients: [{ name: 'Past', mac: '02:00:00:00:00:03', last_seen: 9000, online: false }]
	};
	await page.evaluate(({ scripts, data }) => {
		String.prototype.format = function(...args) {
			return this.replace(/%[sd]/g, () => args.shift());
		};
		const modules = { baseclass: { extend: value => value }, _: msg => msg };
		for (const [key, src] of scripts)
			modules[key] = Function(...Object.keys(modules), src)(...Object.values(modules));
		window.data = data;
		window.reads = 0;
		window.unmount = modules.dashboard.mount(document.querySelector('main'), {
			urls: { mesh: '/admin/network/wrtmesh' },
			mountMesh: async node => { node.textContent = 'Test peer'; return true; },
			deviceSave: async (mac, name) => {
				const client = window.data.clients.find(c => c.mac === mac);
				client.custom_name = name;
				client.name = name || client.hostname;
				client.name_source = name ? 'custom' : client.hostname_source;
				return { ok: true };
			},
			snapshot: async () => {
				window.reads++;
				const w = window.data.clients[1].wireless;
				if (w) {
					w.sample_ms = 3000 * window.reads;
					w.tx_bytes = 2 ** 32 + 30000000 * window.reads;
					w.rx_bytes = 2 ** 32 + 7500000 * window.reads;
				}
				return structuredClone(window.data);
			}
		});
	}, { scripts: ['core', 'overlays', 'dashboard'].map(k => [k, read(k + '.js')]), data });
	const rows = page.locator('.mf-wifi-row:visible');
	await page.waitForSelector('.mf-wifi-row:visible, .mf-notice.warn:visible');
	assert.equal(await rows.count(), 1, await page.locator('main').innerText());
	assert.equal(await rows.first().locator('.mf-wifi-ssid').innerText(), network.ssid);
	assert.match(await page.locator('.mf-eth-strip .mf-port-item').innerText(), /WAN · LAN\s+10G/);
	const multi = page.locator('.mf-table tbody tr').filter({ hasText: 'Multi' });
	const live = multi.locator('.mf-live-td .mf-rate-num');
	const traffic = multi.locator('.mf-total-cell .mf-rate-num');
	assert.deepEqual(await traffic.allInnerTexts(), ['512.0 MB', '0 KB']);
	assert.deepEqual(await page.locator('.mf-table tbody tr').filter({ hasText: 'Legacy' })
		.locator('.mf-total-cell .mf-rate-num').allInnerTexts(), ['—', '—']);
	const ssid = multi.locator('.mf-access-ssid');
	assert.equal(await multi.locator('.mf-access-cell').innerText(), 'MLO');
	assert.equal(await ssid.textContent(), network.ssid);
	assert.equal(await ssid.locator('test').count(), 0);
	assert.ok((await multi.locator('.mf-access-td').getAttribute('title')).includes(network.ssid));
	assert.deepEqual(await live.allInnerTexts(), ['—', '—']);
	await page.waitForFunction(() => window.reads >= 2);
	assert.deepEqual(await live.allInnerTexts(), ['80.0 Mbps', '20.0 Mbps']);
	assert.match(await multi.locator('.mf-live-td').getAttribute('title'), /local transfers.*Retransmissions/);
	assert.match(await page.locator('main').innerText(), /Wi-Fi rates and totals can use station counters/);
	assert.equal(await multi.locator('.mf-signal').innerText(), '-51 dBm');
	assert.deepEqual(await multi.locator('.mf-link-td .mf-rate-num').allInnerTexts(), ['5764.8 Mbps', '4323.5 Mbps']);
	assert.deepEqual(await page.locator('.mf-table tbody tr').filter({ hasText: 'Legacy' })
		.locator('.mf-link-td .mf-rate-num').allInnerTexts(), ['288.2 Mbps', '—']);
	assert.equal(await page.locator('.mf-mesh a').getAttribute('href'), '/admin/network/wrtmesh');
	for (const width of [2030, 1376, 1310, 1200, 1024, 768, 560, 390, 320]) {
		await page.setViewportSize({ width, height: 860 });
		await page.evaluate(() => document.documentElement.dataset.darkmode = innerWidth < 500 ? 'true' : 'false');
		const wifi = await page.locator('.mf-wifi-card').boundingBox();
		const mesh = await page.locator('.mf-mesh').boundingBox();
		assert.deepEqual([mesh.x, mesh.width], [wifi.x, wifi.width], 'Mesh aligns with Wi-Fi at ' + width);
		if (width <= 520) {
			const ports = await page.locator('.mf-hwports-row .mf-port-item').evaluateAll(
				nodes => nodes.map(n => n.getBoundingClientRect().y));
			assert.equal(ports.length, 2);
			assert.ok(Math.abs(ports[0] - ports[1]) < 2, 'USB follows Ethernet in mobile grid at ' + width);
		}
		const panel = await page.locator('.mf-table-wrap').boundingBox();
		const band = await multi.locator('.mf-access-cell').boundingBox();
		const name = await ssid.boundingBox();
		assert.ok(name.width > 0, 'SSID hidden at ' + width);
		if (panel.width <= 510) {
			await checkCompactAlignment(multi);
			assert.ok(name.x >= band.x + band.width && Math.abs(name.y - band.y) < 3, 'SSID inline at ' + width);
			const device = await multi.locator('.mf-dev-cell').boundingBox();
			assert.ok(device.x + device.width <= band.x, 'device overlaps band at ' + width);
		} else {
			assert.ok(name.y >= band.y + band.height - 1, 'SSID below band at ' + width);
		}
		const clipped = await page.locator('.mf-table-wrap,.mf-table td,.mf-rate-cell,.mf-signal,.mf-wifi-link,.mf-wifi-row,.mf-port-item').evaluateAll(
			nodes => nodes.filter(n => n.clientWidth && n.scrollWidth > n.clientWidth + 2).map(n => n.className));
		assert.deepEqual(clipped, [], 'clipped at ' + width);
	}
	const period = page.locator('.mf-dev-head-right .mf-seg-btn');
	await period.last().click();
	assert.deepEqual(await traffic.allInnerTexts(), ['1.0 GB', '32.0 MB']);
	await checkCompactAlignment(multi);
	const clear = page.locator('.mf-wf-filter-clear'), names = page.locator('.mf-dev-name:visible');
	await page.locator('.mf-client-tabs button').last().click();
	assert.deepEqual(await names.allInnerTexts(), ['Past']);
	assert.equal(await page.locator('.mf-access-ssid:visible').count(), 0);
	assert.equal(await page.locator('.mf-signal-td:visible,.mf-link-td:visible,.mf-live-td:visible').count(), 0);
	assert.equal(await page.locator('.mf-lastseen-cell:visible').count(), 1);
	assert.deepEqual(await page.locator('.mf-total-cell:visible .mf-rate-num').allInnerTexts(), ['0 KB', '77 KB']);
	await period.first().click();
	await page.locator('.mf-client-tabs button').first().click();
	for (const [i, name] of ['Legacy', 'Multi', 'Multi'].entries()) {
		await rows.first().locator('.mf-wifi-link button').nth(i).click();
		assert.deepEqual(await names.allInnerTexts(), [name]);
		assert.ok((await page.locator('.mf-wf-label').innerText()).includes(bands[i]));
		await clear.click();
	}
	await rows.first().locator('.mf-wifi-head button').click();
	assert.deepEqual((await names.allInnerTexts()).sort(), ['Legacy', 'Multi']);
	await clear.click();
	await page.locator('.mf-wifi-extra summary').press('Enter');
	assert.equal(await rows.count(), 3);
	const gatewayLatency = page.locator('.mf-gw-lat-pill:visible');
	assert.equal(await gatewayLatency.count(), 0);
	for (const [miss, latency, text] of [[0, null, 'Testing'], [3, null, 'No reply'], [0, 5, '5 ms']]) {
		await page.evaluate(([miss, latency]) => Object.assign(window.data.wan, {
			gateway_latency_miss: miss, gateway_latency_ms: latency
		}), [miss, latency]);
		await page.waitForFunction(text => {
			const badge = document.querySelector('.mf-gw-lat-pill');
			return badge?.textContent === text && getComputedStyle(badge.parentNode).display !== 'none';
		}, text);
		assert.equal(await gatewayLatency.innerText(), text);
	}
	const reads = await page.evaluate(() => window.reads);
	await page.evaluate(() => {
		window.data.clients[0].wireless.ssid = '';
		window.data.clients[1].wireless = null;
		window.data.clients[1].access = 'Wired';
		window.data.accounting.source = 'wired';
	});
	await page.waitForFunction(n => window.reads > n, reads);
	assert.equal(await multi.locator('.mf-signal-td').innerText(), '—');
	assert.deepEqual(await live.allInnerTexts(), ['—', '—']);
	assert.deepEqual(await multi.locator('.mf-link-td .mf-rate-num:visible').allInnerTexts(), ['—']);
	assert.equal(await rows.count(), 3);
	assert.equal(await page.locator('.mf-wifi-extra summary:focus').count(), 1);
	assert.equal(await multi.locator('.mf-access-cell').innerText(), 'Wired');
	assert.doesNotMatch(await page.locator('main').innerText(), /Wired rates and totals need/);
	assert.deepEqual(await page.locator('.mf-table tbody tr').filter({ hasText: 'Legacy' })
		.locator('.mf-total-cell .mf-rate-num').allInnerTexts(), ['—', '—']);
	assert.equal(await page.locator('.mf-access-ssid:visible').count(), 0);
	assert.equal(await ssid.textContent(), '');
	await checkCompactAlignment(page.locator('.mf-table tbody tr').filter({ hasText: 'Legacy' }));
	assert.equal(await multi.locator('.mf-access-td').getAttribute('title'), 'Wired');
	await page.evaluate(() => { window.data.clients[1].access = 'Other LAN'; });
	await page.waitForFunction(() => Array.from(document.querySelectorAll('.mf-access-cell'))
		.some(el => el.textContent === 'Other LAN'));
	assert.equal(await multi.locator('.mf-access-cell').innerText(), 'Other LAN');
	await multi.locator('.mf-dev-name').click();
	await page.waitForSelector('.mf-dr-name:visible', { timeout: 3000 });
	await page.waitForFunction(() => getComputedStyle(document.documentElement).overflowY === 'hidden', null, { timeout: 3000 });
	assert.equal(await page.locator('.mf-dr-name:visible').innerText(), 'Multi');
	assert.match(await page.locator('.mf-dr-sub-row:visible').innerText(), /Other LAN/);
	assert.equal(await page.locator('.mf-dr-qval:visible').first().innerText(), 'Other LAN');
	const detail = await page.locator('.mf-dr-kv:visible').allInnerTexts();
	assert.ok(detail.some(text => text.includes('Local name')), detail);
	assert.ok(detail.some(text => text.includes('laptop<test> (DNS PTR)')), detail);
	assert.equal(await page.locator('.mf-dr-kv test').count(), 0);
	await page.locator('.mf-dr-edit-btn:visible').click();
	const input = page.locator('.mf-dr-edit-panel input:visible').first();
	assert.equal(await input.inputValue(), 'Multi');
	assert.match(await input.getAttribute('placeholder'), /laptop<test>/);
	const save = page.locator('.mf-dr-edit-actions .mf-primary:visible');
	for (const name of ['My laptop', '']) {
		await input.fill(name);
		await save.click();
		await page.waitForFunction(expected => document.querySelector('.mf-dr-name').textContent === expected,
			name || 'laptop<test>');
		assert.equal(await page.locator('.mf-dr-name test').count(), 0);
		await page.locator('.mf-dr-edit-btn:visible').click();
		assert.equal(await input.inputValue(), name);
	}
	assert.match(await page.locator('.mf-dr-kv:visible').filter({ hasText: 'Name source' }).innerText(), /DNS PTR/);
	await page.evaluate(() => window.unmount());
	await page.waitForFunction(() => getComputedStyle(document.documentElement).overflowY !== 'hidden', null, { timeout: 3000 });
	await checkNativeControls(page);
	assert.deepEqual(errors, []);
}

(async () => {
	const browser = await chromium.launch({ executablePath: process.env.BROWSER_EXECUTABLE || undefined });
	try {
		await run(browser);
		console.log('PASS dashboard layout, MLO filters, keyboard access, refresh and native LuCI controls');
	} finally {
		await browser.close();
	}
})().catch(e => { console.error(e); process.exitCode = 1; });
