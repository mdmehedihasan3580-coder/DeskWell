# DeskWell — Rust / Tauri v2 Desktop (`src-tauri/`)

This folder contains the ultra-light **Windows Rust (Tauri v2)** desktop wrapper for DeskWell. It uses a separate identifier (`com.deskwell.rust`) so it can be installed side-by-side with the classic Electron build.

## Files Included
- `Cargo.toml` — Rust dependencies & size-optimized release profile
- `build.rs` — Tauri build script
- `tauri.conf.json` — App name (`DeskWell (Rust)`), identifier, window config, NSIS target
- `capabilities/default.json` — Window & autostart permissions
- `icons/` — Pre-generated RGBA PNGs (`32x32`, `128x128`, `128x128@2x`, `icon.png`) & 6-size `icon.ico`
- `src/main.rs` — Native Win32 idle time, uptime, active-app tracking (including UWP/Store apps), system tray, autostart, file dialogs, uninstaller

## Using Rust (Tauri v2) Separately
If you ever move the Rust desktop app to its own repository, copy:
1. This entire `src-tauri/` folder
2. `src/utils/tauriBridge.ts` (zero-dependency web bridge; call `installTauriDesktopBridge()` in `main.tsx`)
3. Your built web bundle in `dist/` (from `npm run build`)

No Electron or Android files are required by Tauri/Rust.
