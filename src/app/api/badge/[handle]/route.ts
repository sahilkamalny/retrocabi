import { NextRequest } from 'next/server';
import { APP_CONFIG, isValidHandle } from '@/lib/config';
import { getProfileShelf } from '@/lib/ra/client';

export const runtime = 'nodejs';

function escapeXml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function truncate(str: string, max: number): string {
  return str.length > max ? `${str.slice(0, max - 1).trim()}…` : str;
}

/**
 * Embeddable pure-SVG profile badge so sites/READMEs can embed via `<img>`
 * without relaxing `frame-ancestors 'none'`.
 * Query params: `?style=card` (default 460x120) or `?style=compact` (340x44).
 */
export async function GET(
  req: NextRequest,
  context: { params: Promise<{ handle: string }> },
) {
  const { handle } = await context.params;
  const decoded = decodeURIComponent(handle ?? '').trim();
  if (!isValidHandle(decoded)) {
    return new Response('Invalid handle', { status: 400 });
  }

  let data;
  try {
    data = await getProfileShelf(decoded);
  } catch {
    return new Response('Profile unavailable', { status: 404 });
  }

  const style = req.nextUrl.searchParams.get('style') === 'compact' ? 'compact' : 'card';
  const username = escapeXml(truncate(data.profile.username, style === 'compact' ? 16 : 22));
  const counts = data.profile.trophyCounts;
  const pts = data.profile.hardcorePoints.toLocaleString('en-US');
  const level = data.profile.shelfLevel.level;
  const demoTag = data.profile.isDemo ? ' · Demo' : '';

  const svg =
    style === 'compact'
      ? `<svg xmlns="http://www.w3.org/2000/svg" width="380" height="44" viewBox="0 0 380 44" role="img" aria-label="${username} on ${APP_CONFIG.name}">
  <rect x="0.5" y="0.5" width="379" height="43" rx="8" fill="#111214" stroke="rgba(255,255,255,0.12)" />
  <text x="14" y="26" font-family="system-ui,-apple-system,sans-serif" font-size="13" font-weight="600" fill="#F2F3F5">${username}</text>
  <text x="152" y="26" font-family="ui-monospace,monospace" font-size="11" fill="#838A96">Lv ${level}</text>
  <polygon points="207,16 208.7,19.7 212.8,20.2 209.8,23 210.6,27 207,25 203.4,27 204.2,23 201.2,20.2 205.3,19.7" fill="#BAC3CF" />
  <text x="217" y="26" font-family="ui-monospace,monospace" font-size="11" font-weight="600" fill="#BAC3CF">${counts.beatenCasual}</text>
  <polygon points="252,16 253.7,19.7 257.8,20.2 254.8,23 255.6,27 252,25 248.4,27 249.2,23 246.2,20.2 250.3,19.7" fill="#DCB65D" />
  <text x="262" y="26" font-family="ui-monospace,monospace" font-size="11" font-weight="600" fill="#DCB65D">${counts.beatenHardcore}</text>
  <text x="296" y="26" font-family="ui-monospace,monospace" font-size="11" font-weight="600" fill="#E8F1FF">${counts.platinum}P</text>
  <text x="336" y="26" font-family="ui-monospace,monospace" font-size="11" font-weight="600" fill="#5499F0">${counts.sapphire}S</text>
</svg>`
      : `<svg xmlns="http://www.w3.org/2000/svg" width="490" height="120" viewBox="0 0 490 120" role="img" aria-label="${username} trophy summary on ${APP_CONFIG.name}">
  <rect x="0.5" y="0.5" width="489" height="119" rx="12" fill="#111214" stroke="rgba(255,255,255,0.12)" />
  <text x="22" y="30" font-family="system-ui,-apple-system,sans-serif" font-size="12" font-weight="600" fill="#F2F3F5">retrocabi<tspan fill="#838A96">.net</tspan></text>
  <text x="468" y="30" text-anchor="end" font-family="ui-monospace,monospace" font-size="11" fill="#838A96">Level ${level}${demoTag}</text>
  <line x1="22" y1="42" x2="468" y2="42" stroke="rgba(255,255,255,0.08)" />
  <text x="22" y="74" font-family="system-ui,-apple-system,sans-serif" font-size="22" font-weight="700" fill="#F2F3F5">${username}</text>
  <text x="22" y="96" font-family="ui-monospace,monospace" font-size="10.5" fill="#A4AAB4">${pts} HC pts · ${data.profile.retroPoints.toLocaleString('en-US')} RetroPts</text>
  <text x="292" y="74" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="18" font-weight="700" fill="#BAC3CF">${counts.beatenCasual}</text>
  <text x="292" y="92" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="10" fill="#838A96">Casual</text>
  <text x="344" y="74" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="18" font-weight="700" fill="#DCB65D">${counts.beatenHardcore}</text>
  <text x="344" y="92" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="10" fill="#838A96">Hardcore</text>
  <text x="398" y="74" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="18" font-weight="700" fill="#E8F1FF">${counts.platinum}</text>
  <text x="398" y="92" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="10" fill="#838A96">Platinum</text>
  <text x="450" y="74" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="18" font-weight="700" fill="#5499F0">${counts.sapphire}</text>
  <text x="450" y="92" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="10" fill="#838A96">Sapphire</text>
</svg>`;

  return new Response(svg, {
    status: 200,
    headers: {
      'Content-Type': 'image/svg+xml; charset=utf-8',
      'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
      'X-Content-Type-Options': 'nosniff',
      'Cross-Origin-Resource-Policy': 'cross-origin',
    },
  });
}
