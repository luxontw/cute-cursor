# Cute Cursor  [![macOS 14+](https://img.shields.io/badge/macOS-14%2B-black)](#安裝)

[English](README.md) | Chinese

> [!IMPORTANT]
> Copyright (c) 2026 [@luxontw](https://github.com/luxontw)。保留所有權利。

## 安裝

> [!NOTE]
> 需要 macOS 14 以上，支援 Apple 晶片與 Intel。

**安裝**：在這個 Repo 的資料夾用「終端機」執行下面的指令，會編譯 App、裝到「應用程式」目錄並開啟。

```sh
bash build.sh
```

**更新**：重新執行一次指令即可。

## 完整移除

在設定關掉「登入時開啟」並按「結束 Cute Cursor」，再刪除 `Cute Cursor.app` 和
`~/Library/Preferences/local.cute-cursor.cat.plist`。

## 使用方式

貓咪會在整個桌面上跟著游標走，點擊仍會傳到下方的視窗。

- 按左鍵會用左手揮拍，按右鍵用右手，按中鍵用雙手
- 拖曳時貓咪會伸展，拖曳毛線球可以讓牠叼著走
- 滾動時貓咪會翻滾
- 游標輕輕來回移動時貓咪會打呼，用力搖晃則會暈倒
- 游標靜止一段時間後，貓咪會躺下睡覺
- 再次開啟 App 會顯示設定：登入時開啟、幀率、大小、聲音、毛線球等
- 點擊選單列的貓咪圖示，可以播放動作，或讓貓咪離開、回來

介面有英文和繁體中文，會跟著系統語言切換。

## 開發

> [!NOTE]
> 需要 Xcode 或命令列工具（`xcode-select --install`）。

### 專案架構

```text
build.sh          編譯、安裝、啟動
scripts/          建立 macOS App、製作 dmg、產生 Release 說明和 App 圖示
Resources/
  AppIcon/        App 圖示資源
  Localization/   介面文字
  engine.js       姿勢、骨架、動作與行為
  host.js         主迴圈：開場、毛線球、揮拍水波、指標圓點
  sounds/         音效
Sources/
  App.swift       App 主體、選單、輸入
  Settings.swift  設定視窗、登入時開啟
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

編譯後會將應用程式裝到 `/Applications/Cute Cursor.app`（沒有寫入權限時則裝到 `~/Applications` 目錄）。

```sh
bash scripts/package.sh
```

在 `dist/` 產生通用版 `CuteCursor.dmg` 和 `CuteCursor.zip`。App 沒有經過 Apple 驗證，
在另一台 Mac 首次開啟前請執行一次 `xattr -dr com.apple.quarantine "/Applications/Cute Cursor.app"`。

### 新增語言

把 `Resources/Localization/en.lproj` 複製成新語言的資料夾（例如 `ja.lproj`），再翻譯 `Localizable.strings`。
缺少任何字串時，編譯會停止並列出缺少的項目。

### 檢查繪製結果

```sh
"/Applications/Cute Cursor.app/Contents/MacOS/CuteCursor" --sheet out.png
```

不開啟視窗，把每個動作的八個影格畫成一張圖。
加上 `--reference` 會改用原始 JavaScript 繪製，修改 C 程式後請比對兩張圖；
`--yaw`（角度）和 `--scale` 可以改變貓咪的方向與大小。

---
<p align="center">
  <img src="Resources/AppIcon/AppIcon.png" alt="Cute Cursor icon" height="150">
  <br>
  在 Mac 桌面上跟著游標走的黑貓。
</p>
