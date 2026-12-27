import { ImageResponse } from 'next/og';
import { APP_CONFIG } from '@/lib/config';
import { loadTrophyPngDataUri } from '@/lib/og/trophy-png';

export const runtime = 'nodejs';
export const alt = `${APP_CONFIG.name} — 3D RetroAchievements Trophy Cabinet`;
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function OpenGraphImage() {
  const trophies = [
    { kind: 'bronze' as const, label: 'Bronze', color: '#BE8357' },
    { kind: 'silver' as const, label: 'Silver', color: '#BAC3CF' },
    { kind: 'gold' as const, label: 'Gold', color: '#DCB65D' },
    { kind: 'platinum' as const, label: 'Platinum', color: '#E8F1FF' },
    { kind: 'sapphire' as const, label: 'Sapphire', color: '#5499F0' },
  ].map((t) => ({ ...t, uri: loadTrophyPngDataUri(t.kind) }));

  return new ImageResponse(
    (
      <div
        style={{
          display: 'flex',
          width: '1200px',
          height: '630px',
          flexDirection: 'column',
          justifyContent: 'space-between',
          background: '#111214',
          color: '#F2F3F5',
          padding: '54px 68px',
          fontFamily: 'sans-serif',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', fontSize: 28, fontWeight: 700, letterSpacing: '-0.02em' }}>
            <span>retrocabi</span>
            <span style={{ color: '#838A96' }}>.net</span>
          </div>
          <span style={{ fontSize: 16, color: '#838A96' }}>Public data only · Zero logins required</span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', fontSize: 64, fontWeight: 700, letterSpacing: '-0.035em', lineHeight: 1.04 }}>
            RetroAchievements, displayed.
          </div>
          <div style={{ display: 'flex', fontSize: 22, color: '#A4AAB4' }}>
            Console-grade 3D trophy shelves, dual progress rings, and shareable cards.
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: '100%' }}>
          <div
            style={{
              display: 'flex',
              width: '100%',
              justifyContent: 'space-around',
              alignItems: 'flex-end',
              marginBottom: -14,
            }}
          >
            {trophies.map((t) => (
              <div key={t.kind} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                <img src={t.uri} width={168} height={168} alt="" />
              </div>
            ))}
          </div>
          <div
            style={{
              display: 'flex',
              width: '100%',
              height: 16,
              background: 'linear-gradient(180deg, #16181C 0%, #242830 55%, #2E323C 100%)',
              borderTop: '1px solid rgba(255,255,255,0.06)',
            }}
          />
          <div
            style={{
              display: 'flex',
              width: '100%',
              height: 12,
              borderRadius: '0 0 3px 3px',
              background: 'linear-gradient(180deg, #3D424D 0%, #292D36 25%, #1A1D23 80%, #121418 100%)',
              borderTop: '1px solid rgba(255,255,255,0.2)',
            }}
          />
          <div
            style={{
              display: 'flex',
              width: '100%',
              justifyContent: 'space-around',
              marginTop: 12,
              fontSize: 14,
              fontWeight: 600,
            }}
          >
            {trophies.map((t) => (
              <span key={`lbl-${t.kind}`} style={{ color: t.color }}>
                {t.label}
              </span>
            ))}
          </div>
        </div>
      </div>
    ),
    size,
  );
}
