# DeskWell Release Guide (রিলিজ নির্দেশিকা)

This guide explains how to build and release **both Windows (`.exe`) and Android (`.apk`)** together inside a single GitHub Release using a git tag.

---

## বাংলায় সংক্ষিপ্ত নির্দেশিকা (Bengali Guide)

### ১. একবারে ট্যাগ দিয়ে নতুন রিলিজ তৈরি করা
কোড GitHub-এ push করার পর শুধু এই ২টি কমান্ড চালালেই অটোমেটিক রিলিজ তৈরি হয়ে যাবে:

```bash
git tag v1.0.0
git push origin v1.0.0
```

এরপর GitHub-এর **Actions** ট্যাবে গেলে দেখবেন একসাথে ৩টি ধাপ চলছে:
1. **Build Windows (`.exe`)**: `DeskWell-Setup-1.0.0.exe` (ইনস্টলার) ও `DeskWell-Portable-1.0.0.exe` (পোর্টেবল) তৈরি করে।
2. **Build Android (`.apk`)**: Capacitor দিয়ে `DeskWell-1.0.0.apk` তৈরি করে।
3. **Publish Unified GitHub Release**: সবগুলো ফাইল + `checksums-sha256.txt` একসাথে **একটাই Release পেজে** আপলোড করে দেয় (বাংলা ও ইংরেজি নোটসহ)।

> **পরবর্তী ভার্সন** ছাড়তে চাইলে শুধু ট্যাগ নম্বর বাড়াবেন — যেমন `v1.0.1`, `v1.1.0`, `v2.0.0`।  
> বিটা ভার্সনের জন্য `v1.0.0-beta.1` ব্যবহার করলে GitHub সেটি অটোমেটিক **Pre-release** হিসেবে মার্ক করবে।

### ২. ম্যানুয়ালি টেস্ট বিল্ড চালানো
ট্যাগ না দিয়েও টেস্ট করতে চাইলে:
1. GitHub রিপোর **Actions** ট্যাবে যান।
2. **Build & Release (Windows EXE + Android APK)** সিলেক্ট করুন।
3. **Run workflow** বাটনে ক্লিক করে ভার্সন লিখে রান করুন।

### ৩. ডাউনলোড ও ইনস্টল সতর্কবার্তা সম্পর্কে
- **Windows SmartScreen ওয়ার্নিং**: ফ্রি/আনসাইনড `.exe` প্রথমবার ওপেন করলে Windows *“Windows protected your PC”* দেখাতে পারে। সেক্ষেত্রে **More info → Run anyway** ক্লিক করুন। ভবিষ্যতে কোড-সাইনিং সার্টিফিকেট নিলে (`CSC_LINK` + `CSC_KEY_PASSWORD`) এই ওয়ার্নিং আর দেখাবে না।
- **Android APK ইনস্টল**: কোনো Secret না দিলেও GitHub Actions ইনস্টলযোগ্য debug-signed APK বানিয়ে দেবে। ফোনে ইনস্টল করার সময় অনুমতি চাইলে **Install unknown apps** অন করে দিন।

---

## English Quick Reference

### Publish a Unified Tag Release
```bash
git tag v1.0.0
git push origin v1.0.0
```
Wait for the workflow to finish in the **Actions** tab, then visit the **Releases** page. Every release includes:
- `DeskWell-Setup-<version>.exe` (Windows x64 NSIS installer, auto-starts silently on PC boot, minimizes to system tray)
- `DeskWell-Portable-<version>.exe` (Windows x64 portable executable)
- `DeskWell-<version>.apk` (Android installable APK built with Capacitor)
- `checksums-sha256.txt` (SHA-256 verification hashes)

### Optional Code-Signing Secrets
Go to **Repository Settings → Secrets and variables → Actions** and add any of these if you want signed production builds:

- **Windows**: `CSC_LINK` (base64 `.pfx`) and `CSC_KEY_PASSWORD`
- **Android**: `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`

To generate a base64 keystore on macOS/Linux:
```bash
base64 -w 0 release-keystore.jks
```
To generate a base64 keystore on Windows PowerShell:
```powershell
[Convert]::ToBase64String([IO.File]::ReadAllBytes("release-keystore.jks"))
```

### Important Note for Tag Versions
Android `versionCode` is automatically calculated from semver (`MAJOR * 10000 + MINOR * 100 + PATCH`), so always bump your tag version (e.g., `v1.0.0` → `v1.0.1` → `v1.1.0`) so Android users can update in-place cleanly.
