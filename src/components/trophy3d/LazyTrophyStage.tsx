'use client';

import dynamic from 'next/dynamic';
import { useState } from 'react';
import { Rotate3d, X } from 'lucide-react';
import type { TrophyVisualKind } from '@/lib/trophy3d/geometry';
import { LocalTime } from '@/components/ui/LocalTime';
import { ShelfLedge } from '@/components/ui/ShelfLedge';
import { GoldStarIcon } from '@/components/ui/TrophyBadgeIcon';

const TrophyCanvas = dynamic(
  () => import('./TrophyCanvas').then((mod) => mod.TrophyCanvas),
  {
    ssr: false,
    loading: () => null,
  },
);

interface LazyTrophyStageProps {
  kind: TrophyVisualKind | 'beaten';
  title: string;
  label: string;
  awardedAt?: string | null;
  masteryIndex?: number | null;
  showMasteryNumber?: boolean;
  priority?: boolean;
  compact?: boolean;
}

/**
 * Mounted display shelf: renders static pre-rendered 3D WebP immediately and
 * loads the exact same live 3D Three.js geometry on demand when clicking 3D.
 * Grounded contact shadow ellipse stays visible in BOTH 2D and live 3D at 0 GPU cost.
 */
export function LazyTrophyStage({
  kind,
  title,
  label,
  awardedAt,
  masteryIndex,
  showMasteryNumber = true,
  priority = false,
  compact = false,
}: LazyTrophyStageProps) {
  const [live, setLive] = useState(false);
  const [canvasStatus, setCanvasStatus] = useState<'live' | 'fallback'>('live');
  const isBeatenStar = kind === 'beaten';

  return (
    <div className="relative flex w-full flex-col items-center">
      <div className={`relative z-10 -mb-[10px] w-full ${compact ? 'h-48' : 'h-60 sm:h-64'}`}>
        {/* Grounded contact shadow persists across BOTH static 2D and live 3D with zero WebGL shadow-map cost */}
        <div
          className={`trophy-contact-shadow z-0 ${isBeatenStar ? 'h-[10px] w-[34%]' : 'h-[12px] w-[52%]'}`}
          aria-hidden="true"
        />

        {isBeatenStar ? (
          <div className="relative z-10 flex h-full w-full items-end justify-center pb-5">
            <GoldStarIcon className={`${compact ? 'h-28 w-28' : 'h-36 w-36'} drop-shadow-[0_12px_20px_rgba(0,0,0,0.52)]`} />
          </div>
        ) : live ? (
          <div className="relative z-10 h-full w-full">
            <TrophyCanvas
              kind={kind}
              label={`${title} — ${label}`}
              onStatusChange={setCanvasStatus}
            />
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setLive(true)}
            className="group relative z-10 flex h-full w-full cursor-pointer items-end justify-center focus-visible:outline-[#9FB6DA]"
            aria-label={`Inspect ${title} trophy in 3D`}
          >
            <img
              src={`/trophies/${kind}.webp`}
              alt={`${label} trophy for ${title}`}
              width={256}
              height={256}
              fetchPriority={priority ? 'high' : undefined}
              decoding={priority ? 'sync' : 'async'}
              className="relative z-10 h-full w-auto object-contain object-bottom drop-shadow-[0_8px_14px_rgba(0,0,0,0.4)] transition duration-300 group-hover:-translate-y-1"
            />
          </button>
        )}
      </div>

      <ShelfLedge size="compact" />

      <div className="-mt-1 flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-xs text-[#838A96] tabular-nums">
        {!isBeatenStar && live ? (
          <>
            <span className="text-[#A4AAB4]">
              {canvasStatus === 'live'
                ? 'Drag to rotate · Double-click resets'
                : 'Static preview (WebGL unavailable)'}
            </span>
            <button
              type="button"
              onClick={() => setLive(false)}
              className="inline-flex cursor-pointer items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-medium text-[#A4AAB4] ring-1 ring-white/12 transition hover:bg-white/[0.06] hover:text-[#F2F3F5]"
            >
              <X className="h-3 w-3" aria-hidden="true" />
              Done
            </button>
          </>
        ) : (
          <>
            <span
              className={`font-medium ${
                kind === 'sapphire'
                  ? 'text-[#5499F0]'
                  : kind === 'platinum'
                    ? 'text-[#E8F1FF]'
                    : kind === 'beaten'
                      ? 'text-[#DCB65D]'
                      : 'text-[#A4AAB4]'
              }`}
            >
              {label}
            </span>
            {showMasteryNumber && masteryIndex !== null && masteryIndex !== undefined && (
              <span className="font-mono text-[#F2F3F5]">#{masteryIndex}</span>
            )}
            {awardedAt && (
              <span>
                <LocalTime iso={awardedAt} />
              </span>
            )}
            {!isBeatenStar && (
              <button
                type="button"
                onClick={() => setLive(true)}
                className="ml-0.5 inline-flex cursor-pointer items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-medium text-[#A4AAB4] ring-1 ring-white/12 transition hover:bg-white/[0.06] hover:text-[#F2F3F5]"
              >
                <Rotate3d className="h-3 w-3" aria-hidden="true" />
                3D
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
}
