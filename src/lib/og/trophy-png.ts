import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const trophyCache = new Map<string, string>();
const trophyIconCache = new Map<string, string>();

type TrophyPngKind =
  | 'sapphire'
  | 'platinum'
  | 'beaten-hardcore'
  | 'beaten-casual'
  | 'gold'
  | 'silver'
  | 'bronze';

/**
 * Loads pre-rendered transparent PNG trophy images via explicit literal static paths
 * (Satori / next/og rejects WebP inputs; explicit static expressions keep Turbopack
 * output file tracing scoped strictly to public/trophies/).
 */
export function loadTrophyPngDataUri(kind: TrophyPngKind): string {
  const cached = trophyCache.get(kind);
  if (cached) return cached;

  let buf: Buffer;
  switch (kind) {
    case 'sapphire':
      buf = readFileSync(join(process.cwd(), 'public', 'trophies', 'sapphire.png'));
      break;
    case 'platinum':
      buf = readFileSync(join(process.cwd(), 'public', 'trophies', 'platinum.png'));
      break;
    case 'beaten-hardcore':
      buf = readFileSync(join(process.cwd(), 'public', 'trophies', 'beaten-hardcore.png'));
      break;
    case 'beaten-casual':
      buf = readFileSync(join(process.cwd(), 'public', 'trophies', 'beaten-casual.png'));
      break;
    case 'gold':
      buf = readFileSync(join(process.cwd(), 'public', 'trophies', 'gold.png'));
      break;
    case 'silver':
      buf = readFileSync(join(process.cwd(), 'public', 'trophies', 'silver.png'));
      break;
    case 'bronze':
      buf = readFileSync(join(process.cwd(), 'public', 'trophies', 'bronze.png'));
      break;
  }

  const uri = `data:image/png;base64,${buf.toString('base64')}`;
  trophyCache.set(kind, uri);
  return uri;
}

/** Tightly-trimmed optically centered 128x128 icon for cards/mosaics (no bottom shelf margin). */
export function loadTrophyIconPngDataUri(kind: TrophyPngKind): string {
  const cached = trophyIconCache.get(kind);
  if (cached) return cached;

  let buf: Buffer;
  switch (kind) {
    case 'sapphire':
      buf = readFileSync(join(process.cwd(), 'public', 'trophies', 'icons', 'sapphire.png'));
      break;
    case 'platinum':
      buf = readFileSync(join(process.cwd(), 'public', 'trophies', 'icons', 'platinum.png'));
      break;
    case 'beaten-hardcore':
      buf = readFileSync(join(process.cwd(), 'public', 'trophies', 'icons', 'beaten-hardcore.png'));
      break;
    case 'beaten-casual':
      buf = readFileSync(join(process.cwd(), 'public', 'trophies', 'icons', 'beaten-casual.png'));
      break;
    case 'gold':
      buf = readFileSync(join(process.cwd(), 'public', 'trophies', 'icons', 'gold.png'));
      break;
    case 'silver':
      buf = readFileSync(join(process.cwd(), 'public', 'trophies', 'icons', 'silver.png'));
      break;
    case 'bronze':
      buf = readFileSync(join(process.cwd(), 'public', 'trophies', 'icons', 'bronze.png'));
      break;
  }

  const uri = `data:image/png;base64,${buf.toString('base64')}`;
  trophyIconCache.set(kind, uri);
  return uri;
}
