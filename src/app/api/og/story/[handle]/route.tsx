import { ImageResponse } from 'next/og';
import { NextRequest } from 'next/server';
import { APP_CONFIG, isValidHandle } from '@/lib/config';
import { pickShelfDisplayKinds } from '@/lib/domain/rules';
import { loadTrophyPngDataUri } from '@/lib/og/trophy-png';
import { getProfileShelf } from '@/lib/ra/client';

export const runtime = 'nodejs';

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ handle: string }> },
) {
  const { handle } = await context.params;
  const decoded = decodeURIComponent(handle ?? '').trim();
  if (!isValidHandle(decoded)) return new Response('Invalid handle', { status: 400 });

  let data;
  try {
    data = await getProfileShelf(decoded);
  } catch {
    return new Response('Profile unavailable', { status: 404 });
  }

  const c = data.profile.trophyCounts;
  const earnedKinds = pickShelfDisplayKinds(c, 4);
  const topKind = earnedKinds.length > 0 ? earnedKinds[earnedKinds.length - 1] : null;
  const topUri = topKind ? loadTrophyPngDataUri(topKind) : null;
  const footerIconUri = topUri ?? loadTrophyPngDataUri('silver');

  const img = new ImageResponse(
    (
      <div
        style={{
          display: 'flex',
          width: '1080px',
          height: '1920px',
          flexDirection: 'column',
          justifyContent: 'space-between',
          alignItems: 'center',
          background: '#111214',
          color: '#F2F3F5',
          padding: '128px 80px',
          fontFamily: 'sans-serif',
        }}
      >
        <div style={{ display: 'flex', fontSize: 40, fontWeight: 700, letterSpacing: '-0.02em' }}>
          <span>retrocabi</span>
          <span style={{ color: '#838A96' }}>.net</span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          {topUri ? (
            <img src={topUri} width={440} height={440} alt="" style={{ marginBottom: -28 }} />
          ) : (
            <div style={{ display: 'flex', fontSize: 32, color: '#838A96', marginBottom: 48 }}>
              No trophies yet
            </div>
          )}

          {/* Physical floating display shelf */}
          <div
            style={{
              display: 'flex',
              width: 480,
              height: 28,
              background: 'linear-gradient(180deg, #16181C 0%, #242830 55%, #2E323C 100%)',
              borderTop: '1px solid rgba(255,255,255,0.06)',
            }}
          />
          <div
            style={{
              display: 'flex',
              width: 520,
              height: 20,
              borderRadius: '0 0 4px 4px',
              background: 'linear-gradient(180deg, #3D424D 0%, #292D36 25%, #1A1D23 80%, #121418 100%)',
              borderTop: '1px solid rgba(255,255,255,0.2)',
            }}
          />
          <div
            style={{
              display: 'flex',
              width: 520,
              height: 36,
              background: 'linear-gradient(180deg, rgba(0,0,0,0.72) 0%, rgba(0,0,0,0) 100%)',
              marginBottom: 56,
            }}
          />

          <div
            style={{
              display: 'flex',
              fontSize: 80,
              fontWeight: 700,
              letterSpacing: '-0.03em',
              textAlign: 'center',
            }}
          >
            {data.profile.username}
          </div>
          <div style={{ display: 'flex', fontSize: 32, color: '#A4AAB4', marginTop: 22 }}>
            Level {data.profile.shelfLevel.level} · {data.profile.hardcorePoints.toLocaleString()}{' '}
            HC pts
          </div>

          <div
            style={{
              display: 'flex',
              gap: 96,
              marginTop: 84,
              borderTop: '1px solid rgba(255,255,255,0.1)',
              paddingTop: 52,
            }}
          >
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
              <span style={{ fontSize: 72, fontWeight: 700, color: '#E3E9F2' }}>{c.platinum}</span>
              <span style={{ fontSize: 26, color: '#838A96', marginTop: 6 }}>Platinum</span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
              <span style={{ fontSize: 72, fontWeight: 700, color: '#DCB65D' }}>{c.gold}</span>
              <span style={{ fontSize: 26, color: '#838A96', marginTop: 6 }}>Gold</span>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 16, fontSize: 26, color: '#838A96' }}>
          {topUri && <img src={footerIconUri} width={44} height={44} alt="" />}
          <span>
            {APP_CONFIG.domain}/u/{data.profile.username}
          </span>
        </div>
      </div>
    ),
    { width: 1080, height: 1920 },
  );

  img.headers.set('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');
  return img;
}
