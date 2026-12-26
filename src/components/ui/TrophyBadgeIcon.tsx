import type { TrophyKind } from '@/lib/domain/types';

/** Quiet, non-color differentiated shape + label indicator for accessibility. */
export function TrophyKindChip({
  kind,
  compact = false,
}: {
  kind: TrophyKind;
  compact?: boolean;
}) {
  const config: Record<
    TrophyKind,
    { label: string; short: string; glyph: React.ReactNode }
  > = {
    platinum: {
      label: 'Mastered · Platinum',
      short: 'Mastered',
      glyph: (
        <svg viewBox="0 0 10 10" className="h-2.5 w-2.5 shrink-0" aria-hidden="true">
          <polygon points="5,0.5 9.2,5 5,9.5 0.8,5" fill="#E3E9F2" />
        </svg>
      ),
    },
    completed: {
      label: 'Completed · Casual',
      short: 'Completed',
      glyph: (
        <svg viewBox="0 0 10 10" className="h-2.5 w-2.5 shrink-0" aria-hidden="true">
          <polygon points="5,1.2 8.8,5 5,8.8 1.2,5" fill="none" stroke="#3B8DF2" strokeWidth="1.3" />
        </svg>
      ),
    },
    gold: {
      label: 'Beaten Hardcore · Gold',
      short: 'Beaten HC',
      glyph: (
        <svg viewBox="0 0 10 10" className="h-2.5 w-2.5 shrink-0" aria-hidden="true">
          <polygon points="5,1 9.2,8.4 0.8,8.4" fill="#DCB65D" />
        </svg>
      ),
    },
    silver: {
      label: 'Beaten Casual · Silver',
      short: 'Beaten Casual',
      glyph: (
        <svg viewBox="0 0 10 10" className="h-2.5 w-2.5 shrink-0" aria-hidden="true">
          <circle cx="5" cy="5" r="3.4" fill="none" stroke="#BAC3CF" strokeWidth="1.4" />
        </svg>
      ),
    },
  };

  const c = config[kind];
  const labelColor = kind === 'completed' ? 'text-[#3B8DF2]' : 'text-[#A4AAB4]';
  return (
    <span className={`inline-flex items-center gap-1.5 text-[11px] font-medium leading-none whitespace-nowrap ${labelColor}`}>
      {c.glyph}
      <span>{compact ? c.short : c.label}</span>
    </span>
  );
}
