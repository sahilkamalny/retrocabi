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
          background: 'linear-gradient(170deg, #142246 0%, #0A0F1F 45%, #050812 100%)',
          color: '#F0F4FA',
          padding: '120px 80px',
          fontFamily: 'sans-serif',
        }}
      >
        <div style={{ display: 'flex', fontSize: 42, fontWeight: 700 }}>
          <span>retrocabi</span>
          <span style={{ color: '#8797B2' }}>.net</span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <img src={platUri} width={440} height={440} alt="" />
          <div style={{ display: 'flex', width: 420, height: 14, borderRadius: 999, background: 'rgba(221,231,243,0.45)', marginBottom: 70 }} />
          <div style={{ display: 'flex', fontSize: 82, fontWeight: 700, textAlign: 'center' }}>
            {data.profile.username}
          </div>
          <div style={{ display: 'flex', fontSize: 34, color: '#B2BFD4', marginTop: 24 }}>
            Shelf Level {data.profile.shelfLevel.level} · {data.profile.hardcorePoints.toLocaleString()} HC pts
          </div>

          <div style={{ display: 'flex', gap: 36, marginTop: 80 }}>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '30px 44px', borderRadius: 28, background: 'rgba(221,231,243,0.08)', border: '2px solid rgba(221,231,243,0.22)' }}>
              <span style={{ fontSize: 72, fontWeight: 700 }}>{c.platinum}</span>
              <span style={{ fontSize: 28, color: '#B2BFD4' }}>Platinum</span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '30px 44px', borderRadius: 28, background: 'rgba(227,181,82,0.1)', border: '2px solid rgba(227,181,82,0.38)' }}>
              <span style={{ fontSize: 72, fontWeight: 700, color: '#F6DFA2' }}>{c.gold}</span>
              <span style={{ fontSize: 28, color: '#F6DFA2' }}>Gold</span>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 18, fontSize: 28, color: '#8797B2' }}>
          <img src={goldUri} width={52} height={52} alt="" />
          <span>{APP_CONFIG.domain}/u/{data.profile.username}</span>
        </div>
      </div>
    ),
    { width: 1080, height: 1920 },
  );

  img.headers.set('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');
  return img;
}
