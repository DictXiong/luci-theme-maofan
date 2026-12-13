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
			links: selected.map(id => links[id]), signal: -51, wifi_gen: 'Wi-Fi 7' }
	};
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
		if (url.pathname === '/resources/maofan/dashboard.css')
			return route.fulfill({ contentType: 'text/css', body: read('dashboard.css') });
		errors.push(url.origin + url.pathname);
		return route.abort();
	});
	await page.goto('http://dashboard.invalid/');
	const data = {
		time: 10000, uptime: 700, board: { model: 'Test AP' }, wan: { role: 'lan', up: true },
		ports: [{ name: 'wan', role: 'lan', label: 'WAN', speed: 10000, up: true }],
		radios: [network, ...['ap1', 'ap2'].map(device => ({
			device, ssid: 'Extra ' + device, auxiliary: true, clients: 0, links: [links[2]]
		}))],
		clients: [station('Legacy', 1, [0]), station('Multi', 2, [1, 2])]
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
			urls: {}, snapshot: async () => {
				window.reads++;
				return structuredClone(window.data);
			}
		});
	}, { scripts: ['core', 'overlays', 'dashboard'].map(k => [k, read(k + '.js')]), data });
	const rows = page.locator('.mf-wifi-row:visible');
	await page.waitForSelector('.mf-wifi-row:visible, .mf-notice.warn:visible');
	assert.equal(await rows.count(), 1, await page.locator('main').innerText());
	assert.equal(await rows.first().locator('.mf-wifi-ssid').innerText(), network.ssid);
	assert.match(await page.locator('.mf-port-item').innerText(), /WAN · LAN\s+10G/);
	for (const width of [1376, 768, 390, 320]) {
		await page.setViewportSize({ width, height: 860 });
		await page.evaluate(() => document.documentElement.dataset.darkmode = innerWidth < 500 ? 'true' : 'false');
		const clipped = await page.locator('.mf-table-wrap,.mf-wifi-link,.mf-wifi-row,.mf-port-item').evaluateAll(
			nodes => nodes.filter(n => n.clientWidth && n.scrollWidth > n.clientWidth + 2).map(n => n.className));
		assert.deepEqual(clipped, [], 'clipped at ' + width);
	}
	const clear = page.locator('.mf-wf-filter-clear'), names = page.locator('.mf-dev-name:visible');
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
	const reads = await page.evaluate(() => window.reads);
	await page.waitForFunction(n => window.reads > n, reads);
	assert.equal(await rows.count(), 3);
	assert.equal(await page.locator('.mf-wifi-extra summary:focus').count(), 1);
	await page.evaluate(() => window.unmount());
	assert.deepEqual(errors, []);
}

(async () => {
	const browser = await chromium.launch({ executablePath: process.env.BROWSER_EXECUTABLE || undefined });
	try {
		await run(browser);
		console.log('PASS dashboard layout, MLO filters, keyboard access and refresh');
	} finally {
		await browser.close();
	}
})().catch(e => { console.error(e); process.exitCode = 1; });
