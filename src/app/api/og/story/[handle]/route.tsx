import { ImageResponse } from 'next/og';
import { NextRequest } from 'next/server';
import { APP_CONFIG, isValidHandle } from '@/lib/config';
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

  const platUri = loadTrophyPngDataUri('platinum');
  const goldUri = loadTrophyPngDataUri('gold');
  const c = data.profile.trophyCounts;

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
          <img src={platUri} width={460} height={460} alt="" />
          <div
            style={{
              display: 'flex',
              width: 380,
              height: 3,
              background:
                'linear-gradient(90deg, rgba(255,255,255,0.04), rgba(255,255,255,0.3), rgba(255,255,255,0.04))',
              marginBottom: 80,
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
          <img src={goldUri} width={44} height={44} alt="" />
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
