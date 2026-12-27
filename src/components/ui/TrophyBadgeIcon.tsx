import type { PlayMode, TrophyKind } from '@/lib/domain/types';

/** Brushed-gold 5-point star glyph for inline Hardcore beaten counters. */
export function GoldStarIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={`shrink-0 ${className}`} aria-hidden="true">
      <polygon
        points="12,1.8 14.9,8.2 21.8,8.9 16.6,13.6 18.1,20.4 12,16.9 5.9,20.4 7.4,13.6 2.2,8.9 9.1,8.2"
        fill="#DCB65D"
      />
    </svg>
  );
}

/** Satin-silver 5-point star glyph for inline Casual beaten counters. */
export function SilverStarIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={`shrink-0 ${className}`} aria-hidden="true">
      <polygon
        points="12,1.8 14.9,8.2 21.8,8.9 16.6,13.6 18.1,20.4 12,16.9 5.9,20.4 7.4,13.6 2.2,8.9 9.1,8.2"
        fill="#BAC3CF"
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
        <span>{compact ? 'Sapphire' : 'Sapphire · Hardcore'}</span>
      </span>
    );
  }

  if (kind === 'platinum') {
    return (
      <span className="inline-flex items-center gap-1.5 text-[11px] font-medium leading-none text-[#E8F1FF] whitespace-nowrap">
        <svg viewBox="0 0 10 10" className="h-2.5 w-2.5 shrink-0" aria-hidden="true">
          <polygon points="5,0.8 9,5 5,9.2 1,5" fill="none" stroke="#E8F1FF" strokeWidth="1.4" />
        </svg>
        <span>{compact ? 'Platinum' : 'Platinum · Casual'}</span>
      </span>
    );
  }

  const isHardcore = kind === 'beaten-hardcore' || mode === 'hardcore';
  return (
    <span
      className={`inline-flex items-center gap-1.5 text-[11px] font-medium leading-none whitespace-nowrap ${
        isHardcore ? 'text-[#DCB65D]' : 'text-[#BAC3CF]'
      }`}
    >
      {isHardcore ? <GoldStarIcon className="h-2.5 w-2.5" /> : <SilverStarIcon className="h-2.5 w-2.5" />}
      <span>{compact ? (isHardcore ? 'Hardcore' : 'Casual') : isHardcore ? 'Beaten · Hardcore' : 'Beaten · Casual'}</span>
    </span>
  );
}
