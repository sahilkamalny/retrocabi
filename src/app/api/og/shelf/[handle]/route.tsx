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
  if (!isValidHandle(decoded)) {
    return new Response('Invalid handle', { status: 400 });
  }

  let data;
  try {
    data = await getProfileShelf(decoded);
  } catch {
    return new Response('Profile unavailable', { status: 404 });
  }

  const platUri = loadTrophyPngDataUri('platinum');
  const goldUri = loadTrophyPngDataUri('gold');
  const silverUri = loadTrophyPngDataUri('silver');
  const completedUri = loadTrophyPngDataUri('completed');
  const c = data.profile.trophyCounts;

  const img = new ImageResponse(
    (
      <div
        style={{
          display: 'flex',
          width: '1200px',
          height: '630px',
          background: 'linear-gradient(140deg, #101A36 0%, #0A0F1F 55%, #060A15 100%)',
          color: '#F0F4FA',
          padding: '56px 64px',
          flexDirection: 'column',
          justifyContent: 'space-between',
          fontFamily: 'sans-serif',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', fontSize: 28, fontWeight: 700, letterSpacing: '-0.02em' }}>
            <span>retrocabi</span>
            <span style={{ color: '#8797B2' }}>.net</span>
          </div>
          <div style={{ display: 'flex', fontSize: 20, color: '#B2BFD4', border: '1px solid rgba(221,231,243,0.2)', borderRadius: 999, padding: '8px 20px' }}>
            Shelf Level {data.profile.shelfLevel.level}
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 12 }}>
          <div style={{ display: 'flex', flexDirection: 'column', maxWidth: 660 }}>
            <div style={{ display: 'flex', fontSize: 64, fontWeight: 700, letterSpacing: '-0.03em', lineHeight: 1.05 }}>
              {data.profile.username}
            </div>
            <div style={{ display: 'flex', fontSize: 24, color: '#B2BFD4', marginTop: 16 }}>
              {data.profile.hardcorePoints.toLocaleString()} HC pts · {data.profile.retroPoints.toLocaleString()} RetroPts
            </div>
            <div style={{ display: 'flex', gap: 22, marginTop: 34 }}>
              <div style={{ display: 'flex', flexDirection: 'column', padding: '14px 22px', borderRadius: 18, background: 'rgba(221,231,243,0.08)', border: '1px solid rgba(221,231,243,0.22)' }}>
                <span style={{ fontSize: 36, fontWeight: 700 }}>{c.platinum}</span>
                <span style={{ fontSize: 15, color: '#B2BFD4' }}>Platinum</span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', padding: '14px 22px', borderRadius: 18, background: 'rgba(221,231,243,0.05)', border: '1px dashed rgba(178,191,212,0.4)' }}>
                <span style={{ fontSize: 36, fontWeight: 700 }}>{c.completed}</span>
                <span style={{ fontSize: 15, color: '#B2BFD4' }}>Completed</span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', padding: '14px 22px', borderRadius: 18, background: 'rgba(227,181,82,0.1)', border: '1px solid rgba(227,181,82,0.38)' }}>
                <span style={{ fontSize: 36, fontWeight: 700, color: '#F6DFA2' }}>{c.gold}</span>
                <span style={{ fontSize: 15, color: '#F6DFA2' }}>Gold</span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', padding: '14px 22px', borderRadius: 18, background: 'rgba(180,190,202,0.08)', border: '1px solid rgba(180,190,202,0.3)' }}>
                <span style={{ fontSize: 36, fontWeight: 700 }}>{c.silver}</span>
                <span style={{ fontSize: 15, color: '#B2BFD4' }}>Silver</span>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'flex-end' }}>
              <img src={goldUri} width={140} height={140} alt="" style={{ marginRight: -26 }} />
              <img src={platUri} width={220} height={220} alt="" />
              <img src={c.completed > 0 ? completedUri : silverUri} width={140} height={140} alt="" style={{ marginLeft: -26 }} />
            </div>
            <div style={{ display: 'flex', width: 380, height: 10, borderRadius: 999, background: 'linear-gradient(90deg, rgba(76,141,255,0.2), rgba(221,231,243,0.5), rgba(76,141,255,0.2))' }} />
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 17, color: '#8797B2' }}>
          <span>RetroAchievements trophy vault · {APP_CONFIG.domain}</span>
          <span>{data.profile.isDemo ? 'Demo shelf' : 'Public RA profile'}</span>
        </div>
      </div>
    ),
    { width: 1200, height: 630 },
  );

  img.headers.set('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');
  return img;
}
