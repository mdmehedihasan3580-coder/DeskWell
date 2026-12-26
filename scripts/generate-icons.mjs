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

// Exact DeskWell Jade logo geometry from public/logo.svg (viewBox="0 0 100 100")
// <rect x="0" y="0" width="100" height="100" rx="0" fill="#008477"/>
// <path d="M36 23.8418 A31 31 0 1 0 64 23.8418 M32 40 L50 51.5 L68 40 M50 51.5 V67"
//       fill="none" stroke="#FFFFFF" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round"/>
// <circle cx="50" cy="20" r="6.75" fill="#D5FA42"/>
const ARC_CX = 50;
const ARC_CY = 51.5;
const ARC_R = 31;
const ARC_HALF_STROKE = 3.25;
const ARC_END_Y = 23.8418;
const ARC_GAP_HALF_ANGLE = Math.atan2(14, ARC_CY - ARC_END_Y);
const DOT_CX = 50;
const DOT_CY = 20;
const DOT_R = 6.75;

function sampleLogoPixel(px, py, aa, roundMask) {
  // Background alpha (full-bleed square matching rx="0", or circle for Android round icon)
  let bgAlpha = 1;
  if (roundMask) {
    const bd = Math.hypot(px - 50, py - 50) - 50;
    bgAlpha = 1 - smoothstep(-aa, aa, bd);
    if (bgAlpha <= 0) return [0, 0, 0, 0];
  }

  // Start with solid #008477 brand jade background
  let r = 0;
  let g = 132;
  let b = 119;

  // Open circular arc: M36 23.8418 A31 31 0 1 0 64 23.8418 (round caps)
  const ux = px - ARC_CX;
  const uy = py - ARC_CY;
  const thetaFromTop = Math.atan2(Math.abs(ux), -uy);
  let dArc;
  if (thetaFromTop >= ARC_GAP_HALF_ANGLE) {
    dArc = Math.abs(Math.hypot(ux, uy) - ARC_R);
  } else {
    dArc = Math.min(
      Math.hypot(px - 36, py - ARC_END_Y),
      Math.hypot(px - 64, py - ARC_END_Y)
    );
  }

  // Inner Y/chevron path: M32 40 L50 51.5 L68 40 M50 51.5 V67 (round caps & join)
  const dSeg1 = distToSegment(px, py, 32, 40, 50, 51.5);
  const dSeg2 = distToSegment(px, py, 50, 51.5, 68, 40);
  const dSeg3 = distToSegment(px, py, 50, 51.5, 50, 67);

  const dWhite = Math.min(dArc, dSeg1, dSeg2, dSeg3) - ARC_HALF_STROKE;
  const whiteAlpha = 1 - smoothstep(-aa, aa, dWhite);
  if (whiteAlpha > 0) {
    r = r + (255 - r) * whiteAlpha;
    g = g + (255 - g) * whiteAlpha;
    b = b + (255 - b) * whiteAlpha;
  }

  // Top lime accent circle: cx=50, cy=20, r=6.75, fill=#D5FA42
  const dDot = Math.hypot(px - DOT_CX, py - DOT_CY) - DOT_R;
  const dotAlpha = 1 - smoothstep(-aa, aa, dDot);
  if (dotAlpha > 0) {
    r = r + (213 - r) * dotAlpha;
    g = g + (250 - g) * dotAlpha;
    b = b + (66 - b) * dotAlpha;
  }

  return [r, g, b, bgAlpha];
}

/**
 * Renders the official DeskWell Jade emblem at the given pixel size.
 * @param {number} size
 * @param {boolean} roundMask When true, clips to a circle (Android round launcher icon)
 */
function renderIconRgba(size, roundMask = false) {
  const rgba = Buffer.alloc(size * size * 4);
  // 4x4 supersampling already anti-aliases; keep SDF edge tight so 16px/32px stay crisp
  const samples = size <= 64 ? 4 : 2;
  const aa = 10 / size;
  const invTotal = 1 / (samples * samples);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let sumR = 0;
      let sumG = 0;
      let sumB = 0;
      let sumA = 0;

      for (let sy = 0; sy < samples; sy++) {
        const py = ((y + (sy + 0.5) / samples) / size) * 100;
        for (let sx = 0; sx < samples; sx++) {
          const px = ((x + (sx + 0.5) / samples) / size) * 100;
          const [sr, sg, sb, sa] = sampleLogoPixel(px, py, aa, roundMask);
          sumR += sr * sa;
          sumG += sg * sa;
          sumB += sb * sa;
          sumA += sa;
        }
      }

      const idx = (y * size + x) * 4;
      const outA = sumA * invTotal;
      if (outA <= 0) continue;
      rgba[idx] = Math.round(clamp(sumR / sumA, 0, 255));
      rgba[idx + 1] = Math.round(clamp(sumG / sumA, 0, 255));
      rgba[idx + 2] = Math.round(clamp(sumB / sumA, 0, 255));
      rgba[idx + 3] = Math.round(clamp(outA * 255, 0, 255));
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
