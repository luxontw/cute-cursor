# Cute Cursor  [![macOS 14+](https://img.shields.io/badge/macOS-14%2B-black)](#install)

English | [Chinese](README.zh-TW.md)

> [!IMPORTANT]
> Copyright (c) 2026 [@luxontw](https://github.com/luxontw). All rights reserved.

## Install

> [!NOTE]
> Requires macOS 14 or later, on Apple silicon or Intel.

**Install**: [build the app from source](#building-from-source) and move `build/Cute Cursor.app` to the
Applications folder.

**Update**: quit the app, build it again and replace the old version in the Applications folder.

## Uninstall

Turn off "登入時自動開啟" (Open at Login) in the menu and choose "結束 Cute Cursor" (Quit), then delete
`Cute Cursor.app` and `~/Library/Preferences/local.cute-cursor.cat.plist`.

## Usage

The cat follows the pointer across the whole desktop. Clicks still reach the windows below.

- Click to swat with the left paw, right-click for the right paw, middle-click for both
- Drag to make the cat stretch, or drag the yarn ball to have it carried along
- Scroll to make the cat roll over
- Move the pointer gently back and forth to make the cat purr, or shake it hard to make it dizzy
- Leave the pointer still and the cat lies down to sleep
- Click the cat in the menu bar to play an action, change the size, or turn the sound, the yarn ball and the
  hidden system pointer on or off (the menu is in Traditional Chinese)

## Development

> [!NOTE]
> Requires Xcode or the Command Line Tools (`xcode-select --install`).

### Project structure

```text
build.sh          Build and sign the universal app
tools/            App icon and its generator, entitlements
Resources/
  engine.js       Poses, rig, animations and behavior
  host.js         Main loop: intro, yarn ball, swat ripples, pointer dot
  sounds/         Sound effects
Sources/
  App.swift       Entry point of the app, menu, input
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

Builds `build/Cute Cursor.app`.

### Checking the drawing

```sh
"build/Cute Cursor.app/Contents/MacOS/CuteCursor" --sheet out.png
```

Draws eight frames of every animation into one picture, without opening a window.
Add `--reference` to draw with the original JavaScript instead, and compare the two pictures after changing
the C code. `--yaw` (degrees) and `--scale` change the direction and size of the cat.

---
<p align="center">
  <img src="tools/icon.svg" alt="Cute Cursor icon" height="150">
  <br>
  A black cat that follows the pointer across your Mac's desktop.
</p>
