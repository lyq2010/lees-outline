#!/bin/sh
set -eu
! uci -q get outline.updates
for action in check update auto; do
	if /usr/libexec/outline/job "$action" >/tmp/outline-action.log 2>&1; then
		echo "FAIL: $action was allowed"; exit 1
	fi
	grep -q invalid /tmp/outline-action.log
done
ubus call luci.outline job_start '{"action":"check"}' | grep -q invalid
ubus call luci.outline job_start '{"action":"update"}' | grep -q invalid
! ubus -v list luci.outline | grep -q set_auto_update
# An upstream schedule must be removed on upgrade; unrelated cron work stays.
printf '17 3 * * * /bin/true # outline-regression-unrelated\n4 4 * * 1 /usr/libexec/outline/job auto >/dev/null 2>&1\n' >> /etc/crontabs/root
uci set outline.updates=updates
uci set outline.updates.auto=1
uci commit outline
PKG_UPGRADE=1 sh /tmp/source/root/etc/uci-defaults/30_luci-theme-outline
! uci -q get outline.updates
! grep -q '/usr/libexec/outline/job auto' /etc/crontabs/root
grep -q outline-regression-unrelated /etc/crontabs/root
for file in /tmp/source/root/usr/libexec/outline/* /tmp/source/root/etc/init.d/* /tmp/source/root/etc/uci-defaults/* /tmp/source/.dev/scripts/build-apk-local.sh; do
	sh -n "$file"
done
ucode -c -o /tmp/outline-backend.uc /usr/share/rpcd/ucode/luci.outline
test -s /usr/share/licenses/luci-theme-outline/LICENSE
test -x /usr/libexec/outline/job
test -x /etc/init.d/luci-theme-outline
apk info -L luci-theme-outline | grep -q 'usr/share/ucode/luci/template/themes/outline/header.ut'
apk verify --allow-untrusted /tmp/source/dist/*.apk
test -s /usr/lib/lua/luci/i18n/outline.zh-cn.lmo
! grep -E 'uclient-fetch|api.github|do_update|do_check|do_auto' /usr/libexec/outline/job
echo 'PASS: updater removed, upgrade migration, shell/ucode syntax, bundled Chinese, license, modes and package integrity'
