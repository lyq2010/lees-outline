#!/bin/sh
# Offline installer tests: no package manager or network mutation.
set -eu
root=$(CDPATH='' cd -- "$(dirname "$0")/../.." && pwd)
work=$(mktemp -d "${TMPDIR:-/tmp}/outline-installer-test.XXXXXX")
trap 'rm -rf "$work"' EXIT
mkdir -p "$work/bin" "$work/data"
for tool in awk sha256sum mktemp rm cp; do
	ln -s "$(command -v "$tool")" "$work/bin/$tool"
done
cat > "$work/bin/id" <<'EOF'
#!/bin/sh
echo 0
EOF
cat > "$work/bin/uci" <<'EOF'
#!/bin/sh
exit 0
EOF
cat > "$work/bin/curl" <<'EOF'
#!/bin/sh
while [ "$#" -gt 0 ]; do
	case "$1" in -o|-O) shift; dest=$1 ;; https://*) url=$1 ;; esac
	shift
done
printf '%s\n' "$url" >> "$FETCH_LOG"
cp "$FIXTURE/${url##*/}" "$dest"
EOF
cat > "$work/manager" <<'EOF'
#!/bin/sh
if [ "${1:-}" = --version ]; then echo 'apk-tools 3.0.5'; exit 0; fi
printf '%s\n' "$*" >> "$INSTALL_LOG"
exit "${INSTALL_EXIT:-0}"
EOF
chmod +x "$work/bin/id" "$work/bin/uci" "$work/bin/curl" "$work/manager"
printf 'test package bytes\n' > "$work/data/luci-theme-outline-2.0.0-r1.apk"
printf 'test IPK bytes\n' > "$work/data/luci-theme-outline_2.0.0-r1_all.ipk"
(cd "$work/data" && sha256sum ./*.apk ./*.ipk | sed 's|  ./|  |') > "$work/data/sha256sums.txt"
cp "$work/manager" "$work/bin/apk"
run() {
	PATH="$work/bin" FIXTURE="$work/data" INSTALL_LOG="$work/install.log" FETCH_LOG="$work/fetch.log" \
		/bin/sh "$root/install.sh" > "$work/output.log" 2>&1
}
run
grep -q '^add --allow-untrusted .*luci-theme-outline-2.0.0-r1.apk$' "$work/install.log"
grep -q 'https://github.com/lyq2010/lees-outline/releases/download/v2.0.0/' "$work/fetch.log"
echo 'PASS: APK selection and SHA256 verification'
mv "$work/bin/apk" "$work/bin/opkg"
: > "$work/install.log"
run
grep -q '^install .*luci-theme-outline_2.0.0-r1_all.ipk$' "$work/install.log"
echo 'PASS: IPK selection and SHA256 verification'
: > "$work/install.log"
printf 'corrupted\n' >> "$work/data/luci-theme-outline_2.0.0-r1_all.ipk"
if run; then echo 'FAIL: corrupt package accepted'; exit 1; fi
[ ! -s "$work/install.log" ]
echo 'PASS: corrupt package blocked before installation'
: > "$work/data/sha256sums.txt"
if run; then echo 'FAIL: missing checksum accepted'; exit 1; fi
[ ! -s "$work/install.log" ]
echo 'PASS: missing checksum blocked before installation'
sha256sum "$work/data/luci-theme-outline_2.0.0-r1_all.ipk" | sed "s|$work/data/||" > "$work/data/sha256sums.txt"
INSTALL_EXIT=42; export INSTALL_EXIT
if run; then echo 'FAIL: package manager error hidden'; exit 1; fi
grep -q '^install ' "$work/install.log"
! grep -q '安装完成' "$work/output.log"
echo 'PASS: package manager failure propagated'
