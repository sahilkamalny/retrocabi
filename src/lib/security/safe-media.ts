import sharp from 'sharp';
import { APP_CONFIG } from '@/lib/config';

const ALLOWED_MEDIA_HOST = 'media.retroachievements.org';
const ALLOWED_PATH_RE = /^\/(Images|UserPic|Badge)\/[A-Za-z0-9._-]+\.(png|jpe?g|gif|webp)$/i;
const ALLOWED_MIMES = new Set(['image/png', 'image/jpeg', 'image/gif', 'image/webp']);
const MAX_MEDIA_BYTES = 2 * 1024 * 1024; // 2 MB cap

export function validateRaMediaPath(path: string | null | undefined): string | null {
  if (!path || typeof path !== 'string') return null;
  if (path.includes('..') || path.includes('\\')) return null;
  if (!ALLOWED_PATH_RE.test(path)) return null;
  return path;
}

/**
 * Fetches an allowlisted RA image strictly server-side:
 * - HTTPS only, host === media.retroachievements.org
 * - Path under /Images/, /UserPic/, /Badge/
 * - Redirects blocked (prevent SSRF bounce)
 * - Timeout + byte cap + strict MIME allowlist (never SVG)
 */
export async function fetchAllowlistedRaImage(path: string | null | undefined): Promise<{
  buffer: Buffer;
  contentType: string;
} | null> {
  const safePath = validateRaMediaPath(path);
  if (!safePath) return null;

  const url = new URL(`${APP_CONFIG.raMediaBaseUrl}${safePath}`);
  if (url.protocol !== 'https:' || url.hostname !== ALLOWED_MEDIA_HOST) return null;

  try {
    const res = await fetch(url.toString(), {
      method: 'GET',
      redirect: 'error',
      signal: AbortSignal.timeout(4500),
      headers: {
        'User-Agent': 'retrocabi.net/0.1 (metadata accent/OG)',
      },
    });
    if (!res.ok) return null;
    const contentType = (res.headers.get('content-type') ?? '').split(';')[0]?.trim().toLowerCase() ?? '';
    if (!ALLOWED_MIMES.has(contentType)) return null;

    const arrayBuf = await res.arrayBuffer();
    if (arrayBuf.byteLength === 0 || arrayBuf.byteLength > MAX_MEDIA_BYTES) return null;
    return { buffer: Buffer.from(arrayBuf), contentType };
  } catch {
    return null;
  }
}

/** Converts an allowlisted RA image to a PNG data URI safe for `next/og` (Satori rejects WebP). */
export async function fetchRaImageAsPngDataUri(path: string | null | undefined, maxSize = 256): Promise<string | null> {
  const fetched = await fetchAllowlistedRaImage(path);
  if (!fetched) return null;
  try {
    const png = await sharp(fetched.buffer)
      .resize(maxSize, maxSize, { fit: 'inside', withoutEnlargement: true })
      .png()
      .toBuffer();
    return `data:image/png;base64,${png.toString('base64')}`;
  } catch {
    return null;
  }
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  r /= 255;
  g /= 255;
  b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
  else if (max === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  return [h / 6, s, l];
}

function hslToHex(h: number, s: number, l: number): string {
  const hue2rgb = (p: number, q: number, t: number) => {
    let tt = t;
    if (tt < 0) tt += 1;
    if (tt > 1) tt -= 1;
    if (tt < 1 / 6) return p + (q - p) * 6 * tt;
    if (tt < 1 / 2) return q;
    if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
    return p;
  };
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const toHex = (v: number) => Math.round(v * 255).toString(16).padStart(2, '0');
  return `#${toHex(hue2rgb(p, q, h + 1 / 3))}${toHex(hue2rgb(p, q, h))}${toHex(hue2rgb(p, q, h - 1 / 3))}`;
}

/** Extracts a vibrant, dark-room-safe accent color hex from an allowlisted RA artwork path. */
export async function extractAccentColor(path: string | null | undefined): Promise<string | null> {
  const fetched = await fetchAllowlistedRaImage(path);
  if (!fetched) return null;
  try {
    const { data, info } = await sharp(fetched.buffer)
      .resize(24, 24, { fit: 'cover' })
      .removeAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });

    let bestH = 0.6;
    let bestS = 0;
    let bestScore = -1;

    for (let i = 0; i < data.length; i += info.channels) {
      const r = data[i] ?? 0;
      const g = data[i + 1] ?? 0;
      const b = data[i + 2] ?? 0;
      const [h, s, l] = rgbToHsl(r, g, b);
      // Prefer saturated midtones over washed grays or deep blacks
      const score = s * (1 - Math.abs(l - 0.5) * 1.8);
      if (score > bestScore && l > 0.14 && l < 0.85) {
        bestScore = score;
        bestH = h;
        bestS = s;
      }
    }

    if (bestScore < 0.08) return '#4C8DFF';
    return hslToHex(bestH, Math.min(0.82, Math.max(0.45, bestS)), 0.6);
  } catch {
    return '#4C8DFF';
  }
}
