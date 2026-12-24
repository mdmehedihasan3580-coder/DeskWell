interface DeskWellLogoProps {
  className?: string;
}

export function DeskWellLogo({ className = 'h-9 w-9 rounded-xl' }: DeskWellLogoProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 100 100"
      aria-hidden="true"
      className={`shrink-0 overflow-hidden ${className}`}
    >
      <rect x="0" y="0" width="100" height="100" rx="0" fill="#008477" />
      <path
        d="M36 23.8418 A31 31 0 1 0 64 23.8418 M32 40 L50 51.5 L68 40 M50 51.5 V67"
        fill="none"
        stroke="#FFFFFF"
        strokeWidth="6.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="50" cy="20" r="6.75" fill="#D5FA42" />
    </svg>
  );
}
