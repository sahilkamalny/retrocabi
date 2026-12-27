import { APP_CONFIG, toRaAchievementUrl, toRaBadgeUrl, toRaMediaUrl } from '@/lib/config';
import type {
  AchievementTier,
  AchievementTypeTag,
  ApiHighestAwardKind,
  ComparePayload,
  MasteryRarity,
  MilestoneEntry,
  NormalizedAchievement,
  ParsedTitle,
  PlayMode,
  ProfileShelfPayload,
  ProgressDelta,
  ProgressSnapshot,
  RarityLabel,
  SharedGameComparison,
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

/** Mastery 3D shelf trophies ordered strictly ascending (left-to-right). */
export const SHELF_DISPLAY_ORDER: readonly ('platinum' | 'sapphire')[] = [
  'platinum',
  'sapphire',
];

/**
 * Selects up to `max` (default 2) distinct earned 3D mastery trophy categories
 * ordered strictly ascending left-to-right (`platinum -> sapphire`).
 */
export function pickShelfDisplayKinds(
  counts: Pick<TrophyCounts, 'platinum' | 'sapphire'>,
  max = 2,
): Array<'platinum' | 'sapphire'> {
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
    mode: PlayMode | null;
    shapeName: string;
    finish: string;
  }
> = {
  sapphire: {
    label: 'Sapphire · Hardcore',
    shortLabel: 'Hardcore',
    mode: 'hardcore',
    shapeName: 'Cobalt halo chalice',
    finish: 'Royal cobalt sapphire',
  },
  platinum: {
    label: 'Platinum · Casual',
    shortLabel: 'Casual',
    mode: 'casual',
    shapeName: 'Crystal halo chalice',
    finish: 'Prismatic crystal platinum',
  },
  'beaten-hardcore': {
    label: 'Beaten · Hardcore',
    shortLabel: 'Hardcore',
    mode: 'hardcore',
    shapeName: 'Gold star',
    finish: 'Floating brushed gold star',
  },
  'beaten-casual': {
    label: 'Beaten · Casual',
    shortLabel: 'Casual',
    mode: 'casual',
    shapeName: 'Silver star',
    finish: 'Floating satin silver star',
  },
};

export function awardLabelForApiKind(kind: ApiHighestAwardKind): string {
  switch (kind) {
    case 'mastered':
      return 'Sapphire · Hardcore';
    case 'completed':
      return 'Platinum · Casual';
    case 'beaten-hardcore':
      return 'Beaten · Hardcore';
    case 'beaten-softcore':
      return 'Beaten · Casual';
  }
}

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
      return 'sapphire';
    case 'completed':
      return 'platinum';
    case 'beaten-hardcore':
      return 'beaten-hardcore';
    case 'beaten-softcore':
      return 'beaten-casual';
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
  if (!award.AwardData || award.AwardData <= 0) return false;
  if (!award.ConsoleID || award.ConsoleID <= 0 || nonGameConsoleIds.has(award.ConsoleID)) return false;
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
 * Deduplicates `VisibleUserAwards` to one highest status per game (`sapphire` > `platinum` > `beaten`),
 * builds `allGames` including every visible played game (even 0-trophy started games), and NEVER
 * resurrects hidden awards from completion progress.
 */
export function buildShelfFromAwardsAndProgress(input: {
  visibleAwards: RawVisibleAward[];
  completionProgress: RawCompletionEntry[];
  nonGameConsoleIds?: Set<number>;
  hasHiddenAwards?: boolean;
}): {
  trophies: ShelfTrophy[];
  allGames: ShelfTrophy[];
  unfinished: UnfinishedGame[];
  counts: TrophyCounts;
  beatenHardcoreCount: number;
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
  let beatenHardcoreCount = 0;

  for (const [gameId, entry] of bestAwardByGame.entries()) {
    const progress = progressByGame.get(gameId);
    // If a game is ALREADY publicly visible in VisibleUserAwards (e.g. a player hid duplicate
    // Mastery badges from their RA showcase wall while keeping Beaten visible), upgrade to the
    // strictly higher public award from API_GetUserCompletionProgress so Shelf matches Game Detail.
    // Truly hidden games (absent from VisibleUserAwards) are still NEVER resurrected!
    let effectiveKind: ApiHighestAwardKind = entry.kind;
    let effectiveAwardedAt: string | null = entry.awardedAt;
    if (progress?.HighestAwardKind && AWARD_RANK[progress.HighestAwardKind] > AWARD_RANK[effectiveKind]) {
      effectiveKind = progress.HighestAwardKind;
      effectiveAwardedAt = parseRaDate(progress.HighestAwardDate) ?? effectiveAwardedAt;
    }

    const parsed = parseGameTitle(entry.award.Title);
    const trophyKind = awardKindToTrophyKind(effectiveKind);
    const maxPossible = progress?.MaxPossible ?? 0;
    const numAwarded = progress?.NumAwarded ?? 0;
    const numAwardedHardcore = progress?.NumAwardedHardcore ?? 0;

    if (effectiveKind === 'beaten-hardcore') beatenHardcoreCount += 1;

    // Set updated: a mastery/completion award outlasted newly added achievements
    const setUpdated =
      maxPossible > 0 &&
      ((effectiveKind === 'mastered' && numAwardedHardcore < maxPossible) ||
        (effectiveKind === 'completed' && numAwarded < maxPossible));

    const mode: PlayMode =
      effectiveKind === 'mastered' || effectiveKind === 'beaten-hardcore' ? 'hardcore' : 'casual';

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
      apiAwardKind: effectiveKind,
      mode,
      trophyLabel: awardLabelForApiKind(effectiveKind),
      awardedAt: effectiveAwardedAt,
      mostRecentAwardedDate: parseRaDate(progress?.MostRecentAwardedDate) ?? effectiveAwardedAt,
      displayOrder: Number.isFinite(entry.award.DisplayOrder) ? entry.award.DisplayOrder : 0,
      masteryIndex: null,
      numAwarded,
      numAwardedHardcore,
      maxPossible,
      setUpdated,
      hasHardcoreProgress: numAwardedHardcore > 0 || mode === 'hardcore',
    });
  }

  // Assign chronological #N mastery index across Sapphire/Platinum masteries (oldest = #1)
  const masteryOrdered = trophies
    .filter((t) => t.trophyKind === 'sapphire' || t.trophyKind === 'platinum')
    .sort((a, b) => (a.awardedAt ?? '9999').localeCompare(b.awardedAt ?? '9999') || a.gameId - b.gameId);
  masteryOrdered.forEach((t, idx) => {
    t.masteryIndex = idx + 1;
  });

  // Sort trophies by most recently awarded desc, then title asc
  trophies.sort(
    (a, b) =>
      (b.awardedAt ?? '').localeCompare(a.awardedAt ?? '') ||
      a.title.localeCompare(b.title),
  );

  // Build non-awarded played games (NEVER resurrect hidden awards!)
  const unAwardedGames: ShelfTrophy[] = [];
  const unfinished: UnfinishedGame[] = [];

  for (const entry of progressByGame.values()) {
    if (bestAwardByGame.has(entry.GameID)) continue;
    if (entry.HighestAwardKind !== null) continue; // hidden award — never resurrect!
    const parsed = parseGameTitle(entry.Title);
    const completionPct = computePercent(entry.NumAwarded, entry.MaxPossible) ?? 0;
    const hardcorePct = computePercent(entry.NumAwardedHardcore, entry.MaxPossible) ?? 0;
    const mostRecent = parseRaDate(entry.MostRecentAwardedDate);

    unAwardedGames.push({
      gameId: entry.GameID,
      title: parsed.displayTitle,
      originalTitle: parsed.originalTitle,
      chips: parsed.chips,
      subsetName: parsed.subsetName,
      subsetParentHint: parsed.subsetParentHint,
      consoleId: entry.ConsoleID,
      consoleName: entry.ConsoleName,
      imageIcon: toRaMediaUrl(entry.ImageIcon),
      trophyKind: null,
      apiAwardKind: null,
      mode: entry.NumAwardedHardcore > 0 ? 'hardcore' : entry.NumAwarded > 0 ? 'casual' : null,
      trophyLabel: entry.NumAwarded > 0 ? 'In progress' : 'Played',
      awardedAt: null,
      mostRecentAwardedDate: mostRecent,
      displayOrder: 999999,
      masteryIndex: null,
      numAwarded: entry.NumAwarded,
      numAwardedHardcore: entry.NumAwardedHardcore,
      maxPossible: entry.MaxPossible,
      setUpdated: false,
      hasHardcoreProgress: entry.NumAwardedHardcore > 0,
    });

    if (entry.MaxPossible > 0) {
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
        mostRecentAwardedDate: mostRecent,
      });
    }
  }

  // Also include beaten games (not yet Sapphire/Platinum mastered) in Unfinished
  for (const t of trophies) {
    if ((t.trophyKind === 'beaten-hardcore' || t.trophyKind === 'beaten-casual') && t.maxPossible > 0) {
      const completionPct = computePercent(t.numAwarded, t.maxPossible) ?? 0;
      const hardcorePct = computePercent(t.numAwardedHardcore, t.maxPossible) ?? 0;
      unfinished.push({
        gameId: t.gameId,
        title: t.title,
        originalTitle: t.originalTitle,
        chips: t.chips,
        consoleId: t.consoleId,
        consoleName: t.consoleName,
        imageIcon: t.imageIcon,
        numAwarded: t.numAwarded,
        numAwardedHardcore: t.numAwardedHardcore,
        maxPossible: t.maxPossible,
        completionPct,
        hardcorePct,
        remaining: Math.max(0, t.maxPossible - t.numAwardedHardcore),
        mostRecentAwardedDate: t.mostRecentAwardedDate,
      });
    }
  }

  // Sort unfinished closest to done first
  unfinished.sort(
    (a, b) =>
      b.completionPct - a.completionPct ||
      a.remaining - b.remaining ||
      (b.mostRecentAwardedDate ?? '').localeCompare(a.mostRecentAwardedDate ?? ''),
  );

  const allGames: ShelfTrophy[] = [...trophies, ...unAwardedGames];

  const counts: TrophyCounts = {
    sapphire: 0,
    platinum: 0,
    beatenHardcore: 0,
    beatenCasual: 0,
    total: trophies.length,
  };
  for (const t of trophies) {
    if (t.trophyKind === 'sapphire') counts.sapphire += 1;
    else if (t.trophyKind === 'platinum') counts.platinum += 1;
    else if (t.trophyKind === 'beaten-hardcore') counts.beatenHardcore += 1;
    else if (t.trophyKind === 'beaten-casual') counts.beatenCasual += 1;
  }

  return { trophies, allGames, unfinished, counts, beatenHardcoreCount };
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

export function computeShelfLevel(
  hardcorePoints: number,
  counts: TrophyCounts,
  beatenHardcoreCount?: number,
): ShelfLevel {
  const safePts = Math.max(0, Number.isFinite(hardcorePoints) ? hardcorePoints : 0);
  const hcBeaten = beatenHardcoreCount ?? counts.beatenHardcore;
  const xp = safePts / 120 + counts.sapphire * 35 + hcBeaten * 12;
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

  const masteries = chronological.filter((t) => t.trophyKind === 'sapphire');
  for (const n of MILESTONE_TARGETS) {
    const t = masteries[n - 1];
    if (!t || !t.trophyKind) break;
    out.push({
      id: `mastery-${n}`,
      kind: 'mastery',
      milestoneNumber: n,
      label: n === 1 ? 'First Sapphire' : `Sapphire #${n}`,
      gameId: t.gameId,
      gameTitle: t.title,
      consoleName: t.consoleName,
      imageIcon: t.imageIcon,
      awardedAt: t.awardedAt,
      trophyKind: t.trophyKind,
    });
  }

  const beaten = chronological.filter(
    (t) => t.trophyKind === 'sapphire' || t.trophyKind === 'beaten-hardcore',
  );
  for (const n of [1, 10, 25, 50, 100]) {
    const t = beaten[n - 1];
    if (!t || !t.trophyKind) break;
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

export function buildSnapshotFromShelf(
  shelf: ProfileShelfPayload,
  now = new Date(),
): ProgressSnapshot {
  return {
    snapshotDate: now.toISOString().slice(0, 10),
    hardcorePoints: shelf.profile.hardcorePoints,
    casualPoints: shelf.profile.casualPoints,
    retroPoints: shelf.profile.retroPoints,
    sapphire: shelf.profile.trophyCounts.sapphire,
    platinum: shelf.profile.trophyCounts.platinum,
    beatenHardcore: shelf.profile.trophyCounts.beatenHardcore,
    beatenCasual: shelf.profile.trophyCounts.beatenCasual,
    earnedHc: shelf.profile.earnedAchievementsHardcore,
    earnedAll: shelf.profile.earnedAchievementsAll,
    capturedAt: now.toISOString(),
  };
}

/**
 * Computes progress delta between the latest snapshot and a baseline snapshot
 * (typically ~30 days ago, or the oldest snapshot available when account history < 30d).
 */
export function computeProgressDelta(
  snapshotsDesc: ProgressSnapshot[],
  targetDays = 30,
): { latest: ProgressSnapshot | null; baseline: ProgressSnapshot | null; delta: ProgressDelta | null } {
  if (snapshotsDesc.length === 0) return { latest: null, baseline: null, delta: null };
  const sorted = [...snapshotsDesc].sort((a, b) => b.snapshotDate.localeCompare(a.snapshotDate));
  const latest = sorted[0]!;
  if (sorted.length === 1) return { latest, baseline: latest, delta: null };

  const latestMs = Date.parse(`${latest.snapshotDate}T00:00:00Z`);
  const cutoffMs = latestMs - targetDays * 86_400_000;

  let baseline = sorted[sorted.length - 1]!;
  for (const snap of sorted) {
    const snapMs = Date.parse(`${snap.snapshotDate}T00:00:00Z`);
    if (snapMs <= cutoffMs) {
      baseline = snap;
      break;
    }
  }
  if (baseline.snapshotDate === latest.snapshotDate) {
    return { latest, baseline, delta: null };
  }

  const daysSpan = Math.max(
    1,
    Math.round((latestMs - Date.parse(`${baseline.snapshotDate}T00:00:00Z`)) / 86_400_000),
  );
  const baseTotal = baseline.sapphire + baseline.platinum + baseline.beatenHardcore + baseline.beatenCasual;
  const latestTotal = latest.sapphire + latest.platinum + latest.beatenHardcore + latest.beatenCasual;

  return {
    latest,
    baseline,
    delta: {
      baselineDate: baseline.snapshotDate,
      latestDate: latest.snapshotDate,
      daysSpan,
      hardcorePoints: latest.hardcorePoints - baseline.hardcorePoints,
      casualPoints: latest.casualPoints - baseline.casualPoints,
      retroPoints: latest.retroPoints - baseline.retroPoints,
      sapphire: latest.sapphire - baseline.sapphire,
      platinum: latest.platinum - baseline.platinum,
      beatenHardcore: latest.beatenHardcore - baseline.beatenHardcore,
      beatenCasual: latest.beatenCasual - baseline.beatenCasual,
      totalTrophies: latestTotal - baseTotal,
      earnedHc: latest.earnedHc - baseline.earnedHc,
    },
  };
}

const TROPHY_RANK: Record<TrophyKind, number> = {
  sapphire: 4,
  platinum: 3,
  'beaten-hardcore': 2,
  'beaten-casual': 1,
};

/** Pure comparison between two public RetroAchievements shelves. */
export function buildComparePayload(
  aShelf: ProfileShelfPayload,
  bShelf: ProfileShelfPayload,
): ComparePayload {
  const aTrophies = new Map(aShelf.trophies.map((t) => [t.gameId, t]));
  const bTrophies = new Map(bShelf.trophies.map((t) => [t.gameId, t]));
  const aProg = new Map(aShelf.unfinished.map((u) => [u.gameId, u]));
  const bProg = new Map(bShelf.unfinished.map((u) => [u.gameId, u]));

  const allGameIds = new Set<number>([
    ...aTrophies.keys(),
    ...bTrophies.keys(),
    ...aProg.keys(),
    ...bProg.keys(),
  ]);

  const sharedGames: SharedGameComparison[] = [];
  let bothMasteredCount = 0;
  let aLeadsCount = 0;
  let bLeadsCount = 0;

  for (const gameId of allGameIds) {
    const at = aTrophies.get(gameId);
    const bt = bTrophies.get(gameId);
    const au = aProg.get(gameId);
    const bu = bProg.get(gameId);
    const hasA = Boolean(at || au);
    const hasB = Boolean(bt || bu);
    if (!hasA || !hasB) continue;

    const aRank = at?.trophyKind ? TROPHY_RANK[at.trophyKind] : 0;
    const bRank = bt?.trophyKind ? TROPHY_RANK[bt.trophyKind] : 0;
    const aHc = at?.numAwardedHardcore ?? au?.numAwardedHardcore ?? 0;
    const bHc = bt?.numAwardedHardcore ?? bu?.numAwardedHardcore ?? 0;
    const maxPossible = Math.max(at?.maxPossible ?? 0, bt?.maxPossible ?? 0, au?.maxPossible ?? 0, bu?.maxPossible ?? 0);

    let leader: 'a' | 'b' | 'tie' = 'tie';
    if (aRank > bRank || (aRank === bRank && aHc > bHc)) {
      leader = 'a';
      aLeadsCount += 1;
    } else if (bRank > aRank || (aRank === bRank && bHc > aHc)) {
      leader = 'b';
      bLeadsCount += 1;
    }
    if (at?.trophyKind === 'sapphire' && bt?.trophyKind === 'sapphire') {
      bothMasteredCount += 1;
    }

    const ref = at ?? bt ?? au ?? bu!;
    sharedGames.push({
      gameId,
      title: ref.title,
      consoleName: ref.consoleName,
      aKind: at?.trophyKind ?? null,
      bKind: bt?.trophyKind ?? null,
      aHardcore: aHc,
      bHardcore: bHc,
      maxPossible,
      leader,
    });
  }

  sharedGames.sort((x, y) => {
    const score = (g: SharedGameComparison) => (g.aKind ? TROPHY_RANK[g.aKind] : 0) + (g.bKind ? TROPHY_RANK[g.bKind] : 0);
    return score(y) - score(x) || x.title.localeCompare(y.title);
  });

  const aUniqueMasteries = aShelf.trophies.filter(
    (t) => t.trophyKind === 'sapphire' && bTrophies.get(t.gameId)?.trophyKind !== 'sapphire',
  );
  const bUniqueMasteries = bShelf.trophies.filter(
    (t) => t.trophyKind === 'sapphire' && aTrophies.get(t.gameId)?.trophyKind !== 'sapphire',
  );

  return {
    a: aShelf.profile,
    b: bShelf.profile,
    sharedCount: sharedGames.length,
    bothMasteredCount,
    aLeadsCount,
    bLeadsCount,
    sharedGames: sharedGames.slice(0, 60),
    aUniqueMasteries: aUniqueMasteries.slice(0, 12),
    bUniqueMasteries: bUniqueMasteries.slice(0, 12),
  };
}
