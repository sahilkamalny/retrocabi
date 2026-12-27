'use client';

import dynamic from 'next/dynamic';
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import type { TrophyVisualKind } from '@/lib/trophy3d/geometry';
import { isWebGLHardwareAvailable, TROPHY_SPOTLIGHT } from '@/lib/trophy3d/spotlights';
import { ShelfLedge } from '@/components/ui/ShelfLedge';

const HeroTrophyCanvas = dynamic(
  () => import('./HeroTrophyCanvas').then((m) => m.HeroTrophyCanvas),
  { ssr: false },
);

const emptySubscribe = () => () => {};

function canRunHeroWebGL(): boolean {
  if (typeof window === 'undefined') return false;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  return isWebGLHardwareAvailable();
}

export interface ShowcasePiece {
  kind: TrophyVisualKind;
  label: string;
  sub: string;
  color: string;
  spotHex: string;
  spotRgb: string;
}

export const SHOWCASE_LINEUP: ShowcasePiece[] = [
  { kind: 'bronze', label: 'Bronze', sub: '0–5 pts', color: 'text-[#BE8357]', spotHex: TROPHY_SPOTLIGHT.bronze.hex, spotRgb: TROPHY_SPOTLIGHT.bronze.rgb },
  { kind: 'silver', label: 'Silver', sub: '6–24 pts', color: 'text-[#BAC3CF]', spotHex: TROPHY_SPOTLIGHT.silver.hex, spotRgb: TROPHY_SPOTLIGHT.silver.rgb },
  { kind: 'gold', label: 'Gold', sub: '25+ pts', color: 'text-[#DCB65D]', spotHex: TROPHY_SPOTLIGHT.gold.hex, spotRgb: TROPHY_SPOTLIGHT.gold.rgb },
  { kind: 'platinum', label: 'Platinum', sub: '100% Casual', color: 'text-[#E8F1FF]', spotHex: TROPHY_SPOTLIGHT.platinum.hex, spotRgb: TROPHY_SPOTLIGHT.platinum.rgb },
  { kind: 'sapphire', label: 'Sapphire', sub: '100% Hardcore', color: 'text-[#5499F0]', spotHex: TROPHY_SPOTLIGHT.sapphire.hex, spotRgb: TROPHY_SPOTLIGHT.sapphire.rgb },
];

export function HeroTrophyShowcase() {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  // Shared ref lets Three.js respond on the literal next vsync tick with zero React reconciliation lag
  const hoveredIndexRef = useRef<number | null>(null);
  const [mount3D, setMount3D] = useState(false);
  const [canvasReady, setCanvasReady] = useState(false);
  const [contextLost, setContextLost] = useState(false);

  const webglEligible = useSyncExternalStore(
    emptySubscribe,
    () => canRunHeroWebGL(),
    () => false,
  );

  // Start mounting single shared WebGL turntable on next frame (2D WebPs still paint immediately for LCP)
  useEffect(() => {
    if (!webglEligible || contextLost) return;
    const raf = window.requestAnimationFrame(() => setMount3D(true));
    return () => window.cancelAnimationFrame(raf);
  }, [webglEligible, contextLost]);

  const setHover = useCallback((idx: number | null) => {
    hoveredIndexRef.current = idx;
    setHoveredIndex((prev) => (prev === idx ? prev : idx));
  }, []);

  const handleFirstFrame = useCallback(() => {
    setCanvasReady(true);
  }, []);

  const handleContextLost = useCallback(() => {
    setContextLost(true);
    setCanvasReady(false);
  }, []);

  const canvasItems = useMemo(
    () => SHOWCASE_LINEUP.map((p) => ({ kind: p.kind, spotHex: p.spotHex })),
    [],
  );

  const showLive3D = mount3D && webglEligible && !contextLost && canvasReady;

  return (
    <section aria-label="Trophy tiers" className="mt-6 sm:mt-8">
      <div
        className="relative"
        onMouseLeave={() => setHover(null)}
      >
        {/* Previous royal feathered descending volumetric spotlight beams (GPU-cached opacity) */}
        <div
          className="pointer-events-none absolute inset-x-0 -top-12 bottom-0 z-0 grid grid-cols-5 px-4 sm:px-8"
          aria-hidden="true"
        >
          {SHOWCASE_LINEUP.map((piece, idx) => {
            const active = hoveredIndex === idx;
            return (
              <div key={`beam-${piece.kind}`} className="relative h-full w-full overflow-visible">
                {/* Wide atmospheric outer cone */}
                <div
                  className="absolute inset-x-[-40%] -top-6 bottom-0 transition-opacity duration-200 ease-out will-change-[opacity]"
                  style={{
                    opacity: active ? 1 : 0,
                    filter: 'blur(22px)',
                    background: `radial-gradient(ellipse 46% 68% at 50% 42%, rgba(${piece.spotRgb}, 0.28) 0%, rgba(${piece.spotRgb}, 0.14) 42%, rgba(${piece.spotRgb}, 0.04) 72%, transparent 100%)`,
                    maskImage: 'linear-gradient(180deg, transparent 0%, black 26%, black 82%, transparent 100%)',
                    WebkitMaskImage: 'linear-gradient(180deg, transparent 0%, black 26%, black 82%, transparent 100%)',
                  }}
                />
                {/* Focused descending inner light beam (blur wraps clipPath so diagonal edges feather cleanly) */}
                <div
                  className="pointer-events-none absolute inset-x-[-28%] -top-2 bottom-2 transition-opacity duration-200 ease-out will-change-[opacity]"
                  style={{ opacity: active ? 0.92 : 0, filter: 'blur(16px)' }}
                >
                  <div
                    className="h-full w-full"
                    style={{
                      clipPath: 'polygon(36% 0%, 64% 0%, 94% 100%, 6% 100%)',
                      background: `linear-gradient(180deg, transparent 0%, rgba(${piece.spotRgb}, 0.36) 20%, rgba(${piece.spotRgb}, 0.2) 56%, rgba(${piece.spotRgb}, 0.06) 88%, transparent 100%)`,
                    }}
                  />
                </div>
                {/* Core glow halo directly behind the trophy body */}
                <div
                  className="absolute inset-x-[-10%] bottom-4 top-[34%] transition-opacity duration-200 ease-out will-change-[opacity]"
                  style={{
                    opacity: active ? 1 : 0,
                    filter: 'blur(10px)',
                    background: `radial-gradient(ellipse 48% 46% at 50% 58%, rgba(${piece.spotRgb}, 0.32) 0%, rgba(${piece.spotRgb}, 0.08) 58%, transparent 82%)`,
                  }}
                />
              </div>
            );
          })}
        </div>

        {/* Trophy stage plane aligned cleanly onto the top deck of ShelfLedge across 360px–4K */}
        <div className="relative z-10 -mb-[14px] h-[126px] w-full px-4 sm:-mb-[20px] sm:h-[224px] sm:px-8">
          {/* Pure radial spotlight pools glowing directly onto the shelf deck beneath hovered trophy */}
          <div
            className="pointer-events-none absolute inset-x-4 bottom-[4px] z-0 grid grid-cols-5 sm:inset-x-8 sm:bottom-[8px]"
            aria-hidden="true"
          >
            {SHOWCASE_LINEUP.map((piece, idx) => {
              const active = hoveredIndex === idx;
              return (
                <div key={`pool-${piece.kind}`} className="relative flex justify-center">
                  <div
                    className="h-[16px] w-[78%] rounded-full transition-opacity duration-200 ease-out will-change-[opacity] sm:h-[20px]"
                    style={{
                      opacity: active ? 1 : 0,
                      filter: 'blur(4px)',
                      background: `radial-gradient(ellipse at center, rgba(${piece.spotRgb}, 0.72) 0%, rgba(${piece.spotRgb}, 0.24) 50%, transparent 78%)`,
                    }}
                  />
                </div>
              );
            })}
          </div>

          {/* Grounded dark contact shadows */}
          <div
            className="pointer-events-none absolute inset-x-4 bottom-[2px] z-0 grid grid-cols-5 sm:inset-x-8 sm:bottom-[6px]"
            aria-hidden="true"
          >
            {SHOWCASE_LINEUP.map((piece, idx) => (
              <div key={`shd-${piece.kind}`} className="relative flex justify-center">
                <div
                  className={`trophy-contact-shadow h-[9px] w-[58%] transition-transform duration-150 ease-[cubic-bezier(0.34,1.56,0.64,1)] sm:h-[12px] ${
                    hoveredIndex === idx ? 'scale-90 opacity-60' : 'scale-100 opacity-100'
                  }`}
                />
              </div>
            ))}
          </div>

          {/* Instant 2D layer (crossfades out cleanly once single shared WebGL turntable renders frame 1) */}
          <div
            className={`pointer-events-none absolute inset-x-4 inset-y-0 z-10 grid grid-cols-5 items-end gap-1 transition-opacity duration-200 sm:inset-x-8 sm:gap-4 ${
              showLive3D ? 'opacity-0' : 'opacity-100'
            }`}
          >
            {SHOWCASE_LINEUP.map((piece, idx) => (
              <div key={piece.kind} className="relative flex h-full items-end justify-center">
                <img
                  src={`/trophies/${piece.kind}.webp`}
                  alt={`${piece.label} trophy`}
                  width={220}
                  height={220}
                  fetchPriority={piece.kind === 'sapphire' ? 'high' : undefined}
                  decoding={piece.kind === 'sapphire' ? 'sync' : 'async'}
                  className={`aspect-square w-full max-w-[186px] object-contain object-bottom drop-shadow-[0_6px_12px_rgba(0,0,0,0.4)] transition-transform duration-150 ease-[cubic-bezier(0.34,1.56,0.64,1)] ${
                    hoveredIndex === idx ? '-translate-y-2' : 'translate-y-0'
                  }`}
                />
              </div>
            ))}
          </div>

          {/* Single shared live WebGL 3D turntable: all 5 sculpted trophies rotating clockwise */}
          {mount3D && webglEligible && !contextLost && (
            <div
              className={`pointer-events-none absolute inset-x-4 inset-y-0 z-10 transition-opacity duration-200 sm:inset-x-8 ${
                showLive3D ? 'opacity-100' : 'opacity-0'
              }`}
              aria-hidden="true"
            >
              <HeroTrophyCanvas
                items={canvasItems}
                hoveredIndexRef={hoveredIndexRef}
                onFirstFrame={handleFirstFrame}
                onContextLost={handleContextLost}
              />
            </div>
          )}

          {/* Clean non-clickable hover/focus zones aligned 1:1 with the 5 trophy columns */}
          <div className="absolute inset-x-4 inset-y-0 z-20 grid grid-cols-5 sm:inset-x-8">
            {SHOWCASE_LINEUP.map((piece, idx) => (
              <div
                key={`hit-${piece.kind}`}
                tabIndex={0}
                aria-label={`${piece.label} (${piece.sub})`}
                onMouseEnter={() => setHover(idx)}
                onFocus={() => setHover(idx)}
                onBlur={() => {
                  if (hoveredIndexRef.current === idx) setHover(null);
                }}
                className="h-full w-full cursor-default bg-transparent focus-visible:outline-none"
              />
            ))}
          </div>
        </div>

        <ShelfLedge size="hero" />

        <div className="-mt-1 grid grid-cols-5 gap-1 px-4 text-center text-[11px] sm:gap-4 sm:px-8 sm:text-xs">
          {SHOWCASE_LINEUP.map((piece, idx) => {
            const active = hoveredIndex === idx;
            return (
              <div
                key={`lbl-${piece.kind}`}
                className="min-w-0 cursor-default select-none"
                onMouseEnter={() => setHover(idx)}
              >
                <span
                  className={`block truncate font-medium transition-colors duration-150 ${piece.color}`}
                  style={
                    active ? { textShadow: `0 0 14px rgba(${piece.spotRgb}, 0.6)` } : undefined
                  }
                >
                  {piece.label}
                </span>
                <span
                  className={`mt-0.5 hidden truncate text-[10px] transition-colors duration-150 sm:block ${
                    active ? 'text-[#C4CAD4]' : 'text-[#838A96]'
                  }`}
                >
                  {piece.sub}
                </span>
              </div>
            );
          })}
        </div>

        <p className="mt-4 text-center text-[11px] text-[#838A96]">
          Bronze, Silver &amp; Gold mark individual achievements · Platinum &amp; Sapphire mark 100% mastery.
        </p>
      </div>
    </section>
  );
}
