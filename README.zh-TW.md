# Cute Cursor  [![Build](https://github.com/luxontw/cute-cursor/actions/workflows/build.yml/badge.svg)](https://github.com/luxontw/cute-cursor/actions/workflows/build.yml) [![Latest release](https://img.shields.io/github/v/release/luxontw/cute-cursor)](https://github.com/luxontw/cute-cursor/releases/latest) [![macOS 14+](https://img.shields.io/badge/macOS-14%2B-black)](#下載安裝)

[English](README.md) | Chinese

<p align="center">
  <img src="Resources/demo.gif" alt="貓咪登場、跟著游標走、玩毛線球、打呼，最後睡著" width="720">
</p>

## 下載安裝

> [!NOTE]
> 需要 macOS 14 以上，支援 Apple 晶片與 Intel。

**安裝**：從 [Releases](https://github.com/luxontw/cute-cursor/releases/latest) 下載 **CuteCursor.dmg**，
把 Cute Cursor 放到「應用程式」目錄。

**首次開啟**：App 沒有經過 Apple 驗證，請在「終端機」執行一次：

```sh
xattr -dr com.apple.quarantine "/Applications/Cute Cursor.app"
```

**更新**：結束 App，把新版 Cute Cursor 放到「應用程式」目錄覆蓋舊版，再執行一次上面的指令。

## 以指令安裝

```sh
curl -fL https://github.com/luxontw/cute-cursor/releases/latest/download/CuteCursor.zip -o /tmp/CuteCursor.zip \
  && { pkill -x CuteCursor; sleep 1; rm -rf "/Applications/Cute Cursor.app"; } \
  && ditto -x -k /tmp/CuteCursor.zip /Applications && open "/Applications/Cute Cursor.app"
```

更新時重新執行一次指令即可。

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
scripts/          建立 macOS App、打包 Release 檔案、產生 Release 說明和 App 圖示
Resources/
  AppIcon/        App 圖示資源
  Localization/   介面文字
  demo.gif        README 的展示動畫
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

編譯後會將應用程式裝到 `/Applications/Cute Cursor.app` 目錄（沒有寫入權限時則裝到 `~/Applications` 目錄）。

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
  在桌面上跟著游標走的黑貓。
</p>
