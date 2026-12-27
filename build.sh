#!/bin/bash
# Cute Cursor: builds and installs the app, then starts it.
# usage: bash build.sh (from this folder or by its full path; the folder can be anywhere)
# The version is in VERSION; scripts/package.sh makes the universal build for GitHub Releases.
set -euo pipefail

SRC="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd -P)"
if ! xcrun --find swiftc >/dev/null 2>&1; then
  echo "❌ Can't find the Swift compiler. Run xcode-select --install, then run this again."
  exit 1
fi

if [ -w /Applications ]; then
  DEST="/Applications"
else
  DEST="$HOME/Applications"
  mkdir -p "$DEST"
  echo "⚠️ No write access to /Applications; installing in ${DEST} instead"
fi
APP="$DEST/Cute Cursor.app"
BUILD="$SRC/build/Cute Cursor.app"

echo "== Cute Cursor $(tr -d '[:space:]' < "$SRC/VERSION")"
bash "$SRC/scripts/make-bundle.sh" "$BUILD"

if pkill -x CuteCursor 2>/dev/null; then
  echo "stopped the running Cute Cursor"
  sleep 1
fi
rm -rf "$APP"
mv "$BUILD" "$APP"
echo "✅ installed $APP"
open "$APP"
