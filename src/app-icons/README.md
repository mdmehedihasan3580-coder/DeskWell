# DeskWell Offline App Icons (`src/app-icons`)

This folder holds all **587** bundled offline SVG app icons used as crisp, zero-network fallbacks inside DeskWell (and always used for the DeskWell logo itself).

- **`svg/`** — Individual `.svg` icon files (64×64 rounded tiles, ~672 KB total raw)
- **`useAppIcons.ts`** — Offline lookup and alias matcher (`getBundledAppIconUrl`)

How DeskWell picks an app icon:
1. For **DeskWell** / **DeskWell (Rust)** itself → always shows `svg/deskwell.svg`.
2. For tracked Windows apps → uses the native OS-extracted icon (`app.getFileIcon` / `ExtractAssociatedIcon` / `AppxManifest.xml` PNG fallback for Microsoft Store apps like WhatsApp).
3. If no OS icon is available (Rust lightweight mode, web preview, demo data, or blocked Store icons) → automatically displays the matching icon from `svg/`.
4. Zero internet requests and zero external icon CDN calls.
