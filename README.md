# DeskWell (ডেস্কওয়েল)

A calm, 100% offline health and screen-time companion built with React, TypeScript, Tailwind CSS, and Recharts. All data stays privately on your device — zero login, zero cloud, zero tracking.

Builds from **one shared web codebase (`src/` → `dist/`)** into **3 cleanly separated platforms**:
- **Windows Electron (`.exe`)** — Classic Setup & Portable
- **Windows Rust / Tauri v2 (`.exe`)** — Ultra-light Setup & Portable (side-by-side ID: `com.deskwell.rust`)
- **Android Capacitor (`.apk`)** — Phone & tablet APK

---

## Clean Modular Project Structure

Each platform is cleanly isolated so you can copy, move, or split any platform into its own repository anytime:

```text
DeskWell/
├── src/                      # Shared React + TypeScript UI (web, Electron, Rust, Android)
│   ├── app-icons/            # 1,198 categorized offline SVG app icons + alias matcher (README inside)
│   ├── components/           # UI pages & components
│   ├── hooks/                # State, idle detection, reminders, timers
│   └── utils/                # Helpers (includes tauriBridge.ts for Rust mode)
├── electron/                 # Classic Windows Electron wrapper (README inside)
├── electron-builder.yml      # Electron packaging config (kept at root for CLI compatibility)
├── src-tauri/                # Ultra-light Windows Rust / Tauri v2 wrapper (README inside)
├── capacitor.config.json     # Android Capacitor config (kept at root; CI creates android/ dynamically)
├── scripts/
│   └── generate-icons.mjs    # Generates icons for Electron, Rust, and Android
└── .github/workflows/
    └── release.yml           # Builds all 5 binaries + SHA-256 checksums in ONE release
```

> **Note for Android:** Do **not** commit a manual `android/` folder unless you switch away from automated `npx cap add android` in `.github/workflows/release.yml`. To move Android to its own repo, copy `capacitor.config.json`, `scripts/generate-icons.mjs`, and `dist/`.

---

## Automated GitHub Releases (5 Files Together)

Push a version tag to build **Electron EXEs + Rust EXEs + Android APK** together inside one GitHub Release:

```bash
git add .
git commit -m "chore: release v1.0.2"
git tag v1.0.2
git push origin main
git push origin v1.0.2
```

Artifacts published per release:
1. `DeskWell-Setup-<ver>.exe` & `DeskWell-Portable-<ver>.exe` (Electron)
2. `DeskWell-Rust-Setup-<ver>.exe` & `DeskWell-Rust-Portable-<ver>.exe` (Tauri v2 / Rust)
3. `DeskWell-<ver>.apk` (Android Capacitor)
4. `checksums-sha256.txt` (combined SHA-256 hashes)

See [`RELEASE_GUIDE.md`](./RELEASE_GUIDE.md) for the full step-by-step guide in **English & বাংলা**.

---

## Local Development

```bash
npm install
npm run dev      # Start Vite dev server on port 3000
npm run build    # Build production web bundle to dist/
npm run lint     # Type-check with TypeScript
```

To regenerate icons for Electron, Rust (`src-tauri/icons/`), and Android:
```bash
node scripts/generate-icons.mjs
```
