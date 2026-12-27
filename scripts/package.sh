#!/bin/bash
# Makes the files for a GitHub release in dist/: a universal "Cute Cursor.app" (Apple silicon and Intel)
# as CuteCursor.dmg and CuteCursor.zip, plus SHA256SUMS.txt.
# usage: bash scripts/package.sh
#
# Copyright (c) 2026 luxontw.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd -P)"
VERSION="$(tr -d '[:space:]' < "$ROOT/VERSION")"
DIST="$ROOT/dist"

STAGE="$(mktemp -d)"
trap 'rm -rf "$STAGE"' EXIT
APP="$STAGE/Cute Cursor.app"

bash "$ROOT/scripts/make-bundle.sh" "$APP" --arch arm64 --arch x86_64

echo "== checking"
codesign --verify --deep --strict "$APP"

rm -rf "$DIST"
mkdir -p "$DIST"
echo "== zip"
ditto -c -k --keepParent "$APP" "$DIST/CuteCursor.zip"
echo "== dmg"
ln -s /Applications "$STAGE/Applications"
# hdiutil sometimes fails with "Resource busy" on CI machines; try a few times.
for ATTEMPT in 1 2 3 4 5; do
  if hdiutil create -volname "Cute Cursor $VERSION" -srcfolder "$STAGE" -fs HFS+ -format UDZO -ov \
       "$DIST/CuteCursor.dmg"; then
    break
  fi
  if [ "$ATTEMPT" -eq 5 ]; then exit 1; fi
  echo "hdiutil failed, trying again in 5 seconds"
  sleep 5
done
hdiutil verify -quiet "$DIST/CuteCursor.dmg"

(cd "$DIST" && shasum -a 256 CuteCursor.dmg CuteCursor.zip > SHA256SUMS.txt)
echo "✅ Cute Cursor $VERSION in $DIST:"
ls -l "$DIST"
cat "$DIST/SHA256SUMS.txt"
