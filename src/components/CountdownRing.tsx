import React, { useId } from 'react';

interface CountdownRingProps {
  progress: number; // 0 to 1
  size?: number;
  strokeWidth?: number;
  colorClass?: string;
  gradientColors?: [string, string];
  trackClass?: string;
  pulse?: boolean;
  children?: React.ReactNode;
}

export function CountdownRing({
  progress,
  size = 84,
  strokeWidth = 6,
  colorClass = 'stroke-[#9DC211] dark:stroke-[#D5FA42]',
  gradientColors,
  trackClass = 'stroke-slate-200/80 dark:stroke-[#25413E]',
  pulse = false,
  children,
}: CountdownRingProps) {
  const gradId = useId();
  const clamped = Math.max(0, Math.min(1, progress));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - clamped);

  return (
    <div
      className={`relative inline-flex shrink-0 items-center justify-center ${pulse ? 'animate-ring-pulse' : ''}`}
      style={{ width: size, height: size }}
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="-rotate-90"
        aria-hidden="true"
      >
        {gradientColors && (
          <defs>
            <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={gradientColors[0]} />
              <stop offset="100%" stopColor={gradientColors[1]} />
            </linearGradient>
          </defs>
        )}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={strokeWidth}
          className={trackClass}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          stroke={gradientColors ? `url(#${gradId})` : undefined}
          className={`${gradientColors ? '' : colorClass} transition-[stroke-dashoffset] duration-700 ease-out`}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        {children}
      </div>
    </div>
  );
}
