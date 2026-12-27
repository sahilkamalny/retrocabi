import { describe, expect, it } from 'vitest';
import {
  buildComparePayload,
  buildShelfFromAwardsAndProgress,
  computeCompletionTotals,
  computeMasteryRarity,
  computeMilestones,
  computeProgressDelta,
  computeShelfLevel,
  computeStreaks,
  formatDurationCompact,
  formatModeLabel,
  getAchievementTier,
  getRarityLabel,
  getRetroRatio,
  normalizeAchievement,
  parseGameTitle,
  parseRaDate,
  pickShelfDisplayKinds,
  sortByDisplayOrder,
  translateMode,
} from './rules';
import { buildDemoProfileShelf } from '@/lib/demo/demo-data';
import {
  isValidHandle,
  isValidRaImagePath,
  redactSecret,
  safeRelativeRedirect,
} from '@/lib/config';

describe('mode translation & labels', () => {
  it('translates softcore to casual in one place', () => {
    expect(translateMode('beaten-softcore')).toBe('casual');
    expect(translateMode('completed')).toBe('casual');
    expect(translateMode(0)).toBe('casual');
    expect(translateMode('beaten-hardcore')).toBe('hardcore');
    expect(translateMode('mastered')).toBe('hardcore');
    expect(translateMode(1)).toBe('hardcore');
    expect(formatModeLabel('casual')).toBe('Casual');
    expect(formatModeLabel('hardcore')).toBe('Hardcore');
  });

  it('picks earned 3D mastery categories ordered strictly ascending (platinum -> sapphire)', () => {
    expect(pickShelfDisplayKinds({ sapphire: 10, platinum: 2 })).toEqual(['platinum', 'sapphire']);
    expect(pickShelfDisplayKinds({ sapphire: 3, platinum: 0 })).toEqual(['sapphire']);
    expect(pickShelfDisplayKinds({ sapphire: 0, platinum: 4 })).toEqual(['platinum']);
    expect(pickShelfDisplayKinds({ sapphire: 0, platinum: 0 })).toEqual([]);
  });
});

describe('tiers, RetroRatio, and rarity', () => {
  it('maps achievement points to bronze/silver/gold tiers', () => {
    expect(getAchievementTier(0)).toBe('bronze');
    expect(getAchievementTier(5)).toBe('bronze');
    expect(getAchievementTier(6)).toBe('silver');
    expect(getAchievementTier(24)).toBe('silver');
    expect(getAchievementTier(25)).toBe('gold');
    expect(getAchievementTier(100)).toBe('gold');
  });

  it('guards RetroRatio on 0-point achievements', () => {
    expect(getRetroRatio(0, 0)).toBeNull();
    expect(getRetroRatio(0, 10)).toBeNull();
    expect(getRetroRatio(10, 25)).toBe(2.5);
    expect(getRetroRatio(5, 17)).toBe(3.4);
  });

  it('buckets rarity accurately', () => {
    expect(getRarityLabel(0.27)).toBe('Ultra Rare');
    expect(getRarityLabel(4.99)).toBe('Ultra Rare');
    expect(getRarityLabel(5)).toBe('Very Rare');
    expect(getRarityLabel(14.99)).toBe('Very Rare');
    expect(getRarityLabel(15)).toBe('Rare');
    expect(getRarityLabel(49.99)).toBe('Rare');
    expect(getRarityLabel(50)).toBe('Common');
    expect(getRarityLabel(99)).toBe('Common');
  });

  it('computes honest mastery rarity using distinct player denominator', () => {
    const r = computeMasteryRarity({
      hardcoreMasters: 69,
      casualCompletions: 10,
      distinctPlayers: 25133,
    });
    expect(r.hardcoreMasteryPct).toBeCloseTo(0.27, 2);
    expect(r.casualCompletionPct).toBeCloseTo(0.04, 2);
    expect(r.hardcoreMasteryLabel).toBe('Ultra Rare');
  });
});

describe('date parsing & durations', () => {
  it('parses ISO 8601 and UTC SQL date strings', () => {
    expect(parseRaDate('2025-06-11T20:26:40+00:00')).toBe('2025-06-11T20:26:40.000Z');
    expect(parseRaDate('2024-05-10 05:47:58')).toBe('2024-05-10T05:47:58.000Z');
    expect(parseRaDate('0000-00-00 00:00:00')).toBeNull();
    expect(parseRaDate(null)).toBeNull();
    expect(parseRaDate('not-a-date')).toBeNull();
  });

  it('formats durations cleanly and omits null/zero', () => {
    expect(formatDurationCompact(null)).toBeNull();
    expect(formatDurationCompact(0)).toBeNull();
    expect(formatDurationCompact(900)).toBe('15m');
    expect(formatDurationCompact(46523)).toBe('12h 55m');
    expect(formatDurationCompact(529790)).toBe('147h');
  });
});

describe('title marker parsing', () => {
  it('extracts hacks, homebrew, prototypes, demos, unlicensed, test kits, and subsets', () => {
    const hack = parseGameTitle('~Hack~ Pokémon Unbound');
    expect(hack.displayTitle).toBe('Pokémon Unbound');
    expect(hack.chips.map((c) => c.label)).toEqual(['Hack']);

    const subset = parseGameTitle('Chrono Trigger [Subset - Low Level]');
    expect(subset.displayTitle).toBe('Chrono Trigger');
    expect(subset.subsetName).toBe('Low Level');
    expect(subset.subsetParentHint).toBe('Chrono Trigger');
    expect(subset.chips[0]?.kind).toBe('subset');

    const multi = parseGameTitle('~Homebrew~ ~Demo~ Star Voyager');
    expect(multi.displayTitle).toBe('Star Voyager');
    expect(multi.chips.map((c) => c.kind)).toEqual(['homebrew', 'demo']);

    const proto = parseGameTitle('~Prototype~ ~Unlicensed~ ~Test Kit~ Alpha');
    expect(proto.chips.map((c) => c.kind)).toEqual(['prototype', 'unlicensed', 'test-kit']);
  });
});

describe('shelf building, dedup, hidden & event filtering, set-updated', () => {
  it('deduplicates beaten + mastered for same game and excludes events/site awards', () => {
    const result = buildShelfFromAwardsAndProgress({
      visibleAwards: [
        {
          AwardedAt: '2025-01-01T10:00:00+00:00',
          AwardType: 'Game Beaten',
          AwardData: 10,
          AwardDataExtra: 1,
          DisplayOrder: 2,
          Title: 'Super Metroid',
          ConsoleID: 3,
          ConsoleName: 'SNES/Super Famicom',
          ImageIcon: '/Images/001.png',
        },
        {
          AwardedAt: '2025-01-05T10:00:00+00:00',
          AwardType: 'Mastery/Completion',
          AwardData: 10,
          AwardDataExtra: 1,
          DisplayOrder: 1,
          Title: 'Super Metroid',
          ConsoleID: 3,
          ConsoleName: 'SNES/Super Famicom',
          ImageIcon: '/Images/001.png',
        },
        {
          AwardedAt: '2025-02-01T10:00:00+00:00',
          AwardType: 'Mastery/Completion',
          AwardData: 99,
          AwardDataExtra: 1,
          DisplayOrder: 0,
          Title: 'Achievement of the Week',
          ConsoleID: 101,
          ConsoleName: 'Events',
          ImageIcon: '/Images/099.png',
        },
        {
          AwardedAt: '2025-02-02T10:00:00+00:00',
          AwardType: 'Site Award',
          AwardData: 55,
          AwardDataExtra: 0,
          DisplayOrder: 0,
          Title: 'Patron',
          ConsoleID: 0,
          ConsoleName: 'Site',
          ImageIcon: '/Images/055.png',
        },
      ],
      completionProgress: [
        {
          GameID: 10,
          Title: 'Super Metroid',
          ImageIcon: '/Images/001.png',
          ConsoleID: 3,
          ConsoleName: 'SNES/Super Famicom',
          MaxPossible: 60,
          NumAwarded: 55,
          NumAwardedHardcore: 55, // Set updated! Was mastered, now < 100%
          MostRecentAwardedDate: '2025-01-05T10:00:00+00:00',
          HighestAwardKind: 'mastered',
          HighestAwardDate: '2025-01-05T10:00:00+00:00',
        },
        {
          // Hidden award! Present in completionProgress with HighestAwardKind, absent from VisibleUserAwards
          GameID: 777,
          Title: 'Secret Hidden Game',
          ImageIcon: '/Images/777.png',
          ConsoleID: 5,
          ConsoleName: 'Game Boy Advance',
          MaxPossible: 20,
          NumAwarded: 20,
          NumAwardedHardcore: 20,
          MostRecentAwardedDate: '2025-03-01T10:00:00+00:00',
          HighestAwardKind: 'mastered',
          HighestAwardDate: '2025-03-01T10:00:00+00:00',
        },
        {
          GameID: 20,
          Title: 'Castlevania',
          ImageIcon: '/Images/020.png',
          ConsoleID: 7,
          ConsoleName: 'NES/Famicom',
          MaxPossible: 40,
          NumAwarded: 30,
          NumAwardedHardcore: 30,
          MostRecentAwardedDate: '2025-04-01T10:00:00+00:00',
          HighestAwardKind: null,
          HighestAwardDate: null,
        },
      ],
    });

    expect(result.trophies).toHaveLength(1);
    expect(result.trophies[0]?.trophyKind).toBe('sapphire');
    expect(result.trophies[0]?.setUpdated).toBe(true);
    expect(result.trophies[0]?.masteryIndex).toBe(1);
    expect(result.trophies[0]?.imageIcon).toBe('https://media.retroachievements.org/Images/001.png');
    expect(result.counts).toEqual({ sapphire: 1, platinum: 0, beatenHardcore: 0, beatenCasual: 0, total: 1 });
    // All played visible games include awarded game 10 + started game 20, never hidden 777
    expect(result.allGames.map((g) => g.gameId).sort((a, b) => a - b)).toEqual([10, 20]);
    // Hidden game 777 must NEVER appear in trophies OR unfinished
    expect(result.unfinished.map((u) => u.gameId)).toEqual([20]);
    expect(result.unfinished[0]?.imageIcon).toBe('https://media.retroachievements.org/Images/020.png');
  });

  it('upgrades an already-visible beaten game when public completion progress is strictly higher (RA badge-wall quirk)', () => {
    const result = buildShelfFromAwardsAndProgress({
      visibleAwards: [
        {
          AwardedAt: '2026-12-24T05:17:54+00:00',
          AwardType: 'Game Beaten',
          AwardData: 19226,
          AwardDataExtra: 1,
          DisplayOrder: 4772,
          Title: 'Alone in the Dark',
          ConsoleID: 21,
          ConsoleName: 'PlayStation 2',
          ImageIcon: '/Images/075298.png',
        },
      ],
      completionProgress: [
        {
          GameID: 19226,
          Title: 'Alone in the Dark',
          ImageIcon: '/Images/075298.png',
          ConsoleID: 21,
          ConsoleName: 'PlayStation 2',
          MaxPossible: 32,
          NumAwarded: 32,
          NumAwardedHardcore: 32,
          MostRecentAwardedDate: '2026-12-24T05:32:59+00:00',
          HighestAwardKind: 'mastered',
          HighestAwardDate: '2026-12-24T05:32:59+00:00',
        },
      ],
    });

    expect(result.trophies).toHaveLength(1);
    expect(result.trophies[0]?.trophyKind).toBe('sapphire');
    expect(result.trophies[0]?.apiAwardKind).toBe('mastered');
    expect(result.trophies[0]?.trophyLabel).toBe('Sapphire · Hardcore');
    expect(result.counts).toEqual({ sapphire: 1, platinum: 0, beatenHardcore: 0, beatenCasual: 0, total: 1 });
    expect(result.unfinished).toHaveLength(0);
  });

  it('sorts DisplayOrder deterministically with ties, zeros, and negatives', () => {
    const base = {
      originalTitle: 'X',
      chips: [],
      subsetName: null,
      subsetParentHint: null,
      consoleId: 1,
      consoleName: 'NES',
      imageIcon: null,
      trophyKind: 'beaten-hardcore' as const,
      apiAwardKind: 'beaten-hardcore' as const,
      mode: 'hardcore' as const,
      trophyLabel: 'Beaten · Hardcore',
      mostRecentAwardedDate: null,
      masteryIndex: null,
      numAwarded: 10,
      numAwardedHardcore: 10,
      maxPossible: 20,
      setUpdated: false,
      hasHardcoreProgress: true,
    };
    const items = [
      { ...base, gameId: 1, title: 'Zelda', displayOrder: 0, awardedAt: '2024-01-01T00:00:00.000Z' },
      { ...base, gameId: 2, title: 'Alpha', displayOrder: 0, awardedAt: '2024-01-01T00:00:00.000Z' },
      { ...base, gameId: 3, title: 'Metroid', displayOrder: 0, awardedAt: '2025-01-01T00:00:00.000Z' },
      { ...base, gameId: 4, title: 'Pinned', displayOrder: -1, awardedAt: '2020-01-01T00:00:00.000Z' },
    ];
    expect(items.sort(sortByDisplayOrder).map((i) => i.title)).toEqual(['Pinned', 'Metroid', 'Alpha', 'Zelda']);
  });
});

describe('level, milestones, streaks, achievements & completion totals', () => {
  it('computes shelf level and milestones cleanly', () => {
    const lvl = computeShelfLevel(12000, { sapphire: 10, platinum: 2, beatenHardcore: 5, beatenCasual: 1, total: 18 }, 5);
    expect(lvl.level).toBeGreaterThan(10);
    expect(lvl.formulaLabel).toContain('hardcorePoints');

    const trophies = Array.from({ length: 10 }, (_, idx) => ({
      gameId: idx + 1,
      title: `Game ${idx + 1}`,
      originalTitle: `Game ${idx + 1}`,
      chips: [],
      subsetName: null,
      subsetParentHint: null,
      consoleId: 3,
      consoleName: 'SNES',
      imageIcon: null,
      trophyKind: 'sapphire' as const,
      apiAwardKind: 'mastered' as const,
      mode: 'hardcore' as const,
      trophyLabel: 'Sapphire · Hardcore',
      awardedAt: `2025-01-${String(idx + 1).padStart(2, '0')}T00:00:00.000Z`,
      mostRecentAwardedDate: null,
      displayOrder: idx,
      masteryIndex: idx + 1,
      numAwarded: 10,
      numAwardedHardcore: 10,
      maxPossible: 10,
      setUpdated: false,
      hasHardcoreProgress: true,
    }));
    const ms = computeMilestones(trophies);
    expect(ms.some((m) => m.label === 'First Sapphire')).toBe(true);
    expect(ms.some((m) => m.label === 'Sapphire #10')).toBe(true);
  });

  it('normalizes achievements safely and computes streaks', () => {
    const ach = normalizeAchievement(
      {
        ID: 123,
        Title: 'Zero Pointer',
        Description: 'Special event',
        Points: 0,
        TrueRatio: 0,
        Type: 'missable',
        BadgeName: '12345',
        NumAwarded: 50,
        NumAwardedHardcore: 10,
        DisplayOrder: 1,
        DateEarned: '2025-06-01 12:00:00',
        DateEarnedHardcore: null,
      },
      1000,
    );
    expect(ach.tier).toBe('bronze');
    expect(ach.retroRatio).toBeNull();
    expect(ach.rarityPct).toBe(5);
    expect(ach.rarityLabel).toBe('Very Rare');
    expect(ach.earned).toBe(true);
    expect(ach.earnedHardcore).toBe(false);
    expect(ach.type).toBe('missable');

    const streaks = computeStreaks(
      ['2026-12-23T10:00:00Z', '2026-12-24T12:00:00Z', '2026-12-25T14:00:00Z', '2026-12-20T09:00:00Z'],
      '2026-12-26',
    );
    expect(streaks.longestStreakDays).toBe(3);
    expect(streaks.currentStreakDays).toBe(3);

    const totals = computeCompletionTotals([
      {
        GameID: 1,
        Title: 'A',
        ImageIcon: null,
        ConsoleID: 3,
        ConsoleName: 'SNES',
        MaxPossible: 10,
        NumAwarded: 8,
        NumAwardedHardcore: 5,
        MostRecentAwardedDate: null,
        HighestAwardKind: null,
        HighestAwardDate: null,
      },
    ]);
    expect(totals.completionPctAll).toBe(80);
    expect(totals.completionPctHardcore).toBe(50);
  });
});

describe('security config helpers', () => {
  it('validates handles, image paths, redirects, and secret redaction', () => {
    expect(isValidHandle('VaultKeeper')).toBe(true);
    expect(isValidHandle('01J0000000000000000000DEMO')).toBe(true);
    expect(isValidHandle('<script>alert(1)</script>')).toBe(false);
    expect(isValidHandle('../etc/passwd')).toBe(false);

    expect(isValidRaImagePath('/Images/067057.png')).toBe(true);
    expect(isValidRaImagePath('/UserPic/Sample.png')).toBe(true);
    expect(isValidRaImagePath('/Images/../secret.png')).toBe(false);
    expect(isValidRaImagePath('/Images/evil.svg')).toBe(false);
    expect(isValidRaImagePath('https://evil.example/a.png')).toBe(false);

    expect(safeRelativeRedirect('/u/Demo')).toBe('/u/Demo');
    expect(safeRelativeRedirect('https://evil.example')).toBe('/');
    expect(safeRelativeRedirect('//evil.example')).toBe('/');
    expect(safeRelativeRedirect('/u/Demo\r\nSet-Cookie: a=1')).toBe('/');

    expect(redactSecret('GET /API/test?y=SUPERSECRET123&u=bob')).toBe(
      'GET /API/test?y=[REDACTED]&u=bob',
    );
  });
});

describe('progress snapshots & player compare', () => {
  it('computes 30-day delta from snapshots cleanly', () => {
    const empty = computeProgressDelta([]);
    expect(empty.delta).toBeNull();

    const one = computeProgressDelta([
      {
        snapshotDate: '2026-12-26',
        hardcorePoints: 1000,
        casualPoints: 0,
        retroPoints: 2000,
        sapphire: 2,
        platinum: 1,
        beatenHardcore: 1,
        beatenCasual: 0,
        earnedHc: 50,
        earnedAll: 50,
        capturedAt: '2026-12-26T00:00:00Z',
      },
    ]);
    expect(one.delta).toBeNull();

    const pair = computeProgressDelta([
      {
        snapshotDate: '2026-12-26',
        hardcorePoints: 1340,
        casualPoints: 20,
        retroPoints: 3000,
        sapphire: 4,
        platinum: 1,
        beatenHardcore: 2,
        beatenCasual: 1,
        earnedHc: 78,
        earnedAll: 80,
        capturedAt: '2026-12-26T00:00:00Z',
      },
      {
        snapshotDate: '2026-11-26',
        hardcorePoints: 1000,
        casualPoints: 20,
        retroPoints: 2100,
        sapphire: 2,
        platinum: 1,
        beatenHardcore: 1,
        beatenCasual: 0,
        earnedHc: 50,
        earnedAll: 52,
        capturedAt: '2026-11-26T00:00:00Z',
      },
    ]);
    expect(pair.delta?.daysSpan).toBe(30);
    expect(pair.delta?.sapphire).toBe(2);
    expect(pair.delta?.beatenHardcore).toBe(1);
    expect(pair.delta?.beatenCasual).toBe(1);
    expect(pair.delta?.hardcorePoints).toBe(340);
    expect(pair.delta?.totalTrophies).toBe(4);
  });

  it('compares two demo shelves honestly with shared and unique Platinums', () => {
    const a = buildDemoProfileShelf('VaultKeeper');
    const b = buildDemoProfileShelf('StarRunner');
    const cmp = buildComparePayload(a, b);
    expect(cmp.sharedCount).toBeGreaterThan(0);
    expect(cmp.bothMasteredCount).toBeGreaterThan(0);
    expect(cmp.aUniqueMasteries.length).toBeGreaterThan(0);
  });
});
