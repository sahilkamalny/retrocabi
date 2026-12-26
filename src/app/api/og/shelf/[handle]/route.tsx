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
  if (!isValidHandle(decoded)) {
    return new Response('Invalid handle', { status: 400 });
  }

  let data;
  try {
    data = await getProfileShelf(decoded);
  } catch {
    return new Response('Profile unavailable', { status: 404 });
  }

  const c = data.profile.trophyCounts;
  // Top 3 distinct earned categories ordered strictly ascending: silver -> gold -> completed -> platinum
  const displayKinds = pickShelfDisplayKinds(c, 3);
  const displayAssets = displayKinds.map((kind) => ({
    kind,
    uri: loadTrophyPngDataUri(kind),
  }));

  // Keep consistent scale hierarchy (B=S=G < C=P) by sizing each box identically per count
  const trophySize = displayAssets.length === 1 ? 248 : displayAssets.length === 2 ? 214 : 186;
  const overlap = displayAssets.length === 3 ? -36 : displayAssets.length === 2 ? -10 : 0;
  const shelfWidth = displayAssets.length === 1 ? 300 : displayAssets.length === 2 ? 410 : 454;

  const img = new ImageResponse(
    (
      <div
        style={{
          display: 'flex',
          width: '1200px',
          height: '630px',
          background: '#111214',
          color: '#F2F3F5',
          padding: '54px 64px',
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
          <div style={{ display: 'flex', flexDirection: 'column', maxWidth: 590 }}>
            <div
              style={{
                display: 'flex',
                fontSize: 62,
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
            <div style={{ display: 'flex', gap: 36, marginTop: 40 }}>
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                <span style={{ fontSize: 38, fontWeight: 700, color: '#E3E9F2' }}>{c.platinum}</span>
                <span style={{ fontSize: 15, color: '#838A96' }}>Platinum</span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                <span style={{ fontSize: 38, fontWeight: 700, color: '#5499F0' }}>{c.completed}</span>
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

          {/* Physical wall-mounted gallery display shelf */}
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: 470 }}>
            {displayAssets.length > 0 ? (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'flex-end',
                  justifyContent: 'center',
                  marginBottom: -14,
                  zIndex: 2,
                }}
              >
                {displayAssets.map((item, idx) => (
                  <div
                    key={item.kind}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      position: 'relative',
                      marginLeft: idx === 0 ? 0 : overlap,
                    }}
                  >
                    <img
                      src={item.uri}
                      width={trophySize}
                      height={trophySize}
                      alt=""
                    />
                  </div>
                ))}
              </div>
            ) : (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  height: 150,
                  fontSize: 18,
                  color: '#838A96',
                }}
              >
                No trophies yet
              </div>
            )}

            {/* Shelf top deck (lighter rear-to-front surface) */}
            <div
              style={{
                display: 'flex',
                width: shelfWidth - 20,
                height: 18,
                background: 'linear-gradient(180deg, #16181C 0%, #242830 55%, #2E323C 100%)',
                borderTop: '1px solid rgba(255,255,255,0.06)',
              }}
            />
            {/* Thick beveled front fascia slab */}
            <div
              style={{
                display: 'flex',
                width: shelfWidth,
                height: 13,
                borderRadius: '0 0 3px 3px',
                background: 'linear-gradient(180deg, #3D424D 0%, #292D36 25%, #1A1D23 80%, #121418 100%)',
                borderTop: '1px solid rgba(255,255,255,0.2)',
                borderBottom: '1px solid rgba(0,0,0,0.85)',
              }}
            />
            {/* Soft cast shadow underneath shelf */}
            <div
              style={{
                display: 'flex',
                width: shelfWidth,
                height: 22,
                background: 'linear-gradient(180deg, rgba(0,0,0,0.72) 0%, rgba(0,0,0,0.26) 45%, rgba(0,0,0,0) 100%)',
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
