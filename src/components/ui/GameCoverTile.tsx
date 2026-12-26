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
 * Displays native-ratio RA box art without distortion/cropping, or a calm,
 * understated matte graphite sleeve when artwork is unavailable (Demo Mode).
 */
export function GameCoverTile({
  title,
  consoleName,
  boxArtUrl,
  iconUrl,
  className = '',
}: GameCoverTileProps) {
  const [imgError, setImgError] = useState(false);
  const src = !imgError ? boxArtUrl || iconUrl : null;

  if (src) {
    const isSmallIcon = !boxArtUrl && Boolean(iconUrl);
    return (
      <div
        className={`relative overflow-hidden rounded-[6px] bg-[#17191D] ring-1 ring-white/[0.08] ${className}`}
      >
        <img
          src={src}
          alt={title}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className={`h-full w-full ${
            isSmallIcon ? 'pixel-art object-contain p-1.5' : 'object-contain'
          }`}
        />
      </div>
    );
  }

  return (
    <div
      className={`relative flex flex-col justify-between overflow-hidden rounded-[6px] bg-[#1B1D22] p-2.5 text-left ring-1 ring-white/[0.08] ${className}`}
      aria-label={`${title} cover`}
    >
      <span className="font-mono text-[9px] tracking-wide text-[#838A96]">
        {shortConsoleName(consoleName)}
      </span>
      <p className="line-clamp-3 text-[10px] font-medium leading-[1.25] text-[#D7DBE0] [overflow-wrap:anywhere]">
        {title}
      </p>
    </div>
  );
}
