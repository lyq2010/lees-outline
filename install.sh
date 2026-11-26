#!/bin/sh
# shellcheck shell=dash
# Manually invoked installer for lyq2010/lees-outline.
# The installed theme has no release checks, downloads or update schedule.
set -eu
umask 077

VERSION=2.0.0
RELEASE=1
REPO=lyq2010/lees-outline

fail() { printf '错误：%s\n' "$*" >&2; exit 1; }
if [ "${1:-}" = --help ]; then
	printf '用法：sh install.sh\n安装 Outline %s；自动选择 APK 或 IPK，下载后先验证 SHA256。\n' "$VERSION"
	exit 0
fi
[ "$#" -eq 0 ] || fail '只支持无参数安装或 --help。'
[ "$(id -u)" = 0 ] || fail '请以 root 身份运行。'
command -v sha256sum >/dev/null 2>&1 || fail '需要 sha256sum。'
if command -v apk >/dev/null 2>&1; then
	case "$(apk --version)" in 'apk-tools 3.'*) ;; *) fail '需要 OpenWrt 原生 apk-tools 3.x。' ;; esac
	manager=apk
	file="luci-theme-outline-$VERSION-r$RELEASE.apk"
elif command -v opkg >/dev/null 2>&1; then
	manager=opkg
	file="luci-theme-outline_${VERSION}-r${RELEASE}_all.ipk"
else
	fail '未找到 OpenWrt 的 apk 或 opkg。'
fi
if command -v uci >/dev/null 2>&1; then
	for config in luci outline; do
		pending=$(uci -q changes "$config") || fail "无法检查 $config 的待提交配置。"
		[ -z "$pending" ] || fail "$config 有待提交改动，请先保存或撤销。"
	done
fi
fetch() {
	if command -v curl >/dev/null 2>&1; then
		curl -fLsS --proto '=https' --proto-redir '=https' --connect-timeout 20 --max-time 120 -o "$2" "$1"
	else
		wget -T 30 -O "$2" "$1"
	fi
}
work=$(mktemp -d "${TMPDIR:-/tmp}/outline-install.XXXXXX") || fail '无法创建临时目录。'
trap 'rm -rf "$work"' EXIT
trap 'exit 129' HUP
trap 'exit 130' INT
trap 'exit 143' TERM
base="https://github.com/$REPO/releases/download/v$VERSION"
fetch "$base/sha256sums.txt" "$work/sha256sums.txt" || fail '无法下载发行版校验文件。'
awk -v file="$file" '$2 == file && length($1) == 64 && $1 !~ /[^0-9a-f]/ { n++; hash=$1 }
END { if (n != 1) exit 1; print hash "  " file }' "$work/sha256sums.txt" > "$work/selected.sha256" ||
	fail '发行版缺少唯一有效的安装包 SHA256。'
fetch "$base/$file" "$work/$file" || fail "下载安装包失败：$base/$file"
(cd "$work" && sha256sum -c selected.sha256) || fail '安装包 SHA256 不匹配，未执行安装。'
case "$manager" in
	apk) apk add --allow-untrusted "$work/$file" ;;
	opkg) opkg install "$work/$file" ;;
esac
printf '\nOutline %s 安装完成，请重新打开 LuCI。主题不会自主更新。\n' "$VERSION"
