# Outline 第二轮修复与安装说明

版本：`1.5.0-r2026112701`，2026-11-27。基线仍为 Outline `v1.5.0`（`f220251349674a84dbfe912e961b12b6bcb8b9a1`），本地分支 `fix/openclash-modal-lifecycle`。没有向上游写入，也没有安装到用户主路由器。

## 根因和实际修复

1. **LuCI tabs 异常**：LuCI 扫描所有 `data-tab`，把 OpenClash 自己的按钮当成页签内容。按钮没有 `data-tab-title`，且被判为空面板，选中项不存在时访问 classList 抛错。新增 `compat-outline.js`，只把带标题的原生内容面板交给原有页签初始化；应用按钮仍由应用管理，不吞掉其他异常。
2. **编辑器重复加载**：加载超过 1.5 秒时，OpenClash 用 `ocbust` 参数再次请求同一脚本，可能重建控制器并丢失编辑状态。Outline 的页面补丁合并仍在进行的重试，保留版本、语言、文件等参数；真实失败仍执行原本安排的重试。没有预加载、替换脚本内容或按版本号判断。
3. **XHR 超时告警**：LuCI 轮询的 Promise 拒绝未被 Poll.step().finally() 处理。页面补丁保留原超时与轮询间隔，超时时显示“状态更新延迟，正在重试…”，下一次成功后清除状态；其他异常继续抛出。保留停止轮询时的函数身份，离开页面后恢复。
4. **登录前 UCI access denied**：登录页通过通用 header 启动了需要登录态的 LuCI 预加载模块。现直接使用 Outline 自身 header/footer，登录前不启动 LuCI 和 ubus RPC，保留普通表单及登录成功后的正常导航。

保留上一轮独立 `#outline-shell` 的布局修复：第三方全宽弹窗宿主不再争用主内容宽度。没有修改 OpenClash 或 LuCI 文件，没有强制刷新或全局 CSS 覆盖。

## 更新器移除

- 删除原版在线 `install.sh`、release 查询、下载、校验和自动安装代码。
- 移除自动更新 RPC、ACL、状态字段、设置和入口；通用任务仅接受卸载或彻底移除。
- 升级时移除旧 updates 配置段和 Outline 自动更新 cron，保留其他任务及外观设置。
- 移除仅供更新器使用的 uclient-fetch/jsonfilter 依赖；仍使用原有的 LuCI、rpcd ucode、ucode fs/uci 四项依赖。
- 保留原有卸载功能、许可证及版权声明，不增加遥测、外部资源请求或第三方依赖。

## 简体中文

`po/zh_Hans/outline.po` 提供 159 条翻译，Node 内置库编译为标准 `outline.zh-cn.lmo`，随主题直接安装。覆盖外观、导航、颜色、字体、品牌图片、登录和错误提示。字体名、品牌名、配置格式名称保留原文。LuCI 核心和 OpenClash 自身的完整汉化由各自语言资源负责。

使用 LuCI 原生 load_catalog/change_catalog/translate 实际验证了二进制资源及 UTF-8 文本，不依赖浏览器端替换英文。

## 修改文件

| 范围       | 文件                                                                                                                                                                                                                                                                      |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 页签兼容   | `.dev/src/resource/compat-outline.js`、`ucode/template/themes/outline/header.ut`                                                                                                                                                                                          |
| 加载和轮询 | `.dev/src/resource/patches/admin-services-openclash.js`                                                                                                                                                                                                                   |
| 登录       | `ucode/template/themes/outline/sysauth.ut`                                                                                                                                                                                                                                |
| 更新器移除 | `root/usr/libexec/outline/job`、`root/usr/share/rpcd/ucode/luci.outline`、`root/usr/share/rpcd/acl.d/luci-theme-outline.json`、`root/etc/uci-defaults/30_luci-theme-outline`、`.dev/src/resource/outline/package.js`、`patches/admin-system-system.js`；删除 `install.sh` |
| 语言和构建 | `po/zh_Hans/outline.po`、`.dev/scripts/compile-translations.js`、`.dev/package.json`、`.gitignore`、`Makefile`、`.dev/scripts/build-apk-local.sh`                                                                                                                         |
| 测试与说明 | `.dev/tests/compatibility.test.js`、`translations.test.js`、`browser/` 下的回归脚本；CI、README 和中文 CHANGELOG                                                                                                                                                          |

## 构建与回归

```sh
cd .dev
pnpm install --frozen-lockfile
pnpm build
pnpm test
cd ..
APK=/path/to/openwrt/staging_dir/host/bin/apk sh .dev/scripts/build-apk-local.sh
```

本次使用 OpenWrt 25.12.6 官方 ImageBuilder 的 apk-tools 3.0.5 mkpkg，生成 noarch APK。包仅含 Web、ucode、脚本和语言资源，无需目标 CPU 编译器，不冒称 SDK 交叉编译。Windows 使用 PowerShell 7，TEMP/TMP 和 pnpm 缓存显式设置到 `I:\DevCache`。

实际环境为官方 OpenWrt 25.12.6 x86/64、OpenClash v0.48.002、Edge 158、QEMU TCG。生产代码没有 OpenClash 版本分支。

本轮 Linux 下 64 项自动测试全部通过，构建、格式检查及 ShellCheck 通过。验证记录见交付目录的测试 JSON 和日志：

- 深浅色、五种导航布局、1440/390px，共 20 组、100 次真实开关，不预加载编辑器；真实 YAML 保存读回和五个 LuCI 页面弹窗通过，未处理浏览器异常为零。
- 2.6 秒脚本延迟下只执行一次；真实 503 脚本失败后能重试；轮询超时显示状态并在恢复后清除。
- 中文登录和主题设置，登录前无 ubus RPC；主题设置无更新入口。
- 原生页签与应用页签区分、停止轮询和卸载恢复、语言覆盖和格式占位符、原生 LMO 解码、更新器/依赖移除、旧配置及 cron 迁移。
- 实际卸载后保留配置与被引用的品牌图片，并能重新安装。
- 实际回滚到上一轮修复包后再升级，配置、主题选择和引用的品牌图片均保持一致。

## 未验证与正常响应

- 未安装到 GL-MT6000 实机。实际 ARM 固件插件组合、Safari/Firefox、所有历史及未来 OpenClash 版本，以及 Mihomo 流量行为未验证；390px 不是手机触摸实测。
- 无订阅信息的本地 YAML 会收到 OpenClash 主动返回的 `500 Subscription information not found`，页面显示无订阅信息。这是插件既有响应，没有伪造成功或改写后端来隐藏它。
- 真实网络仍可能延迟。修复的是重复执行和未处理异常，并提供可见重试状态，不承诺外部网络永不超时。

## 安装与回滚

仅在用户确认后于路由器执行。把新 APK、上一轮本地修复包和校验文件放到 `/tmp`，先备份：

```sh
backup="/root/outline-backup-$(date +%Y%m%d-%H%M%S)"
mkdir -p "$backup"
cp -p /etc/config/luci "$backup/luci"
[ ! -f /etc/config/outline ] || cp -p /etc/config/outline "$backup/outline"
[ ! -f /etc/crontabs/root ] || cp -p /etc/crontabs/root "$backup/crontab-root"
[ ! -d /www/luci-static/outline-brand ] || tar -czf "$backup/outline-brand.tar.gz" -C /www/luci-static outline-brand
cd /tmp
grep -E '  luci-theme-outline-[^ ]+\.apk$' sha256sums.txt | sha256sum -c -
apk add --allow-untrusted /tmp/luci-theme-outline-1.5.0-r2026112701.apk
```

`--allow-untrusted` 仅用于已核对 SHA256 的本地未签名包，不修改系统信任库。升级保持主题选择，完成后重新打开 LuCI 标签页加载新资源。简体中文随包提供，不强制改变原有语言选择。

回滚到上一轮修复包：

```sh
apk add --allow-untrusted /tmp/luci-theme-outline-1.5.0-r20261126.apk
```

或仅切回 Bootstrap，保留设置：

```sh
uci set luci.main.mediaurlbase='/luci-static/bootstrap'
uci commit luci
```

配置可从备份逐项恢复，不要盲目覆盖整个 crontab。选择中文的位置为“系统 › 系统 › 语言和界面”。

依据：[LuCI 25.12 ui.js](https://github.com/openwrt/luci/blob/openwrt-25.12/modules/luci-base/htdocs/luci-static/resources/ui.js)、[LuCI LMO 格式与 po2lmo](https://github.com/openwrt/luci/tree/openwrt-25.12/modules/luci-base/src)、[OpenClash 源码](https://github.com/vernesong/OpenClash/tree/v0.48.002/luci-app-openclash)、[OpenWrt 官方镜像和构建工具](https://downloads.openwrt.org/releases/25.12.6/targets/x86/64/)。
