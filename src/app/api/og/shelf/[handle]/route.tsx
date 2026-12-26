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
          background: '#111214',
          color: '#F2F3F5',
          padding: '56px 64px',
          flexDirection: 'column',
          justifyContent: 'space-between',
          fontFamily: 'sans-serif',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            borderBottom: '1px solid rgba(255,255,255,0.08)',
            paddingBottom: '20px',
          }}
        >
          <div style={{ display: 'flex', fontSize: 26, fontWeight: 700, letterSpacing: '-0.02em' }}>
            <span>retrocabi</span>
            <span style={{ color: '#838A96' }}>.net</span>
          </div>
          <div style={{ display: 'flex', fontSize: 18, color: '#A4AAB4' }}>
            Level {data.profile.shelfLevel.level}
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', flexDirection: 'column', maxWidth: 620 }}>
            <div
              style={{
                display: 'flex',
                fontSize: 64,
                fontWeight: 700,
                letterSpacing: '-0.03em',
                lineHeight: 1.05,
              }}
            >
              {data.profile.username}
            </div>
            <div style={{ display: 'flex', fontSize: 22, color: '#A4AAB4', marginTop: 14 }}>
              {data.profile.hardcorePoints.toLocaleString()} HC pts ·{' '}
              {data.profile.retroPoints.toLocaleString()} RetroPts
            </div>
            <div style={{ display: 'flex', gap: 40, marginTop: 40 }}>
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                <span style={{ fontSize: 38, fontWeight: 700, color: '#E3E9F2' }}>{c.platinum}</span>
                <span style={{ fontSize: 15, color: '#838A96' }}>Platinum</span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                <span style={{ fontSize: 38, fontWeight: 700, color: '#A0AEBF' }}>{c.completed}</span>
                <span style={{ fontSize: 15, color: '#838A96' }}>Completed</span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                <span style={{ fontSize: 38, fontWeight: 700, color: '#DCB65D' }}>{c.gold}</span>
                <span style={{ fontSize: 15, color: '#838A96' }}>Gold</span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                <span style={{ fontSize: 38, fontWeight: 700, color: '#BAC3CF' }}>{c.silver}</span>
                <span style={{ fontSize: 15, color: '#838A96' }}>Silver</span>
              </div>
            </div>
          </div>

          {/* Equal box dimensions preserve the exact real 3D camera scale hierarchy (B=S=G < C=P) */}
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'flex-end' }}>
              <img src={goldUri} width={186} height={186} alt="" style={{ marginRight: -54 }} />
              <img src={platUri} width={186} height={186} alt="" />
              <img
                src={c.completed > 0 ? completedUri : silverUri}
                width={186}
                height={186}
                alt=""
                style={{ marginLeft: -54 }}
              />
            </div>
            <div
              style={{
                display: 'flex',
                width: 400,
                height: 2,
                background:
                  'linear-gradient(90deg, rgba(255,255,255,0.04), rgba(255,255,255,0.3), rgba(255,255,255,0.04))',
              }}
            />
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            fontSize: 16,
            color: '#838A96',
            borderTop: '1px solid rgba(255,255,255,0.08)',
            paddingTop: '18px',
          }}
        >
          <span>{APP_CONFIG.domain}</span>
          <span>{data.profile.isDemo ? 'Demo profile' : 'Public RA profile'}</span>
        </div>
      </div>
    ),
    { width: 1200, height: 630 },
  );

  img.headers.set('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');
  return img;
}
