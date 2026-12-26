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

/**
 * Displays RA box art natively without distortion/cropping, or gracefully falls back
 * to a curated typographic dark-vault cartridge cover (also used in Demo Mode so zero
 * copyrighted game art is ever committed to the repo).
 */
export function GameCoverTile({
  title,
  consoleName,
  boxArtUrl,
  iconUrl,
  accentColor,
  className = '',
}: GameCoverTileProps) {
  const [imgError, setImgError] = useState(false);
  const src = !imgError ? boxArtUrl || iconUrl : null;
  const accent = accentColor && /^#[0-9a-f]{6}$/i.test(accentColor) ? accentColor : '#4C8DFF';

  if (src) {
    const isSmallIcon = !boxArtUrl && Boolean(iconUrl);
    return (
      <div
        className={`relative overflow-hidden rounded-md bg-[#0E162B] ring-1 ring-white/12 ${className}`}
      >
        <img
          src={src}
          alt={title}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className={`h-full w-full ${
            isSmallIcon ? 'pixel-art object-contain p-2' : 'object-contain'
          }`}
        />
      </div>
    );
  }

  return (
    <div
      className={`relative flex flex-col justify-between overflow-hidden rounded-md p-2 text-left ring-1 ring-white/15 ${className}`}
      style={{
        background: `linear-gradient(155deg, color-mix(in srgb, ${accent} 34%, #101933) 0%, #0B1226 58%, #070B18 100%)`,
      }}
      aria-label={`${title} cover`}
    >
      <div
        className="pointer-events-none absolute -right-5 -top-5 h-20 w-20 rounded-full blur-2xl opacity-45"
        style={{ backgroundColor: accent }}
      />
      <div className="relative z-10 flex items-center justify-between gap-1">
        <span className="rounded bg-black/40 px-1.5 py-0.5 font-mono text-[8.5px] font-medium tracking-wide text-[#DDE7F3]/95">
          {shortConsoleName(consoleName)}
        </span>
      </div>
      <p className="relative z-10 line-clamp-3 font-display text-[9.5px] font-semibold leading-[1.2] text-[#F0F4FA] drop-shadow-[0_1px_6px_rgba(0,0,0,0.85)] [overflow-wrap:anywhere]">
        {title}
      </p>
      <div
        className="relative z-10 h-0.5 w-7 rounded-full opacity-85"
        style={{ backgroundColor: accent }}
      />
    </div>
  );
}
