#!/bin/zsh
# Builds "build/Cute Cursor.app" (Apple silicon + Intel).
set -e
cd "${0:A:h}"
APP="build/Cute Cursor.app"; TMP=build/tmp
rm -rf "$APP" $TMP; mkdir -p "$APP/Contents/MacOS" "$APP/Contents/Resources" $TMP
pids=()
for arch in arm64 x86_64; do
  (for c in rig kernels; do xcrun clang -O3 -ffast-math -Wall -target $arch-apple-macos14.0 -c Sources/$c.c -o $TMP/$arch-$c.o || exit 1; done
   
   xcrun swiftc -O -swift-version 5 -target $arch-apple-macos14.0 -import-objc-header Sources/kernels.h Sources/*.swift $TMP/$arch-*.o -o $TMP/$arch) & pids+=$!
done
if [[ ! -f tools/AppIcon.icns || tools/icon.svg -nt tools/AppIcon.icns ]]; then
  (xcrun swift tools/icon.swift tools/icon.svg $TMP/AppIcon.iconset && iconutil -c icns $TMP/AppIcon.iconset -o tools/AppIcon.icns) & pids+=$!
fi
for p in $pids; do wait $p; done
lipo -create $TMP/arm64 $TMP/x86_64 -output "$APP/Contents/MacOS/CuteCursor"
cp -R Resources/ "$APP/Contents/Resources/"
cp tools/AppIcon.icns "$APP/Contents/Resources/"
cp Info.plist "$APP/Contents/"
# JavaScriptCore only compiles to machine code with the allow-jit entitlement (a third of the CPU load).
codesign --force --sign - --options runtime --entitlements tools/entitlements.plist "$APP"
rm -rf $TMP
echo "Built $APP"
