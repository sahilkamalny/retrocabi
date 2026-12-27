import { z } from 'zod';
import {
  APP_CONFIG,
  hasLiveRaKey,
  isDemoModeForced,
  isValidHandle,
  redactSecret,
  toRaForumTopicUrl,
  toRaGameUrl,
  toRaMediaUrl,
} from '@/lib/config';
import { getDatabase } from '@/lib/db/database';
import {
  buildDemoGameDetail,
  buildDemoProfileShelf,
  buildDemoStats,
  isDemoHandle,
} from '@/lib/demo/demo-data';
import {
  awardKindToTrophyKind,
  awardLabelForApiKind,
  buildShelfFromAwardsAndProgress,
  computeCompletionTotals,
  computeMasteryRarity,
  computeMilestones,
  computeShelfLevel,
  computeStreaks,
  getAchievementTier,
  getRetroRatio,
  NON_GAME_CONSOLE_IDS,
  normalizeAchievement,
  normalizeAchievementType,
  parseGameTitle,
  parseRaDate,
  translateMode,
  type RawCompletionEntry,
} from '@/lib/domain/rules';
import type {
  AchievementTier,
  GameDetailPayload,
  MasteryRarity,
  ProfileShelfPayload,
  StatsPayload,
  UnlockLogEntry,
} from '@/lib/domain/types';
import { extractAccentColor } from '@/lib/security/safe-media';
import { getSharedStore } from '@/lib/store/shared-store';
import {
  AchievementDistributionSchema,
  ConsoleListSchema,
  EarnedBetweenSchema,
  GameBasicSchema,
  GameInfoAndUserProgressSchema,
  GameProgressionSchema,
  UserAwardsSchema,
  UserCompletionProgressSchema,
  UserProfileSchema,
  UserSummarySchema,
} from './schemas';

export class RaError extends Error {
  constructor(
    public code:
      | 'NOT_FOUND'
      | 'RATE_LIMITED'
      | 'UPSTREAM_DOWN'
      | 'INVALID_INPUT'
      | 'OPTED_OUT'
      | 'BUDGET_EXCEEDED',
    message: string,
    public status = 502,
  ) {
    super(redactSecret(message));
  }
}

// Process-level concurrency semaphore (max 3 in-flight requests to RA)
const MAX_IN_FLIGHT = 3;
let inFlight = 0;
const waiters: Array<() => void> = [];
const inflightPromises = new Map<string, Promise<unknown>>();

async function acquireSlot(): Promise<void> {
  if (inFlight < MAX_IN_FLIGHT) {
    inFlight += 1;
    return;
  }
  await new Promise<void>((resolve) => waiters.push(resolve));
  inFlight += 1;
}

function releaseSlot(): void {
  inFlight = Math.max(0, inFlight - 1);
  const next = waiters.shift();
  if (next) next();
}

function logRedacted(level: 'warn' | 'error', event: string, meta: Record<string, unknown>): void {
  const safe = redactSecret(JSON.stringify({ ts: new Date().toISOString(), level, event, ...meta }));
  if (level === 'error') console.error(safe);
  else console.warn(safe);
}

async function fetchRaJson<T>(
  endpoint: string,
  params: Record<string, string | number>,
  schema: z.ZodType<T>,
  options: { bypassCache?: boolean; ttlSec?: number; negativeNotFound?: boolean } = {},
): Promise<{ data: T; dataAgeSec: number; isStale: boolean; isRateLimitedFallback: boolean }> {
  const store = getSharedStore();
  const normalizedParams = Object.entries(params)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([k, v]) => `${k}=${String(v).toLowerCase()}`)
    .join('&');
  const cacheKey = `ra:${endpoint}:${normalizedParams}`;

  if (!options.bypassCache) {
    const cached = await store.get<{ notFound?: true; payload?: T }>(cacheKey);
    if (cached) {
      const now = Date.now();
      const ageSec = Math.max(0, Math.round((now - cached.storedAt) / 1000));
      if (cached.negative && cached.value.notFound) {
        throw new RaError('NOT_FOUND', 'Profile not found on RetroAchievements.', 404);
      }
      if (now < cached.freshUntil && cached.value.payload !== undefined) {
        return { data: cached.value.payload, dataAgeSec: ageSec, isStale: false, isRateLimitedFallback: false };
      }
      // Stale-while-revalidate: try refreshing, fall back to stale on error/429
      if (cached.value.payload !== undefined) {
        try {
          const fresh = await fetchWithSingleflight(cacheKey, endpoint, params, schema, options);
          return { data: fresh, dataAgeSec: 0, isStale: false, isRateLimitedFallback: false };
        } catch (err) {
          const isRl = err instanceof RaError && (err.code === 'RATE_LIMITED' || err.code === 'BUDGET_EXCEEDED');
          return {
            data: cached.value.payload,
            dataAgeSec: ageSec,
            isStale: true,
            isRateLimitedFallback: isRl,
          };
        }
      }
    }
  }

  const data = await fetchWithSingleflight(cacheKey, endpoint, params, schema, options);
  return { data, dataAgeSec: 0, isStale: false, isRateLimitedFallback: false };
}

async function fetchWithSingleflight<T>(
  cacheKey: string,
  endpoint: string,
  params: Record<string, string | number>,
  schema: z.ZodType<T>,
  options: { bypassCache?: boolean; ttlSec?: number; negativeNotFound?: boolean },
): Promise<T> {
  if (!options.bypassCache) {
    const existing = inflightPromises.get(cacheKey);
    if (existing) {
      return existing as Promise<T>;
    }
  }

  const store = getSharedStore();
  const promise = (async () => {
    let lockAcquired = false;
    if (!options.bypassCache) {
      lockAcquired = await store.acquireLock(cacheKey, 8000);
      if (!lockAcquired) {
        store.recordMetric('singleflightWaits');
        // Wait briefly for the leader to populate the cache
        await new Promise((r) => setTimeout(r, 350));
        const afterWait = await store.get<{ notFound?: true; payload?: T }>(cacheKey);
        if (afterWait?.value?.payload !== undefined) {
          return afterWait.value.payload;
        }
      }
    }

    try {
      const apiKey = process.env.RA_API_KEY?.trim();
      if (!apiKey) {
        throw new RaError('UPSTREAM_DOWN', 'RA_API_KEY is not configured on the server.', 503);
      }

      // Global budget (default: 180 RA calls / min across public deployment)
      const budgetCount = await store.increment('global:ra_budget', 60);
      const budgetMax = Number(process.env.RA_GLOBAL_BUDGET_PER_MIN ?? 180);
      if (budgetCount > budgetMax) {
        store.recordMetric('ra429');
        throw new RaError('BUDGET_EXCEEDED', 'Temporary traffic spike. Showing cached data when available.', 429);
      }

      const url = new URL(`${APP_CONFIG.raApiBaseUrl}/${endpoint}`);
      url.searchParams.set('y', apiKey);
      for (const [k, v] of Object.entries(params)) {
        url.searchParams.set(k, String(v));
      }

      let attempt = 0;
      let lastStatus = 502;
      while (attempt < 2) {
        await acquireSlot();
        try {
          store.recordMetric('raRequests');
          const res = await fetch(url.toString(), {
            cache: 'no-store',
            signal: AbortSignal.timeout(10_000),
            headers: {
              'User-Agent': `${APP_CONFIG.name}/0.1 (+${APP_CONFIG.defaultSiteUrl})`,
            },
          });
          lastStatus = res.status;
          if (res.status === 404 || res.status === 422) {
            if (options.negativeNotFound) {
              await store.set(cacheKey, { notFound: true }, APP_CONFIG.cacheNegativeTtlSec, APP_CONFIG.cacheNegativeTtlSec, true);
            }
            throw new RaError('NOT_FOUND', 'Profile or game not found on RetroAchievements.', 404);
          }
          if (res.status === 429) {
            store.recordMetric('ra429');
            const retryAfter = Number(res.headers.get('retry-after') ?? 2);
            if (attempt === 0 && retryAfter <= 5) {
              await new Promise((r) => setTimeout(r, Math.max(500, retryAfter * 1000)));
              attempt += 1;
              continue;
            }
            throw new RaError('RATE_LIMITED', 'RetroAchievements rate limit reached. Try again shortly.', 429);
          }
          if (!res.ok) {
            store.recordMetric('raErrors');
            throw new RaError('UPSTREAM_DOWN', `RetroAchievements returned HTTP ${res.status}.`, 502);
          }
          const rawJson = (await res.json()) as unknown;
          // RA returns [] or {} for some missing profiles
          if (
            options.negativeNotFound &&
            (rawJson === null || (Array.isArray(rawJson) && rawJson.length === 0) || (typeof rawJson === 'object' && Object.keys(rawJson).length === 0))
          ) {
            await store.set(cacheKey, { notFound: true }, APP_CONFIG.cacheNegativeTtlSec, APP_CONFIG.cacheNegativeTtlSec, true);
            throw new RaError('NOT_FOUND', 'Profile not found on RetroAchievements.', 404);
          }
          const parsed = schema.safeParse(rawJson);
          if (!parsed.success) {
            store.recordMetric('schemaErrors');
            logRedacted('error', 'ra_schema_mismatch', { endpoint, issues: parsed.error.issues.length });
            throw new RaError('UPSTREAM_DOWN', 'Unexpected response format from RetroAchievements.', 502);
          }
          if (!options.bypassCache) {
            const ttl = options.ttlSec ?? APP_CONFIG.cachePlayerTtlSec;
            await store.set(cacheKey, { payload: parsed.data }, ttl, ttl * 8, false);
          }
          return parsed.data;
        } finally {
          releaseSlot();
        }
      }

      throw new RaError('UPSTREAM_DOWN', `RetroAchievements unavailable (${lastStatus}).`, 502);
    } catch (err) {
      if (err instanceof RaError) throw err;
      store.recordMetric('raErrors');
      logRedacted('warn', 'ra_fetch_failed', { endpoint, error: err instanceof Error ? err.message : 'unknown' });
      throw new RaError('UPSTREAM_DOWN', 'Could not reach RetroAchievements right now.', 502);
    } finally {
      inflightPromises.delete(cacheKey);
      if (lockAcquired) {
        await store.releaseLock(cacheKey);
      }
    }
  })();

  if (!options.bypassCache) {
    inflightPromises.set(cacheKey, promise);
  }
  return promise;
}

export async function checkVisitorRateLimit(ipHash: string, bucket = 'api', maxPerMin = 60): Promise<boolean> {
  const count = await getSharedStore().increment(`visitor:${bucket}:${ipHash}`, 60);
  return count <= maxPerMin;
}

export function shouldUseDemo(handle?: string): boolean {
  if (handle && isDemoHandle(handle)) return true;
  return isDemoModeForced() || !hasLiveRaKey();
}

async function getNonGameConsoleIds(): Promise<Set<number>> {
  try {
    const res = await fetchRaJson('API_GetConsoleIDs.php', { a: 0, g: 0 }, ConsoleListSchema, {
      ttlSec: 7 * 86400,
    });
    const out = new Set<number>(NON_GAME_CONSOLE_IDS);
    for (const c of res.data) {
      if (c.IsGameSystem === false) out.add(c.ID);
    }
    return out;
  } catch {
    return new Set<number>(NON_GAME_CONSOLE_IDS);
  }
}

export async function invalidateProfileCache(ulid: string, username?: string): Promise<void> {
  const store = getSharedStore();
  await store.del(`ra:API_GetUserProfile.php:u=${ulid.trim().toLowerCase()}`);
  if (username?.trim()) {
    await store.del(`ra:API_GetUserProfile.php:u=${username.trim().toLowerCase()}`);
  }
}

export async function fetchProfileFreshForAuth(handle: string): Promise<{
  username: string;
  ulid: string;
  motto: string;
}> {
  if (!isValidHandle(handle)) {
    throw new RaError('INVALID_INPUT', 'Invalid RetroAchievements username.', 400);
  }
  if (isDemoModeForced()) {
    throw new RaError('INVALID_INPUT', 'Sign-in is disabled in demo mode.', 400);
  }
  const res = await fetchRaJson(
    'API_GetUserProfile.php',
    { u: handle },
    UserProfileSchema,
    { bypassCache: true, negativeNotFound: false },
  );
  return {
    username: res.data.User,
    ulid: res.data.ULID.toUpperCase(),
    motto: res.data.Motto ?? '',
  };
}

export async function getProfileShelf(handle: string): Promise<ProfileShelfPayload> {
  if (!isValidHandle(handle)) {
    throw new RaError('INVALID_INPUT', 'Enter a valid RetroAchievements username (letters, numbers, _ . -).', 400);
  }

  if (shouldUseDemo(handle)) {
    const demo = buildDemoProfileShelf(handle);
    return demo;
  }

  const db = getDatabase();
  const profileRes = await fetchRaJson(
    'API_GetUserProfile.php',
    { u: handle },
    UserProfileSchema,
    { ttlSec: APP_CONFIG.cachePlayerTtlSec, negativeNotFound: true },
  );
  const ulid = profileRes.data.ULID.toUpperCase();

  // Check ULID opt-out / removal blocklist before returning any profile data
  if (await db.isOptedOut(ulid)) {
    throw new RaError('OPTED_OUT', 'This profile has been removed at the owner’s request.', 404);
  }

  const nonGameIds = await getNonGameConsoleIds();

  // Initial load: ONLY profile + awards + paginated completion progress (c=500).
  const [awardsRes, firstProgRes] = await Promise.all([
    fetchRaJson('API_GetUserAwards.php', { u: ulid }, UserAwardsSchema, {
      ttlSec: APP_CONFIG.cachePlayerTtlSec,
    }),
    fetchRaJson('API_GetUserCompletionProgress.php', { u: ulid, c: 500, o: 0 }, UserCompletionProgressSchema, {
      ttlSec: APP_CONFIG.cachePlayerTtlSec,
    }),
  ]);

  const allProgress: RawCompletionEntry[] = firstProgRes.data.Results.map((r) => ({
    GameID: r.GameID,
    Title: r.Title,
    ImageIcon: r.ImageIcon ?? null,
    ConsoleID: r.ConsoleID,
    ConsoleName: r.ConsoleName,
    MaxPossible: r.MaxPossible,
    NumAwarded: r.NumAwarded,
    NumAwardedHardcore: r.NumAwardedHardcore,
    MostRecentAwardedDate: r.MostRecentAwardedDate ?? null,
    HighestAwardKind: r.HighestAwardKind,
    HighestAwardDate: r.HighestAwardDate ?? null,
  }));

  const total = firstProgRes.data.Total;
  const maxPages = 6; // up to 3,000 games safely
  if (total > 500) {
    const pageOffsets: number[] = [];
    for (let page = 1; page * 500 < total && page < maxPages; page++) {
      pageOffsets.push(page * 500);
    }
    // Fetch remaining pages concurrently through the MAX_IN_FLIGHT=3 semaphore
    const restPages = await Promise.all(
      pageOffsets.map((offset) =>
        fetchRaJson(
          'API_GetUserCompletionProgress.php',
          { u: ulid, c: 500, o: offset },
          UserCompletionProgressSchema,
          { ttlSec: APP_CONFIG.cachePlayerTtlSec },
        ),
      ),
    );
    for (const nextPage of restPages) {
      for (const r of nextPage.data.Results) {
        allProgress.push({
          GameID: r.GameID,
          Title: r.Title,
          ImageIcon: r.ImageIcon ?? null,
          ConsoleID: r.ConsoleID,
          ConsoleName: r.ConsoleName,
          MaxPossible: r.MaxPossible,
          NumAwarded: r.NumAwarded,
          NumAwardedHardcore: r.NumAwardedHardcore,
          MostRecentAwardedDate: r.MostRecentAwardedDate ?? null,
          HighestAwardKind: r.HighestAwardKind,
          HighestAwardDate: r.HighestAwardDate ?? null,
        });
      }
    }
  }

  const visibleAwards = awardsRes.data.VisibleUserAwards.map((a) => ({
    AwardedAt: a.AwardedAt,
    AwardType: a.AwardType,
    AwardData: a.AwardData ?? 0,
    AwardDataExtra: a.AwardDataExtra ?? 0,
    DisplayOrder: a.DisplayOrder ?? 0,
    Title: a.Title ?? '',
    ConsoleID: a.ConsoleID ?? 0,
    ConsoleName: a.ConsoleName ?? '',
    ImageIcon: a.ImageIcon ?? null,
  }));

  const { trophies, allGames, unfinished, counts, beatenHardcoreCount } = buildShelfFromAwardsAndProgress({
    visibleAwards,
    completionProgress: allProgress,
    nonGameConsoleIds: nonGameIds,
    hasHiddenAwards: awardsRes.data.HiddenAwardsCount > 0,
  });

  // Compute completion % excluding hidden awarded games (never leak hidden stats)
  const visibleAwardGameIds = new Set(trophies.map((t) => t.gameId));
  const safeProgressForTotals = allProgress.filter(
    (entry) => visibleAwardGameIds.has(entry.GameID) || entry.HighestAwardKind === null,
  );
  const totals = computeCompletionTotals(safeProgressForTotals);

  const consoleMap = new Map<number, { id: number; name: string; count: number }>();
  for (const t of allGames) {
    const existing = consoleMap.get(t.consoleId);
    if (existing) existing.count += 1;
    else consoleMap.set(t.consoleId, { id: t.consoleId, name: t.consoleName, count: 1 });
  }

  // Pull owner's saved showcase if they signed in on retrocabi.net
  const account = await db.getAccount(ulid);

  const maxAge = Math.max(profileRes.dataAgeSec, awardsRes.dataAgeSec, firstProgRes.dataAgeSec);
  const isStale = profileRes.isStale || awardsRes.isStale || firstProgRes.isStale;
  const isRl =
    profileRes.isRateLimitedFallback ||
    awardsRes.isRateLimitedFallback ||
    firstProgRes.isRateLimitedFallback;

  return {
    profile: {
      username: profileRes.data.User,
      ulid,
      avatarUrl: toRaMediaUrl(profileRes.data.UserPic),
      motto: profileRes.data.Motto ?? '',
      memberSince: parseRaDate(profileRes.data.MemberSince),
      richPresenceMsg: profileRes.data.RichPresenceMsg ?? null,
      hardcorePoints: profileRes.data.TotalPoints,
      casualPoints: profileRes.data.TotalSoftcorePoints,
      retroPoints: profileRes.data.TotalTruePoints,
      rank: null, // fetched non-blocking via /api/profile/[handle]/summary
      totalRanked: null,
      contribCount: profileRes.data.ContribCount,
      contribYield: profileRes.data.ContribYield,
      trophyCounts: counts,
      shelfLevel: computeShelfLevel(profileRes.data.TotalPoints, counts, beatenHardcoreCount),
      completionPctHardcore: totals.completionPctHardcore,
      completionPctAll: totals.completionPctAll,
      startedGamesCount: totals.startedGamesCount,
      earnedAchievementsHardcore: totals.earnedHardcore,
      earnedAchievementsAll: totals.earnedAll,
      maxPossibleAchievements: totals.maxPossible,
      isDemo: false,
      dataAgeSec: maxAge,
      isStale,
      isRateLimitedFallback: isRl,
    },
    trophies,
    allGames,
    unfinished,
    milestones: computeMilestones(trophies),
    consoles: [...consoleMap.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name)),
    ownerShowcase: account?.preferences.showcase ?? null,
    fetchedAt: new Date().toISOString(),
  };
}

export async function getPlayerRankSummary(handle: string): Promise<{ rank: number | null; totalRanked: number | null }> {
  if (!isValidHandle(handle)) return { rank: null, totalRanked: null };
  if (shouldUseDemo(handle)) {
    const demo = buildDemoProfileShelf(handle);
    return { rank: demo.profile.rank, totalRanked: demo.profile.totalRanked };
  }
  const db = getDatabase();
  const profileRes = await fetchRaJson('API_GetUserProfile.php', { u: handle }, UserProfileSchema, {
    ttlSec: APP_CONFIG.cachePlayerTtlSec,
  });
  const ulid = profileRes.data.ULID.toUpperCase();
  if (await db.isOptedOut(ulid)) return { rank: null, totalRanked: null };

  const sumRes = await fetchRaJson(
    'API_GetUserSummary.php',
    { u: ulid, g: 0, a: 0 },
    UserSummarySchema,
    { ttlSec: APP_CONFIG.cachePlayerTtlSec },
  );
  return { rank: sumRes.data.Rank ?? null, totalRanked: sumRes.data.TotalRanked ?? null };
}

export async function getBoxArtOnly(gameId: number, handle?: string): Promise<{
  gameId: number;
  boxArtUrl: string | null;
  accentColor: string | null;
  highestEarnedTier?: AchievementTier | null;
}> {
  if (shouldUseDemo(handle)) {
    const demo = buildDemoGameDetail(gameId);
    let best: AchievementTier | null = null;
    if (!demo.trophyKind) {
      for (const a of demo.achievements) {
        if (!a.earned) continue;
        if (a.tier === 'gold') { best = 'gold'; break; }
        if (a.tier === 'silver') best = 'silver';
        else if (!best) best = 'bronze';
      }
    }
    return { gameId, boxArtUrl: demo.boxArtUrl, accentColor: demo.accentColor, highestEarnedTier: best };
  }
  const gameRes = await fetchRaJson('API_GetGame.php', { i: gameId }, GameBasicSchema, {
    ttlSec: 7 * 86400,
  });
  const boxArtPath = gameRes.data.ImageBoxArt ?? null;
  const accentCacheKey = `accent:${gameId}`;
  const store = getSharedStore();
  let accentColor = (await store.get<string>(accentCacheKey))?.value ?? null;
  if (!accentColor && boxArtPath) {
    accentColor = await extractAccentColor(boxArtPath);
    if (accentColor) await store.set(accentCacheKey, accentColor, 7 * 86400);
  }
  let highestEarnedTier: AchievementTier | null | undefined;
  if (handle && isValidHandle(handle)) {
    const tierKey = `tier:${handle.trim().toLowerCase()}:${gameId}`;
    const cachedTier = await store.get<{ tier: AchievementTier | null }>(tierKey);
    if (cachedTier) {
      highestEarnedTier = cachedTier.value.tier;
    } else {
      try {
        const infoRes = await fetchRaJson(
          'API_GetGameInfoAndUserProgress.php',
          { g: gameId, u: handle, a: 1 },
          GameInfoAndUserProgressSchema,
          { ttlSec: 3600 },
        );
        let best: AchievementTier | null = null;
        const achs = Object.values(infoRes.data.Achievements ?? {}) as Array<{
          Points?: number;
          DateEarned?: string | null;
          DateEarnedHardcore?: string | null;
        }>;
        for (const a of achs) {
          if (!a || (!a.DateEarned && !a.DateEarnedHardcore)) continue;
          const tier = getAchievementTier(a.Points ?? 0);
          if (tier === 'gold') { best = 'gold'; break; }
          if (tier === 'silver') best = 'silver';
          else if (!best) best = 'bronze';
        }
        highestEarnedTier = best;
        await store.set(tierKey, { tier: best }, 3600);
      } catch {
        highestEarnedTier = undefined;
      }
    }
  }
  return {
    gameId,
    boxArtUrl: toRaMediaUrl(boxArtPath),
    accentColor: accentColor ?? '#9FB6DA',
    ...(highestEarnedTier !== undefined ? { highestEarnedTier } : {}),
  };
}

export async function getLazyGameEnrichment(gameId: number): Promise<{
  gameId: number;
  boxArtUrl: string | null;
  titleImageUrl: string | null;
  ingameImageUrl: string | null;
  accentColor: string | null;
  rarity: MasteryRarity | null;
  medianTimeToMasterSec: number | null;
  medianTimeToBeatSec: number | null;
}> {
  if (shouldUseDemo()) {
    const demo = buildDemoGameDetail(gameId);
    return {
      gameId,
      boxArtUrl: demo.boxArtUrl,
      titleImageUrl: demo.titleImageUrl,
      ingameImageUrl: demo.ingameImageUrl,
      accentColor: demo.accentColor,
      rarity: demo.rarity,
      medianTimeToMasterSec: demo.progression?.medianTimeToMasterSec ?? null,
      medianTimeToBeatSec: demo.progression?.medianTimeToBeatSec ?? null,
    };
  }

  const [gameRes, progRes, distHcRes, distCasualRes] = await Promise.all([
    fetchRaJson('API_GetGame.php', { i: gameId }, GameBasicSchema, { ttlSec: APP_CONFIG.cacheGameTtlSec }),
    fetchRaJson('API_GetGameProgression.php', { i: gameId }, GameProgressionSchema, { ttlSec: APP_CONFIG.cacheGameTtlSec }).catch(() => null),
    fetchRaJson('API_GetAchievementDistribution.php', { i: gameId, h: 1, f: 3 }, AchievementDistributionSchema, { ttlSec: APP_CONFIG.cacheGameTtlSec }).catch(() => null),
    fetchRaJson('API_GetAchievementDistribution.php', { i: gameId, h: 0, f: 3 }, AchievementDistributionSchema, { ttlSec: APP_CONFIG.cacheGameTtlSec }).catch(() => null),
  ]);

  const boxArtPath = gameRes.data.ImageBoxArt ?? null;
  const accentCacheKey = `accent:${gameId}`;
  const store = getSharedStore();
  let accentColor = (await store.get<string>(accentCacheKey))?.value ?? null;
  if (!accentColor && boxArtPath) {
    accentColor = await extractAccentColor(boxArtPath);
    if (accentColor) await store.set(accentCacheKey, accentColor, 7 * 86400);
  }

  const maxBucket = (dist: Record<string, number> | undefined) => {
    if (!dist) return null;
    const keys = Object.keys(dist).map(Number).filter(Number.isFinite);
    if (keys.length === 0) return null;
    const top = String(Math.max(...keys));
    return dist[top] ?? null;
  };

  const rarity = computeMasteryRarity({
    hardcoreMasters: maxBucket(distHcRes?.data),
    casualCompletions: maxBucket(distCasualRes?.data),
    distinctPlayers: progRes?.data.NumDistinctPlayers ?? null,
  });

  return {
    gameId,
    boxArtUrl: toRaMediaUrl(boxArtPath),
    titleImageUrl: toRaMediaUrl(gameRes.data.ImageTitle),
    ingameImageUrl: toRaMediaUrl(gameRes.data.ImageIngame),
    accentColor: accentColor ?? '#9FB6DA',
    rarity,
    medianTimeToMasterSec: progRes?.data.MedianTimeToMaster ?? null,
    medianTimeToBeatSec: progRes?.data.MedianTimeToBeatHardcore ?? progRes?.data.MedianTimeToBeat ?? null,
  };
}

export async function getGameDetail(handle: string, gameId: number): Promise<GameDetailPayload> {
  if (!isValidHandle(handle)) {
    throw new RaError('INVALID_INPUT', 'Invalid username.', 400);
  }
  if (shouldUseDemo(handle)) {
    return buildDemoGameDetail(gameId);
  }

  const db = getDatabase();
  const profileRes = await fetchRaJson('API_GetUserProfile.php', { u: handle }, UserProfileSchema, {
    ttlSec: APP_CONFIG.cachePlayerTtlSec,
    negativeNotFound: true,
  });
  const ulid = profileRes.data.ULID.toUpperCase();
  if (await db.isOptedOut(ulid)) {
    throw new RaError('OPTED_OUT', 'This profile has been removed at the owner’s request.', 404);
  }

  const [infoRes, progRes, distHcRes, distCasualRes] = await Promise.all([
    fetchRaJson('API_GetGameInfoAndUserProgress.php', { g: gameId, u: ulid, a: 1 }, GameInfoAndUserProgressSchema, {
      ttlSec: APP_CONFIG.cachePlayerTtlSec,
    }),
    fetchRaJson('API_GetGameProgression.php', { i: gameId }, GameProgressionSchema, {
      ttlSec: APP_CONFIG.cacheGameTtlSec,
    }).catch(() => null),
    fetchRaJson('API_GetAchievementDistribution.php', { i: gameId, h: 1, f: 3 }, AchievementDistributionSchema, {
      ttlSec: APP_CONFIG.cacheGameTtlSec,
    }).catch(() => null),
    fetchRaJson('API_GetAchievementDistribution.php', { i: gameId, h: 0, f: 3 }, AchievementDistributionSchema, {
      ttlSec: APP_CONFIG.cacheGameTtlSec,
    }).catch(() => null),
  ]);

  const info = infoRes.data;
  const parsed = parseGameTitle(info.Title);
  const achMap = Array.isArray(info.Achievements) ? {} : info.Achievements;
  const achievements = Object.values(achMap)
    .map((a) => normalizeAchievement(a, info.NumDistinctPlayers))
    .sort((a, b) => a.displayOrder - b.displayOrder || a.id - b.id);

  const topKey = String(info.NumAchievements);
  const hardcoreMasters =
    distHcRes?.data && topKey in distHcRes.data ? distHcRes.data[topKey] ?? 0 : null;
  const casualCompletions =
    distCasualRes?.data && topKey in distCasualRes.data ? distCasualRes.data[topKey] ?? 0 : null;

  const trophyKind = info.HighestAwardKind ? awardKindToTrophyKind(info.HighestAwardKind) : null;
  const setUpdated =
    info.NumAchievements > 0 &&
    ((info.HighestAwardKind === 'mastered' && info.NumAwardedToUserHardcore < info.NumAchievements) ||
      (info.HighestAwardKind === 'completed' && info.NumAwardedToUser < info.NumAchievements));

  const accentColor = await extractAccentColor(info.ImageBoxArt).catch(() => '#9FB6DA');

  return {
    gameId: info.ID,
    title: parsed.displayTitle,
    originalTitle: parsed.originalTitle,
    chips: parsed.chips,
    consoleId: info.ConsoleID,
    consoleName: info.ConsoleName,
    parentGameId: info.ParentGameID,
    publisher: info.Publisher ?? null,
    developer: info.Developer ?? null,
    genre: info.Genre ?? null,
    released: info.Released ?? null,
    forumTopicId: info.ForumTopicID,
    raGameUrl: toRaGameUrl(info.ID),
    raForumUrl: info.ForumTopicID ? toRaForumTopicUrl(info.ForumTopicID) : null,
    imageIcon: toRaMediaUrl(info.ImageIcon),
    boxArtUrl: toRaMediaUrl(info.ImageBoxArt),
    titleImageUrl: toRaMediaUrl(info.ImageTitle),
    ingameImageUrl: toRaMediaUrl(info.ImageIngame),
    accentColor: accentColor ?? '#9FB6DA',
    numDistinctPlayers: info.NumDistinctPlayers,
    numAchievements: info.NumAchievements,
    numAwardedToUser: info.NumAwardedToUser,
    numAwardedToUserHardcore: info.NumAwardedToUserHardcore,
    userTotalPlaytimeSec: info.UserTotalPlaytime,
    highestAwardKind: info.HighestAwardKind,
    trophyKind,
    trophyLabel: info.HighestAwardKind ? awardLabelForApiKind(info.HighestAwardKind) : null,
    highestAwardDate: parseRaDate(info.HighestAwardDate),
    setUpdated,
    rarity: computeMasteryRarity({
      hardcoreMasters,
      casualCompletions,
      distinctPlayers: info.NumDistinctPlayers,
    }),
    progression: progRes
      ? {
          medianTimeToBeatSec: progRes.data.MedianTimeToBeat,
          medianTimeToBeatHardcoreSec: progRes.data.MedianTimeToBeatHardcore,
          medianTimeToCompleteSec: progRes.data.MedianTimeToComplete,
          medianTimeToMasterSec: progRes.data.MedianTimeToMaster,
          sampleBeat: progRes.data.TimesUsedInBeatMedian,
          sampleBeatHardcore: progRes.data.TimesUsedInHardcoreBeatMedian,
          sampleComplete: progRes.data.TimesUsedInCompletionMedian,
          sampleMaster: progRes.data.TimesUsedInMasteryMedian,
        }
      : null,
    achievements,
    isDemo: false,
    fetchedAt: new Date().toISOString(),
  };
}

export async function getStatsForProfile(handle: string, daysBack = 365): Promise<StatsPayload> {
  if (!isValidHandle(handle)) {
    throw new RaError('INVALID_INPUT', 'Invalid username.', 400);
  }
  if (shouldUseDemo(handle)) {
    return buildDemoStats(handle);
  }

  const shelf = await getProfileShelf(handle);
  const clampedDays = Math.min(365, Math.max(7, Math.trunc(daysBack)));
  const endSec = Math.floor(Date.now() / 1000);
  const startSec = endSec - clampedDays * 86400;

  const earnedRes = await fetchRaJson(
    'API_GetAchievementsEarnedBetween.php',
    { u: shelf.profile.ulid, f: startSec, t: endSec },
    EarnedBetweenSchema,
    { ttlSec: 900 },
  );

  const consoleAgg = new Map<string, { consoleName: string; count: number; sapphire: number; platinum: number; beatenHardcore: number; beatenCasual: number }>();
  const yearAgg = new Map<number, { year: number; count: number; sapphire: number; platinum: number; beatenHardcore: number; beatenCasual: number }>();
  for (const t of shelf.trophies) {
    if (!t.trophyKind) continue;
    const c = consoleAgg.get(t.consoleName) ?? { consoleName: t.consoleName, count: 0, sapphire: 0, platinum: 0, beatenHardcore: 0, beatenCasual: 0 };
    c.count += 1;
    if (t.trophyKind === 'sapphire') c.sapphire += 1;
    else if (t.trophyKind === 'platinum') c.platinum += 1;
    else if (t.trophyKind === 'beaten-hardcore') c.beatenHardcore += 1;
    else if (t.trophyKind === 'beaten-casual') c.beatenCasual += 1;
    consoleAgg.set(t.consoleName, c);

    const yr = t.awardedAt ? new Date(t.awardedAt).getUTCFullYear() : new Date().getUTCFullYear();
    const y = yearAgg.get(yr) ?? { year: yr, count: 0, sapphire: 0, platinum: 0, beatenHardcore: 0, beatenCasual: 0 };
    y.count += 1;
    if (t.trophyKind === 'sapphire') y.sapphire += 1;
    else if (t.trophyKind === 'platinum') y.platinum += 1;
    else if (t.trophyKind === 'beaten-hardcore') y.beatenHardcore += 1;
    else if (t.trophyKind === 'beaten-casual') y.beatenCasual += 1;
    yearAgg.set(yr, y);
  }

  const trophyLog: UnlockLogEntry[] = earnedRes.data
    .map((item) => {
      const unlockedAt = parseRaDate(item.Date) ?? new Date().toISOString();
      return {
        achievementId: item.AchievementID,
        title: item.Title,
        description: item.Description,
        gameId: item.GameID,
        gameTitle: parseGameTitle(item.GameTitle).displayTitle,
        consoleName: item.ConsoleName,
        points: item.Points,
        retroPoints: item.TrueRatio,
        retroRatio: getRetroRatio(item.Points, item.TrueRatio),
        tier: getAchievementTier(item.Points),
        type: normalizeAchievementType(item.Type),
        mode: translateMode(item.HardcoreMode),
        unlockedAt,
        badgeUrl: item.BadgeName ? `${APP_CONFIG.raMediaBaseUrl}/Badge/${item.BadgeName}.png` : null,
        raUrl: `${APP_CONFIG.raBaseUrl}/achievement/${item.AchievementID}`,
      };
    })
    .sort((a, b) => b.unlockedAt.localeCompare(a.unlockedAt));

  const activityMap = new Map<string, number>();
  for (const u of trophyLog) {
    const d = u.unlockedAt.slice(0, 10);
    activityMap.set(d, (activityMap.get(d) ?? 0) + 1);
  }
  const activityDays = [...activityMap.entries()]
    .map(([date, count]) => ({ date, count }))
    .sort((a, b) => a.date.localeCompare(b.date));
  const streaks = computeStreaks(activityDays.map((d) => d.date));
  const hardcoreCount = trophyLog.filter((u) => u.mode === 'hardcore').length;

  return {
    ulid: shelf.profile.ulid,
    periodStart: new Date(startSec * 1000).toISOString(),
    periodEnd: new Date(endSec * 1000).toISOString(),
    totalUnlocksInPeriod: trophyLog.length,
    hardcoreSharePct: trophyLog.length ? Math.round((hardcoreCount / trophyLog.length) * 100) : 0,
    longestStreakDays: streaks.longestStreakDays,
    currentStreakDays: streaks.currentStreakDays,
    byConsole: [...consoleAgg.values()].sort((a, b) => b.count - a.count),
    byYear: [...yearAgg.values()].sort((a, b) => a.year - b.year),
    activityDays,
    hardestUnlocks: [...trophyLog].sort((a, b) => b.retroPoints - a.retroPoints).slice(0, 10),
    trophyLog: trophyLog.slice(0, 250),
    isDemo: false,
  };
}
