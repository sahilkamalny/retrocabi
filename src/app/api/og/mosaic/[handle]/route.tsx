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
  return `${(lastSpace >= Math.floor(max * 0.42) ? sliced.slice(0, lastSpace) : sliced).trim()}…`;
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

  // Equal image box dimensions preserve real 3D scale (B=S=G < C=P) across the 5x4 Flexbox mosaic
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
          background: '#111214',
          color: '#F2F3F5',
          padding: '44px 52px',
          fontFamily: 'sans-serif',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            borderBottom: '1px solid rgba(255,255,255,0.08)',
            paddingBottom: '18px',
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <div style={{ display: 'flex', fontSize: 36, fontWeight: 700, letterSpacing: '-0.025em' }}>
              {data.profile.username}
            </div>
            <div style={{ display: 'flex', fontSize: 17, color: '#A4AAB4', marginTop: 4 }}>
              {data.profile.trophyCounts.platinum} Platinum · {data.profile.trophyCounts.completed}{' '}
              Completed · {data.profile.trophyCounts.gold} Gold · {data.profile.trophyCounts.silver}{' '}
              Silver
            </div>
          </div>
          {showWatermark && (
            <div style={{ display: 'flex', fontSize: 20, fontWeight: 700, color: '#F2F3F5' }}>
              <span>retrocabi</span>
              <span style={{ color: '#838A96' }}>.net</span>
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
                    borderRadius: '8px',
                    padding: '12px',
                    background: '#17191D',
                    border: '1px solid rgba(255,255,255,0.08)',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      width: '100%',
                      justifyContent: 'space-between',
                      fontSize: 11,
                      color: '#838A96',
                    }}
                  >
                    <span>{shortSys(t.consoleName)}</span>
                    {showNums && t.masteryIndex ? (
                      <span style={{ color: '#A4AAB4' }}>#{t.masteryIndex}</span>
                    ) : (
                      <span />
                    )}
                  </div>
                  <img src={icons[t.trophyKind]} width={82} height={82} alt="" />
                  <div
                    style={{
                      display: 'flex',
                      fontSize: 12,
                      fontWeight: 500,
                      color: '#F2F3F5',
                      textAlign: 'center',
                      maxWidth: '180px',
                      overflow: 'hidden',
                    }}
                  >
                    {cleanTruncate(t.title, 24)}
                  </div>
                </div>
              ))}
            </div>
          ))}
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            fontSize: 15,
            color: '#838A96',
            borderTop: '1px solid rgba(255,255,255,0.08)',
            paddingTop: '14px',
          }}
        >
          <span>RetroAchievements snapshot</span>
          <span>{showWatermark ? `${APP_CONFIG.domain}/u/${data.profile.username}` : ''}</span>
        </div>
      </div>
    ),
    { width: 1200, height: 900 },
  );

  img.headers.set('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');
  return img;
}
