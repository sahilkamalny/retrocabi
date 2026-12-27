'use client';

import dynamic from 'next/dynamic';
import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import type { TrophyVisualKind } from '@/lib/trophy3d/geometry';
import { ShelfLedge } from '@/components/ui/ShelfLedge';

const HeroTrophyCanvas = dynamic(
  () => import('./HeroTrophyCanvas').then((m) => m.HeroTrophyCanvas),
  { ssr: false },
);

const emptySubscribe = () => () => {};

function canRunHeroWebGL(): boolean {
  if (typeof window === 'undefined') return false;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  if (conn?.saveData) return false;
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return false;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    if (ext) {
      const renderer = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) ?? '');
      if (/swiftshader|llvmpipe|software/i.test(renderer)) return false;
    }
    return true;
  } catch {
    return false;
  }
}

export interface ShowcasePiece {
  kind: TrophyVisualKind;
  label: string;
  sub: string;
  color: string;
  /** Exact primary metal color from src/lib/trophy3d/geometry.ts */
  spotHex: string;
  /** RGB triplet for smooth CSS volumetric overhead beam + shelf pool */
  spotRgb: string;
}

export const SHOWCASE_LINEUP: ShowcasePiece[] = [
  {
    kind: 'bronze',
    label: 'Bronze',
    sub: '0–5 pts',
    color: 'text-[#BE8357]',
    spotHex: '#BE8357',
    spotRgb: '190, 131, 87',
  },
  {
    kind: 'silver',
    label: 'Silver',
    sub: '6–24 pts',
    color: 'text-[#BAC3CF]',
    spotHex: '#C8CFD9',
    spotRgb: '200, 207, 217',
  },
  {
    kind: 'gold',
    label: 'Gold',
    sub: '25+ pts',
    color: 'text-[#DCB65D]',
    spotHex: '#DCB65D',
    spotRgb: '220, 182, 93',
  },
  {
    kind: 'platinum',
    label: 'Platinum',
    sub: '100% Casual',
    color: 'text-[#E8F1FF]',
    spotHex: '#DCE8F7',
    spotRgb: '220, 232, 247',
  },
  {
    kind: 'sapphire',
    label: 'Sapphire',
    sub: '100% Hardcore',
    color: 'text-[#5499F0]',
    spotHex: '#2B7AE2',
    spotRgb: '43, 122, 226',
  },
];

export function HeroTrophyShowcase() {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [mount3D, setMount3D] = useState(false);
  const [canvasReady, setCanvasReady] = useState(false);
  const [contextLost, setContextLost] = useState(false);

  const webglEligible = useSyncExternalStore(
    emptySubscribe,
    () => canRunHeroWebGL(),
    () => false,
  );

  // Let SSR/2D WebPs paint immediately (instant LCP), then mount the single shared WebGL turntable
  useEffect(() => {
    if (!webglEligible || contextLost) return;
    const timer = window.setTimeout(() => setMount3D(true), 140);
    return () => window.clearTimeout(timer);
  }, [webglEligible, contextLost]);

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
      {/* Shared stage container holding overhead volumetric beams, 2D instant fallback, and single WebGL canvas */}
      <div
        className="relative"
        onMouseLeave={() => setHoveredIndex(null)}
      >
        {/* Silky feathered overhead volumetric spotlight cones descending seamlessly from above */}
        <div
          className="pointer-events-none absolute inset-x-0 -top-12 bottom-0 z-0 grid grid-cols-5 px-4 sm:px-8"
          aria-hidden="true"
        >
          {SHOWCASE_LINEUP.map((piece, idx) => {
            const active = hoveredIndex === idx;
            return (
              <div key={`beam-${piece.kind}`} className="relative h-full w-full overflow-visible">
                {/* Wide atmospheric outer cone — heavily blurred so zero hard diagonal edges appear */}
                <div
                  className="absolute inset-x-[-40%] -top-6 bottom-0 transition-opacity duration-350 ease-out"
                  style={{
                    opacity: active ? 1 : 0,
                    filter: 'blur(22px)',
                    background: `radial-gradient(ellipse 46% 68% at 50% 42%, rgba(${piece.spotRgb}, 0.28) 0%, rgba(${piece.spotRgb}, 0.14) 42%, rgba(${piece.spotRgb}, 0.04) 72%, transparent 100%)`,
                    maskImage: 'linear-gradient(180deg, transparent 0%, black 26%, black 82%, transparent 100%)',
                    WebkitMaskImage: 'linear-gradient(180deg, transparent 0%, black 26%, black 82%, transparent 100%)',
                  }}
                />
                {/* Focused descending inner light beam (blur wraps clipPath so diagonal edges feather cleanly!) */}
                <div
                  className="pointer-events-none absolute inset-x-[-28%] -top-2 bottom-2 transition-opacity duration-300 ease-out"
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
                {/* Warm core glow halo directly behind the trophy body */}
                <div
                  className="absolute inset-x-[-10%] bottom-4 top-[34%] transition-opacity duration-300 ease-out"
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

        {/* Trophy stage plane aligned cleanly onto the top deck of ShelfLedge */}
        <div className="relative z-10 -mb-[14px] h-[186px] w-full px-4 sm:-mb-[20px] sm:h-[224px] sm:px-8">
          {/* Colored spotlight pools glowing directly onto the shelf deck beneath hovered trophy */}
          <div
            className="pointer-events-none absolute inset-x-4 bottom-[4px] z-0 grid grid-cols-5 sm:inset-x-8 sm:bottom-[8px]"
            aria-hidden="true"
          >
            {SHOWCASE_LINEUP.map((piece, idx) => {
              const active = hoveredIndex === idx;
              return (
                <div key={`pool-${piece.kind}`} className="relative flex justify-center">
                  <div
                    className="h-[16px] w-[78%] rounded-full transition-opacity duration-300 ease-out sm:h-[20px]"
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
                  className={`trophy-contact-shadow h-[9px] w-[58%] transition-transform duration-200 ease-[cubic-bezier(0.34,1.56,0.64,1)] sm:h-[12px] ${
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
                  className={`aspect-square w-full max-w-[186px] object-contain object-bottom drop-shadow-[0_6px_12px_rgba(0,0,0,0.4)] transition-transform duration-200 ease-[cubic-bezier(0.34,1.56,0.64,1)] ${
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
                hoveredIndex={hoveredIndex}
                onFirstFrame={handleFirstFrame}
                onContextLost={handleContextLost}
              />
            </div>
          )}

          {/* Clean invisible hover/focus hit targets aligned 1:1 with the 5 trophy columns */}
          <div className="absolute inset-x-4 inset-y-0 z-20 grid grid-cols-5 sm:inset-x-8">
            {SHOWCASE_LINEUP.map((piece, idx) => (
              <button
                key={`hit-${piece.kind}`}
                type="button"
                aria-label={`${piece.label} (${piece.sub})`}
                onMouseEnter={() => setHoveredIndex(idx)}
                onFocus={() => setHoveredIndex(idx)}
                onBlur={() => setHoveredIndex((prev) => (prev === idx ? null : prev))}
                className="h-full w-full cursor-pointer bg-transparent focus-visible:outline-none"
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
                className="min-w-0 cursor-pointer select-none"
                onMouseEnter={() => setHoveredIndex(idx)}
              >
                <span
                  className={`block truncate font-medium transition duration-200 ${piece.color} ${
                    active ? 'brightness-125' : ''
                  }`}
                  style={
                    active ? { textShadow: `0 0 14px rgba(${piece.spotRgb}, 0.55)` } : undefined
                  }
                >
                  {piece.label}
                </span>
                <span
                  className={`mt-0.5 hidden truncate text-[10px] transition duration-200 sm:block ${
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
