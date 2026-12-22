import { AppWindow } from 'lucide-react';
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

  // Real OS-extracted icon from Electron Desktop (Windows/macOS/Linux)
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

  // Lightweight fallback glyph when running in browser preview or before desktop captures the icon
  return (
    <span
      style={{ backgroundColor: getAppColor(appName) }}
      className={`inline-flex shrink-0 items-center justify-center text-white shadow-xs ${box} ${className}`}
    >
      <AppWindow className={glyph} />
    </span>
  );
}
