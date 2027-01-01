# MaoFan for LuCI

[简体中文](README.md)

This fork of [huladabang/luci-theme-maofan](https://github.com/huladabang/luci-theme-maofan) 1.3.0 includes selected changes through [v1.3.6](https://github.com/huladabang/luci-theme-maofan/releases/tag/v1.3.6) and integrates with [ImmortalWrt Full for the XR1710G, W1700K and W1701K](https://github.com/DictXiong/ImmortalWrt-for-Gemtek-brightspeed). All three boards and both network roles share the same theme. Thanks to the upstream project for the design, telemetry and device management code.

## Using the dashboard

Fresh Full installations select MaoFan. Upgrades that keep settings retain the current language and the selected theme when it is still installed. Switch under **System → System → Language and Style**. Selecting Glass restores the native overview and stops the MaoFan collector.

- The dashboard covers uplinks, ports, clients, live connections and traffic. It reuses the wrtmesh topology and peer client view and links to Wireless WAN when those menus are available to the user. **Status → Overview** remains available.
- **Clients** shows signal strength, negotiated rates, live rates and traffic for the selected period. Rates and traffic use separate lines for client downloads (↓, AP TX) and uploads (↑, AP RX). Sorting by traffic uses the sum of both directions. The driver reports negotiated rates. A dash (`—`) marks missing readings.
- Both bridge and router modes use station byte deltas for live Wi-Fi rates and daily totals. The collector normally records traffic every 12 seconds, even with the dashboard closed. When the driver provides timestamps for batched counters, rates use the time between batches. Other devices use the polling interval. An MLO client has one combined rate. Traffic behind a WDS peer counts toward that peer. Local transfers and link overhead are included, so rates can exceed application throughput. Roaming, reconnects and counter resets start a new baseline. A change of access type can leave a partial interval uncounted.
- Access is local to this AP. Wi-Fi associations take priority. A dynamic bridge entry on a downstream Ethernet port identifies a wired client. Active neighbors seen via the uplink or an uncertain path appear under **Other LAN**. This also applies when a bridged AP cannot locate its gateway port.
- The collector and dashboard use the same online check. A stale neighbor, a static address mapping or a lingering connection alone cannot keep a device online or advance its last-seen time. A local association or a dynamic downstream Ethernet entry can keep a quiet client online.
- Client connection counts, live connections and conntrack accounting use the same address bindings. Active leases take precedence over old neighbor entries. On a bridge without a guest IP, a dynamically learned MAC can confirm a guest address reported by LuCI. Historical addresses alone cannot claim new traffic.
- For clients without station counters, the collector reconciles conntrack, nlbwmon and dedicated downstream port deltas per direction to avoid counting the same traffic twice. A LAN transfer counts as upload for the sender and download for the receiver. It never assigns a shared port or an uplink to a single client. Bridging, offload and port changes can still cause undercounting.
- The home chart uses uplink counters. For PPPoE the collector tracks the logical interface, a dedicated VLAN and a dedicated physical port against separate baselines. This reduces missing traffic during offload and rate spikes on reconnect. Uplink totals can differ from the sum of client totals.
- When multiple WANs share a physical port, set `maofan.main.rate_device` to its device name to chart all traffic on that port. Per-WAN rates stay separate. Selection is automatic if the option is empty or the device is unavailable. This option has no effect in bridged AP mode.
- Uplink details follow the online interface with the lowest route metric. Select another tab to inspect a backup link, then select the preferred one to resume automatic display. This leaves routing unchanged. A bridged AP using LAN for its upstream shows “LAN uplink”.
- The wireless card counts each client once per network. Select the total for all clients on a network or a link count to filter by band. A multi-link client can appear on several links. Idle auxiliary SSIDs without an assigned network are collapsed by default.
- The dashboard uses hostapd association data and running channel widths from `iw dev`. For a legacy client on a multi-link AP, a build of `hostapd_cli` with `-l` support can identify the link. Unconfirmed details are omitted. Manual access labels are preserved.
- A bridged AP discovers physical ports from bridge members. **WAN · LAN** marks a WAN port in the LAN bridge. The upstream gateway is excluded from the client list. Narrow screens show access, rates and traffic on separate lines.
- MaoFan follows the LuCI language with English source strings and a Simplified Chinese catalog. When a tab regains focus, the login page and dashboard refresh the system color scheme and respect any manual override. Choose a built-in gradient or local images under `/www/luci-static/maofan/background/` for the login screen.
- Save device labels, icons and appearance in `/etc/config/maofan`. Manage leases on the native DHCP page. The theme leaves DHCP, firewall and kernel accounting settings alone.
- A local MaoFan name takes priority over static DHCP reservations, current leases and LuCI host hints. Offline devices can also retain a previous hostname. Unnamed devices fall back to the vendor or MAC. Client details show the source and the original hostname when available. Clear the name and save to restore automatic naming. Firmware with extended `getHostHints` can identify DNS and mDNS sources. For Wi-Fi clients, the dashboard and history prefer the first address reported by LuCI because the LAN neighbor table may still reflect a previous SSID.
- The collector runs only while the theme is selected. History lives in RAM until reboot. Today and the last seven days use the daily ledger. When nlbwmon is active, the second period in the client list shows its own billing totals, which may cover different traffic. Disable collection with `maofan.main.collector` or opt into gateway latency probes with `maofan.main.probe_gateway`.
- **HW configured** describes configuration. **HW flow seen** means at least one conntrack entry carries `HW_OFFLOAD`. Other traffic may use software and per-device counters may be incomplete.
- NAT testing asks for confirmation and shows the endpoint from `maofan.main.stun_host` and `stun_port`, initially `stun6.gou.fan:3478`. The test uses the system resolver and active IPv4 uplinks. The server can see the public address. Normal page loads require no external services.

## Building

Add the feed to the OpenWrt build tree's `feeds.conf` and select `luci-theme-maofan`. Pin production builds to a reviewed commit. See the [Full feed configuration](https://github.com/DictXiong/ImmortalWrt-for-Gemtek-brightspeed/blob/master/configs/dicttech-feeds.conf).

```text
src-git maofan https://github.com/DictXiong/luci-theme-maofan.git
```

```sh
./scripts/feeds update maofan
./scripts/feeds install -a -p maofan
make menuconfig
make defconfig
```

The theme pulls in `luci-app-maofan`, `maofan-data` and `maofan-stun`. Installing the package registers the theme. The firmware chooses its default. Updates use the firmware or signed package channel. This fork removes the standalone installer, web updater and lease-writing RPCs.

## Testing

From the repository root, run the following checks. Python tests need a C compiler and use loopback for STUN. The ucode suites need the corresponding OpenWrt modules, including `ucode-mod-rtnl` for neighbor and bridge forwarding tables.

```sh
python3 -B tests/test_integration.py
node --test tests/*.test.mjs
for test in tests/*.test.uc; do ucode "$test" || exit 1; done
```

With Playwright and Chromium installed, run `node tests/dashboard-browser.cjs` to test local name edits, clearing a name, restoring the detected hostname, port labels, link filtering, keyboard access and narrow screens with synthetic data. It also checks that controls on the diagnostics, interfaces, devices, firewall zones, wireless and MLO pages remain visible after resizing and that MLO summary cards follow dark mode. It simulates a suspended tab regaining focus with a different system color scheme. It intercepts all page requests and needs no router login.

On an OpenWrt instance with MaoFan active and `jq` installed, wait for the first history sample and run `sh tests/collector-smoke.sh`. This read-only check watches the same collector process and verifies that history advances for at least 30 seconds.

See [LICENSE](LICENSE) and [NOTICE](NOTICE) for Apache-2.0 terms and credits.
