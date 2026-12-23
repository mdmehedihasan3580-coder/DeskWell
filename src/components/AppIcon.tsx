import { AppWindow } from 'lucide-react';
import { getBundledAppIconUrl, getDeskWellLogoUrl, isDeskWellApp } from '../app-icons/useAppIcons';
import { getAppColor } from '../utils/appNames';

interface AppIconProps {
  appName: string;
  iconDataUrl?: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_MAP = {
  sm: { box: 'h-6 w-6 rounded-md', glyph: 'h-3.5 w-3.5' },
  md: { box: 'h-9 w-9 rounded-xl', glyph: 'h-4.5 w-4.5' },
  lg: { box: 'h-11 w-11 rounded-xl', glyph: 'h-5 w-5' },
} as const;

export function AppIcon({ appName, iconDataUrl, size = 'md', className = '' }: AppIconProps) {
  const { box, glyph } = SIZE_MAP[size];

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

  // 2. Real OS-extracted icon from Electron Desktop (Windows/macOS/Linux)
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

  // 3. Offline bundled SVG icon pack (src/app-icons/svg/*.svg) — covers WhatsApp, Store apps, web preview
  const bundledUrl = getBundledAppIconUrl(appName);
  if (bundledUrl) {
    return (
      <span className={`inline-flex shrink-0 items-center justify-center overflow-hidden shadow-xs ${box} ${className}`}>
        <img
          src={bundledUrl}
          alt=""
          className="h-full w-full object-contain"
          draggable={false}
        />
      </span>
    );
  }

  // 4. Lightweight fallback glyph for totally unknown custom apps
  return (
    <span
      style={{ backgroundColor: getAppColor(appName) }}
      className={`inline-flex shrink-0 items-center justify-center text-white shadow-xs ${box} ${className}`}
    >
      <AppWindow className={glyph} />
    </span>
  );
}
