import { AppWindow, Gamepad2 } from 'lucide-react';
import { getBundledAppIconUrl, getDeskWellLogoUrl, isDeskWellApp } from '../app-icons/useAppIcons';
import { getAppColor } from '../utils/appNames';

interface AppIconProps {
  appName: string;
  iconDataUrl?: string;
  customIconDataUrl?: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_MAP = {
  sm: { box: 'h-6 w-6 rounded-md', glyph: 'h-3.5 w-3.5' },
  md: { box: 'h-9 w-9 rounded-xl', glyph: 'h-4.5 w-4.5' },
  lg: { box: 'h-11 w-11 rounded-xl', glyph: 'h-5 w-5' },
} as const;

const GAME_FALLBACK_RE =
  /(win64-shipping|win64|shipping|deltaforce|fortnite|minecraft|valorant|cs2|csgo|pubg|gta|eldenring|cyberpunk|witcher|overwatch|apex|dota|genshin|warzone|callofduty|fifa|fc24|fc25|game(?:client|launch)?)/i;

export function AppIcon({
  appName,
  iconDataUrl,
  customIconDataUrl,
  size = 'md',
  className = '',
}: AppIconProps) {
  const { box, glyph } = SIZE_MAP[size];

  // 0. User-uploaded custom icon override always wins
  if (customIconDataUrl) {
    return (
      <span className={`inline-flex shrink-0 items-center justify-center overflow-hidden ${box} ${className}`}>
        <img
          src={customIconDataUrl}
          alt=""
          className="h-full w-full rounded-[inherit] object-contain"
          draggable={false}
        />
      </span>
    );
  }

  // 1. Always render DeskWell's exact brand logo for DeskWell itself
  if (isDeskWellApp(appName)) {
    const logoUrl = getDeskWellLogoUrl();
    if (logoUrl) {
      return (
        <span className={`inline-flex shrink-0 items-center justify-center overflow-hidden shadow-xs ${box} ${className}`}>
          <img
            src={logoUrl}
            alt=""
            className="h-full w-full object-contain"
            draggable={false}
          />
        </span>
      );
    }
  }

  // 2. Offline bundled SVG icon pack (src/app-icons/categories/*.json) — always crisp across Web, Electron, & Rust
  //    and avoids blank/broken raster icons from protected WindowsApps (e.g. WhatsApp).
  const bundledUrl = getBundledAppIconUrl(appName);
  if (bundledUrl) {
    return (
      <span className={`inline-flex shrink-0 items-center justify-center ${box} ${className}`}>
        <img
          src={bundledUrl}
          alt=""
          className="h-full w-full rounded-[inherit] object-contain"
          draggable={false}
        />
      </span>
    );
  }

  // 3. Real OS-extracted icon from Electron Desktop (covers custom EXEs, Steam games, etc.)
  if (iconDataUrl) {
    return (
      <span
        className={`inline-flex shrink-0 items-center justify-center overflow-hidden bg-slate-100/90 p-0.5 shadow-xs ring-1 ring-slate-200/70 dark:bg-slate-800/90 dark:ring-slate-700/70 ${box} ${className}`}
      >
        <img
          src={iconDataUrl}
          alt=""
          className="h-full w-full object-contain"
          draggable={false}
        />
      </span>
    );
  }

  // 4. Lightweight fallback glyph (Gamepad for unrecognized games, AppWindow otherwise)
  const isLikelyGame = GAME_FALLBACK_RE.test(appName);
  const FallbackGlyph = isLikelyGame ? Gamepad2 : AppWindow;
  return (
    <span
      style={{ backgroundColor: getAppColor(appName) }}
      className={`inline-flex shrink-0 items-center justify-center text-white shadow-xs ${box} ${className}`}
    >
      <FallbackGlyph className={glyph} />
    </span>
  );
}
