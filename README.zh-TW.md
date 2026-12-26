# Cute Cursor  [![macOS 14+](https://img.shields.io/badge/macOS-14%2B-black)](#安裝)

[English](README.md) | Chinese

> [!IMPORTANT]
> Copyright (c) 2026 [@luxontw](https://github.com/luxontw)。保留所有權利。

## 安裝

> [!NOTE]
> 需要 macOS 14 以上，支援 Apple 晶片與 Intel。

**安裝**：[從原始碼編譯](#從原始碼編譯)，把 `build/Cute Cursor.app` 放到「應用程式」目錄。

**更新**：結束 App，重新編譯後放到「應用程式」目錄覆蓋舊版。

## 完整移除

在選單關掉「登入時自動開啟」並按「結束 Cute Cursor」，再刪除 `Cute Cursor.app` 和
`~/Library/Preferences/local.cute-cursor.cat.plist`。

## 使用方式

貓咪會在整個桌面上跟著游標走，點擊仍會傳到下方的視窗。

- 按左鍵會用左手揮拍，按右鍵用右手，按中鍵用雙手
- 拖曳時貓咪會伸展，拖曳毛線球可以讓牠叼著走
- 滾動時貓咪會翻滾
- 游標輕輕來回移動時貓咪會打呼，用力搖晃則會暈倒
- 游標靜止一段時間後，貓咪會躺下睡覺
- 點擊選單列的貓咪圖示，可以播放動作、調整大小，以及開關聲音、毛線球和隱藏系統游標

## 開發

> [!NOTE]
> 需要 Xcode 或命令列工具（`xcode-select --install`）。

### 專案架構

```text
build.sh          編譯並簽署通用版 App
tools/            App 圖示與產生工具、權限設定
Resources/
  engine.js       姿勢、骨架、動作與行為
  host.js         主迴圈：開場、毛線球、揮拍水波、指標圓點
  sounds/         音效
Sources/
  App.swift       App 主體、選單、輸入
  Engine.swift    執行 JavaScript 並繪製每一幀
  Overlay.swift   每個螢幕上可穿透點擊的視窗
  Rest.swift      錄製睡覺循環，交給系統播放
  rig.c           以 C 實作的骨架、身形與臉部
  kernels.c       以 C 實作的輪廓、細線、陰影與填色
  Sound.swift     音效
```

### 從原始碼編譯

```sh
bash build.sh
```

編譯後會產生 `build/Cute Cursor.app`。

### 檢查繪製結果

```sh
"build/Cute Cursor.app/Contents/MacOS/CuteCursor" --sheet out.png
```

不開啟視窗，把每個動作的八個影格畫成一張圖。
加上 `--reference` 會改用原始 JavaScript 繪製，修改 C 程式後請比對兩張圖；
`--yaw`（角度）和 `--scale` 可以改變貓咪的方向與大小。

---
<p align="center">
  <img src="tools/icon.svg" alt="Cute Cursor icon" height="150">
  <br>
  在 Mac 桌面上跟著游標走的黑貓。
</p>
