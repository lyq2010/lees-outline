#!/bin/sh
# Package prebuilt theme assets using the official OpenWrt 25 apk mkpkg.
# No target compiler is needed: this package contains only web/ucode files.
set -eu
ROOT=$(CDPATH='' cd -- "$(dirname "$0")/../.." && pwd)
APK=${APK:-apk}
VERSION=$(sed -n 's/^PKG_VERSION:=//p' "$ROOT/Makefile")
RELEASE=$(sed -n 's/^PKG_RELEASE:=//p' "$ROOT/Makefile")
OUT=${OUT:-"$ROOT/dist"}
[ -s "$ROOT/htdocs/luci-static/outline/main.css" ] || {
	echo 'Build assets with pnpm build in .dev first.' >&2; exit 1;
}
[ -s "$ROOT/root/usr/lib/lua/luci/i18n/outline.zh-cn.lmo" ] || {
	echo 'Build the bundled translation catalog with pnpm build first.' >&2; exit 1;
}
STAGE=$(mktemp -d "${TMPDIR:-/tmp}/outline-apk.XXXXXX")
mkdir -p "$STAGE/files/www" "$STAGE/files/usr/share/ucode/luci" "$OUT"
cp -pR "$ROOT/root/." "$STAGE/files/"
cp -pR "$ROOT/htdocs/." "$STAGE/files/www/"
cp -pR "$ROOT/ucode/." "$STAGE/files/usr/share/ucode/luci/"
# Match luci.mk's SubstituteVersion for ucode templates.
find "$STAGE/files/usr/share/ucode/luci" -type f -name '*.ut' -exec \
	sed -i -e "s/{# PKG_VERSION #}/$VERSION-r$RELEASE/g" \
	-e "s|\"\({{ *\(media\|resource\) *}}[^\"]*\.\(js\|css\)\)\"|\"\1?v=$VERSION-r$RELEASE\"|g" {} +
mkdir -p "$STAGE/files/usr/share/licenses/luci-theme-outline" "$STAGE/files/lib/apk/packages"
cp "$ROOT/LICENSE" "$STAGE/files/usr/share/licenses/luci-theme-outline/LICENSE"
(cd "$STAGE/files" && find . -type f | sed 's|^\.|/|' | sed 's|^//|/|' | sort) > "$STAGE/files/lib/apk/packages/luci-theme-outline.list"
# OpenWrt's default_postinst runs UCI defaults, registers init scripts and
# records conffiles through /lib/functions.sh, as in package-pack.mk.
cat > "$STAGE/post-install" <<'EOF'
#!/bin/sh
[ "$IPKG_NO_SCRIPT" = 1 ] && exit 0
[ -s "$IPKG_INSTROOT/lib/functions.sh" ] || exit 0
. "$IPKG_INSTROOT/lib/functions.sh"
export root="$IPKG_INSTROOT"
export pkgname=luci-theme-outline
add_group_and_user
default_postinst
[ -n "$IPKG_INSTROOT" ] || /etc/init.d/rpcd reload 2>/dev/null
exit 0
EOF
{ printf '#!/bin/sh\nexport PKG_UPGRADE=1\n'; sed '1d' "$STAGE/post-install"; } > "$STAGE/post-upgrade"
cat > "$STAGE/pre-deinstall" <<'EOF'
#!/bin/sh
[ -s "$IPKG_INSTROOT/lib/functions.sh" ] || exit 0
. "$IPKG_INSTROOT/lib/functions.sh"
export root="$IPKG_INSTROOT"
export pkgname=luci-theme-outline
default_prerm
EOF
"$APK" mkpkg --info 'name:luci-theme-outline' --info "version:$VERSION-r$RELEASE" \
	--info 'arch:noarch' --info 'license:Apache-2.0' \
	--info 'description:Outline local build with LuCI compatibility fixes and Simplified Chinese' \
	--info 'origin:luci-theme-outline' --info 'url:https://github.com/lyq2010/lees-outline' \
	--info 'depends:luci-base>=0 rpcd-mod-ucode>=0 ucode-mod-fs>=0 ucode-mod-uci>=0' \
	--script "post-install:$STAGE/post-install" --script "post-upgrade:$STAGE/post-upgrade" \
	--script "pre-deinstall:$STAGE/pre-deinstall" --files "$STAGE/files" \
	--output "$OUT/luci-theme-outline-$VERSION-r$RELEASE.apk"
(cd "$OUT" && sha256sum "luci-theme-outline-$VERSION-r$RELEASE.apk" > sha256sums.txt)
printf 'Package: %s\nStaging files retained: %s\n' "$OUT/luci-theme-outline-$VERSION-r$RELEASE.apk" "$STAGE"
