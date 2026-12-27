#!/bin/bash
# Builds "Cute Cursor.app", signed ad-hoc. build.sh uses it to install on this Mac, scripts/package.sh for GitHub Releases.
#
# usage: scripts/make-bundle.sh OUTPUT.app [--arch ARCH]...
#   --arch ARCH  arm64 or x86_64; give both for a universal app. Default: this Mac's.
#
# The version comes from the VERSION file; the build number is the number of git commits (or $BUILD_NUMBER).
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd -P)"
NAME="Cute Cursor"
VERSION="$(tr -d '[:space:]' < "$ROOT/VERSION")"
BUILD_NUMBER="${BUILD_NUMBER:-$(git -C "$ROOT" rev-list --count HEAD 2>/dev/null || echo 1)}"
MIN_MACOS="14.0"

OUT=""
ARCHS=()
while [ $# -gt 0 ]; do
  case "$1" in
    --arch) ARCHS+=("$2"); shift 2 ;;
    -*) echo "unknown option: $1" >&2; exit 2 ;;
    *) OUT="$1"; shift ;;
  esac
done
if [ -z "$OUT" ]; then
  echo "usage: $0 OUTPUT.app [--arch ARCH]..." >&2
  exit 2
fi
if [ "${#ARCHS[@]}" -eq 0 ]; then ARCHS=("$(uname -m)"); fi

WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT

# The interface text: one folder per language in Resources/Localization (see Sources/Localization.swift).
# Every key the code asks for (always a literal: localized("...")) must be in every language.
LOCALIZATION="$ROOT/Resources/Localization"
LANGUAGES=()
for DIR in "$LOCALIZATION"/*.lproj; do LANGUAGES+=("$(basename "$DIR" .lproj)"); done
strings_keys() { plutil -convert xml1 -o - "$1" | sed -n 's:.*<key>\(.*\)</key>.*:\1:p' | LC_ALL=C sort -u; }
USED_KEYS="$(grep -rhoE 'localized\("[^"]+"' "$ROOT/Sources" | sed -E 's/^localized\("//; s/"$//' | LC_ALL=C sort -u)"
for LANGUAGE in "${LANGUAGES[@]}"; do
  FILE="$LOCALIZATION/$LANGUAGE.lproj/Localizable.strings"
  plutil -lint -s "$FILE"
  MISSING="$(LC_ALL=C comm -23 <(echo "$USED_KEYS") <(strings_keys "$FILE"))"
  if [ -n "$MISSING" ]; then
    echo "❌ missing in $LANGUAGE.lproj/Localizable.strings:" $MISSING >&2
    exit 1
  fi
done
echo "✅ text in ${LANGUAGES[*]} ($(echo "$USED_KEYS" | wc -l | tr -d ' ') keys)"

echo "== compiling for ${ARCHS[*]} (version $VERSION, build $BUILD_NUMBER)"
compile() { # $1 = architecture
  local target="$1-apple-macos$MIN_MACOS" file
  for file in rig kernels; do
    xcrun clang -O3 -ffast-math -Wall -target "$target" -c "$ROOT/Sources/$file.c" -o "$WORK/$1-$file.o" || return 1
  done
  xcrun swiftc -O -swift-version 5 -target "$target" -import-objc-header "$ROOT/Sources/kernels.h" \
    "$ROOT"/Sources/*.swift "$WORK/$1-rig.o" "$WORK/$1-kernels.o" -o "$WORK/CuteCursor-$1"
}
JOBS=()
BINARIES=()
for ARCH in "${ARCHS[@]}"; do
  compile "$ARCH" & JOBS+=($!)
  BINARIES+=("$WORK/CuteCursor-$ARCH")
done
for JOB in "${JOBS[@]}"; do wait "$JOB"; done

rm -rf "$OUT"
mkdir -p "$OUT/Contents/MacOS" "$OUT/Contents/Resources"
lipo -create -output "$OUT/Contents/MacOS/CuteCursor" "${BINARIES[@]}"
echo "✅ compiled ($(lipo -archs "$OUT/Contents/MacOS/CuteCursor"))"
cp -R "$ROOT"/Resources/{engine.js,host.js,menubar.svg,sounds} "$ROOT/Resources/AppIcon/AppIcon.icns" "$OUT/Contents/Resources/"
for LANGUAGE in "${LANGUAGES[@]}"; do cp -R "$LOCALIZATION/$LANGUAGE.lproj" "$OUT/Contents/Resources/"; done

cat > "$OUT/Contents/Info.plist" <<PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
	<key>CFBundleDevelopmentRegion</key>
	<string>en</string>
	<key>CFBundleDisplayName</key>
	<string>$NAME</string>
	<key>CFBundleExecutable</key>
	<string>CuteCursor</string>
	<key>CFBundleIconFile</key>
	<string>AppIcon</string>
	<key>CFBundleIdentifier</key>
	<string>local.cute-cursor.cat</string>
	<key>CFBundleInfoDictionaryVersion</key>
	<string>6.0</string>
	<key>CFBundleName</key>
	<string>$NAME</string>
	<key>CFBundlePackageType</key>
	<string>APPL</string>
	<key>CFBundleShortVersionString</key>
	<string>$VERSION</string>
	<key>CFBundleVersion</key>
	<string>$BUILD_NUMBER</string>
	<key>LSApplicationCategoryType</key>
	<string>public.app-category.entertainment</string>
	<key>LSMinimumSystemVersion</key>
	<string>$MIN_MACOS</string>
	<key>LSUIElement</key>
	<true/>
	<key>NSHighResolutionCapable</key>
	<true/>
	<key>NSHumanReadableCopyright</key>
	<string>Copyright © 2026 luxontw. All rights reserved.</string>
</dict>
</plist>
PLIST
plutil -lint -s "$OUT/Contents/Info.plist"

xattr -cr "$OUT" 2>/dev/null || true
# JavaScriptCore only compiles to machine code with the allow-jit entitlement (a third of the CPU load).
codesign --force --sign - --options runtime --entitlements "$ROOT/scripts/entitlements.plist" "$OUT"
echo "✅ signed (ad-hoc)"
