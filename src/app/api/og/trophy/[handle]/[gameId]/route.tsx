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
          background: 'linear-gradient(135deg, #111D3B 0%, #0A0F1F 55%, #060A15 100%)',
          color: '#F0F4FA',
          padding: '56px 64px',
          justifyContent: 'space-between',
          alignItems: 'center',
          fontFamily: 'sans-serif',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', maxWidth: 680 }}>
          <div style={{ display: 'flex', fontSize: 22, color: '#8797B2', marginBottom: 18 }}>
            {APP_CONFIG.name} · {decoded}
          </div>
          <div style={{ display: 'flex', fontSize: 52, fontWeight: 700, lineHeight: 1.1, letterSpacing: '-0.02em' }}>
            {detail.title}
          </div>
          <div style={{ display: 'flex', fontSize: 24, color: '#B2BFD4', marginTop: 18 }}>
            {detail.consoleName} · {detail.trophyLabel ?? 'In Progress'}
          </div>
          <div style={{ display: 'flex', gap: 20, marginTop: 32, fontSize: 22 }}>
            <span style={{ color: '#F0F4FA' }}>
              {detail.numAwardedToUserHardcore}/{detail.numAchievements} Hardcore
            </span>
            {detail.rarity.hardcoreMasteryPct !== null && (
              <span style={{ color: '#9CC2FF' }}>
                {detail.rarity.hardcoreMasteryPct.toFixed(2)}% Mastered
              </span>
            )}
          </div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <img src={trophyUri} width={330} height={330} alt="" />
          <div style={{ display: 'flex', width: 280, height: 10, borderRadius: 999, background: 'rgba(221,231,243,0.45)' }} />
        </div>
      </div>
    ),
    { width: 1200, height: 630 },
  );

  img.headers.set('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');
  return img;
}
