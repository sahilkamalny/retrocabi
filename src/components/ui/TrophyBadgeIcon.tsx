import type { TrophyKind } from '@/lib/domain/types';

/** Non-color differentiated shape + label badge for colorblind clarity. */
export function TrophyKindChip({
  kind,
  compact = false,
}: {
  kind: TrophyKind;
  compact?: boolean;
}) {
  const config: Record<
    TrophyKind,
    { label: string; short: string; cls: string; glyph: React.ReactNode }
  > = {
    platinum: {
      label: 'Platinum · Mastered',
      short: 'Mastered',
      cls: 'border-[#DDE7F3]/45 bg-[#DDE7F3]/14 text-[#F0F4FA]',
      glyph: (
        <svg viewBox="0 0 12 12" className="h-3 w-3 shrink-0" aria-hidden="true">
          <polygon points="6,0.5 10.5,6 6,11.5 1.5,6" fill="#DDE7F3" />
        </svg>
      ),
    },
    completed: {
      label: 'Completed · Casual',
      short: 'Completed',
      cls: 'border-dashed border-[#B2BFD4]/55 bg-[#16203A]/85 text-[#DDE7F3]',
      glyph: (
        <svg viewBox="0 0 12 12" className="h-3 w-3 shrink-0" aria-hidden="true">
          <polygon points="6,1.2 10,6 6,10.8 2,6" fill="none" stroke="#B2BFD4" strokeWidth="1.5" />
        </svg>
      ),
    },
    gold: {
      label: 'Gold · Beaten HC',
      short: 'Beaten HC',
      cls: 'border-[#E3B552]/45 bg-[#E3B552]/14 text-[#F6DFA2]',
      glyph: (
        <svg viewBox="0 0 12 12" className="h-3 w-3 shrink-0" aria-hidden="true">
          <polygon points="6,1 11,9.8 1,9.8" fill="#E3B552" />
        </svg>
      ),
    },
    silver: {
      label: 'Silver · Beaten Casual',
      short: 'Beaten Casual',
      cls: 'border-[#B4BECA]/40 bg-[#B4BECA]/12 text-[#DCE4EE]',
      glyph: (
        <svg viewBox="0 0 12 12" className="h-3 w-3 shrink-0" aria-hidden="true">
          <circle cx="6" cy="6" r="4.2" fill="none" stroke="#B4BECA" strokeWidth="1.6" />
        </svg>
      ),
    },
  };

  const c = config[kind];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-medium leading-tight whitespace-nowrap ${c.cls}`}
    >
      {c.glyph}
      <span>{compact ? c.short : c.label}</span>
    </span>
  );
}
