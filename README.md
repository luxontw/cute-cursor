# Cute Cursor  [![macOS 14+](https://img.shields.io/badge/macOS-14%2B-black)](#install)

English | [Chinese](README.zh-TW.md)

> [!IMPORTANT]
> Copyright (c) 2026 [@luxontw](https://github.com/luxontw). All rights reserved.

## Install

> [!NOTE]
> Requires macOS 14 or later, on Apple silicon or Intel.

**Install**: run this in Terminal from the folder of this repository. It builds the app, installs it in the
Applications folder and opens it.

```sh
bash build.sh
```

**Update**: run the same command again.

## Uninstall

Turn off "Open at Login" in the settings and choose "Quit Cute Cursor", then delete `Cute Cursor.app` and
`~/Library/Preferences/local.cute-cursor.cat.plist`.

## Usage

The cat follows the pointer across the whole desktop. Clicks still reach the windows below.

- Click to swat with the left paw, right-click for the right paw, middle-click for both
- Drag to make the cat stretch, or drag the yarn ball to have it carried along
- Scroll to make the cat roll over
- Move the pointer gently back and forth to make the cat purr, or shake it hard to make it dizzy
- Leave the pointer still and the cat lies down to sleep
- Open the app again to show its settings: Open at Login, frame rate, size, sound, yarn ball and more
- Click the cat in the menu bar to play an action, send the cat away or call it back

The app is in English and Traditional Chinese, and follows the system language.

## Development

> [!NOTE]
> Requires Xcode or the Command Line Tools (`xcode-select --install`).

### Project structure

```text
build.sh          Build, install and launch
scripts/          Build the macOS app, make a disk image, generate release notes and the app icon
Resources/
  AppIcon/        App icon resources
  Localization/   Interface text
  engine.js       Poses, rig, animations and behavior
  host.js         Main loop: intro, yarn ball, swat ripples, pointer dot
  sounds/         Sound effects
Sources/
  App.swift       Entry point of the app, menu, input
  Settings.swift  Settings window, open at login
  Engine.swift    Runs the JavaScript and paints each frame
  Overlay.swift   Click-through windows on every screen
  Rest.swift      Records the sleep loop and lets the system play it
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

```sh
bash scripts/package.sh
```

Makes a universal app in `dist/`, as `CuteCursor.dmg` and `CuteCursor.zip`. The app is not
notarized by Apple, so on another Mac run
`xattr -dr com.apple.quarantine "/Applications/Cute Cursor.app"` once before opening it.

### Adding a language

Copy `Resources/Localization/en.lproj` to a folder for the new language, such as `ja.lproj`, and translate
`Localizable.strings`. The build stops if a text is missing.

### Checking the drawing

```sh
"/Applications/Cute Cursor.app/Contents/MacOS/CuteCursor" --sheet out.png
```

Draws eight frames of every animation into one picture, without opening a window.
Add `--reference` to draw with the original JavaScript instead, and compare the two pictures after changing
the C code. `--yaw` (degrees) and `--scale` change the direction and size of the cat.

---
<p align="center">
  <img src="Resources/AppIcon/AppIcon.png" alt="Cute Cursor icon" height="150">
  <br>
  A black cat that follows the pointer across your Mac's desktop.
</p>
