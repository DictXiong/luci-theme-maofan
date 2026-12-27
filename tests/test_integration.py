# SPDX-License-Identifier: Apache-2.0
"""Offline checks for the native LuCI packages. No router or Internet needed."""

import json
import os
from pathlib import Path
import re
import socket
import struct
import subprocess
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]
PACKAGES = ROOT / 'packages'
DATA = PACKAGES / 'maofan-data/root'
THEME = PACKAGES / 'luci-theme-maofan'
APP = PACKAGES / 'luci-app-maofan'
RESOURCES = APP / 'htdocs/luci-static/resources'


class IntegrationTests(unittest.TestCase):
    def test_browser_asset_revisions(self):
        def version(package):
            makefile = (package / 'Makefile').read_text()
            fields = dict(re.findall(r'^PKG_(VERSION|RELEASE):=(\S+)$', makefile, re.M))
            return fields['VERSION'] + '-' + fields['RELEASE']

        templates = THEME / 'ucode/template/themes/maofan'
        theme = version(THEME)
        for name, asset in [('header', 'cascade.css'), ('sysauth', 'login.css'), ('footer', 'theme.js')]:
            self.assertIn(asset + '?v=' + theme + '"', (templates / (name + '.ut')).read_text())
        self.assertIn('MaoFan ' + theme.replace('-', '-r'), (templates / 'footer.ut').read_text())
        self.assertIn("var THEME_VER = '" + theme + "'", (THEME / 'htdocs/luci-static/maofan/theme.js').read_text())
        self.assertIn("var VERSION = '" + version(APP) + "'", (RESOURCES / 'maofan/dashboard.js').read_text())

    def test_dashboard_follows_luci(self):
        menu = json.loads((APP / 'root/usr/share/luci/menu.d/zzz-luci-app-maofan.json').read_text())
        depends = menu['admin/dashboard']['depends']
        self.assertEqual(depends['acl'], ['luci-app-maofan'])
        self.assertEqual(depends['uci']['luci']['main']['mediaurlbase'], '/luci-static/maofan')
        defaults = (THEME / 'root/etc/uci-defaults/30-luci-theme-maofan').read_text()
        self.assertIn('luci.themes.Maofan=/luci-static/maofan', defaults)
        self.assertNotIn('mediaurlbase', defaults)
        self.assertIn('+luci-app-maofan', (THEME / 'Makefile').read_text())
        self.assertIn('+maofan-data', (APP / 'Makefile').read_text())
        self.assertIn('+maofan-stun', (PACKAGES / 'maofan-data/Makefile').read_text())

    def test_rpc_contract(self):
        plugin = DATA / 'usr/libexec/rpcd/maofan'
        methods = json.loads(subprocess.check_output(['sh', plugin, 'list']))
        acl = json.loads((APP / 'root/usr/share/rpcd/acl.d/luci-app-maofan.json').read_text())
        advertised = set()
        for entry in acl.values():
            for scope in ('read', 'write'):
                advertised.update(entry.get(scope, {}).get('ubus', {}).get('maofan', []))
        self.assertEqual(set(methods), advertised)
        self.assertEqual(advertised, {'snapshot', 'connections', 'settings_save', 'device_save',
                                      'config_export', 'config_import', 'nat_start'})
        self.assertEqual(set(methods['settings_save']),
                         {'wan', 'nav_layout', 'temp_layout', 'brand_title', 'wallpaper_mode'})
        for file in ('usr/libexec/maofan-upgrade.sh', 'usr/share/maofan/upgrade.uc',
                     'usr/share/maofan/static_ip.uc', 'usr/share/maofan/wallpapers.uc'):
            self.assertFalse((DATA / file).exists())
        for source in (DATA / 'usr/share/maofan').glob('*.uc'):
            self.assertNotRegex(source.read_text(), r"""\.(?:set|commit|delete|add)\(['"](?!maofan['"])""")

    def test_snapshot_timestamps_after_reading_history(self):
        snapshot = (DATA / 'usr/share/maofan/snapshot.uc').read_text()
        self.assertLess(snapshot.index('fs.readfile(HISTORY_PATH)'), snapshot.index('let now = time()'))

    def test_collection_is_local_and_volatile(self):
        config = (DATA / 'etc/config/maofan').read_text()
        self.assertIn("option wallpaper_mode 'gradient'", config)
        self.assertIn("option probe_gateway '0'", config)
        init = (DATA / 'etc/init.d/maofan-collector').read_text()
        self.assertIn('get luci.main.mediaurlbase', init)
        self.assertIn('procd_add_reload_trigger "maofan" "luci"', init)
        collector = (DATA / 'usr/share/maofan/collector.uc').read_text()
        for marker in ('/etc/maofan', 'maofan-run nat', 'wallpapers', 'stun_host',
                       "fs.writefile('/proc", 'https://'):
            self.assertNotIn(marker, collector)
        for source in (RESOURCES / 'maofan').glob('*.js'):
            self.assertNotRegex(source.read_text(), r'fetch\(|XMLHttpRequest|https?://(?!github.com/|www.w3.org/)')
        self.assertNotIn('maofan-wallpapers', (THEME / 'ucode/template/themes/maofan/sysauth.ut').read_text())

    def test_zh_catalog(self):
        catalog = (APP / 'po/zh_Hans/maofan.po').read_text()
        messages = re.findall(r'^(?:msgctxt "([^"]+)"\n)?msgid ("[^\n]+")\nmsgstr ("[^\n]+")$', catalog, flags=re.M)
        known = {}
        for context, key, value in messages:
            en, zh = json.loads(key), json.loads(value)
            self.assertNotIn((context, en), known)
            self.assertTrue(zh)
            self.assertEqual(sorted(re.findall(r'%[sd]', en)), sorted(re.findall(r'%[sd]', zh)), en)
            known[context, en] = zh
        for base in (THEME, RESOURCES):
            for file in base.rglob('*'):
                if file.suffix not in ('.ut', '.js'):
                    continue
                for text in re.findall(r"_\('([^']+)', 'maofan'\)", file.read_text()):
                    self.assertIn(('maofan', text), known, file)
        self.assertIn(('', 'MaoFan dashboard'), known)
        self.assertIn('LAN', known['maofan', 'LAN uplink online'])
        self.assertNotIn('旁路由', known['maofan', 'LAN uplink'])

    def test_manual_stun_on_loopback(self):
        # A local RFC 5389 MAPPED-ADDRESS response exercises the native helper.
        with tempfile.TemporaryDirectory() as tmp, socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as server:
            binary = Path(tmp) / 'maofan-stun'
            subprocess.run([os.environ.get('CC', 'cc'), '-std=gnu11', '-O2', '-Wall', '-Wextra',
                            '-o', binary, PACKAGES / 'maofan-stun/src/maofan-stun.c'], check=True)
            self.assertEqual(subprocess.run([binary]).returncode, 2)
            server.bind(('127.0.0.1', 0))
            server.settimeout(3)
            host, port = server.getsockname()
            with subprocess.Popen([binary, '-b', host, '-h', host, '-p', str(port)],
                                  stdout=subprocess.PIPE) as probe:
                request, client = server.recvfrom(1024)
                self.assertEqual(request[:2], b'\x00\x01')
                mapped = struct.pack('!HHBBH4s', 1, 8, 0, 1, client[1], socket.inet_aton(client[0]))
                reply = struct.pack('!HH', 0x101, len(mapped)) + request[4:20] + mapped
                server.sendto(reply, client)
                data = json.loads(probe.communicate(timeout=5)[0])
            self.assertEqual(probe.returncode, 0)
            self.assertEqual(data['type'], 'open')
            self.assertEqual((data['server'], data['port']), (host, port))
            self.assertEqual((data['public_ip'], data['public_port']), client)


if __name__ == '__main__':
    unittest.main()
