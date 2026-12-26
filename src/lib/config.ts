export const APP_CONFIG = {
  name: 'retrocabi.net',
  shortName: 'retrocabi',
  domain: 'retrocabi.net',
  defaultSiteUrl: 'https://retrocabi.net',
  description:
    'Turn any RetroAchievements profile into a private trophy cabinet after dark. Browse masteries, beaten games, rarity, milestones, and full trophy lists.',
  raBaseUrl: 'https://retroachievements.org',
  raApiBaseUrl: 'https://retroachievements.org/API',
  raMediaBaseUrl: 'https://media.retroachievements.org',
  raSettingsUrl: 'https://retroachievements.org/settings',
  demoUsername: 'VaultKeeper',
  demoUlid: '01JRETROCAB1DEMO0000000000',
  maxSharePins: 6,
  maxWatchlistFriends: 10,
  maxShowcaseNoteLen: 80,
  maxFriendNoteLen: 60,
  maxQueryLen: 512,
  mottoCodePrefix: 'retrocabi-',
  mottoChallengeTtlMs: 10 * 60 * 1000,
  sessionIdleTtlMs: 30 * 24 * 60 * 60 * 1000,
  sessionAbsoluteTtlMs: 90 * 24 * 60 * 60 * 1000,
  cachePlayerTtlSec: 300,
  cacheGameTtlSec: 86400,
  cacheNegativeTtlSec: 120,
  cacheVersion: 'v1',
  shelfLevelFormula:
    'floor(sqrt(hardcorePoints / 120 + masteries * 35 + beatenHardcore * 12)) + 1',
} as const;

export function getSiteUrl(): string {
  const raw = process.env.SITE_URL?.trim();
  if (!raw) return APP_CONFIG.defaultSiteUrl;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return APP_CONFIG.defaultSiteUrl;
    }
    return parsed.origin;
  } catch {
    return APP_CONFIG.defaultSiteUrl;
  }
}

export function getContactEmail(): string {
  const raw = process.env.CONTACT_EMAIL?.trim();
  if (raw && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(raw)) return raw;
  return 'hello@retrocabi.net';
}

export function isDemoModeForced(): boolean {
  return process.env.DEMO_MODE === 'true';
}

export function hasLiveRaKey(): boolean {
  return Boolean(process.env.RA_API_KEY && process.env.RA_API_KEY.trim().length >= 8);
}

export function isValidRaImagePath(path: string | null | undefined): path is string {
  if (!path || typeof path !== 'string') return false;
  if (path.includes('..') || path.includes('\\')) return false;
  return /^\/(Images|UserPic)\/[A-Za-z0-9._-]+\.(png|jpe?g|gif|webp)$/i.test(path);
}

export function toRaMediaUrl(path: string | null | undefined): string | null {
  if (!isValidRaImagePath(path)) return null;
  return `${APP_CONFIG.raMediaBaseUrl}${path}`;
}

export function toRaBadgeUrl(badgeName: string | null | undefined, locked = false): string | null {
  if (!badgeName || !/^[A-Za-z0-9_-]+$/.test(badgeName)) return null;
  const suffix = locked ? '_lock' : '';
  return `${APP_CONFIG.raMediaBaseUrl}/Badge/${badgeName}${suffix}.png`;
}

export function toRaGameUrl(gameId: number): string {
  return `${APP_CONFIG.raBaseUrl}/game/${Math.trunc(gameId)}`;
}

export function toRaAchievementUrl(achId: number): string {
  return `${APP_CONFIG.raBaseUrl}/achievement/${Math.trunc(achId)}`;
}

export function toRaForumTopicUrl(topicId: number): string {
  return `${APP_CONFIG.raBaseUrl}/viewtopic.php?t=${Math.trunc(topicId)}`;
}

export function toRaUserUrl(username: string): string {
  return `${APP_CONFIG.raBaseUrl}/user/${encodeURIComponent(username)}`;
}

export function isUlid(input: string): boolean {
  return /^[0-9A-HJKMNP-TV-Z]{26}$/i.test(input);
}

export function isValidHandle(input: string): boolean {
  if (isUlid(input)) return true;
  return /^[A-Za-z0-9][A-Za-z0-9_.-]{1,31}$/.test(input);
}

export function isValidGameId(input: string | number): boolean {
  const n = typeof input === 'number' ? input : Number(input);
  return Number.isInteger(n) && n > 0 && n < 10_000_000;
}

export function safeRelativeRedirect(raw: string | null | undefined, fallback = '/'): string {
  if (!raw || typeof raw !== 'string') return fallback;
  if (!raw.startsWith('/') || raw.startsWith('//') || raw.includes('\\')) return fallback;
  if (/[\r\n\0]/.test(raw)) return fallback;
  try {
    const parsed = new URL(raw, 'https://retrocabi.net');
    if (parsed.origin !== 'https://retrocabi.net') return fallback;
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return fallback;
  }
}

export function redactSecret(input: string): string {
  let out = input;
  const key = process.env.RA_API_KEY;
  if (key && key.length >= 6) {
    out = out.split(key).join('[REDACTED]');
    out = out.split(encodeURIComponent(key)).join('[REDACTED]');
  }
  out = out.replace(/([?&]y=)[^&\s"'<>]+/gi, '$1[REDACTED]');
  return out;
}
