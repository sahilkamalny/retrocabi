import { ImageResponse } from 'next/og';
import { NextRequest } from 'next/server';
import { APP_CONFIG, isValidGameId, isValidHandle } from '@/lib/config';
import { loadTrophyPngDataUri } from '@/lib/og/trophy-png';
import { getGameDetail } from '@/lib/ra/client';

export const runtime = 'nodejs';

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ handle: string; gameId: string }> },
) {
  const { handle, gameId } = await context.params;
  const decoded = decodeURIComponent(handle ?? '').trim();
  if (!isValidHandle(decoded) || !isValidGameId(gameId)) {
    return new Response('Invalid request', { status: 400 });
  }

  let detail;
  try {
    detail = await getGameDetail(decoded, Number(gameId));
  } catch {
    return new Response('Game unavailable', { status: 404 });
  }

  const kind = detail.trophyKind ?? 'bronze';
  const trophyUri = loadTrophyPngDataUri(kind);

  const img = new ImageResponse(
    (
      <div
        style={{
          display: 'flex',
          width: '1200px',
          height: '630px',
          background: '#111214',
          color: '#F2F3F5',
          padding: '56px 64px',
          justifyContent: 'space-between',
          alignItems: 'center',
          fontFamily: 'sans-serif',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', maxWidth: 660 }}>
          <div style={{ display: 'flex', fontSize: 20, color: '#838A96', marginBottom: 18 }}>
            {APP_CONFIG.name} · {decoded}
          </div>
          <div
            style={{
              display: 'flex',
              fontSize: 52,
              fontWeight: 700,
              lineHeight: 1.08,
              letterSpacing: '-0.025em',
            }}
          >
            {detail.title}
          </div>
          <div style={{ display: 'flex', fontSize: 22, color: '#A4AAB4', marginTop: 18 }}>
            {detail.consoleName} · {detail.trophyLabel ?? 'In Progress'}
          </div>
          <div style={{ display: 'flex', gap: 28, marginTop: 36, fontSize: 20, color: '#F2F3F5' }}>
            <span>
              {detail.numAwardedToUserHardcore}/{detail.numAchievements} Hardcore
            </span>
            {detail.rarity.hardcoreMasteryPct !== null && (
              <span style={{ color: '#A4AAB4' }}>
                {detail.rarity.hardcoreMasteryPct.toFixed(2)}% Mastery rate
              </span>
            )}
          </div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <img src={trophyUri} width={340} height={340} alt="" />
          <div
            style={{
              display: 'flex',
              width: 240,
              height: 2,
              background:
                'linear-gradient(90deg, rgba(255,255,255,0.04), rgba(255,255,255,0.3), rgba(255,255,255,0.04))',
            }}
          />
        </div>
      </div>
    ),
    { width: 1200, height: 630 },
  );

  img.headers.set('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');
  return img;
}
