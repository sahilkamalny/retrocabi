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
      ? `<svg xmlns="http://www.w3.org/2000/svg" width="340" height="44" viewBox="0 0 340 44" role="img" aria-label="${username} on ${APP_CONFIG.name}">
  <rect x="0.5" y="0.5" width="339" height="43" rx="8" fill="#111214" stroke="rgba(255,255,255,0.12)" />
  <text x="14" y="26" font-family="system-ui,-apple-system,sans-serif" font-size="13" font-weight="600" fill="#F2F3F5">${username}</text>
  <text x="162" y="26" font-family="ui-monospace,monospace" font-size="11" fill="#838A96">Lv ${level}</text>
  <text x="216" y="26" font-family="ui-monospace,monospace" font-size="11" font-weight="600" fill="#5499F0">${counts.sapphire}S</text>
  <text x="256" y="26" font-family="ui-monospace,monospace" font-size="11" font-weight="600" fill="#E8F1FF">${counts.platinum}P</text>
  <polygon points="301,16 302.7,19.7 306.8,20.2 303.8,23 304.6,27 301,25 297.4,27 298.2,23 295.2,20.2 299.3,19.7" fill="#DCB65D" />
  <text x="311" y="26" font-family="ui-monospace,monospace" font-size="11" font-weight="600" fill="#DCB65D">${counts.beaten}</text>
</svg>`
      : `<svg xmlns="http://www.w3.org/2000/svg" width="460" height="120" viewBox="0 0 460 120" role="img" aria-label="${username} trophy summary on ${APP_CONFIG.name}">
  <rect x="0.5" y="0.5" width="459" height="119" rx="12" fill="#111214" stroke="rgba(255,255,255,0.12)" />
  <text x="22" y="30" font-family="system-ui,-apple-system,sans-serif" font-size="12" font-weight="600" fill="#F2F3F5">retrocabi<tspan fill="#838A96">.net</tspan></text>
  <text x="438" y="30" text-anchor="end" font-family="ui-monospace,monospace" font-size="11" fill="#838A96">Level ${level}${demoTag}</text>
  <line x1="22" y1="42" x2="438" y2="42" stroke="rgba(255,255,255,0.08)" />
  <text x="22" y="74" font-family="system-ui,-apple-system,sans-serif" font-size="22" font-weight="700" fill="#F2F3F5">${username}</text>
  <text x="22" y="96" font-family="ui-monospace,monospace" font-size="10.5" fill="#A4AAB4">${pts} HC pts · ${data.profile.retroPoints.toLocaleString('en-US')} RetroPts</text>
  <text x="314" y="74" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="18" font-weight="700" fill="#5499F0">${counts.sapphire}</text>
  <text x="314" y="92" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="10" fill="#838A96">Sapphire</text>
  <text x="368" y="74" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="18" font-weight="700" fill="#E8F1FF">${counts.platinum}</text>
  <text x="368" y="92" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="10" fill="#838A96">Platinum</text>
  <text x="418" y="74" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="18" font-weight="700" fill="#DCB65D">${counts.beaten}</text>
  <text x="418" y="92" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="10" fill="#838A96">Beaten</text>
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
