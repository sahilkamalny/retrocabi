import { ImageResponse } from 'next/og';
import { NextRequest } from 'next/server';
import { APP_CONFIG, isValidHandle } from '@/lib/config';
import { loadTrophyPngDataUri } from '@/lib/og/trophy-png';
import { getProfileShelf } from '@/lib/ra/client';

export const runtime = 'nodejs';

function shortSys(name: string): string {
  const map: Record<string, string> = {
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
  return map[name] ?? name.slice(0, 10);
}

function cleanTruncate(str: string, max: number): string {
  if (str.length <= max) return str;
  const sliced = str.slice(0, max - 1).trim();
  const lastSpace = sliced.lastIndexOf(' ');
  return `${(lastSpace > max * 0.6 ? sliced.slice(0, lastSpace) : sliced).trim()}…`;
}

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ handle: string }> },
) {
  const { handle } = await context.params;
  const decoded = decodeURIComponent(handle ?? '').trim();
  if (!isValidHandle(decoded)) return new Response('Invalid handle', { status: 400 });

  const showNums = req.nextUrl.searchParams.get('nums') !== '0';
  const showWatermark = req.nextUrl.searchParams.get('wm') !== '0';

  let data;
  try {
    data = await getProfileShelf(decoded);
  } catch {
    return new Response('Profile unavailable', { status: 404 });
  }

  const icons = {
    platinum: loadTrophyPngDataUri('platinum'),
    completed: loadTrophyPngDataUri('completed'),
    gold: loadTrophyPngDataUri('gold'),
    silver: loadTrophyPngDataUri('silver'),
  };

  // Show up to 20 trophies in a clean 5x4 Flexbox mosaic (Satori doesn't support CSS Grid!)
  const items = data.trophies.slice(0, 20);
  const rows = [];
  for (let i = 0; i < items.length; i += 5) {
    rows.push(items.slice(i, i + 5));
  }

  const img = new ImageResponse(
    (
      <div
        style={{
          display: 'flex',
          width: '1200px',
          height: '900px',
          flexDirection: 'column',
          justifyContent: 'space-between',
          background: 'linear-gradient(155deg, #101A36 0%, #0A0F1F 55%, #060A15 100%)',
          color: '#F0F4FA',
          padding: '44px 52px',
          fontFamily: 'sans-serif',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <div style={{ display: 'flex', fontSize: 38, fontWeight: 700 }}>{data.profile.username}</div>
            <div style={{ display: 'flex', fontSize: 19, color: '#B2BFD4', marginTop: 4 }}>
              Mastery Mosaic · {data.profile.trophyCounts.platinum} Platinum · {data.profile.trophyCounts.completed} Completed · {data.profile.trophyCounts.gold} Gold · {data.profile.trophyCounts.silver} Silver
            </div>
          </div>
          {showWatermark && (
            <div style={{ display: 'flex', fontSize: 22, fontWeight: 700, color: '#DDE7F3' }}>
              {APP_CONFIG.name}
            </div>
          )}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 18, marginTop: 22, marginBottom: 22 }}>
          {rows.map((row, rIdx) => (
            <div key={rIdx} style={{ display: 'flex', gap: 18 }}>
              {row.map((t) => (
                <div
                  key={t.gameId}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    width: '204px',
                    height: '162px',
                    borderRadius: '16px',
                    padding: '12px',
                    background: 'rgba(22,32,58,0.72)',
                    border: '1px solid rgba(221,231,243,0.16)',
                  }}
                >
                  <div style={{ display: 'flex', width: '100%', justifyContent: 'space-between', fontSize: 12, color: '#8797B2' }}>
                    <span>{shortSys(t.consoleName)}</span>
                    {showNums && t.masteryIndex ? <span style={{ color: '#DDE7F3' }}>#{t.masteryIndex}</span> : <span />}
                  </div>
                  <img src={icons[t.trophyKind]} width={78} height={78} alt="" />
                  <div style={{ display: 'flex', fontSize: 13, fontWeight: 600, color: '#F0F4FA', textAlign: 'center', maxWidth: '180px', overflow: 'hidden' }}>
                    {cleanTruncate(t.title, 21)}
                  </div>
                </div>
              ))}
            </div>
          ))}
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 16, color: '#8797B2' }}>
          <span>Public RetroAchievements trophy snapshot</span>
          <span>{showWatermark ? `${APP_CONFIG.domain}/u/${data.profile.username}` : ''}</span>
        </div>
      </div>
    ),
    { width: 1200, height: 900 },
  );

  img.headers.set('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');
  return img;
}
