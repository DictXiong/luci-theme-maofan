# 猫点饭 · LuCI 主题与网络仪表盘

[English](README.en.md)

本仓库基于 [huladabang/luci-theme-maofan](https://github.com/huladabang/luci-theme-maofan) 的 1.3.0 版本，选择性集成了截至 [v1.3.6](https://github.com/huladabang/luci-theme-maofan/releases/tag/v1.3.6) 的上游改进，针对 [XR1710G、W1700K 和 W1701K 的 ImmortalWrt Full 固件](https://github.com/DictXiong/ImmortalWrt-for-Gemtek-brightspeed) 维护。感谢上游的界面设计、网络统计与设备管理实现。三款机型的网关和 AP 共用同一份主题。

## 使用

Full 全新安装默认使用猫点饭。保留配置升级时会沿用已安装的主题和现有 LuCI 语言。可在 **系统 → 系统 → 语言和界面** 切换猫点饭和 Glass。切回 Glass 后，首页恢复为原生概览，猫点饭的采集器停止。

- 仪表盘显示上联、端口、设备、实时连接与流量趋势。安装 wrtmesh 并有访问权限时，首页直接使用它的拓扑和对端客户端视图。具备无线上联菜单时也会显示快捷入口。原生 **状态 → 概览** 始终可用。
- **客户端** 显示信号强度、协商速率、实时速率和所选时段的流量。速率和流量分两行显示，↓ 表示客户端下载（AP 发送），↑ 表示客户端上传（AP 接收）。按流量排序时使用下载量与上传量之和。协商速率由无线驱动报告，缺少测量值时显示 `—`。
- 桥接和路由模式都按无线关联的收发字节增量计算实时速率和每日流量。后台通常每 12 秒记账一次，关闭仪表盘后仍会采集。驱动分批上报计数时，优先按两批数据的时间间隔算速率，缺少时间戳时用采样间隔。MLO 使用整台终端的合计值，WDS 下游流量计入同一个无线对端。统计包含局域网传输和链路开销，可能高于应用显示的速度。首次采样、漫游、重连或计数回退时重新建立基线。切换接入方式的采样区间可能少计。
- 接入方式以本机为准。无线关联优先，网桥在下行以太网口动态学到的设备显示为「有线」。经上联可见或无法确认端口的活跃邻居显示为「其他内网设备」。桥接 AP 暂时找不到网关所在端口时，也按此处理。
- 采集器和仪表盘共用在线判定。仅有过期邻居记录（`STALE`）、静态地址映射或残留连接时，设备不会保持在线，「最后在线」时间也不会刷新。仍有关联或下行网口动态转发记录时，设备可以继续显示在线。
- 客户端连接数、实时连接和连接跟踪记账共用同一套地址归属规则。有效租约优先于旧邻居记录。在没有访客 IP 的桥接 AP 上，网桥动态学到的 MAC 也能关联 LuCI 提供的访客地址。仅有历史地址不会产生新的流量归属。
- 没有可用无线计数时，采集器会对照连接跟踪、nlbwmon 和独占下行网口的收发增量。收发分别记账，同一批流量只计一次。内网互传分别计入发送端的上传和接收端的下载。共享网口和上联口的流量不会分给某一终端。桥接、硬件卸载或切换端口仍可能导致漏计。
- 全网图表使用上联计数。对 PPPoE，采集器同时观察拨号接口、独占 VLAN 和独占物理口，按各自基线计算增量，减少卸载引起的漏计和重拨时的速率尖峰。上联计数与各终端的流量总和可能不同。
- 多条 WAN 共用物理口时，可将 `maofan.main.rate_device` 设为汇总流量的网卡名。图表计入该口上的全部流量，各 WAN 明细仍独立统计。留空或网卡不可用时自动选择计数来源。桥接 AP 不受影响。
- 上联详情默认跟随在线接口的路由优先级。点击其他接口可查看备用链路，再点首选接口恢复跟随。切换详情只改变显示，实际选路仍由网络配置控制。桥接 AP 通过 LAN 接入时显示「LAN 上联」。
- 无线卡片按网络汇总设备。点击总数查看该网络的所有终端，点击频段旁的数字按链路筛选。一个多链路终端可以出现在多个频段中，总数只计一次。无终端且未绑定网络的辅助 SSID 默认折叠。
- 频段以 hostapd 关联信息为准，信道宽度来自运行中的 `iw dev`。旧终端接入多链路 AP 时，可通过支持 `-l` 的 `hostapd_cli` 按链路确认。缺少数据时只显示能确认的项目。手动指定的接入方式仍会保留。
- 桥接 AP 按网桥成员识别物理接口。标为 **WAN · LAN** 的接口使用机身 WAN 口接入 LAN 网桥。上游网关不计入桥内终端。窄屏客户端列表会分行显示接入方式、速率和流量。
- 主题使用 LuCI 的英文文案和简体中文翻译。登录页与仪表盘在标签页恢复时重新读取系统深色模式，保留手动选择。登录背景默认是内置渐变，也可在主题设置里选择路由器本地图片。图片目录为 `/www/luci-static/maofan/background/`。
- 设备备注、图标和外观偏好保存到 `/etc/config/maofan`。静态租约在原生 DHCP 页面管理。主题不会更改 DHCP、防火墙或内核连接计数设置。
- 设备名称优先使用 MaoFan 本机备注，随后使用静态 DHCP 预留、有效租约和 LuCI 主机提示。离线设备还可沿用历史主机名。仍无名称时显示厂商或 MAC。设备详情显示名称来源和可用的原始主机名。清空备注并保存即可恢复自动名称。支持扩展 `getHostHints` 的固件可提供 DNS 和 mDNS 来源。无线客户端优先显示 LuCI 返回的首选地址，避免切换 SSID 后沿用主网邻居表中的旧地址。
- 仪表盘采集器只在猫点饭启用时运行。历史数据保存在内存，重启后清空。今日和近 7 天流量来自每日记录。启用 nlbwmon 时，客户端列表的第二个时段显示 nlbwmon 自己的账期总量，统计范围可能与每日记录不同。可通过 `maofan.main.collector` 关闭采集，或通过 `maofan.main.probe_gateway` 单独启用网关延迟探测。
- **硬件已配置** 表示开启了相应配置。**已有硬件卸载** 表示当前连接跟踪表中出现了 `HW_OFFLOAD`，仅代表部分会话。卸载流量可能使设备统计不完整。
- NAT 检测需要手动确认。确认框显示 `maofan.main.stun_host` 和 `stun_port` 指定的目标，默认是 `stun6.gou.fan:3478`。检测通过系统解析器和在线 IPv4 上联发送 STUN 请求，服务器可看到公网地址。日常打开页面无需访问外部服务。

## 构建

在 OpenWrt 构建系统的 `feeds.conf` 中加入本仓库并选择 `luci-theme-maofan`。生产构建请固定到已审查的完整提交号。Full 的版本固定在 [dicttech-feeds.conf](https://github.com/DictXiong/ImmortalWrt-for-Gemtek-brightspeed/blob/master/configs/dicttech-feeds.conf)。

```text
src-git maofan https://github.com/DictXiong/luci-theme-maofan.git
```

```sh
./scripts/feeds update maofan
./scripts/feeds install -a -p maofan
make menuconfig
make defconfig
```

主题依赖 `luci-app-maofan`、`maofan-data` 和 `maofan-stun`。单独安装软件包只注册主题，默认主题由固件选择。通过固件或签名软件包更新。本分支移除了独立安装脚本、网页在线更新器和直接写入租约的 RPC。

## 测试

在仓库根目录执行以下命令。Python 测试需要 C 编译器，STUN 用例仅使用回环地址。运行 ucode 套件时需提供相应的 OpenWrt 模块，包括读取邻居和网桥转发表的 `ucode-mod-rtnl`。

```sh
python3 -B tests/test_integration.py
node --test tests/*.test.mjs
for test in tests/*.test.uc; do ucode "$test" || exit 1; done
```

安装 Playwright 和 Chromium 后，运行 `node tests/dashboard-browser.cjs` 可用模拟数据验证本机备注的编辑和清除、原始主机名的显示、端口、频段筛选、键盘操作和窄屏布局。测试还会检查网络诊断、接口、设备、防火墙区域、无线和 MLO 页面的操作按钮在切换屏幕宽度后是否可见，以及 MLO 统计卡片能否跟随深色模式，以及页面重新获得焦点时的主题切换。测试会拦截页面的全部请求，无需登录路由器。

在已启用 MaoFan、已生成首条历史记录且安装了 `jq` 的 OpenWrt 实例上，运行 `sh tests/collector-smoke.sh`。该测试只读，持续观察至少 30 秒，检查采集进程是否重启、历史采样是否持续更新。

上游版本和引用的 LuCI 代码采用 Apache-2.0 许可。详见 [LICENSE](LICENSE) 和 [NOTICE](NOTICE)。
