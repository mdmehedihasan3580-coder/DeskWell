# DeskWell Release Guide (রিলিজ নির্দেশিকা)

This guide explains how to build and release **Electron Windows (`.exe`)**, **Rust/Tauri v2 Windows (`.exe`)**, and **Android (`.apk`)** together inside a single GitHub Release using a git tag.

---

## বাংলায় সংক্ষিপ্ত নির্দেশিকা (Bengali Guide)

### ১. একবারে ট্যাগ দিয়ে নতুন রিলিজ তৈরি করা
কোড GitHub-এ push করার পর শুধু এই ২টি কমান্ড চালালেই অটোমেটিক রিলিজ তৈরি হয়ে যাবে:

```bash
git tag v1.0.2
git push origin v1.0.2
```

এরপর GitHub-এর **Actions** ট্যাবে গেলে দেখবেন একসাথে ৪টি ধাপ চলছে:
1. **Build Windows (`.exe`)**: `DeskWell-Setup-<ver>.exe` ও `DeskWell-Portable-<ver>.exe` (Electron)।
2. **Build Windows Rust (`.exe`)**: `DeskWell-Rust-Setup-<ver>.exe` ও `DeskWell-Rust-Portable-<ver>.exe` (Tauri v2 / Rust — অনেক হালকা ও কম RAM)।
3. **Build Android (`.apk`)**: Capacitor দিয়ে `DeskWell-<ver>.apk`।
4. **Publish Unified GitHub Release**: উপরের ৫টি ফাইল + `checksums-sha256.txt` একসাথে **একটাই Release পেজে** আপলোড করে দেয়।

> **পরবর্তী ভার্সন** ছাড়তে চাইলে শুধু ট্যাগ নম্বর বাড়াবেন — যেমন `v1.0.3`, `v1.1.0`, `v2.0.0`।  
> বিটা ভার্সনের জন্য `v1.0.3-beta.1` ব্যবহার করলে GitHub সেটি অটোমেটিক **Pre-release** হিসেবে মার্ক করবে।

### ২. ম্যানুয়ালি টেস্ট বিল্ড চালানো
ট্যাগ না দিয়েও টেস্ট করতে চাইলে:
1. GitHub রিপোর **Actions** ট্যাবে যান।
2. **Build & Release (Electron EXE + Rust EXE + Android APK)** সিলেক্ট করুন।
3. **Run workflow** বাটনে ক্লিক করে ভার্সন লিখে রান করুন।

### ৩. আলাদা প্ল্যাটফর্ম অন্য জায়গায় নিতে চাইলে
- **Electron**: `electron/`, `electron-builder.yml`, `scripts/generate-icons.mjs`, ও `dist/`
- **Rust (Tauri v2)**: `src-tauri/`, `src/utils/tauriBridge.ts`, ও `dist/`
- **Android**: `capacitor.config.json`, `scripts/generate-icons.mjs`, ও `dist/`
- **Offline App Icons (৫৮৭টি)**: `src/app-icons/`

### ৪. ডাউনলোড ও ইনস্টল সতর্কবার্তা সম্পর্কে
- **Windows SmartScreen ওয়ার্নিং**: আনসাইনড `.exe` প্রথমবার ওপেন করলে *“Windows protected your PC”* দেখাতে পারে → **More info → Run anyway** ক্লিক করুন।
- **একসাথে দুটি ডেস্কটপ ভার্সন**: Rust ভার্সনের আইডি (`com.deskwell.rust`) আলাদা হওয়ায় Electron ও Rust দুটিই একসাথে পিসিতে ইনস্টল করে পরীক্ষা করতে পারবেন।
- **Android APK ইনস্টল**: কোনো Secret না দিলেও debug-signed ইনস্টলযোগ্য APK তৈরি হবে; ইনস্টলের সময় **Install unknown apps** অনুমতি দিন।

---

## English Quick Reference

### Publish a Unified Tag Release
```bash
git tag v1.0.2
git push origin v1.0.2
```
Every release includes:
- `DeskWell-Setup-<version>.exe` & `DeskWell-Portable-<version>.exe` (Electron x64)
- `DeskWell-Rust-Setup-<version>.exe` & `DeskWell-Rust-Portable-<version>.exe` (Tauri v2 / Rust x64)
- `DeskWell-<version>.apk` (Android APK via Capacitor)
- `checksums-sha256.txt` (SHA-256 hashes for all 5 binaries)

### Optional Code-Signing Secrets
Under **Repository Settings → Secrets and variables → Actions**:
- **Windows (Electron)**: `CSC_LINK` (base64 `.pfx`), `CSC_KEY_PASSWORD`
- **Android**: `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`

### Note on Tag Versions
Android `versionCode` is calculated from semver (`MAJOR * 10000 + MINOR * 100 + PATCH`), and Tauri/Cargo syncs the base `X.Y.Z` semver automatically. Always bump the tag version for each new release.
