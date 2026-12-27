import { ImageResponse } from 'next/og';
import { NextRequest } from 'next/server';
import { APP_CONFIG, isValidHandle } from '@/lib/config';
import { loadTrophyPngDataUri } from '@/lib/og/trophy-png';
import { getBoxArtOnly, getProfileShelf } from '@/lib/ra/client';
import { fetchRaImageAsPngDataUri } from '@/lib/security/safe-media';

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

const FALLBACK_PALETTE = [
  '#7D96B8',
  '#8FA68B',
  '#B68F72',
  '#9A86B5',
  '#6FA3A8',
  '#B57F8A',
  '#A89B6E',
  '#768CA3',
  '#A97C6A',
  '#7FA191',
  '#8B8EB5',
  '#A69080',
] as const;

function hashTitle(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function safeAccent(raw: string | null | undefined, title: string): string {
  if (raw && /^#[0-9a-f]{6}$/i.test(raw) && raw.toUpperCase() !== '#9FB6DA') {
    return raw;
  }
  return FALLBACK_PALETTE[hashTitle(title) % FALLBACK_PALETTE.length]!;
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
  const mode = req.nextUrl.searchParams.get('mode') === 'boxart' ? 'boxart' : 'trophies';

  let data;
  try {
    data = await getProfileShelf(decoded);
  } catch {
    return new Response('Profile unavailable', { status: 404 });
  }

  const icons = {
    sapphire: loadTrophyPngDataUri('sapphire'),
    platinum: loadTrophyPngDataUri('platinum'),
  };

  const items = data.trophies.slice(0, 20);

  // When mode=boxart on live profiles, fetch allowlisted PNG box art in bounded batches
  const artMap = new Map<number, string>();
  if (mode === 'boxart' && !data.profile.isDemo) {
    const queue = [...items];
    const worker = async () => {
      while (queue.length > 0) {
        const next = queue.shift();
        if (!next) break;
        const lite = await getBoxArtOnly(next.gameId).catch(() => null);
        const pathCandidate = lite?.boxArtUrl
          ? new URL(lite.boxArtUrl).pathname
          : next.imageIcon
            ? new URL(next.imageIcon).pathname
            : null;
        if (!pathCandidate) continue;
        const dataUri = await fetchRaImageAsPngDataUri(pathCandidate, 200);
        if (dataUri) artMap.set(next.gameId, dataUri);
      }
    };
    await Promise.all([worker(), worker(), worker()]);
  }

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
          padding: '32px 48px',
          fontFamily: 'sans-serif',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            borderBottom: '1px solid rgba(255,255,255,0.08)',
            paddingBottom: '14px',
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <div style={{ display: 'flex', fontSize: 32, fontWeight: 700, letterSpacing: '-0.025em' }}>
              {data.profile.username}
            </div>
            <div style={{ display: 'flex', fontSize: 16, color: '#A4AAB4', marginTop: 4 }}>
              {data.profile.trophyCounts.sapphire} Sapphire · {data.profile.trophyCounts.platinum}{' '}
              Platinum · {data.profile.trophyCounts.beaten} Beaten
            </div>
          </div>
          {showWatermark && (
            <div style={{ display: 'flex', fontSize: 19, fontWeight: 700, color: '#F2F3F5' }}>
              <span>retrocabi</span>
              <span style={{ color: '#838A96' }}>.net</span>
            </div>
          )}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 14, marginTop: 18, marginBottom: 18 }}>
          {rows.map((row, rIdx) => (
            <div key={rIdx} style={{ display: 'flex', gap: 18 }}>
              {row.map((t) => {
                const artUri = artMap.get(t.gameId);
                const accent = safeAccent(t.accentColor, t.title);
                return (
                  <div
                    key={t.gameId}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      width: '206px',
                      height: '154px',
                      borderRadius: '8px',
                      padding: '10px 12px',
                      background: mode === 'boxart' && !artUri ? '#15171C' : '#17191D',
                      border:
                        mode === 'boxart'
                          ? `1px solid ${accent}55`
                          : '1px solid rgba(255,255,255,0.08)',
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
                    {mode === 'boxart' ? (
                      artUri ? (
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: 10,
                            height: '86px',
                          }}
                        >
                          <img
                            src={artUri}
                            width={72}
                            height={86}
                            style={{ objectFit: 'contain', borderRadius: 4 }}
                            alt=""
                          />
                          {t.trophyKind === 'beaten' ? (
                            <svg width={36} height={36} viewBox="0 0 64 64">
                              <circle cx="32" cy="32" r="28" fill="#181A1F" stroke="#DCB65D" strokeOpacity="0.45" strokeWidth="2" />
                              <polygon points="32,11 38.4,24.1 52.8,26.2 42.4,36.3 44.8,50.7 32,43.9 19.2,50.7 21.6,36.3 11.2,26.2 25.6,24.1" fill="#DCB65D" />
                            </svg>
                          ) : t.trophyKind ? (
                            <img src={icons[t.trophyKind]} width={50} height={50} alt="" />
                          ) : null}
                        </div>
                      ) : (
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            width: '100%',
                            height: '86px',
                            gap: 10,
                          }}
                        >
                          <div
                            style={{
                              display: 'flex',
                              flexDirection: 'column',
                              justifyContent: 'space-between',
                              width: '66px',
                              height: '82px',
                              padding: '7px',
                              borderRadius: 4,
                              background: `linear-gradient(155deg, ${accent}55 0%, #16191F 70%)`,
                              borderLeft: `3px solid ${accent}`,
                              color: '#F2F3F5',
                              fontSize: 9,
                              fontWeight: 600,
                            }}
                          >
                            <span style={{ color: '#A4AAB4', fontSize: 8 }}>{shortSys(t.consoleName)}</span>
                            <span>{cleanTruncate(t.title, 18)}</span>
                          </div>
                          {t.trophyKind === 'beaten' ? (
                            <svg width={38} height={38} viewBox="0 0 64 64">
                              <circle cx="32" cy="32" r="28" fill="#181A1F" stroke="#DCB65D" strokeOpacity="0.45" strokeWidth="2" />
                              <polygon points="32,11 38.4,24.1 52.8,26.2 42.4,36.3 44.8,50.7 32,43.9 19.2,50.7 21.6,36.3 11.2,26.2 25.6,24.1" fill="#DCB65D" />
                            </svg>
                          ) : t.trophyKind ? (
                            <img src={icons[t.trophyKind]} width={54} height={54} alt="" />
                          ) : null}
                        </div>
                      )
                    ) : t.trophyKind === 'beaten' ? (
                      <svg width={50} height={50} viewBox="0 0 64 64">
                        <circle cx="32" cy="32" r="28" fill="#181A1F" stroke="#DCB65D" strokeOpacity="0.45" strokeWidth="2" />
                        <polygon points="32,11 38.4,24.1 52.8,26.2 42.4,36.3 44.8,50.7 32,43.9 19.2,50.7 21.6,36.3 11.2,26.2 25.6,24.1" fill="#DCB65D" />
                      </svg>
                    ) : t.trophyKind ? (
                      <img src={icons[t.trophyKind]} width={82} height={82} alt="" />
                    ) : (
                      <span style={{ fontSize: 12, color: '#838A96' }}>Played</span>
                    )}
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
                );
              })}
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
          <span>RetroAchievements {mode === 'boxart' ? 'box-art mosaic' : 'trophy mosaic'}</span>
          <span>{showWatermark ? `${APP_CONFIG.domain}/u/${data.profile.username}` : ''}</span>
        </div>
      </div>
    ),
    { width: 1200, height: 900 },
  );

  img.headers.set('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');
  return img;
}
