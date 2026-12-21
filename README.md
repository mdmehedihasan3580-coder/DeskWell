# DeskWell (ডেস্কওয়েল)

A calm, modern health and screen-time companion built with React, TypeScript, Tailwind CSS, and Recharts. No backend or login is required—all state is saved locally on your device. Works in browsers, as a **Windows Desktop App (`.exe`)**, and as an **Android App (`.apk`)**.

## Key Features
- **Live Screen-Time Tracking**: Timestamp-based `HH:MM:SS` counter split into Active, Idle, and Break time that survives background tabs, sleep/wake gaps, clock changes, and midnight rollovers.
- **Smart Reminders**: Stand up, Drink water, Eye rest (20-20-20), Stretch, plus unlimited custom reminders with working hours, idle auto-reset, quick Focus/DND toggle, Web Audio chimes, and a calm Done confirmation.
- **24-Hour Daily Timeline**: Color-coded horizontal strip with live NOW marker, hover readout, session table, date picker, and daily limit alerts.
- **History & Insights**: Weekly/monthly gradient charts, water & stand-up streaks, badges, mood check-in, CSV/JSON export, and JSON backup import.
- **Mobile & Desktop Friendly**: Sidebar navigation on desktop, thumb-friendly bottom tab bar on mobile, and responsive frosted modals.
- **Full Bilingual UI**: English and Bengali (`বাংলা`) with optional Bengali numerals and Light / Dark / System themes.
- **Windows Auto-Start & OS-Wide Idle**: Electron wrapper runs in the system tray, auto-starts silently on PC boot, and uses `powerMonitor.getSystemIdleTime()` for system-wide idle detection.

---

## Automated GitHub Releases (Windows `.exe` + Android `.apk` Together)

This repository includes a ready-to-use GitHub Actions workflow (`.github/workflows/release.yml`) that builds **both** the Windows `.exe` (Installer + Portable) and the Android `.apk`, then publishes **everything inside a single GitHub Release** whenever you push a version tag.

### How to Publish a New Release
```bash
git add .
git commit -m "chore: release v1.0.0"
git tag v1.0.0
git push origin main
git push origin v1.0.0
```

Within a few minutes, GitHub Actions will:
1. Build **`DeskWell-Setup-1.0.0.exe`** and **`DeskWell-Portable-1.0.0.exe`** on `windows-latest`.
2. Build **`DeskWell-1.0.0.apk`** on `ubuntu-latest` using Capacitor + Java 21.
3. Combine SHA-256 checksums into **`checksums-sha256.txt`**.
4. Publish **one unified GitHub Release** (`v1.0.0`) containing all files and bilingual (English + বাংলা) installation notes.

You can also run a test build manually from **GitHub → Actions → Build & Release → Run workflow**.

### Optional Signing Secrets
By default, tag releases work immediately with zero setup (unsigned Windows `.exe` + debug-signed installable Android `.apk`). When you're ready to sign releases, add these under **GitHub → Settings → Secrets and variables → Actions**:

| Platform | Secret Name | Purpose |
| :--- | :--- | :--- |
| Windows | `CSC_LINK` | Base64-encoded `.pfx` code-signing certificate |
| Windows | `CSC_KEY_PASSWORD` | Password for the `.pfx` certificate |
| Android | `ANDROID_KEYSTORE_BASE64` | Base64-encoded Android `.jks` / `.keystore` file |
| Android | `ANDROID_KEYSTORE_PASSWORD` | Keystore password |
| Android | `ANDROID_KEY_ALIAS` | Key alias inside the keystore |
| Android | `ANDROID_KEY_PASSWORD` | Key password |

See [`RELEASE_GUIDE.md`](./RELEASE_GUIDE.md) for the full step-by-step guide in **English & বাংলা**.

---

## Local Development

```bash
npm install
npm run dev      # Start Vite dev server on port 3000
npm run build    # Build production web bundle to dist/
npm run lint     # Type-check with TypeScript
```

To regenerate the app icons (`build/icon.png`, `build/icon.ico`, `build/icon-512.png`, and Android `mipmap-*` PNGs):
```bash
node scripts/generate-icons.mjs
```
