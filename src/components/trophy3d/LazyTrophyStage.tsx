'use client';

import dynamic from 'next/dynamic';
import { useCallback, useState } from 'react';
import { Rotate3d, X } from 'lucide-react';
import type { TrophyVisualKind } from '@/lib/trophy3d/geometry';
import { TROPHY_SPOTLIGHT } from '@/lib/trophy3d/spotlights';
import { LocalTime } from '@/components/ui/LocalTime';
import { ShelfLedge } from '@/components/ui/ShelfLedge';

const loadTrophyCanvas = () => import('./TrophyCanvas').then((mod) => mod.TrophyCanvas);

const TrophyCanvas = dynamic(loadTrophyCanvas, {
  ssr: false,
  loading: () => null,
});

interface LazyTrophyStageProps {
  kind: TrophyVisualKind;
  title: string;
  label: string;
  awardedAt?: string | null;
  priority?: boolean;
  compact?: boolean;
}

/**
 * Mounted display shelf: renders static pre-rendered 3D WebP immediately and
 * loads the exact same live 3D Three.js geometry on demand when clicking 3D.
 * - Restores subtle tactile hover bounce when viewing static 2D, easing cleanly back to 0 when activating 3D.
 * - Keeps static <img> visible underneath until WebGL renders frame 1 (zero blank flash).
 * - Fixed reserved min-h-[44px] caption keeps shelf Y-position 100% locked across 2D <-> 3D.
 * - Grounded contact shadow ellipse persists in BOTH 2D and live 3D at 0 GPU cost.
 */
export function LazyTrophyStage({
  kind,
  title,
  label,
  awardedAt,
  priority = false,
  compact = false,
}: LazyTrophyStageProps) {
  const [live, setLive] = useState(false);
  const [canvasReady, setCanvasReady] = useState(false);
  const [canvasStatus, setCanvasStatus] = useState<'live' | 'fallback'>('live');
  const [hovered3D, setHovered3D] = useState(false);

  const preload = useCallback(() => {
    void loadTrophyCanvas();
  }, []);

  const handleFirstFrame = useCallback(() => {
    setCanvasReady(true);
  }, []);

  const handleExit3D = useCallback(() => {
    setLive(false);
    setCanvasReady(false);
    setHovered3D(false);
  }, []);

  const showLiveCanvas = live && canvasStatus === 'live' && canvasReady;
  const isFloatingStar = kind === 'beaten-hardcore' || kind === 'beaten-casual';
  const spot = TROPHY_SPOTLIGHT[kind];

  return (
    <div className="relative flex w-full flex-col items-center">
      <div className={`relative z-10 -mb-[10px] w-full ${compact ? 'h-48' : 'h-60 sm:h-64'}`}>
        {/* Previous royal feathered descending volumetric spotlight beam & glow pool */}
        {showLiveCanvas && (
          <div className="pointer-events-none absolute inset-x-0 -top-12 bottom-0 z-0" aria-hidden="true">
            <div
              className="absolute inset-x-[8%] -top-4 bottom-0 transition-opacity duration-200 ease-out will-change-[opacity]"
              style={{
                opacity: hovered3D ? 1 : 0,
                filter: 'blur(22px)',
                background: `radial-gradient(ellipse 52% 68% at 50% 48%, rgba(${spot.rgb}, 0.28) 0%, rgba(${spot.rgb}, 0.12) 45%, transparent 78%)`,
                maskImage: 'linear-gradient(180deg, transparent 0%, black 24%, black 84%, transparent 100%)',
                WebkitMaskImage: 'linear-gradient(180deg, transparent 0%, black 24%, black 84%, transparent 100%)',
              }}
            />
            <div
              className="absolute inset-x-[16%] -top-2 bottom-2 transition-opacity duration-200 ease-out will-change-[opacity]"
              style={{ opacity: hovered3D ? 0.92 : 0, filter: 'blur(16px)' }}
            >
              <div
                className="h-full w-full"
                style={{
                  clipPath: 'polygon(36% 0%, 64% 0%, 94% 100%, 6% 100%)',
                  background: `linear-gradient(180deg, transparent 0%, rgba(${spot.rgb}, 0.36) 20%, rgba(${spot.rgb}, 0.2) 56%, rgba(${spot.rgb}, 0.06) 88%, transparent 100%)`,
                }}
              />
            </div>
            <div
              className="absolute left-1/2 bottom-[2px] h-[16px] w-[58%] -translate-x-1/2 rounded-full transition-opacity duration-200 ease-out will-change-[opacity]"
              style={{
                opacity: hovered3D ? 1 : 0,
                filter: 'blur(4px)',
                background: `radial-gradient(ellipse at center, rgba(${spot.rgb}, 0.68) 0%, rgba(${spot.rgb}, 0.22) 52%, transparent 78%)`,
              }}
            />
          </div>
        )}

        {/* Grounded contact shadow persists across BOTH static 2D and live 3D with zero WebGL shadow-map cost */}
        <div
          className={`trophy-contact-shadow z-0 transition-transform duration-200 ease-[cubic-bezier(0.34,1.56,0.64,1)] ${
            isFloatingStar ? 'h-[9px] w-[34%]' : 'h-[12px] w-[52%]'
          } ${showLiveCanvas && hovered3D ? 'scale-90 opacity-60' : 'scale-100 opacity-100'}`}
          aria-hidden="true"
        />

        {/* Static 2D render stays visible underneath until live WebGL renders frame 1 */}
        <button
          type="button"
          onPointerEnter={preload}
          onFocus={preload}
          onClick={() => {
            if (!live) setLive(true);
          }}
          className={`group absolute inset-0 z-10 flex h-full w-full cursor-pointer items-end justify-center transition-opacity duration-200 focus-visible:outline-[#9FB6DA] ${
            showLiveCanvas ? 'pointer-events-none opacity-0' : 'opacity-100'
          }`}
          aria-label={`Inspect ${title} trophy in 3D`}
        >
          <img
            src={`/trophies/${kind}.webp`}
            alt={`${label} trophy for ${title}`}
            width={256}
            height={256}
            fetchPriority={priority ? 'high' : undefined}
            decoding={priority ? 'sync' : 'async'}
            className={`h-full w-auto object-contain object-bottom drop-shadow-[0_8px_14px_rgba(0,0,0,0.4)] transition-transform duration-200 ease-[cubic-bezier(0.34,1.56,0.64,1)] ${
              live ? 'translate-y-0' : 'group-hover:-translate-y-1.5'
            }`}
          />
        </button>

        {/* Live 3D overlay fades in smoothly over the exact same box once frame 1 renders */}
        {live && (
          <div
            className={`absolute inset-0 z-20 h-full w-full transition-opacity duration-200 ${
              showLiveCanvas ? 'opacity-100' : 'pointer-events-none opacity-0'
            }`}
          >
            <TrophyCanvas
              kind={kind}
              label={`${title} — ${label}`}
              onStatusChange={setCanvasStatus}
              onFirstFrame={handleFirstFrame}
              onHoverChange={setHovered3D}
            />
          </div>
        )}
      </div>

      <ShelfLedge size="compact" />

      {/* Fixed reserved caption height so toggling 2D <-> 3D never shifts flex/grid vertical centering */}
      <div className="-mt-1 flex min-h-[44px] flex-wrap items-start justify-center gap-x-2.5 gap-y-1 pt-0.5 text-center text-xs text-[#838A96] tabular-nums">
        {live ? (
          <>
            <span className="leading-snug text-[#A4AAB4]">
              {canvasStatus === 'fallback'
                ? 'Static preview (WebGL unavailable)'
                : canvasReady
                  ? 'Drag to rotate · Double-click resets'
                  : 'Preparing 3D view…'}
            </span>
            <button
              type="button"
              onClick={handleExit3D}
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
                    : kind === 'beaten-hardcore' || kind === 'gold'
                      ? 'text-[#DCB65D]'
                      : kind === 'beaten-casual' || kind === 'silver'
                        ? 'text-[#BAC3CF]'
                        : 'text-[#BE8357]'
              }`}
            >
              {label}
            </span>
            {awardedAt && (
              <span>
                <LocalTime iso={awardedAt} />
              </span>
            )}
            <button
              type="button"
              onPointerEnter={preload}
              onFocus={preload}
              onClick={() => setLive(true)}
              className="inline-flex cursor-pointer items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-medium text-[#A4AAB4] ring-1 ring-white/12 transition hover:bg-white/[0.06] hover:text-[#F2F3F5]"
            >
              <Rotate3d className="h-3 w-3" aria-hidden="true" />
              3D
            </button>
          </>
        )}
      </div>
    </div>
  );
}
