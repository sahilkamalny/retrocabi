import type { AccountPreferences, ShelfTheme, UserPreferences } from '@/lib/domain/types';

const KEYS = {
  appearance: 'retrocabi:appearance',
  lastSeenPrefix: 'retrocabi:last-seen:',
} as const;

export const GUEST_DEFAULT_PREFS: UserPreferences = {
  defaultSort: 'display-order',
  defaultView: 'grid',
  defaultGroup: 'console',
  defaultMode: 'all',
  achDefaultSort: 'default',
  chimeEnabled: false,
  showMasteryNumbers: true,
  chasingGameIds: [],
  showcase: {
    pinnedGameIds: [],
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

export interface LocalAppearancePrefs {
  theme: ShelfTheme;
  chimeEnabled: boolean;
  showMasteryNumbers: boolean;
  defaultView: 'grid' | 'list';
}

export function getLocalAppearancePrefs(): LocalAppearancePrefs {
  const raw = safeGet(KEYS.appearance);
  if (!raw) {
    return {
      theme: 'vault',
      chimeEnabled: false,
      showMasteryNumbers: true,
      defaultView: 'grid',
    };
  }
  try {
    const parsed = JSON.parse(raw) as Partial<LocalAppearancePrefs>;
    const theme: ShelfTheme =
      parsed.theme === 'vault' || parsed.theme === 'obsidian' || parsed.theme === 'brass' || parsed.theme === 'frost'
        ? parsed.theme
        : 'vault';
    return {
      theme,
      chimeEnabled: Boolean(parsed.chimeEnabled),
      showMasteryNumbers: parsed.showMasteryNumbers !== false,
      defaultView: parsed.defaultView === 'list' ? 'list' : 'grid',
    };
  } catch {
    return {
      theme: 'vault',
      chimeEnabled: false,
      showMasteryNumbers: true,
      defaultView: 'grid',
    };
  }
}

export function saveLocalAppearancePrefs(next: LocalAppearancePrefs): void {
  safeSet(KEYS.appearance, JSON.stringify(next));
}

export function toAccountPreferences(prefs: UserPreferences): AccountPreferences {
  return {
    chimeEnabled: prefs.chimeEnabled,
    showMasteryNumbers: prefs.showMasteryNumbers,
    chasingGameIds: Array.from(new Set(prefs.chasingGameIds)),
    showcase: {
      pinnedGameIds: Array.from(new Set(prefs.showcase.pinnedGameIds)),
      theme: prefs.showcase.theme,
    },
  };
}

export function getLastSeenAwardedAt(ulid: string): string | null {
  return safeGet(`${KEYS.lastSeenPrefix}${ulid.toUpperCase()}`);
}

export function setLastSeenAwardedAt(ulid: string, iso: string): void {
  safeSet(`${KEYS.lastSeenPrefix}${ulid.toUpperCase()}`, iso);
}
