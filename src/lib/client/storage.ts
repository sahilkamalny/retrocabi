import type { UserPreferences } from '@/lib/domain/types';

const KEYS = {
  homeProfile: 'retrocabi:home-profile',
  homePromptDismissed: 'retrocabi:pwa-home-prompted',
  prefs: 'retrocabi:prefs',
  lastSeenPrefix: 'retrocabi:last-seen:',
} as const;

export const GUEST_DEFAULT_PREFS: UserPreferences = {
  defaultSort: 'recent',
  defaultView: 'grid',
  defaultGroup: 'none',
  defaultMode: 'all',
  achDefaultSort: 'unearned-first',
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

export interface HomeProfileRef {
  ulid: string;
  username: string;
}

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

function safeRemove(key: string): void {
  try {
    if (typeof window !== 'undefined') window.localStorage.removeItem(key);
  } catch {
    // ignore
  }
}

export function getSavedHomeProfile(): HomeProfileRef | null {
  const raw = safeGet(KEYS.homeProfile);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as HomeProfileRef;
    if (parsed?.ulid && parsed?.username) return parsed;
    return null;
  } catch {
    return null;
  }
}

export function saveHomeProfile(ref: HomeProfileRef | null): void {
  if (!ref) safeRemove(KEYS.homeProfile);
  else safeSet(KEYS.homeProfile, JSON.stringify(ref));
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

export function wasStandalonePrompted(): boolean {
  return safeGet(KEYS.homePromptDismissed) === '1';
}

export function markStandalonePrompted(): void {
  safeSet(KEYS.homePromptDismissed, '1');
}

export function isStandalonePwa(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}
