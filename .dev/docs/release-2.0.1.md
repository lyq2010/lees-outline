# Outline 2.0.1

本版撤回 2.0.0 引入的全站 `outline-shell` 容器，恢复上游 v1.5.0 的基础布局。`_base.css`、`_layout.css` 与上游一致，构建后的 `main.css` SHA256 与原版一致。OpenClash 编辑器关闭后的空白，仅由 `admin-services-openclash.css` 处理插件追加在 body 下的弹窗宿主；其他页面不加载此补丁。

样式 URL 同时包含主题版本与文件时间戳，避免 SDK 固定时间戳造成升级时混用旧 CSS，不要求清空缓存或强制刷新。页签兼容脚本也仅在 OpenClash 页面加载。

欢迎页两条密码 Tips 和页脚主题链接已加入简体中文，静态跳转页首次访问提供中文提示。主题语言资源现有 162 条；增加了未标记可见文案和可访问标签检查，品牌、字体和预设专名保留原名。LuCI 核心及 OpenClash 自身的语言资源由各自软件包提供。

## 验证范围

- 使用上游 OpenClash v0.48.002 的真实页面片段、编辑器控制器和 CodeMirror 6，后端读写使用本地夹具；运行代码不按 OpenClash 版本号判断。
- 390/1440/3840px、深浅色、五种导航布局，共 30 组、150 次编辑器开关和 30 次保存；未处理浏览器异常为零。
- 同一浏览器保留真实 HTTP 缓存，从原版 1.5.0 和已发布 2.0.0 升级，各验证 30 组。核心页面宽度与上游基线一致。
- 使用 SDK 生成的实际发行资源重复回归，并执行 Linux CI、格式检查及 ShellCheck。
- 未安装到主路由器；GL-MT6000 实机、Safari/Firefox 和所有历史或未来 OpenClash 版本尚未验证。本次夹具后端测试不能替代实机运行与流量测试。

## 安装

先备份配置并保存未提交设置，再以 root 手动执行：

```sh
wget -O /tmp/outline-install.sh https://raw.githubusercontent.com/lyq2010/lees-outline/master/install.sh && sh /tmp/outline-install.sh
```

脚本读取本仓库最新正式 Release，自动选择 APK/IPK，验证 SHA256 后安装；主题没有后台更新器、更新 RPC 或更新计划。现有外观设置保留。

[发行包与 SHA256](https://github.com/lyq2010/lees-outline/releases/tag/v2.0.1)。手动 APK 安装命令为 `apk add --allow-untrusted /tmp/luci-theme-outline-2.0.1-r1.apk`；校验值应先与该 Release 清单核对，不修改系统信任库。

需要恢复时，可安装预先保存的上一版本包；也可切回已经安装的 Bootstrap：

```sh
uci set luci.main.mediaurlbase='/luci-static/bootstrap'
uci commit luci
```

项目基于 [tickcount/luci-theme-outline v1.5.0](https://github.com/tickcount/luci-theme-outline/tree/v1.5.0)，保留 Apache-2.0 许可证与原有版权声明。安装器只在手动执行时联网，没有新增遥测、第三方运行依赖或外部资源请求。
