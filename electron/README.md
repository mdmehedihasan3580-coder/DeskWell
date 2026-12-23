# DeskWell — Electron Desktop (`electron/`)

This folder contains the classic **Windows Electron** desktop wrapper for DeskWell.

## Files Included
- `main.cjs` — Main process, tray icon, auto-start, OS-wide idle (`powerMonitor`), active-app + UWP icon extraction, file dialogs, uninstaller
- `preload.cjs` — Secure IPC bridge exposing `window.deskwellDesktop`
- `popup-preload.cjs` & `reminder-popup.html` — Floating reminder popup window
- `nsis/` — NSIS installer & clean uninstall scripts (`installer.nsh`, `cleanup-data.ps1`)
- Root config: `../electron-builder.yml`

## Using Electron Separately
If you ever move Electron to its own repository, copy:
1. This `electron/` folder
2. `electron-builder.yml`
3. `scripts/generate-icons.mjs` (generates `build/icon.ico` & `build/icon.png`)
4. Your built web bundle in `dist/` (from `npm run build`)

No Rust or Android files are required by Electron.
