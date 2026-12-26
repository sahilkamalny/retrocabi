'use client';

import dynamic from 'next/dynamic';
import { useState } from 'react';
import { Rotate3d } from 'lucide-react';
import type { TrophyVisualKind } from '@/lib/trophy3d/geometry';
import { LocalTime } from '@/components/ui/LocalTime';

const TrophyCanvas = dynamic(
  () => import('./TrophyCanvas').then((mod) => mod.TrophyCanvas),
  {
    ssr: false,
    loading: () => null,
  },
);

interface LazyTrophyStageProps {
  kind: TrophyVisualKind;
  title: string;
  label: string;
  accentColor?: string | null;
  awardedAt?: string | null;
  masteryIndex?: number | null;
  showMasteryNumber?: boolean;
  autoInteractive?: boolean;
  compact?: boolean;
}

/**
 * Renders the pre-rendered static 3D trophy WebP immediately (zero CLS, usable before 3D loads).
 * Loads three.js / R3F ONLY when the visitor opts in or clicks "Inspect 3D".
 */
export function LazyTrophyStage({
  kind,
  title,
  label,
  accentColor,
  awardedAt,
  masteryIndex,
  showMasteryNumber = true,
  autoInteractive = false,
  compact = false,
}: LazyTrophyStageProps) {
  const [live, setLive] = useState(autoInteractive);
  const accent = accentColor && /^#[0-9a-f]{6}$/i.test(accentColor) ? accentColor : '#4C8DFF';

  return (
    <div className="relative flex flex-col items-center">
      {/* Overhead gallery light pool */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-6 h-44 w-44 rounded-full opacity-35 blur-3xl transition-colors duration-500"
        style={{ backgroundColor: accent }}
      />

      <div className={`relative w-full ${compact ? 'h-40' : 'h-44 sm:h-48'}`}>
        {live ? (
          <TrophyCanvas kind={kind} accentColor={accent} label={`${title} — ${label}`} />
        ) : (
          <button
            type="button"
            onClick={() => setLive(true)}
            className="group relative flex h-full w-full cursor-pointer items-center justify-center rounded-xl focus-visible:outline-[#4C8DFF]"
            aria-label={`Inspect ${title} trophy in interactive 3D`}
          >
            <img
              src={`/trophies/${kind}.webp`}
              alt={`${label} trophy for ${title}`}
              width={256}
              height={256}
              className="h-full max-h-48 w-auto object-contain drop-shadow-[0_20px_30px_rgba(0,0,0,0.75)] transition duration-300 group-hover:-translate-y-1.5 group-hover:scale-[1.03]"
            />
            <span className="pointer-events-none absolute bottom-1.5 right-1.5 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-[#0A0F1F]/80 px-2.5 py-1 text-[11px] font-medium text-[#DDE7F3] backdrop-blur-md transition group-hover:border-[#4C8DFF]/60 group-hover:text-white">
              <Rotate3d className="h-3.5 w-3.5" aria-hidden="true" />
              3D view
            </span>
          </button>
        )}
      </div>

      {/* Physical lit glass pedestal ledge */}
      <div className="shelf-ledge -mt-1.5 w-[76%]" aria-hidden="true" />

      {/* Crisp companion museum nameplate/plaque */}
      <div className="mt-2.5 w-full max-w-[290px] rounded-lg border border-white/12 bg-[#0B1224]/90 px-3 py-1.5 text-center shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]">
        <div className="flex items-center justify-center gap-2 text-[11px] font-medium text-[#B2BFD4]">
          <span>{label}</span>
          {showMasteryNumber && masteryIndex !== null && masteryIndex !== undefined && (
            <span className="font-mono text-[#DDE7F3]">#{masteryIndex}</span>
          )}
        </div>
        {awardedAt && (
          <p className="mt-0.5 text-[11px] text-[#8797B2] tabular-nums">
            <LocalTime iso={awardedAt} />
          </p>
        )}
      </div>
    </div>
  );
}
