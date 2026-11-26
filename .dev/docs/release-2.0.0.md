# Outline 2.0.0 发布与安装

本项目为 [lyq2010/lees-outline](https://github.com/lyq2010/lees-outline)，基于 [tickcount/luci-theme-outline v1.5.0](https://github.com/tickcount/luci-theme-outline/tree/v1.5.0) 独立维护，保留 Apache-2.0 许可证及原有版权。软件包仍名为 `luci-theme-outline`，版本 `2.0.0-r1`，便于原位升级。

## 修复范围

- OpenClash YAML 编辑器关闭后的主内容空白：将主题布局隔离到 `#outline-shell`。
- LuCI tabs：区分带 `data-tab-title` 的原生面板与应用自有按钮。
- 慢加载重试：合并尚未完成的编辑器脚本请求，真实失败保留重试；轮询超时显示延迟提示，恢复后清除。
- 登录：认证前不启动需要登录态的 LuCI RPC 预加载。
- 语言：内置 159 条简体中文翻译和 LuCI 原生 LMO。
- 主题没有 release 查询、自动下载、更新 RPC 或定时任务；一键安装器只在用户手动执行时联网。

生产代码没有 OpenClash 版本号判断，也没有修改 OpenClash 或 LuCI。根因、修改文件和先前完整回归见 [第二轮报告](round2.md)。此前实测环境为官方 OpenWrt 25.12.6 x86/64、OpenClash v0.48.002、Edge，包含 64 项测试、100 次编辑器开关、保存读回、页面弹窗、故障注入和卸载回滚。不能据此承诺所有历史或未来插件版本；GL-MT6000 实机和其他浏览器尚未验证。

## Workflow

延续上游：标签 `v2.0.0` 触发构建 APK（OpenWrt 25）与 IPK（OpenWrt 24），发布 `sha256sums.txt` 与 `manifest.json`。构建网页一次，将 `htdocs/` 和新生成的中文 LMO 一起传递给两项 SDK 打包任务。SDK 打包时复制原项目 LICENSE。发布前执行版本一致性、格式、构建、自动测试、ShellCheck 和离线安装器测试；CI 失败时不发布。

沿用上游已提供的 SDK 镜像版本：IPK 24.10.6、APK 25.12.3。APK 内为与 CPU 无关的网页、ucode、脚本与语言资源，适用于 OpenWrt 25；兼容性测试环境为 25.12.6。没有把 SDK 镜像版本写成实机测试版本。

## 一行命令安装

先备份配置，保留正在使用版本的 APK/IPK。通过 SSH 登录目标路由器后手动执行：

```sh
wget -qO- https://raw.githubusercontent.com/lyq2010/lees-outline/master/install.sh | sh
```

安装器选择原生 APK 或 opkg，每次手动执行读取最新正式 Release 的 SHA256 清单，解析对应安装包与版本，再锁定该版本的标签地址下载。后续主题发布无需修改安装脚本；校验清单缺失、重复、文件名异常或 SHA256 不符时停止，不使用第三方下载镜像。SHA256 用于核对下载完整性，未签名 APK 的本次本地安装使用 `--allow-untrusted`，不更改系统信任库。安装后重新打开 LuCI；简体中文位于“系统 › 系统 › 语言和界面”。主题没有后台自动检查、下载或安装任务。

## 手动安装与回滚

从 [v2.0.0 Release](https://github.com/lyq2010/lees-outline/releases/tag/v2.0.0) 下载对应包和 `sha256sums.txt` 至路由器 `/tmp`。备份示例：

```sh
backup="/root/outline-backup-$(date +%Y%m%d-%H%M%S)"
mkdir -p "$backup"
cp -p /etc/config/luci "$backup/luci"
[ ! -f /etc/config/outline ] || cp -p /etc/config/outline "$backup/outline"
[ ! -f /etc/crontabs/root ] || cp -p /etc/crontabs/root "$backup/crontab-root"
[ ! -d /www/luci-static/outline-brand ] || tar -czf "$backup/outline-brand.tar.gz" -C /www/luci-static outline-brand
cd /tmp
grep '  luci-theme-outline-2.0.0-r1.apk$' sha256sums.txt | sha256sum -c -
apk add --allow-untrusted /tmp/luci-theme-outline-2.0.0-r1.apk
```

OP24 使用相应 IPK 的 SHA256 项和 `opkg install /tmp/luci-theme-outline_2.0.0-r1_all.ipk`。

回滚时安装保留的上一版本包；opkg 如需降级，使用 `opkg install --force-downgrade /tmp/上一版本.ipk`。也可先切回已安装的 Bootstrap：

```sh
uci set luci.main.mediaurlbase='/luci-static/bootstrap'
uci commit luci
```

本次开发、构建和发布不会在用户主路由器执行安装。
