# DeskWell Offline App Icons (`src/app-icons`)

This folder holds **1,198** bundled offline **vector SVG** app icons stored losslessly inside **8 categorized JSON files** (`categories/*.json`, ~2.4 MB total raw).

Why JSON instead of 1,198 separate `.svg` files?
- **100% lossless vector SVG quality** — exact raw `<svg>...</svg>` markup is preserved unchanged.
- **Fast GitHub sync & builds** — only **8 files** instead of 1,198 tiny files (prevents GitHub API timeouts).
- **Zero network requests** and zero external icon CDN calls.

## Category Files (`categories/`)

| File | Count | Size | What's inside |
| :--- | ---: | ---: | :--- |
| `categories/gaming.json` | 207 | 228 KB | Steam, Epic Games, launchers, gaming tools, and popular PC games played in Bangladesh (GTA V, FiveM, RDR2, Valorant, CS2, Delta Force, PUBG, Fortnite, Rocket League, FC 24/25, eFootball, Elden Ring, Cyberpunk 2077, Black Myth: Wukong, Genshin Impact, Hogwarts Legacy, ETS2, etc.) |
| `categories/creative-media.json` | 183 | 185 KB | Video, photo, audio, 3D, design, CAD & streaming (Adobe CC, DaVinci Resolve, CapCut, Blender, FL Studio, Ableton Live, OBS, Audacity, Canva, Figma, VLC, Chorki, Hoichoi, Toffee, etc.) |
| `categories/browsers.json` | 23 | 40 KB | Chrome, Edge, Firefox, Brave, Opera, Opera GX, Arc, Vivaldi, Tor, Zen, Floorp, LibreWolf, etc. |
| `categories/social-communication.json` | 62 | — | WhatsApp, WhatsApp Web, Discord, Telegram, Messenger, imo, Slack, Zoom, Teams, Phone Link, social & email clients |
| `categories/productivity-office.json` | 129 | 140 KB | Microsoft Office, WPS Office, LibreOffice, Notion, Obsidian, Google Workspace, PDF tools, cloud drives, password managers, Avro/Bijoy |
| `categories/development-ai.json` | 302 | 412 KB | AI assistants (ChatGPT, Claude, Gemini, Google AI Studio, Antigravity, DeepSeek, Grok, ComfyUI), VS Code, Cursor, JetBrains, Git, Docker, languages, DBs & cloud |
| `categories/system-utilities.json` | 205 | 260 KB | DeskWell itself, Windows built-ins, Linux distros, terminals, VPNs, antivirus, remote desktop, downloaders, archives, MSI Afterburner, HWiNFO, CPU-Z/GPU-Z, AMD/ASUS/hardware suites |
| `categories/apps-services.json` | 87 | 109 KB | Education, freelancing (Upwork, Fiverr), shopping, finance, travel, regional Bangladesh apps (bKash, Nagad, Daraz, Pathao, Foodpanda) & services |

## How to Add a New Icon Later

1. Open the matching file in `categories/` (for example `categories/gaming.json`).
2. Add a new key with the raw `<svg>...</svg>` text (escape double quotes `"` as `\"` inside JSON):
   ```json
   "mygame": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 64 64\">...</svg>"
   ```
3. *(Optional)* If the Windows `.exe` name is different from the key, add an alias inside `APP_ALIASES` in `useAppIcons.ts`.

Vite automatically loads every `categories/*.json` file — no extra imports needed.

## How DeskWell Picks an App Icon

1. For **DeskWell** / **DeskWell (Rust)** itself → always shows `deskwell` from `categories/system-utilities.json`.
2. **Bundled SVG icon pack** (`categories/*.json`) → crisp across Web, Electron, and Rust, avoiding blank/broken icons from protected `WindowsApps` packages (like WhatsApp).
3. **Native OS-extracted icon** (Electron & Rust Desktop) → extracts the real `.exe` icon automatically in the background whenever no bundled SVG exists (Steam games, custom apps, installers, etc.) and caches it locally.
4. **Fallback glyph** → shows a `Gamepad2` icon for likely game executables or an `AppWindow` glyph otherwise.
