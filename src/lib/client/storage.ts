import type { UserPreferences } from '@/lib/domain/types';

const KEYS = {
  prefs: 'retrocabi:prefs',
  lastSeenPrefix: 'retrocabi:last-seen:',
} as const;

export const GUEST_DEFAULT_PREFS: UserPreferences = {
  defaultSort: 'rarest',
  defaultView: 'grid',
  defaultGroup: 'none',
  defaultMode: 'all',
  achDefaultSort: 'default',
  chimeEnabled: false,
  showMasteryNumbers: true,
  chasingGameIds: [],
  showcase: {
    pinnedGameIds: [],
    pinnedAchievements: [],
    equippedTitle: null,
    theme: 'vault',
  },
};

function safeGet(key: string): string | null {
  try {
    return typeof window !== 'undefined' ? window.localStorage.getItem(key) : null;
  } catch {
    return null;
  }
}

function safeSet(key: string, val: string): void {
  try {
    if (typeof window !== 'undefined') window.localStorage.setItem(key, val);
  } catch {
    // ignore quota / private mode
  }
}

export function getGuestPreferences(): UserPreferences {
  const raw = safeGet(KEYS.prefs);
  if (!raw) return GUEST_DEFAULT_PREFS;
  try {
    const parsed = JSON.parse(raw) as Partial<UserPreferences>;
    return {
      ...GUEST_DEFAULT_PREFS,
      ...parsed,
      showcase: {
        ...GUEST_DEFAULT_PREFS.showcase,
        ...(parsed.showcase ?? {}),
      },
    };
  } catch {
    return GUEST_DEFAULT_PREFS;
  }
}

export function saveGuestPreferences(prefs: UserPreferences): void {
  safeSet(KEYS.prefs, JSON.stringify(prefs));
}

export function getLastSeenAwardedAt(ulid: string): string | null {
  return safeGet(`${KEYS.lastSeenPrefix}${ulid.toUpperCase()}`);
}

export function setLastSeenAwardedAt(ulid: string, iso: string): void {
  safeSet(`${KEYS.lastSeenPrefix}${ulid.toUpperCase()}`, iso);
}
