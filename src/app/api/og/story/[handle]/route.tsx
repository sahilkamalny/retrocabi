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
  const displayKinds = pickShelfDisplayKinds(c, 2);
  const displayAssets = displayKinds.map((kind) => ({
    kind,
    uri: loadTrophyPngDataUri(kind),
  }));

  const trophySize = displayAssets.length === 1 ? 420 : 350;
  const overlap = displayAssets.length === 2 ? -24 : 0;
  const shelfWidth = displayAssets.length <= 1 ? 480 : 690;
  const footerIconUri =
    displayAssets.length > 0 ? displayAssets[displayAssets.length - 1]!.uri : null;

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
          padding: '128px 72px',
          fontFamily: 'sans-serif',
        }}
      >
        <div style={{ display: 'flex', fontSize: 42, fontWeight: 700, letterSpacing: '-0.02em' }}>
          <span>retrocabi</span>
          <span style={{ color: '#838A96' }}>.net</span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: '100%' }}>
          {displayAssets.length > 0 ? (
            <div
              style={{
                display: 'flex',
                alignItems: 'flex-end',
                justifyContent: 'center',
                marginBottom: -22,
              }}
            >
              {displayAssets.map((item, idx) => (
                <div
                  key={item.kind}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    marginLeft: idx === 0 ? 0 : overlap,
                  }}
                >
                  <img src={item.uri} width={trophySize} height={trophySize} alt="" />
                </div>
              ))}
            </div>
          ) : c.beatenHardcore > 0 || c.beatenCasual > 0 ? (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 320 }}>
              <img
                src={loadTrophyPngDataUri(c.beatenHardcore > 0 ? 'beaten-hardcore' : 'beaten-casual')}
                width={260}
                height={260}
                alt=""
              />
            </div>
          ) : (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                height: 220,
                fontSize: 34,
                color: '#838A96',
              }}
            >
              No mastery trophies yet
            </div>
          )}

          <div
            style={{
              display: 'flex',
              width: shelfWidth - 34,
              height: 28,
              background: 'linear-gradient(180deg, #16181C 0%, #242830 55%, #2E323C 100%)',
              borderTop: '1px solid rgba(255,255,255,0.06)',
            }}
          />
          <div
            style={{
              display: 'flex',
              width: shelfWidth,
              height: 20,
              borderRadius: '0 0 4px 4px',
              background: 'linear-gradient(180deg, #3D424D 0%, #292D36 25%, #1A1D23 80%, #121418 100%)',
              borderTop: '1px solid rgba(255,255,255,0.2)',
            }}
          />
          <div
            style={{
              display: 'flex',
              width: shelfWidth,
              height: 36,
              background: 'linear-gradient(180deg, rgba(0,0,0,0.72) 0%, rgba(0,0,0,0) 100%)',
              marginBottom: 64,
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
              gap: 64,
              marginTop: 84,
              borderTop: '1px solid rgba(255,255,255,0.1)',
              paddingTop: 52,
            }}
          >
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
              <span style={{ fontSize: 60, fontWeight: 700, color: '#BAC3CF' }}>{c.beatenCasual}</span>
              <span style={{ fontSize: 22, color: '#838A96', marginTop: 6 }}>Casual</span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
              <span style={{ fontSize: 60, fontWeight: 700, color: '#DCB65D' }}>{c.beatenHardcore}</span>
              <span style={{ fontSize: 22, color: '#838A96', marginTop: 6 }}>Hardcore</span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
              <span style={{ fontSize: 60, fontWeight: 700, color: '#E8F1FF' }}>{c.platinum}</span>
              <span style={{ fontSize: 22, color: '#838A96', marginTop: 6 }}>Platinum</span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
              <span style={{ fontSize: 60, fontWeight: 700, color: '#5499F0' }}>{c.sapphire}</span>
              <span style={{ fontSize: 22, color: '#838A96', marginTop: 6 }}>Sapphire</span>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 16, fontSize: 26, color: '#838A96' }}>
          {footerIconUri && <img src={footerIconUri} width={44} height={44} alt="" />}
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
