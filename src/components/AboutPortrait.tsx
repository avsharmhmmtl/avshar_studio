import { useId } from 'react';
import { SafeImage } from './SafeImage';

interface AboutPortraitProps {
  imageUrl?: string;
  fullName: string;
}

const SPRAY_PARTICLES: Array<{ cx: number; cy: number; r: number; o: number }> = [
  { cx: 5, cy: 14, r: 0.9, o: 0.55 },
  { cx: 11, cy: 20, r: 1.4, o: 0.75 },
  { cx: 8, cy: 26, r: 0.7, o: 0.4 },
  { cx: 19, cy: 36, r: 1.1, o: 0.65 },
  { cx: 24, cy: 19, r: 0.8, o: 0.5 },
  { cx: 29, cy: 42, r: 1.6, o: 0.85 },
  { cx: 34, cy: 28, r: 0.7, o: 0.45 },
  { cx: 41, cy: 17, r: 1.2, o: 0.6 },
  { cx: 47, cy: 34, r: 0.8, o: 0.45 },
  { cx: 52, cy: 52, r: 1.9, o: 0.9 },
  { cx: 59, cy: 25, r: 1.0, o: 0.55 },
  { cx: 64, cy: 44, r: 0.9, o: 0.5 },
  { cx: 70, cy: 16, r: 1.3, o: 0.7 },
  { cx: 79, cy: 33, r: 0.7, o: 0.4 },
  { cx: 88, cy: 21, r: 1.1, o: 0.65 },
  { cx: 93, cy: 48, r: 1.7, o: 0.88 },
  { cx: 101, cy: 27, r: 0.8, o: 0.45 },
  { cx: 109, cy: 15, r: 1.4, o: 0.72 },
  { cx: 116, cy: 37, r: 1.0, o: 0.55 },
  { cx: 124, cy: 22, r: 1.2, o: 0.6 },
  { cx: 132, cy: 16, r: 0.8, o: 0.45 },
  { cx: 137, cy: 29, r: 1.3, o: 0.65 },
  { cx: 3, cy: 8, r: 1.0, o: 0.4 },
  { cx: 139, cy: 10, r: 1.1, o: 0.42 },
  { cx: 61, cy: 58, r: 1.1, o: 0.6 },
  { cx: 83, cy: 41, r: 1.4, o: 0.78 },
];

export function AboutPortrait({ imageUrl, fullName }: AboutPortraitProps) {
  const uid = useId().replace(/:/g, '');
  const mistBlurId = `spray-mist-${uid}`;
  const mistGradId = `spray-grad-${uid}`;

  const hasImage = Boolean(imageUrl && imageUrl.trim().length > 0);
  const initials = fullName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('');

  return (
    <div className="inline-block w-28 sm:w-32 select-none relative">
      {/* Compact Portrait Frame */}
      <div
        style={{ borderColor: 'var(--site-accent)' }}
        className="w-28 h-28 sm:w-32 sm:h-32 rounded-t-2xl rounded-b-sm overflow-hidden border-2 border-b-0 bg-[var(--site-surface-alt)] transition-colors duration-200 relative z-10"
      >
        {hasImage ? (
          <SafeImage
            src={imageUrl}
            alt={`${fullName} — Portre`}
            fallbackTitle={fullName}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-[var(--site-surface-alt)] text-[var(--site-text)]">
            <span className="text-xl font-display font-bold tracking-tight opacity-75">
              {initials || 'P'}
            </span>
          </div>
        )}
      </div>

      {/* Graffiti Aerosol Spray & Paint Drip SVG synced to --site-accent */}
      <svg
        viewBox="0 0 144 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="w-[112%] -ml-[6%] h-auto block -mt-[3px] pointer-events-none relative z-20 overflow-visible"
      >
        <defs>
          <filter id={mistBlurId} x="-25%" y="-25%" width="150%" height="160%">
            <feGaussianBlur stdDeviation="3.4" />
          </filter>
          <radialGradient id={mistGradId} cx="50%" cy="18%" r="55%">
            <stop offset="0%" style={{ stopColor: 'var(--site-accent)' }} stopOpacity="0.48" />
            <stop offset="60%" style={{ stopColor: 'var(--site-accent)' }} stopOpacity="0.16" />
            <stop offset="100%" style={{ stopColor: 'var(--site-accent)' }} stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Soft Aerosol Spray Halo / Overspray Cloud */}
        <ellipse cx="72" cy="12" rx="68" ry="14" fill={`url(#${mistGradId})`} />
        <g filter={`url(#${mistBlurId})`} opacity="0.48">
          <path
            d="M10 3 H134 C132 10 120 13 108 11 C97 10 92 26 91 38 C87 28 84 12 72 13 C58 14 57 38 54 48 C50 36 48 13 36 12 C25 11 16 14 10 3 Z"
            style={{ fill: 'var(--site-accent)' }}
          />
        </g>

        {/* Rough Painted Seam & Asymmetric Graffiti Drips */}
        <path
          d="M8 0 H136 C137 2.5 135 5.2 131 6.5 C127 7.8 125 6.8 122 8.2 C120.5 9 121 15 120.5 18.5 C120 21.5 117.5 22.8 116 21 C114.5 19.2 115.2 12 114 9 C112.5 6.8 107 7.5 103 8.5 C100.5 9.2 101 13.5 100 17 C99 20.5 97 21 96.2 26 C95.4 31 96.5 39.5 94.2 42.5 C92.5 44.5 90.2 43.2 89.8 40 C89.2 35.5 91.5 28 91.2 21.5 C90.8 14.5 90.5 9.5 87.5 8.8 C84.5 8.1 84 13.5 83.2 21.5 C82.5 28.5 84.5 34.5 82.8 36.8 C81.5 38.4 79.4 37.5 79.1 34.5 C78.8 30.5 80.2 23.5 79.6 15.5 C79 10 77.5 8.4 73.5 8.6 C69.8 8.8 69.2 11.2 68.5 14.8 C67.8 18.2 65.4 18.6 64.6 15.2 C63.8 11.5 63.2 8.5 59.5 8.8 C56.2 9.1 56.8 16.5 56.2 26.5 C55.6 36.5 57.8 44 55.2 47.8 C53.4 50.4 49.8 49.6 49.2 45.8 C48.4 40.5 51.2 33 51 23 C50.8 14.5 50 9.5 46.5 9.2 C43.2 8.9 42.6 12.2 42 16.5 C41.4 20.5 39.4 21.2 38.5 17.8 C37.6 14 37.2 9.4 33.8 9.2 C30.8 9 31.2 17 30.8 25.5 C30.4 32.5 31.8 36.2 29.8 38.2 C28.2 39.8 26 38.6 25.8 35.5 C25.5 30.8 27.4 24.5 27.2 16.5 C27 10.5 25.5 8.5 21.5 8.8 C18.5 9 18.2 13.5 17.5 18 C16.8 22 14.2 22.5 13.4 19 C12.5 15 13 9.5 10.5 7.5 C8.5 6 7.4 3.2 8 0 Z"
          style={{ fill: 'var(--site-accent)' }}
          className="transition-colors duration-200"
        />

        {/* Thin Needle-Style Spray Excess Drip */}
        <path
          d="M69.2 9 C70.4 16 69.8 25 70.6 31.5 C71 34 69.2 35.2 68.4 33 C67.6 30.8 68.5 18.5 68 9 Z"
          style={{ fill: 'var(--site-accent)' }}
          opacity="0.92"
        />

        {/* Detached Gravity Droplets & Spray Flicks */}
        <path
          d="M52.5 51.5 C53.8 54 55.2 55.8 54.4 58 C53.6 59.8 51.2 59.8 50.6 58 C49.9 55.8 51.2 54 52.5 51.5 Z"
          style={{ fill: 'var(--site-accent)' }}
        />
        <path
          d="M93.1 45.5 C94 47.4 95 48.8 94.3 50.4 C93.7 51.8 91.9 51.8 91.4 50.4 C90.8 48.8 92 47.4 93.1 45.5 Z"
          style={{ fill: 'var(--site-accent)' }}
          opacity="0.95"
        />

        {/* Fine Aerosol Spray Mist Dots */}
        {SPRAY_PARTICLES.map((p, i) => (
          <circle
            key={i}
            cx={p.cx}
            cy={p.cy}
            r={p.r}
            opacity={p.o}
            style={{ fill: 'var(--site-accent)' }}
            className="transition-colors duration-200"
          />
        ))}
      </svg>
    </div>
  );
}
