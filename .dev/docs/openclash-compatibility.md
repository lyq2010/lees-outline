# Outline 与 OpenClash 兼容修复

本文记录第一轮结果；后续 tabs、加载、更新器移除及中文资源修复见 [第二轮说明](round2.md)。

## 基线与范围

- Outline：上游标签 `v1.5.0`，提交 `f220251349674a84dbfe912e961b12b6bcb8b9a1`。
- 开发分支：`fix/openclash-modal-lifecycle`，独立本地克隆；未向上游写入。
- 目标：GL-MT6000，OpenWrt 25.12.6，APK；主题为 `noarch`，没有本机二进制代码。
- 实际运行回归：官方 OpenWrt 25.12.6 x86/64 镜像、官方 OpenClash v0.48.002 APK、Edge 158、QEMU TCG。本地端口转发，不连接用户主路由器。
- 补充阅读了 OpenClash v0.47.156 和 dev 的编辑器源码。生产修复没有版本判断，也不使用 OpenClash 私有类名或方法；不承诺未经测试的所有历史及未来版本。

## 根因及证据

v0.48.002 的 `config_edit.js` 在 `ConfigEditor.init()` 中把编辑器外层 `.oc` 从页面内容中移到 `document.body`，使固定定位弹窗脱离主题的堆叠上下文。`oc-common.css` 给 `.oc` 设置 `width:100%`。关闭时只隐藏内部 overlay，外层 `.oc` 仍在 DOM 中，这是正常的可复用弹窗结构。

Outline v1.5.0 把 body 设置为 `display:flex; flex-wrap:wrap`，主内容为 `flex:1`、flex-basis 为零。桌面顶栏布局下侧栏是固定定位，不占 flex 行宽，因此新加入的全宽弹窗宿主可以和主内容分到同一行，并占尽行宽。

原始源码浏览器复现的 1440×900 结果：

| 时点             | main-wrapper 宽度 | 编辑器 overlay display |
| ---------------- | ----------------: | ---------------------- |
| 首次加载编辑器前 |            1440px | none                   |
| 编辑器打开       |               0px | flex                   |
| 点击右上角关闭后 |               0px | none                   |

`display:flex`、`visibility:visible` 仍保留在主容器上；没有主 DOM 被删除，也没有遮罩残留。宽度归零后，主容器原有 `overflow:hidden` 将内容裁掉。固定定位的导航仍然可见。关闭后的空白因此是布局冲突，不是需要补一次页面刷新。

## 实际修改

| 文件                                                   | 修改目的                                                                          |
| ------------------------------------------------------ | --------------------------------------------------------------------------------- |
| `ucode/template/themes/outline/header.ut`、`footer.ut` | 只给主题侧栏和主内容添加 `#outline-shell` 容器；登录页和 body 级弹窗不包进去      |
| `.dev/src/media/_base.css`                             | 把主题 flex 布局从 body 移到独立 shell；保留 LuCI 原有 modal 滚动锁               |
| `.dev/src/media/_layout.css`                           | 更新布局约束说明，保留原主内容样式                                                |
| `.dev/src/media/main.css`                              | 将测试源码排除规则扩展到 tests 子目录，避免浏览器测试中的文字生成额外 CSS         |
| `.dev/src/resource/outline/package.js`                 | 更新面板显示本地版本及更新禁用说明，保留卸载入口                                  |
| `root/etc/uci-defaults/30_luci-theme-outline`          | 安装/升级时设 auto=0，只移除 Outline 的旧自动更新 cron                            |
| `root/usr/share/rpcd/ucode/luci.outline`               | 拒绝重新启用自动更新、检查和更新 RPC                                              |
| `root/usr/libexec/outline/job`                         | 直接调用 check/update/auto 也在任何联网和后台工作前退出                           |
| `Makefile`                                             | 本地发布号 `20261126`，保持上游版本基线 `1.5.0`                                   |
| `.dev/scripts/build-apk-local.sh`                      | 用官方 OpenWrt 25 mkpkg 生成 noarch APK，包含文件清单、安装/升级/卸载钩子及许可证 |

没有修改 OpenClash、LuCI 核心或主题设置存储格式。没有增加运行依赖、遥测、外部资源请求、强制刷新逻辑、全局 display/visibility 强制覆盖。

## 构建与校验

前端按上游锁文件安装并构建：

```sh
cd .dev
pnpm install --frozen-lockfile
pnpm build
pnpm test
```

Windows 使用 PowerShell 7，在同一命令会话显式设置 TEMP/TMP 和 pnpm 的 store/cache/state 到 `I:\DevCache`。Linux 单元测试使用 Node 22.16.0；Windows 上的上游可执行位断言不适用于 NTFS，已在 Linux 中执行完整测试。

本次 APK 采用官方 OpenWrt 25.12.6 ImageBuilder 内的 `apk-tools 3.0.5` 的 mkpkg 功能打包，并在同版本 OpenWrt 虚拟机安装验证，不冒称完整 SDK 交叉编译。包中只有 Web、脚本和 ucode 文件，无需目标 CPU 编译器。也保留原来的 SDK/Docker 构建路径。

```sh
# 已完成 pnpm build；APK 指向官方 SDK/ImageBuilder 的 apk 可执行包装器
APK=/path/to/openwrt/staging_dir/host/bin/apk sh .dev/scripts/build-apk-local.sh
```

当前实测：前端生产构建、WCAG AA 文本对比度、构建颜色检查通过；Linux 原项目 58 项测试全部通过；安装、APK 完整性、执行位、Shell/ucode 语法、RPC 更新拦截、旧 cron 迁移通过。

## 回归与限制

已在真实 OpenClash 页面执行深浅色 × docked/floating/inset/pills/bar × 1440/390px，共 20 组，每组 5 次，共 100 次开关。检查主容器尺寸、DOM 身份、遮罩 display、焦点及 body overflow。真实 YAML 编辑、保存、关闭及后端文件读回通过。同一虚拟机安装官方原版 APK 后再次复现 1440→0→0px，确认不是自建模拟 DOM 特有的问题。

| 检查                 | 结果                                                                     |
| -------------------- | ------------------------------------------------------------------------ |
| 五个页面及 LuCI 弹窗 | 概览、系统、网络接口、OpenClash 配置管理及主页面通过                     |
| 同文档导航           | 系统→网络接口、浏览器后退保持同一 document，通过                         |
| CBI 页面导航         | 进入 OpenClash 正常使用整页加载，通过；不是故障恢复时刷新                |
| 安装与回滚           | 官方 r20261120→修复版→官方原版→修复版，通过                              |
| 设置和品牌图片       | 深浅色/导航/强调色配置、已引用的自定义 logo 在升级和回滚前后 SHA256 一致 |
| 更新禁用             | UI、RPC、直接调用 worker、遗留 cron 迁移均通过                           |

`.dev/tests/browser/openclash-live.cjs` 为完整浏览器回归脚本；`verify-openwrt.sh` 为隔离 OpenWrt 后端检查。浏览器脚本从 `PLAYWRIGHT_MODULE` 加载测试工具，不新增项目依赖；`EDGE_PATH` 指定浏览器，`TEST_OUTPUT_DIR` 存放专用虚拟机的 vm-session.json 及结果。脚本会写入专用测试 YAML，仅用于隔离测试机。

TCG 慢速模拟中还观察到 1.5 秒懒加载重试导致的重复脚本加载、空路径读配置 403、XHR 请求超时，以及 LuCI `ui.tabs.initTabGroup` 的异常。官方原包也能观察到后者。它们应与本次主宽度归零问题区分；没有修改 OpenClash 来隐藏这些错误。最终完整回归使用原样编辑器资源预加载一次来隔离重复加载竞态，另保留首次未预加载时 100 次开关通过的记录。功能断言通过不代表整个 OpenClash 控制台没有异常；这些额外告警未在本次修复中解决。

尚未在 GL-MT6000 实机安装；ARM 固件实际 LuCI 插件组合、Safari/Firefox、所有 OpenClash 历史/未来版本和 Mihomo 流量行为未实测。手机项是桌面浏览器 390px 视口，不代表真机触摸测试。

## 安装与回滚

仅在用户确认后，在路由器上执行。不要运行上游在线 install.sh，否则会装回上游版本。

先将修复包、上游回滚包和 sha256sums.txt 上传到路由器 `/tmp`。安装前保留一条 SSH 会话，并记录当前主题：

```sh
backup="/root/outline-backup-$(date +%Y%m%d-%H%M%S)"
mkdir -p "$backup"
uci -q get luci.main.mediaurlbase > "$backup/mediaurlbase.txt"
cp -p /etc/config/luci "$backup/luci"
[ ! -f /etc/config/outline ] || cp -p /etc/config/outline "$backup/outline"
[ ! -f /etc/crontabs/root ] || cp -p /etc/crontabs/root "$backup/crontab-root"
[ ! -d /www/luci-static/outline-brand ] || tar -czf "$backup/outline-brand.tar.gz" -C /www/luci-static outline-brand
cd /tmp
grep -E '  luci-theme-outline-[^ ]+\.apk$' sha256sums.txt | sha256sum -c -
apk add --allow-untrusted /tmp/luci-theme-outline-1.5.0-r20261126.apk
```

修复包为本地未签名 APK，`--allow-untrusted` 仅用于经 SHA256 核对的本地文件；没有修改系统信任库。升级保持当前主题；首次安装沿用上游激活逻辑。若需主动切换：

```sh
uci set luci.main.mediaurlbase='/luci-static/outline'
uci commit luci
```

安装完成后重新打开 LuCI 标签页，使新的模板和静态资源版本生效。这是部署后的正常加载，不是运行中的故障修复手段。

快速恢复默认主题（无须卸载，保留设置）：

```sh
uci set luci.main.mediaurlbase='/luci-static/bootstrap'
uci commit luci
```

回滚到交付的官方 v1.5.0 原包，APK 显式安装较旧的本地文件会执行降级：

```sh
apk add --allow-untrusted /tmp/luci-theme-outline-1.5.0-r20261120.apk
```

如果需要还原安装前的配置，使用先前实际记录的 backup 路径恢复 `luci`、`outline` 和品牌资源。不要盲目恢复整个 crontab 覆盖安装后新增的其他任务；按备份逐行核对。原版恢复后重新检查自动更新设置，防止上游版本再次覆盖自定义修改。

上游来源：[Outline v1.5.0](https://github.com/tickcount/luci-theme-outline/releases/tag/v1.5.0)、[OpenClash v0.48.002](https://github.com/vernesong/OpenClash/releases/tag/v0.48.002)、[OpenWrt 25.12.6 官方镜像及 ImageBuilder](https://downloads.openwrt.org/releases/25.12.6/targets/x86/64/)。回滚包的 SHA256 已与上游发布的 sha256sums.txt 对照一致。
