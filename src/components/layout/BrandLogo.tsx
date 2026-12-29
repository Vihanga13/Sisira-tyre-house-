interface BrandLogoProps {
  variant?: 'dark' | 'light';
  size?: 'sm' | 'md' | 'lg';
}

export function BrandLogo({ variant = 'dark', size = 'md' }: BrandLogoProps) {
  const iconSize = size === 'sm' ? 'w-7 h-7' : size === 'lg' ? 'w-10 h-10' : 'w-8 h-8';
  const titleSize = size === 'sm' ? 'text-lg' : size === 'lg' ? 'text-2xl' : 'text-xl';

  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 select-none">
      <svg
        viewBox="0 0 48 48"
        className={`${iconSize} shrink-0`}
        aria-hidden="true"
      >
        <circle
          cx="24"
          cy="24"
          r="21"
          fill={variant === 'dark' ? '#1C1C1C' : '#292929'}
          stroke="#9E9A9A"
          strokeWidth="2.5"
        />
        <circle cx="24" cy="24" r="14.5" fill="none" stroke="#E83339" strokeWidth="3.2" />
        <path
          d="M24 9.5V15.5M24 32.5V38.5M9.5 24H15.5M32.5 24H38.5M13.8 13.8L18 18M30 30L34.2 34.2M34.2 13.8L30 18M18 30L13.8 34.2"
          stroke="#9E9A9A"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <circle cx="24" cy="24" r="4.5" fill="#FFFFFF" />
      </svg>
      <span
        className={`font-[family-name:var(--font-display)] font-bold tracking-wider uppercase leading-none ${titleSize} ${
          variant === 'dark' ? 'text-white' : 'text-[#292929]'
        }`}
      >
        Sisira <span className="text-[#E83339]">Tyre House</span>
      </span>
    </span>
  );
}
