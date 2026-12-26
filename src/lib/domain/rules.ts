import { APP_CONFIG, toRaAchievementUrl, toRaBadgeUrl, toRaMediaUrl } from '@/lib/config';
import type {
  AchievementTier,
  AchievementTypeTag,
  ApiHighestAwardKind,
  MasteryRarity,
  MilestoneEntry,
  NormalizedAchievement,
  ParsedTitle,
  PlayMode,
  RarityLabel,
  ShelfLevel,
  ShelfTrophy,
  TitleChip,
  TrophyCounts,
  TrophyKind,
  UnfinishedGame,
} from './types';

export const NON_GAME_CONSOLE_IDS = new Set([100, 101]); // 100: Hubs, 101: Events

export const AWARD_RANK: Record<ApiHighestAwardKind, number> = {
  mastered: 4,
  completed: 3,
  'beaten-hardcore': 2,
  'beaten-softcore': 1,
};

/** Game-level shelf categories ordered strictly ascending (left-to-right). */
export const SHELF_DISPLAY_ORDER: readonly TrophyKind[] = [
  'silver',
  'gold',
  'completed',
  'platinum',
];

/**
 * Selects up to `max` (default 3) distinct earned game-trophy categories — choosing
 * the highest earned tiers first — then orders the result strictly ascending
 * left-to-right (`silver -> gold -> completed -> platinum`).
 */
export function pickShelfDisplayKinds(
  counts: Pick<TrophyCounts, TrophyKind>,
  max = 3,
): TrophyKind[] {
  if (max <= 0) return [];
  const earnedDescending = [...SHELF_DISPLAY_ORDER]
    .reverse()
    .filter((kind) => counts[kind] > 0)
    .slice(0, max);
  return earnedDescending.reverse();
}

export const TROPHY_META: Record<
  TrophyKind,
  {
    label: string;
    shortLabel: string;
    mode: PlayMode;
    shapeName: string;
    apiKind: ApiHighestAwardKind;
    finish: string;
  }
> = {
  platinum: {
    label: 'Platinum · Mastered',
    shortLabel: 'Mastered',
    mode: 'hardcore',
    shapeName: 'Halo chalice',
    apiKind: 'mastered',
    finish: 'Mirror chrome',
  },
  completed: {
    label: 'Completed · Casual',
    shortLabel: 'Completed',
    mode: 'casual',
    shapeName: 'Cobalt halo chalice',
    apiKind: 'completed',
    finish: 'Anodized sapphire blue',
  },
  gold: {
    label: 'Gold · Beaten Hardcore',
    shortLabel: 'Beaten HC',
    mode: 'hardcore',
    shapeName: 'Fluted goblet',
    apiKind: 'beaten-hardcore',
    finish: 'Brushed gold',
  },
  silver: {
    label: 'Silver · Beaten Casual',
    shortLabel: 'Beaten Casual',
    mode: 'casual',
    shapeName: 'Crowned urn',
    apiKind: 'beaten-softcore',
    finish: 'Satin silver',
  },
};

/** Single place translating RA API `softcore` terminology to `casual`. */
export function translateMode(raw: string | number | boolean | null | undefined): PlayMode {
  if (raw === 1 || raw === true || raw === '1' || raw === 'hardcore' || raw === 'mastered' || raw === 'beaten-hardcore') {
    return 'hardcore';
  }
  return 'casual';
}

export function formatModeLabel(mode: PlayMode): string {
  return mode === 'hardcore' ? 'Hardcore' : 'Casual';
}

export function awardKindToTrophyKind(kind: ApiHighestAwardKind): TrophyKind {
  switch (kind) {
    case 'mastered':
      return 'platinum';
    case 'completed':
      return 'completed';
    case 'beaten-hardcore':
      return 'gold';
    case 'beaten-softcore':
      return 'silver';
  }
}

export function trophyKindLabel(kind: TrophyKind): string {
  return TROPHY_META[kind].label;
}

export function getAchievementTier(points: number): AchievementTier {
  if (points >= 25) return 'gold';
  if (points >= 6) return 'silver';
  return 'bronze';
}

export function getRetroRatio(points: number, retroPoints: number): number | null {
  if (!Number.isFinite(points) || points <= 0 || !Number.isFinite(retroPoints)) return null;
  const ratio = retroPoints / points;
  if (!Number.isFinite(ratio)) return null;
  return Math.round(ratio * 100) / 100;
}

export function formatRetroRatio(ratio: number | null): string | null {
  if (ratio === null || !Number.isFinite(ratio)) return null;
  return `${ratio.toFixed(2)}×`;
}

export function getRarityLabel(pct: number): RarityLabel {
  if (pct < 5) return 'Ultra Rare';
  if (pct < 15) return 'Very Rare';
  if (pct < 50) return 'Rare';
  return 'Common';
}

export function computePercent(numerator: number, denominator: number): number | null {
  if (!Number.isFinite(numerator) || !Number.isFinite(denominator) || denominator <= 0) {
    return null;
  }
  const pct = (Math.max(0, numerator) / denominator) * 100;
  return Math.min(100, Math.round(pct * 100) / 100);
}

export function computeMasteryRarity(input: {
  hardcoreMasters: number | null;
  casualCompletions: number | null;
  distinctPlayers: number | null;
}): MasteryRarity {
  const { hardcoreMasters, casualCompletions, distinctPlayers } = input;
  const hcPct =
    hardcoreMasters !== null && distinctPlayers !== null
      ? computePercent(hardcoreMasters, distinctPlayers)
      : null;
  const casualPct =
    casualCompletions !== null && distinctPlayers !== null
      ? computePercent(casualCompletions, distinctPlayers)
      : null;
  return {
    hardcoreMasters,
    casualCompletions,
    distinctPlayers,
    hardcoreMasteryPct: hcPct,
    casualCompletionPct: casualPct,
    hardcoreMasteryLabel: hcPct !== null ? getRarityLabel(hcPct) : null,
  };
}

/**
 * Parses both RA date formats into canonical ISO 8601 UTC string:
 * - ISO 8601: `2025-06-11T20:26:40+00:00` or `...Z`
 * - UTC SQL: `2024-05-10 05:47:58`
 */
export function parseRaDate(raw: string | null | undefined): string | null {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.startsWith('0000-00-00')) return null;

  let candidate = trimmed;
  if (/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(trimmed)) {
    candidate = `${trimmed.replace(' ', 'T')}Z`;
  } else if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    candidate = `${trimmed}T00:00:00Z`;
  }
  const ms = Date.parse(candidate);
  if (Number.isNaN(ms)) return null;
  return new Date(ms).toISOString();
}

export function formatDurationCompact(seconds: number | null | undefined): string | null {
  if (seconds === null || seconds === undefined || !Number.isFinite(seconds) || seconds <= 0) {
    return null;
  }
  const totalMins = Math.round(seconds / 60);
  if (totalMins < 60) return `${Math.max(1, totalMins)}m`;
  const hours = Math.floor(totalMins / 60);
  const mins = totalMins % 60;
  if (hours >= 100) return `${hours}h`;
  return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
}

const TILDE_CHIP_MAP: Record<string, { kind: TitleChip['kind']; label: string }> = {
  hack: { kind: 'hack', label: 'Hack' },
  homebrew: { kind: 'homebrew', label: 'Homebrew' },
  prototype: { kind: 'prototype', label: 'Prototype' },
  demo: { kind: 'demo', label: 'Demo' },
  unlicensed: { kind: 'unlicensed', label: 'Unlicensed' },
  'test kit': { kind: 'test-kit', label: 'Test Kit' },
};

export function parseGameTitle(originalTitle: string): ParsedTitle {
  let working = originalTitle.trim();
  const chips: TitleChip[] = [];

  working = working.replace(/~([^~]+)~/g, (full, inner: string) => {
    const key = inner.trim().toLowerCase();
    const matched = TILDE_CHIP_MAP[key];
    if (matched) {
      chips.push({ ...matched, raw: full });
      return ' ';
    }
    return full;
  });

  let subsetName: string | null = null;
  let subsetParentHint: string | null = null;

  working = working.replace(/\[Subset\s*-\s*([^\]]+)\]/gi, (full, inner: string) => {
    const label = inner.trim();
    subsetName = label;
    chips.push({ kind: 'subset', label: `Subset: ${label}`, raw: full });
    return ' ';
  });

  const displayTitle = working.replace(/\s{2,}/g, ' ').trim() || originalTitle.trim();
  if (subsetName) {
    subsetParentHint = displayTitle;
  }

  return {
    displayTitle,
    originalTitle: originalTitle.trim(),
    chips,
    subsetParentHint,
    subsetName,
  };
}

export function normalizeAchievementType(raw: string | null | undefined): AchievementTypeTag | null {
  if (!raw) return null;
  const key = raw.toLowerCase();
  if (key === 'progression') return 'progression';
  if (key === 'win_condition') return 'win_condition';
  if (key === 'missable') return 'missable';
  return null;
}

export interface RawVisibleAward {
  AwardedAt: string;
  AwardType: string;
  AwardData: number;
  AwardDataExtra: number;
  DisplayOrder: number;
  Title: string;
  ConsoleID: number;
  ConsoleName: string;
  ImageIcon: string | null;
}

export interface RawCompletionEntry {
  GameID: number;
  Title: string;
  ImageIcon: string | null;
  ConsoleID: number;
  ConsoleName: string;
  MaxPossible: number;
  NumAwarded: number;
  NumAwardedHardcore: number;
  MostRecentAwardedDate: string | null;
  HighestAwardKind: ApiHighestAwardKind | null;
  HighestAwardDate: string | null;
}

export function isGameAward(
  award: RawVisibleAward,
  nonGameConsoleIds: Set<number> = NON_GAME_CONSOLE_IDS,
): boolean {
  if (nonGameConsoleIds.has(award.ConsoleID)) return false;
  if (award.ConsoleName.toLowerCase() === 'events' || award.ConsoleName.toLowerCase() === 'hubs') {
    return false;
  }
  const type = award.AwardType.trim().toLowerCase();
  return type === 'mastery/completion' || type === 'game beaten';
}

function resolveRawAwardKind(award: RawVisibleAward): ApiHighestAwardKind | null {
  const type = award.AwardType.trim().toLowerCase();
  const isHardcore = award.AwardDataExtra === 1;
  if (type === 'mastery/completion') return isHardcore ? 'mastered' : 'completed';
  if (type === 'game beaten') return isHardcore ? 'beaten-hardcore' : 'beaten-softcore';
  return null;
}

/**
 * Deduplicates `VisibleUserAwards` to one highest trophy per game, excluding events/site awards,
 * never resurrecting hidden awards from completion progress.
 */
export function buildShelfFromAwardsAndProgress(input: {
  visibleAwards: RawVisibleAward[];
  completionProgress: RawCompletionEntry[];
  nonGameConsoleIds?: Set<number>;
  hasHiddenAwards?: boolean;
}): {
  trophies: ShelfTrophy[];
  unfinished: UnfinishedGame[];
  counts: TrophyCounts;
} {
  const nonGameIds = input.nonGameConsoleIds ?? NON_GAME_CONSOLE_IDS;
  const progressByGame = new Map<number, RawCompletionEntry>();
  for (const entry of input.completionProgress) {
    if (!nonGameIds.has(entry.ConsoleID)) {
      progressByGame.set(entry.GameID, entry);
    }
  }

  // Deduplicate visible awards by gameId -> highest rank
  const bestAwardByGame = new Map<
    number,
    { award: RawVisibleAward; kind: ApiHighestAwardKind; awardedAt: string | null }
  >();

  for (const award of input.visibleAwards) {
    if (!isGameAward(award, nonGameIds)) continue;
    const kind = resolveRawAwardKind(award);
    if (!kind) continue;
    const awardedAt = parseRaDate(award.AwardedAt);
    const prev = bestAwardByGame.get(award.AwardData);
    if (!prev) {
      bestAwardByGame.set(award.AwardData, { award, kind, awardedAt });
      continue;
    }
    const prevRank = AWARD_RANK[prev.kind];
    const nextRank = AWARD_RANK[kind];
    if (
      nextRank > prevRank ||
      (nextRank === prevRank && (awardedAt ?? '') > (prev.awardedAt ?? ''))
    ) {
      bestAwardByGame.set(award.AwardData, { award, kind, awardedAt });
    }
  }

  const trophies: ShelfTrophy[] = [];
  for (const [gameId, entry] of bestAwardByGame.entries()) {
    const progress = progressByGame.get(gameId);
    const parsed = parseGameTitle(entry.award.Title);
    const trophyKind = awardKindToTrophyKind(entry.kind);
    const maxPossible = progress?.MaxPossible ?? 0;
    const numAwarded = progress?.NumAwarded ?? 0;
    const numAwardedHardcore = progress?.NumAwardedHardcore ?? 0;

    // Set updated: a mastery/completion award outlasted newly added achievements
    const setUpdated =
      maxPossible > 0 &&
      ((entry.kind === 'mastered' && numAwardedHardcore < maxPossible) ||
        (entry.kind === 'completed' && numAwarded < maxPossible));

    trophies.push({
      gameId,
      title: parsed.displayTitle,
      originalTitle: parsed.originalTitle,
      chips: parsed.chips,
      subsetName: parsed.subsetName,
      subsetParentHint: parsed.subsetParentHint,
      consoleId: entry.award.ConsoleID,
      consoleName: entry.award.ConsoleName,
      imageIcon: toRaMediaUrl(entry.award.ImageIcon),
      trophyKind,
      apiAwardKind: entry.kind,
      mode: TROPHY_META[trophyKind].mode,
      trophyLabel: TROPHY_META[trophyKind].label,
      awardedAt: entry.awardedAt,
      mostRecentAwardedDate: parseRaDate(progress?.MostRecentAwardedDate) ?? entry.awardedAt,
      displayOrder: Number.isFinite(entry.award.DisplayOrder) ? entry.award.DisplayOrder : 0,
      masteryIndex: null,
      numAwarded,
      numAwardedHardcore,
      maxPossible,
      setUpdated,
      hasHardcoreProgress: numAwardedHardcore > 0 || entry.kind === 'mastered' || entry.kind === 'beaten-hardcore',
    });
  }

  // Assign chronological #N mastery index across masteries/completions (oldest = #1)
  const masteryOrdered = trophies
    .filter((t) => t.trophyKind === 'platinum' || t.trophyKind === 'completed')
    .sort((a, b) => (a.awardedAt ?? '9999').localeCompare(b.awardedAt ?? '9999') || a.gameId - b.gameId);
  masteryOrdered.forEach((t, idx) => {
    t.masteryIndex = idx + 1;
  });

  // Sort default by most recently awarded desc, then title asc
  trophies.sort(
    (a, b) =>
      (b.awardedAt ?? '').localeCompare(a.awardedAt ?? '') ||
      a.title.localeCompare(b.title),
  );

  // Unfinished games: NEVER resurrect a hidden award back from completion progress!
  // If HighestAwardKind is non-null on completionProgress, that game ALREADY has an award
  // (so if it's absent from bestAwardByGame, the user hid it on RA!).
  const unfinished: UnfinishedGame[] = [];
  for (const entry of progressByGame.values()) {
    if (bestAwardByGame.has(entry.GameID)) continue;
    if (entry.HighestAwardKind !== null) continue; // hidden award — never resurrect!
    if (entry.MaxPossible <= 0) continue;
    const parsed = parseGameTitle(entry.Title);
    const completionPct = computePercent(entry.NumAwarded, entry.MaxPossible) ?? 0;
    const hardcorePct = computePercent(entry.NumAwardedHardcore, entry.MaxPossible) ?? 0;
    unfinished.push({
      gameId: entry.GameID,
      title: parsed.displayTitle,
      originalTitle: parsed.originalTitle,
      chips: parsed.chips,
      consoleId: entry.ConsoleID,
      consoleName: entry.ConsoleName,
      imageIcon: toRaMediaUrl(entry.ImageIcon),
      numAwarded: entry.NumAwarded,
      numAwardedHardcore: entry.NumAwardedHardcore,
      maxPossible: entry.MaxPossible,
      completionPct,
      hardcorePct,
      remaining: Math.max(0, entry.MaxPossible - entry.NumAwardedHardcore),
      mostRecentAwardedDate: parseRaDate(entry.MostRecentAwardedDate),
    });
  }

  // Sort unfinished closest to done first
  unfinished.sort(
    (a, b) =>
      b.completionPct - a.completionPct ||
      a.remaining - b.remaining ||
      (b.mostRecentAwardedDate ?? '').localeCompare(a.mostRecentAwardedDate ?? ''),
  );

  const counts: TrophyCounts = {
    platinum: 0,
    completed: 0,
    gold: 0,
    silver: 0,
    total: trophies.length,
  };
  for (const t of trophies) {
    counts[t.trophyKind] += 1;
  }

  return { trophies, unfinished, counts };
}

/** Deterministic comparator for RA DisplayOrder sort (handles ties, zeros, negatives). */
export function sortByDisplayOrder(a: ShelfTrophy, b: ShelfTrophy): number {
  if (a.displayOrder !== b.displayOrder) {
    return a.displayOrder - b.displayOrder;
  }
  const dateCmp = (b.awardedAt ?? '').localeCompare(a.awardedAt ?? '');
  if (dateCmp !== 0) return dateCmp;
  return a.title.localeCompare(b.title);
}

export function computeShelfLevel(hardcorePoints: number, counts: TrophyCounts): ShelfLevel {
  const safePts = Math.max(0, Number.isFinite(hardcorePoints) ? hardcorePoints : 0);
  const xp = safePts / 120 + counts.platinum * 35 + counts.gold * 12;
  const rawLevel = Math.sqrt(xp);
  const level = Math.floor(rawLevel) + 1;
  const floorXp = (level - 1) ** 2;
  const nextLevelXp = level ** 2;
  const progressPct = Math.min(100, Math.max(0, Math.round(((xp - floorXp) / Math.max(1, nextLevelXp - floorXp)) * 100)));
  return {
    level,
    currentXp: Math.round(xp),
    nextLevelXp: Math.round(nextLevelXp),
    progressPct,
    formulaLabel: APP_CONFIG.shelfLevelFormula,
  };
}

const MILESTONE_TARGETS = [1, 5, 10, 25, 50, 75, 100, 150, 200, 250, 300, 500, 1000];

export function computeMilestones(trophies: ShelfTrophy[]): MilestoneEntry[] {
  const chronological = [...trophies].sort(
    (a, b) => (a.awardedAt ?? '9999').localeCompare(b.awardedAt ?? '9999') || a.gameId - b.gameId,
  );
  const out: MilestoneEntry[] = [];

  const masteries = chronological.filter((t) => t.trophyKind === 'platinum');
  for (const n of MILESTONE_TARGETS) {
    const t = masteries[n - 1];
    if (!t) break;
    out.push({
      id: `mastery-${n}`,
      kind: 'mastery',
      milestoneNumber: n,
      label: n === 1 ? 'First Platinum' : `Platinum #${n}`,
      gameId: t.gameId,
      gameTitle: t.title,
      consoleName: t.consoleName,
      imageIcon: t.imageIcon,
      awardedAt: t.awardedAt,
      trophyKind: t.trophyKind,
    });
  }

  const beaten = chronological.filter((t) => t.trophyKind === 'gold' || t.trophyKind === 'platinum');
  for (const n of [1, 10, 25, 50, 100]) {
    const t = beaten[n - 1];
    if (!t) break;
    if (n === 1 && out.some((m) => m.gameId === t.gameId && m.milestoneNumber === 1)) continue;
    out.push({
      id: `beaten-${n}`,
      kind: 'beaten',
      milestoneNumber: n,
      label: n === 1 ? 'First Hardcore Award' : `Hardcore #${n}`,
      gameId: t.gameId,
      gameTitle: t.title,
      consoleName: t.consoleName,
      imageIcon: t.imageIcon,
      awardedAt: t.awardedAt,
      trophyKind: t.trophyKind,
    });
  }

  return out.sort((a, b) => (b.awardedAt ?? '').localeCompare(a.awardedAt ?? ''));
}

export function normalizeAchievement(
  raw: {
    ID: number;
    Title: string;
    Description: string;
    Points: number;
    TrueRatio: number;
    Type?: string | null;
    BadgeName: string;
    NumAwarded: number;
    NumAwardedHardcore: number;
    DisplayOrder: number;
    Author?: string | null;
    DateEarned?: string | null;
    DateEarnedHardcore?: string | null;
  },
  distinctPlayers: number,
): NormalizedAchievement {
  const dateEarnedCasual = parseRaDate(raw.DateEarned);
  const dateEarnedHardcore = parseRaDate(raw.DateEarnedHardcore);
  const earnedHardcore = Boolean(dateEarnedHardcore);
  const earned = earnedHardcore || Boolean(dateEarnedCasual);
  const rarityPct = computePercent(raw.NumAwarded, distinctPlayers);
  const rarityHardcorePct = computePercent(raw.NumAwardedHardcore, distinctPlayers);
  const points = Number.isFinite(raw.Points) ? raw.Points : 0;
  const retroPoints = Number.isFinite(raw.TrueRatio) ? raw.TrueRatio : 0;

  return {
    id: raw.ID,
    title: raw.Title,
    description: raw.Description,
    points,
    retroPoints,
    retroRatio: getRetroRatio(points, retroPoints),
    tier: getAchievementTier(points),
    type: normalizeAchievementType(raw.Type),
    badgeName: raw.BadgeName,
    badgeUrl: toRaBadgeUrl(raw.BadgeName, false),
    lockedBadgeUrl: toRaBadgeUrl(raw.BadgeName, true),
    numAwarded: raw.NumAwarded ?? 0,
    numAwardedHardcore: raw.NumAwardedHardcore ?? 0,
    rarityPct,
    rarityHardcorePct,
    rarityLabel: rarityPct !== null ? getRarityLabel(rarityPct) : null,
    displayOrder: Number.isFinite(raw.DisplayOrder) ? raw.DisplayOrder : 0,
    author: raw.Author ?? null,
    dateEarnedCasual,
    dateEarnedHardcore,
    earned,
    earnedHardcore,
    earnedAt: dateEarnedHardcore ?? dateEarnedCasual,
    raUrl: toRaAchievementUrl(raw.ID),
  };
}

export function computeCompletionTotals(progress: RawCompletionEntry[]): {
  startedGamesCount: number;
  earnedAll: number;
  earnedHardcore: number;
  maxPossible: number;
  completionPctAll: number | null;
  completionPctHardcore: number | null;
} {
  let earnedAll = 0;
  let earnedHardcore = 0;
  let maxPossible = 0;
  let startedGamesCount = 0;

  for (const entry of progress) {
    if (NON_GAME_CONSOLE_IDS.has(entry.ConsoleID)) continue;
    // Exclude hidden games that have an award marker only when caller already filtered,
    // or exclude games with zero achievements.
    if (entry.MaxPossible <= 0) continue;
    startedGamesCount += 1;
    earnedAll += Math.min(entry.MaxPossible, Math.max(0, entry.NumAwarded));
    earnedHardcore += Math.min(entry.MaxPossible, Math.max(0, entry.NumAwardedHardcore));
    maxPossible += entry.MaxPossible;
  }

  return {
    startedGamesCount,
    earnedAll,
    earnedHardcore,
    maxPossible,
    completionPctAll: computePercent(earnedAll, maxPossible),
    completionPctHardcore: computePercent(earnedHardcore, maxPossible),
  };
}

export function buildMediaUrl(path: string | null | undefined): string | null {
  return toRaMediaUrl(path);
}

/** Calculates longest and current day streaks from ISO UTC dates (YYYY-MM-DD). */
export function computeStreaks(datesIso: string[], todayIsoDate?: string): {
  longestStreakDays: number;
  currentStreakDays: number;
} {
  const uniqueDays = [...new Set(datesIso.map((d) => d.slice(0, 10)).filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)))].sort();
  if (uniqueDays.length === 0) return { longestStreakDays: 0, currentStreakDays: 0 };

  let longest = 1;
  let run = 1;
  for (let i = 1; i < uniqueDays.length; i++) {
    const prev = Date.parse(`${uniqueDays[i - 1]}T00:00:00Z`);
    const curr = Date.parse(`${uniqueDays[i]}T00:00:00Z`);
    if (curr - prev === 86_400_000) {
      run += 1;
      if (run > longest) longest = run;
    } else {
      run = 1;
    }
  }

  const todayStr = todayIsoDate ?? new Date().toISOString().slice(0, 10);
  const todayMs = Date.parse(`${todayStr}T00:00:00Z`);
  const lastMs = Date.parse(`${uniqueDays[uniqueDays.length - 1]}T00:00:00Z`);
  if (todayMs - lastMs > 86_400_000) {
    return { longestStreakDays: longest, currentStreakDays: 0 };
  }

  let current = 1;
  for (let i = uniqueDays.length - 2; i >= 0; i--) {
    const prev = Date.parse(`${uniqueDays[i]}T00:00:00Z`);
    const next = Date.parse(`${uniqueDays[i + 1]}T00:00:00Z`);
    if (next - prev === 86_400_000) current += 1;
    else break;
  }

  return { longestStreakDays: longest, currentStreakDays: current };
}
