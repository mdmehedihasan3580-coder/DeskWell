/**
 * Zero-dependency icon generator for DeskWell (ডেস্কওয়েল).
 * Generates:
 *  - build/icon.png (256x256 PNG for Electron tray/window & Linux)
 *  - build/icon.ico (256x256 PNG-in-ICO for Windows installer & EXE)
 *  - build/icon-512.png (512x512 PNG for Play Store / marketing / splash)
 *  - public/favicon.png (64x64), public/icon-192.png, public/icon-512.png (Web / PWA)
 *  - build/android/mipmap-{mdpi,hdpi,xhdpi,xxhdpi,xxxhdpi}/ic_launcher*.png
 */

import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const ROOT = process.cwd();
const BUILD_DIR = path.join(ROOT, 'build');

// Precomputed CRC32 table for valid PNG chunks
const CRC_TABLE = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) {
    c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  CRC_TABLE[n] = c >>> 0;
}

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function encodePNG(width, height, rgba) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0; // compression
  ihdr[11] = 0; // filter
  ihdr[12] = 0; // interlace

  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    const rowStart = y * (stride + 1);
    raw[rowStart] = 0; // filter type: None
    rgba.copy(raw, rowStart + 1, y * stride, (y + 1) * stride);
  }

  const idat = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([sig, pngChunk('IHDR', ihdr), pngChunk('IDAT', idat), pngChunk('IEND', Buffer.alloc(0))]);
}

function encodeBmpDibForIco(size, rgba) {
  // Classic 32-bit BGRA uncompressed BMP/DIB with 1-bit AND mask (works with every NSIS/winres/Windows version)
  const headerSize = 40;
  const xorSize = size * size * 4;
  const andStride = Math.ceil(size / 32) * 4;
  const andSize = andStride * size;
  const buf = Buffer.alloc(headerSize + xorSize + andSize);

  // BITMAPINFOHEADER
  buf.writeUInt32LE(headerSize, 0); // biSize
  buf.writeInt32LE(size, 4); // biWidth
  buf.writeInt32LE(size * 2, 8); // biHeight (doubled for XOR + AND masks)
  buf.writeUInt16LE(1, 12); // biPlanes
  buf.writeUInt16LE(32, 14); // biBitCount
  buf.writeUInt32LE(0, 16); // biCompression (BI_RGB)
  buf.writeUInt32LE(xorSize + andSize, 20); // biSizeImage

  // Bottom-up BGRA pixels (XOR mask)
  let xorOff = headerSize;
  for (let y = size - 1; y >= 0; y--) {
    for (let x = 0; x < size; x++) {
      const src = (y * size + x) * 4;
      buf[xorOff++] = rgba[src + 2]; // B
      buf[xorOff++] = rgba[src + 1]; // G
      buf[xorOff++] = rgba[src]; // R
      buf[xorOff++] = rgba[src + 3]; // A
    }
  }

  // Bottom-up 1-bit AND mask (1 = transparent where alpha == 0)
  const andBase = headerSize + xorSize;
  for (let y = size - 1; y >= 0; y--) {
    const rowOff = andBase + (size - 1 - y) * andStride;
    for (let x = 0; x < size; x++) {
      const alpha = rgba[(y * size + x) * 4 + 3];
      if (alpha === 0) {
        const byteIdx = rowOff + (x >> 3);
        buf[byteIdx] |= 0x80 >> (x & 7);
      }
    }
  }

  return buf;
}

function buildIco(entries) {
  // Hybrid Windows ICO: uncompressed 32-bit DIB for <=64px (universal NSIS/Explorer compat)
  // and crisp PNG-in-ICO for 128px/256px (Vista+ high-DPI, compact size).
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0); // reserved
  header.writeUInt16LE(1, 2); // type: icon
  header.writeUInt16LE(entries.length, 4); // image count

  const dirBuffers = [];
  let offset = header.length + entries.length * 16;

  for (const { size, data } of entries) {
    const entry = Buffer.alloc(16);
    entry[0] = size >= 256 ? 0 : size; // width (0 means 256)
    entry[1] = size >= 256 ? 0 : size; // height (0 means 256)
    entry[2] = 0; // color palette
    entry[3] = 0; // reserved
    entry.writeUInt16LE(1, 4); // color planes
    entry.writeUInt16LE(32, 6); // bits per pixel
    entry.writeUInt32LE(data.length, 8); // size of image data
    entry.writeUInt32LE(offset, 12); // offset
    dirBuffers.push(entry);
    offset += data.length;
  }

  return Buffer.concat([header, ...dirBuffers, ...entries.map((e) => e.data)]);
}

function clamp(v, min = 0, max = 1) {
  return Math.max(min, Math.min(max, v));
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function smoothstep(edge0, edge1, x) {
  const t = clamp((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

// Signed distance to a rounded rectangle centered at origin
function sdRoundRect(px, py, hw, hh, r) {
  const qx = Math.abs(px) - hw + r;
  const qy = Math.abs(py) - hh + r;
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r;
}

// Distance from point P to segment AB
function distToSegment(px, py, ax, ay, bx, by) {
  const pax = px - ax;
  const pay = py - ay;
  const bax = bx - ax;
  const bay = by - ay;
  const h = clamp((pax * bax + pay * bay) / (bax * bax + bay * bay));
  return Math.hypot(pax - bax * h, pay - bay * h);
}

function blendOver(rgba, idx, r, g, b, a) {
  const sa = clamp(a);
  if (sa <= 0) return;
  const da = rgba[idx + 3] / 255;
  const outA = sa + da * (1 - sa);
  if (outA <= 0) return;
  rgba[idx] = Math.round((r * sa + rgba[idx] * da * (1 - sa)) / outA);
  rgba[idx + 1] = Math.round((g * sa + rgba[idx + 1] * da * (1 - sa)) / outA);
  rgba[idx + 2] = Math.round((b * sa + rgba[idx + 2] * da * (1 - sa)) / outA);
  rgba[idx + 3] = Math.round(outA * 255);
}

/**
 * Renders the DeskWell emblem at the given pixel size.
 * @param {number} size
 * @param {boolean} roundMask When true, clips to a circle (Android round launcher icon)
 */
function renderIconRgba(size, roundMask = false) {
  const rgba = Buffer.alloc(size * size * 4);
  const aa = 1.6 / size; // normalized anti-aliasing width

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      // Normalized coordinates [-0.5, 0.5]
      const u = (x + 0.5) / size - 0.5;
      const v = (y + 0.5) / size - 0.5;
      const idx = (y * size + x) * 4;

      // 1. Background badge (rounded square or circle)
      const bgDist = roundMask
        ? Math.hypot(u, v) - 0.465
        : sdRoundRect(u, v, 0.46, 0.46, 0.14);
      const bgAlpha = 1 - smoothstep(-aa, aa, bgDist);
      if (bgAlpha <= 0) continue;

      // Diagonal teal -> emerald -> sky gradient
      const gradT = clamp((u + 0.5) * 0.58 + (v + 0.5) * 0.42);
      const baseR = lerp(13, 2, gradT);   // #0d9488 -> #0284c7
      const baseG = lerp(148, 132, gradT);
      const baseB = lerp(136, 199, gradT);

      // Soft top-left inner glow for modern depth
      const glowD = Math.hypot(u + 0.18, v + 0.22);
      const glow = Math.pow(clamp(1 - glowD / 0.65), 2) * 0.22;
      const r = clamp(baseR + 120 * glow, 0, 255);
      const g = clamp(baseG + 140 * glow, 0, 255);
      const b = clamp(baseB + 115 * glow, 0, 255);
      blendOver(rgba, idx, r, g, b, bgAlpha);

      // 2. Subtle frosted inner ring backdrop
      const discDist = Math.hypot(u, v) - 0.285;
      const discAlpha = (1 - smoothstep(-aa, aa, discDist)) * 0.14;
      blendOver(rgba, idx, 255, 255, 255, discAlpha);

      // 3. Outer white wellness clock ring (with a small modern gap at top-right for the accent drop)
      const ringRadius = 0.245;
      const ringThick = 0.04;
      const distC = Math.hypot(u, v);
      const angle = Math.atan2(v, u); // -PI..PI
      const gapCenter = -Math.PI * 0.26;
      const angleDiff = Math.abs(Math.atan2(Math.sin(angle - gapCenter), Math.cos(angle - gapCenter)));
      const inGap = angleDiff < 0.34;
      if (!inGap) {
        const ringDist = Math.abs(distC - ringRadius) - ringThick / 2;
        const ringAlpha = 1 - smoothstep(-aa, aa, ringDist);
        blendOver(rgba, idx, 255, 255, 255, ringAlpha * 0.96);
      }

      // 4. Rounded cap on ring gap edges for crisp polish
      const cap1Angle = gapCenter - 0.34;
      const cap2Angle = gapCenter + 0.34;
      const cap1D = Math.hypot(u - Math.cos(cap1Angle) * ringRadius, v - Math.sin(cap1Angle) * ringRadius) - ringThick / 2;
      const cap2D = Math.hypot(u - Math.cos(cap2Angle) * ringRadius, v - Math.sin(cap2Angle) * ringRadius) - ringThick / 2;
      blendOver(rgba, idx, 255, 255, 255, (1 - smoothstep(-aa, aa, Math.min(cap1D, cap2D))) * 0.96);

      // 5. Clock hands (12:00 upward + 2:10 friendly balance angle)
      const h1 = distToSegment(u, v, 0, 0, 0, -0.14) - 0.022;
      const h2 = distToSegment(u, v, 0, 0, 0.095, 0.055) - 0.021;
      const handsAlpha = 1 - smoothstep(-aa, aa, Math.min(h1, h2));
      blendOver(rgba, idx, 255, 255, 255, handsAlpha * 0.98);

      // Center pivot dot
      const dotD = Math.hypot(u, v) - 0.032;
      blendOver(rgba, idx, 255, 255, 255, 1 - smoothstep(-aa, aa, dotD));

      // 6. Fresh sky/mint hydration droplet dot sitting in the top-right ring gap
      const dropX = Math.cos(gapCenter) * ringRadius;
      const dropY = Math.sin(gapCenter) * ringRadius;
      const dropD = Math.hypot(u - dropX, v - dropY) - 0.044;
      blendOver(rgba, idx, 167, 243, 208, 1 - smoothstep(-aa, aa, dropD)); // #a7f3d0 mint glow
      const dropInnerD = Math.hypot(u - dropX, v - dropY) - 0.024;
      blendOver(rgba, idx, 255, 255, 255, (1 - smoothstep(-aa, aa, dropInnerD)) * 0.75);
    }
  }

  return rgba;
}

function renderIcon(size, roundMask = false) {
  return encodePNG(size, size, renderIconRgba(size, roundMask));
}

function writeFile(targetPath, buffer) {
  fs.mkdirSync(path.dirname(targetPath), { recursive: true });
  fs.writeFileSync(targetPath, buffer);
}

// Electron & general icons (multi-size ICO: 16, 32, 48, 64, 128, 256)
const rgba16 = renderIconRgba(16, false);
const rgba32 = renderIconRgba(32, false);
const rgba48 = renderIconRgba(48, false);
const rgba64 = renderIconRgba(64, false);
const icon32 = encodePNG(32, 32, rgba32);
const icon64 = encodePNG(64, 64, rgba64);
const icon128 = renderIcon(128, false);
const icon192 = renderIcon(192, false);
const icon256 = renderIcon(256, false);
const icon512 = renderIcon(512, false);
const iconIco = buildIco([
  { size: 16, data: encodeBmpDibForIco(16, rgba16) },
  { size: 32, data: encodeBmpDibForIco(32, rgba32) },
  { size: 48, data: encodeBmpDibForIco(48, rgba48) },
  { size: 64, data: encodeBmpDibForIco(64, rgba64) },
  { size: 128, data: icon128 },
  { size: 256, data: icon256 },
]);

writeFile(path.join(BUILD_DIR, 'icon.png'), icon256);
writeFile(path.join(BUILD_DIR, 'icon-512.png'), icon512);
writeFile(path.join(BUILD_DIR, 'icon.ico'), iconIco);

// Web favicon & PWA manifest icons (relative paths in public/)
const PUBLIC_DIR = path.join(ROOT, 'public');
writeFile(path.join(PUBLIC_DIR, 'favicon.png'), icon64);
writeFile(path.join(PUBLIC_DIR, 'icon-192.png'), icon192);
writeFile(path.join(PUBLIC_DIR, 'icon-512.png'), icon512);

// Android mipmap launcher icons across standard densities
const androidDensities = [
  { folder: 'mipmap-mdpi', size: 48 },
  { folder: 'mipmap-hdpi', size: 72 },
  { folder: 'mipmap-xhdpi', size: 96 },
  { folder: 'mipmap-xxhdpi', size: 144 },
  { folder: 'mipmap-xxxhdpi', size: 192 },
];

for (const { folder, size } of androidDensities) {
  const dir = path.join(BUILD_DIR, 'android', folder);
  writeFile(path.join(dir, 'ic_launcher.png'), renderIcon(size, false));
  writeFile(path.join(dir, 'ic_launcher_round.png'), renderIcon(size, true));
}

// Tauri v2 (Rust) desktop icons
const TAURI_ICON_DIR = path.join(ROOT, 'src-tauri', 'icons');
writeFile(path.join(TAURI_ICON_DIR, '32x32.png'), icon32);
writeFile(path.join(TAURI_ICON_DIR, '128x128.png'), icon128);
writeFile(path.join(TAURI_ICON_DIR, '128x128@2x.png'), icon256);
writeFile(path.join(TAURI_ICON_DIR, 'icon.png'), icon512);
writeFile(path.join(TAURI_ICON_DIR, 'icon.ico'), iconIco);

console.log(
  `DeskWell icons generated: icon.png (${icon256.length}B), icon.ico (${iconIco.length}B), icon-512.png (${icon512.length}B), public PWA icons, Android mipmap densities, and src-tauri icons.`
);
