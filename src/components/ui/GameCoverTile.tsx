'use client';

import { useState } from 'react';

interface GameCoverTileProps {
  title: string;
  consoleName: string;
  boxArtUrl?: string | null;
  iconUrl?: string | null;
  accentColor?: string | null;
  className?: string;
}

const CONSOLE_SHORT: Record<string, string> = {
  'SNES/Super Famicom': 'SNES',
  'NES/Famicom': 'NES',
  'Game Boy Advance': 'GBA',
  'Game Boy': 'GB',
  'Game Boy Color': 'GBC',
  PlayStation: 'PS1',
  'PlayStation 2': 'PS2',
  'PlayStation Portable': 'PSP',
  'Nintendo 64': 'N64',
  GameCube: 'GC',
  'Nintendo DS': 'NDS',
  'Genesis/Mega Drive': 'MD',
  Dreamcast: 'DC',
  Arcade: 'ARC',
};

export function shortConsoleName(name: string): string {
  return CONSOLE_SHORT[name] ?? (name.length > 10 ? name.slice(0, 9).trim() : name);
}

const FALLBACK_PALETTE = [
  '#7D96B8', // slate blue
  '#8FA68B', // sage moss
  '#B68F72', // warm sandstone
  '#9A86B5', // muted plum
  '#6FA3A8', // dusty teal
  '#B57F8A', // muted rose
  '#A89B6E', // antique olive
  '#768CA3', // steel harbor
  '#A97C6A', // terracotta clay
  '#7FA191', // seafoam slate
  '#8B8EB5', // soft indigo
  '#A69080', // warm taupe
] as const;

function hashSeed(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

/**
 * Returns a valid explicit artwork/demo accent hex, or a deterministic per-title
 * muted gallery color when artwork is missing or only the generic fallback was returned.
 */
function resolveCoverAccent(raw: string | null | undefined, seed: number): string {
  if (raw && /^#[0-9a-f]{6}$/i.test(raw) && raw.toUpperCase() !== '#9FB6DA') {
    return raw;
  }
  return FALLBACK_PALETTE[seed % FALLBACK_PALETTE.length]!;
}

/**
 * Displays:
 * 1) Real native-ratio RA `ImageBoxArt` (when fetched) with zero cropping.
 * 2) Crisp square pixel-art RA `ImageIcon` (always available with zero extra API calls).
 * 3) Original restrained procedural sleeve in Demo Mode (zero copyrighted RA art).
 */
export function GameCoverTile({
  title,
  consoleName,
  boxArtUrl,
  iconUrl,
  accentColor,
  className = '',
}: GameCoverTileProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const candidateSrc = boxArtUrl || iconUrl || null;
  const src = candidateSrc && candidateSrc !== failedSrc ? candidateSrc : null;

  if (src) {
    const isSmallIcon = !boxArtUrl && Boolean(iconUrl);
    return (
      <div
        className={`relative overflow-hidden rounded-[5px] bg-[#17191D] ring-1 ring-white/[0.1] ${className}`}
      >
        <img
          src={src}
          alt={title}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setFailedSrc(candidateSrc)}
          className={`h-full w-full ${
            isSmallIcon ? 'pixel-art object-contain p-1' : 'object-contain'
          }`}
        />
      </div>
    );
  }

  // Original minimal geometric cover sleeve (used in Demo Mode or when RA lacks artwork)
  const seed = hashSeed(title);
  const accent = resolveCoverAccent(accentColor, seed);
  const circleX = 28 + (seed % 44);
  const circleY = 26 + ((seed >> 4) % 34);
  const ringScale = 0.72 + ((seed >> 8) % 32) / 100;

  return (
    <div
      className={`relative flex flex-col justify-between overflow-hidden rounded-[5px] border border-white/[0.1] p-2 text-left ${className}`}
      style={{
        background: `linear-gradient(155deg, color-mix(in srgb, ${accent} 34%, #1A1D22) 0%, #15171C 58%, #101215 100%)`,
      }}
      aria-label={`${title} cover`}
    >
      {/* Subtle geometric cover emblem */}
      <svg
        viewBox="0 0 100 100"
        preserveAspectRatio="xMidYMid slice"
        className="pointer-events-none absolute inset-0 h-full w-full opacity-35"
        aria-hidden="true"
      >
        <circle
          cx={circleX}
          cy={circleY}
          r={28 * ringScale}
          fill={accent}
          fillOpacity="0.22"
        />
        <circle
          cx={circleX}
          cy={circleY}
          r={38 * ringScale}
          fill="none"
          stroke={accent}
          strokeOpacity="0.38"
          strokeWidth="1.2"
        />
        <line
          x1="0"
          y1={64}
          x2="100"
          y2={64}
          stroke="rgba(255,255,255,0.12)"
          strokeWidth="0.8"
        />
      </svg>

      {/* Subtle spine accent bar */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 w-[2px]"
        style={{ background: accent, opacity: 0.55 }}
      />

      <span className="relative z-10 font-mono text-[8px] font-medium tracking-wider text-[#E3E9F2]/80">
        {shortConsoleName(consoleName)}
      </span>
      <p className="relative z-10 line-clamp-3 text-[9px] font-semibold leading-[1.2] tracking-[-0.01em] text-[#F2F3F5] [overflow-wrap:anywhere]">
        {title}
      </p>
    </div>
  );
}
