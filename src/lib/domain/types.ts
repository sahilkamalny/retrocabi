export type PlayMode = 'hardcore' | 'casual';

export type ApiHighestAwardKind =
  | 'mastered'
  | 'completed'
  | 'beaten-hardcore'
  | 'beaten-softcore';

export type TrophyKind =
  | 'platinum' // Mastered (100% hardcore)
  | 'completed' // Completed (100% casual — sapphire blue grand silhouette)
  | 'gold' // Beaten hardcore
  | 'silver'; // Beaten casual

export type AchievementTier = 'bronze' | 'silver' | 'gold';

export type RarityLabel = 'Ultra Rare' | 'Very Rare' | 'Rare' | 'Common';

export type AchievementTypeTag = 'progression' | 'win_condition' | 'missable';

export interface TitleChip {
  kind: 'hack' | 'homebrew' | 'prototype' | 'demo' | 'unlicensed' | 'test-kit' | 'subset';
  label: string;
  raw: string;
}

export interface ParsedTitle {
  displayTitle: string;
  originalTitle: string;
  chips: TitleChip[];
  subsetParentHint: string | null;
  subsetName: string | null;
}

export interface ShelfTrophy {
  gameId: number;
  title: string;
  originalTitle: string;
  chips: TitleChip[];
  subsetName: string | null;
  subsetParentHint: string | null;
  consoleId: number;
  consoleName: string;
  imageIcon: string | null;
  trophyKind: TrophyKind;
  apiAwardKind: ApiHighestAwardKind;
  mode: PlayMode;
  trophyLabel: string;
  awardedAt: string | null; // normalized ISO UTC
  mostRecentAwardedDate: string | null;
  displayOrder: number;
  masteryIndex: number | null; // #1, #2... chronological for masteries/completions
  numAwarded: number;
  numAwardedHardcore: number;
  maxPossible: number;
  setUpdated: boolean;
  hasHardcoreProgress: boolean;
  // Lazy-enriched fields (filled after initial load)
  boxArtUrl?: string | null;
  titleImageUrl?: string | null;
  ingameImageUrl?: string | null;
  accentColor?: string | null;
  rarity?: MasteryRarity | null;
  medianTimeToMasterSec?: number | null;
  medianTimeToBeatSec?: number | null;
}

export interface UnfinishedGame {
  gameId: number;
  title: string;
  originalTitle: string;
  chips: TitleChip[];
  consoleId: number;
  consoleName: string;
  imageIcon: string | null;
  numAwarded: number;
  numAwardedHardcore: number;
  maxPossible: number;
  completionPct: number;
  hardcorePct: number;
  remaining: number;
  mostRecentAwardedDate: string | null;
}

export interface MasteryRarity {
  hardcoreMasters: number | null;
  casualCompletions: number | null;
  distinctPlayers: number | null;
  hardcoreMasteryPct: number | null; // hc[max] / distinctPlayers * 100
  casualCompletionPct: number | null; // casual[max] / distinctPlayers * 100
  hardcoreMasteryLabel: RarityLabel | null;
}

export interface TrophyCounts {
  platinum: number;
  completed: number;
  gold: number;
  silver: number;
  total: number;
}

export interface ShelfLevel {
  level: number;
  currentXp: number;
  nextLevelXp: number;
  progressPct: number;
  formulaLabel: string;
}

export interface MilestoneEntry {
  id: string;
  kind: 'mastery' | 'beaten' | 'trophy';
  milestoneNumber: number;
  label: string;
  gameId: number;
  gameTitle: string;
  consoleName: string;
  imageIcon: string | null;
  awardedAt: string | null;
  trophyKind: TrophyKind;
}

export interface ProfileSummary {
  username: string;
  ulid: string;
  avatarUrl: string | null;
  motto: string;
  memberSince: string | null; // ISO UTC
  richPresenceMsg: string | null;
  hardcorePoints: number;
  casualPoints: number;
  retroPoints: number;
  rank: number | null;
  totalRanked: number | null;
  contribCount: number;
  contribYield: number;
  trophyCounts: TrophyCounts;
  shelfLevel: ShelfLevel;
  completionPctHardcore: number | null;
  completionPctAll: number | null;
  startedGamesCount: number;
  earnedAchievementsHardcore: number;
  earnedAchievementsAll: number;
  maxPossibleAchievements: number;
  isDemo: boolean;
  dataAgeSec: number;
  isStale: boolean;
  isRateLimitedFallback: boolean;
}

export interface ProfileShelfPayload {
  profile: ProfileSummary;
  trophies: ShelfTrophy[];
  unfinished: UnfinishedGame[];
  milestones: MilestoneEntry[];
  consoles: Array<{ id: number; name: string; count: number }>;
  ownerShowcase?: OwnerShowcase | null;
  fetchedAt: string;
}

export interface NormalizedAchievement {
  id: number;
  title: string;
  description: string;
  points: number;
  retroPoints: number;
  retroRatio: number | null;
  tier: AchievementTier;
  type: AchievementTypeTag | null;
  badgeName: string;
  badgeUrl: string | null;
  lockedBadgeUrl: string | null;
  numAwarded: number;
  numAwardedHardcore: number;
  rarityPct: number | null;
  rarityHardcorePct: number | null;
  rarityLabel: RarityLabel | null;
  displayOrder: number;
  author: string | null;
  dateEarnedCasual: string | null;
  dateEarnedHardcore: string | null;
  earned: boolean;
  earnedHardcore: boolean;
  earnedAt: string | null;
  raUrl: string;
}

export interface GameDetailPayload {
  gameId: number;
  title: string;
  originalTitle: string;
  chips: TitleChip[];
  consoleId: number;
  consoleName: string;
  parentGameId: number | null;
  publisher: string | null;
  developer: string | null;
  genre: string | null;
  released: string | null;
  forumTopicId: number | null;
  raGameUrl: string;
  raForumUrl: string | null;
  imageIcon: string | null;
  boxArtUrl: string | null;
  titleImageUrl: string | null;
  ingameImageUrl: string | null;
  accentColor: string | null;
  numDistinctPlayers: number;
  numAchievements: number;
  numAwardedToUser: number;
  numAwardedToUserHardcore: number;
  userTotalPlaytimeSec: number | null;
  highestAwardKind: ApiHighestAwardKind | null;
  trophyKind: TrophyKind | null;
  trophyLabel: string | null;
  highestAwardDate: string | null;
  setUpdated: boolean;
  rarity: MasteryRarity;
  progression: {
    medianTimeToBeatSec: number | null;
    medianTimeToBeatHardcoreSec: number | null;
    medianTimeToCompleteSec: number | null;
    medianTimeToMasterSec: number | null;
    sampleBeat: number | null;
    sampleBeatHardcore: number | null;
    sampleComplete: number | null;
    sampleMaster: number | null;
  } | null;
  achievements: NormalizedAchievement[];
  isDemo: boolean;
  fetchedAt: string;
}

export interface UnlockLogEntry {
  achievementId: number;
  title: string;
  description: string;
  gameId: number;
  gameTitle: string;
  consoleName: string;
  points: number;
  retroPoints: number;
  retroRatio: number | null;
  tier: AchievementTier;
  type: AchievementTypeTag | null;
  mode: PlayMode;
  unlockedAt: string;
  badgeUrl: string | null;
  raUrl: string;
}

export interface StatsPayload {
  ulid: string;
  periodStart: string;
  periodEnd: string;
  totalUnlocksInPeriod: number;
  hardcoreSharePct: number;
  longestStreakDays: number;
  currentStreakDays: number;
  byConsole: Array<{ consoleName: string; count: number; platinum: number; completed: number; gold: number; silver: number }>;
  byYear: Array<{ year: number; count: number; platinum: number; completed: number; gold: number; silver: number }>;
  activityDays: Array<{ date: string; count: number }>;
  hardestUnlocks: UnlockLogEntry[];
  trophyLog: UnlockLogEntry[];
  isDemo: boolean;
}

export type ShelfTheme = 'vault' | 'obsidian' | 'brass' | 'frost';

export interface PinnedAchievementItem {
  gameId: number;
  achievementId: number;
  title?: string;
  gameTitle?: string;
  badgeUrl?: string | null;
  note?: string;
}

export interface OwnerShowcase {
  pinnedGameIds: number[];
  pinnedAchievements: PinnedAchievementItem[];
  equippedTitle: { gameId: number; achievementId: number; label: string } | null;
  theme: ShelfTheme;
}

export interface ProgressSnapshot {
  snapshotDate: string; // YYYY-MM-DD (UTC)
  hardcorePoints: number;
  casualPoints: number;
  retroPoints: number;
  platinum: number;
  completed: number;
  gold: number;
  silver: number;
  earnedHc: number;
  earnedAll: number;
  capturedAt: string;
}

export interface ProgressDelta {
  baselineDate: string;
  latestDate: string;
  daysSpan: number;
  hardcorePoints: number;
  casualPoints: number;
  retroPoints: number;
  platinum: number;
  completed: number;
  gold: number;
  silver: number;
  totalTrophies: number;
  earnedHc: number;
}

export interface WatchlistEntry {
  friendUlid: string;
  friendUsername: string;
  note: string;
  createdAt: string;
}

export interface WatchlistFeedItem extends WatchlistEntry {
  avatarUrl: string | null;
  hardcorePoints: number;
  shelfLevel: number;
  trophyCounts: TrophyCounts;
  recentTrophies: Array<{
    gameId: number;
    title: string;
    consoleName: string;
    trophyKind: TrophyKind;
    awardedAt: string | null;
  }>;
  unavailable?: boolean;
}

export interface SharedGameComparison {
  gameId: number;
  title: string;
  consoleName: string;
  aKind: TrophyKind | null;
  bKind: TrophyKind | null;
  aHardcore: number;
  bHardcore: number;
  maxPossible: number;
  leader: 'a' | 'b' | 'tie';
}

export interface ComparePayload {
  a: ProfileSummary;
  b: ProfileSummary;
  sharedCount: number;
  bothMasteredCount: number;
  aLeadsCount: number;
  bLeadsCount: number;
  sharedGames: SharedGameComparison[];
  aUniqueMasteries: ShelfTrophy[];
  bUniqueMasteries: ShelfTrophy[];
}

export interface UserPreferences {
  defaultSort: 'recent' | 'display-order' | 'rarest' | 'title' | 'console';
  defaultView: 'grid' | 'list';
  defaultGroup: 'none' | 'console' | 'year';
  defaultMode: 'all' | 'hardcore' | 'casual';
  achDefaultSort: 'default' | 'unearned-first' | 'rarest' | 'points';
  chimeEnabled: boolean;
  showMasteryNumbers: boolean;
  chasingGameIds: number[];
  showcase: OwnerShowcase;
}
