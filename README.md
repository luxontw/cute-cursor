# Cute Cursor  [![Build](https://github.com/luxontw/cute-cursor/actions/workflows/build.yml/badge.svg)](https://github.com/luxontw/cute-cursor/actions/workflows/build.yml) [![Latest release](https://img.shields.io/github/v/release/luxontw/cute-cursor)](https://github.com/luxontw/cute-cursor/releases/latest) [![macOS 14+](https://img.shields.io/badge/macOS-14%2B-black)](#download-and-install)

English | [Chinese](README.zh-TW.md)

<p align="center">
  <img src="Resources/demo.gif" alt="The cat wakes up, follows the pointer, plays with the yarn ball, purrs and falls asleep" width="720">
</p>

## Download and install

> [!NOTE]
> Requires macOS 14 or later.

**Install**: download **CuteCursor.dmg** from [Releases](https://github.com/luxontw/cute-cursor/releases/latest)
and move Cute Cursor to the Applications folder.

**First launch**: the app is not notarized by Apple, so run this once in Terminal:

```sh
xattr -dr com.apple.quarantine "/Applications/Cute Cursor.app"
```

**Update**: quit the app, replace the old version in the Applications folder with the new one, and run the
command above again.

## Install with a command

```sh
curl -fL https://github.com/luxontw/cute-cursor/releases/latest/download/CuteCursor.zip -o /tmp/CuteCursor.zip \
  && { pkill -x CuteCursor; sleep 1; rm -rf "/Applications/Cute Cursor.app"; } \
  && ditto -x -k /tmp/CuteCursor.zip /Applications && open "/Applications/Cute Cursor.app"
```

To update, run the same command again.

## Uninstall

Turn off "Open at Login" in the menu bar menu and choose "Quit", then delete `Cute Cursor.app` and
`~/Library/Preferences/local.cute-cursor.cat.plist`.

## Usage

The cat follows the pointer, and clicks go through to the window below.

- Click to swat with the left paw, right-click for the right paw, middle-click for both
- Drag to make the cat stretch, or drag the yarn ball to have it carried along
- Scroll to make the cat roll over
- Move the pointer gently back and forth to make the cat purr, or shake it hard to make it dizzy
- Leave the pointer still and the cat lies down to sleep
- Click the cat in the menu bar to play an action, send the cat away or bring it back, and change the settings

## Development

> [!NOTE]
> Requires Xcode or the Command Line Tools (`xcode-select --install`).

### Project structure

```text
build.sh          Build, install and launch
scripts/          Build the macOS app, package release files, generate release notes and the app icon
Resources/
  AppIcon/        App icon resources
  Localization/   Interface text
  demo.gif        Animation in the README
  engine.js       Poses, rig, animations and behavior
  host.js         Main loop: intro animation, yarn ball, swat ripples, pointer dot
  sounds/         Sound effects
Sources/
  App.swift       Entry point of the app, menu, input
  Settings.swift  Settings, open at login
  Engine.swift    Drawing commands
  Overlay.swift   Transparent windows that show the cat
  Rest.swift      Sleep animation
  rig.c           Skeleton, body and face of the cat in C
  kernels.c       Outline, rim lines, shadow and fill in C
  Sound.swift     Sound effects
```

### Building from source

```sh
bash build.sh
```

Installs the app to `/Applications/Cute Cursor.app` (or to `~/Applications` if `/Applications` isn't
writable).

### Adding a language

Copy `Resources/Localization/en.lproj` to a folder for the new language, such as `ja.lproj`, and translate
`Localizable.strings`. The build stops if any text is missing and lists what is missing.

### Checking the drawing

The original JavaScript and the C code that the app uses must draw the same cat. After changing the C code,
build and install the app again, save one picture from each version, and check that they match.

```sh
APP="/Applications/Cute Cursor.app/Contents/MacOS/CuteCursor"
"$APP" --sheet c.png                 # C
"$APP" --sheet js.png --reference    # JavaScript
```

To check another direction or size, add options such as `--yaw 90` or `--scale 2`.

---
<p align="center">
  <img src="Resources/AppIcon/AppIcon.png" alt="Cute Cursor icon" height="150">
  <br>
  A black cat that follows the pointer across your desktop.
</p>
