import type { PlayMode, TrophyKind } from '@/lib/domain/types';

/** Brushed-gold 5-point faceted star emblem for Beaten games (no generic green checkmark). */
export function GoldStarIcon({ className = 'h-6 w-6' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      className={`shrink-0 ${className}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="rc-gold-star-a" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#F5E2AA" />
          <stop offset="48%" stopColor="#DCB65D" />
          <stop offset="100%" stopColor="#9A762A" />
        </linearGradient>
        <linearGradient id="rc-gold-star-b" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFF0C4" stopOpacity="0.65" />
          <stop offset="100%" stopColor="#B88E38" stopOpacity="0" />
        </linearGradient>
      </defs>
      <circle cx="32" cy="32" r="28" fill="#181A1F" stroke="#DCB65D" strokeOpacity="0.38" strokeWidth="1.5" />
      <polygon
        points="32,11 38.4,24.1 52.8,26.2 42.4,36.3 44.8,50.7 32,43.9 19.2,50.7 21.6,36.3 11.2,26.2 25.6,24.1"
        fill="url(#rc-gold-star-a)"
        stroke="#F6E6B8"
        strokeOpacity="0.45"
        strokeWidth="1"
        strokeLinejoin="round"
      />
      <polygon
        points="32,14 36.8,24.8 32,33 27.2,24.8"
        fill="url(#rc-gold-star-b)"
      />
    </svg>
  );
}

/** Quiet, non-color differentiated shape + label indicator for accessibility. */
export function TrophyKindChip({
  kind,
  mode,
  compact = false,
}: {
  kind: TrophyKind | null;
  mode?: PlayMode | null;
  compact?: boolean;
}) {
  if (!kind) {
    return (
      <span className="inline-flex items-center gap-1.5 text-[11px] font-medium leading-none text-[#838A96] whitespace-nowrap">
        <span className="h-1.5 w-1.5 rounded-full bg-white/25" aria-hidden="true" />
        <span>{compact ? 'Played' : 'In progress'}</span>
      </span>
    );
  }

  if (kind === 'sapphire') {
    return (
      <span className="inline-flex items-center gap-1.5 text-[11px] font-medium leading-none text-[#5499F0] whitespace-nowrap">
        <svg viewBox="0 0 10 10" className="h-2.5 w-2.5 shrink-0" aria-hidden="true">
          <polygon points="5,0.5 9.2,5 5,9.5 0.8,5" fill="#5499F0" />
        </svg>
        <span>{compact ? 'Hardcore' : 'Sapphire · Hardcore'}</span>
      </span>
    );
  }

  if (kind === 'platinum') {
    return (
      <span className="inline-flex items-center gap-1.5 text-[11px] font-medium leading-none text-[#E8F1FF] whitespace-nowrap">
        <svg viewBox="0 0 10 10" className="h-2.5 w-2.5 shrink-0" aria-hidden="true">
          <polygon points="5,0.8 9,5 5,9.2 1,5" fill="none" stroke="#E8F1FF" strokeWidth="1.4" />
        </svg>
        <span>{compact ? 'Casual' : 'Platinum · Casual'}</span>
      </span>
    );
  }

  const modeLabel = mode === 'hardcore' ? 'Hardcore' : mode === 'casual' ? 'Casual' : 'Beaten';
  return (
    <span className="inline-flex items-center gap-1.5 text-[11px] font-medium leading-none text-[#DCB65D] whitespace-nowrap">
      <svg viewBox="0 0 10 10" className="h-2.5 w-2.5 shrink-0" aria-hidden="true">
        <polygon points="5,0.7 6.3,3.5 9.4,3.9 7.1,6.1 7.7,9.1 5,7.6 2.3,9.1 2.9,6.1 0.6,3.9 3.7,3.5" fill="#DCB65D" />
      </svg>
      <span>{compact ? modeLabel : `Beaten · ${modeLabel}`}</span>
    </span>
  );
}
