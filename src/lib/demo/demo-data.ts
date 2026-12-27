import { APP_CONFIG, toRaAchievementUrl, toRaForumTopicUrl, toRaGameUrl } from '@/lib/config';
import {
  buildShelfFromAwardsAndProgress,
  computeCompletionTotals,
  computeMasteryRarity,
  computeMilestones,
  computeShelfLevel,
  computeStreaks,
  getAchievementTier,
  getRetroRatio,
  normalizeAchievement,
  parseGameTitle,
  translateMode,
  type RawCompletionEntry,
  type RawVisibleAward,
} from '@/lib/domain/rules';
import type {
  GameDetailPayload,
  ProfileShelfPayload,
  ShelfTrophy,
  StatsPayload,
  UnlockLogEntry,
} from '@/lib/domain/types';

interface DemoGameSeed {
  id: number;
  title: string;
  consoleId: number;
  consoleName: string;
  accent: string;
  award: 'mastered' | 'completed' | 'beaten-hardcore' | 'beaten-softcore' | null;
  awardedAt: string | null;
  displayOrder: number;
  maxPossible: number;
  numAwarded: number;
  numAwardedHardcore: number;
  distinctPlayers: number;
  hardcoreMasters: number;
  casualCompletions: number;
  medianBeatSec: number | null;
  medianMasterSec: number | null;
  playtimeSec: number | null;
  publisher: string;
  developer: string;
  genre: string;
  released: string;
  year: string;
}

const DEMO_GAMES: DemoGameSeed[] = [
  {
    id: 1001,
    title: 'Chrono Vault: Echoes of Time',
    consoleId: 3,
    consoleName: 'SNES/Super Famicom',
    accent: '#9FB6DA',
    award: 'mastered',
    awardedAt: '2026-12-20T21:14:00+00:00',
    displayOrder: 1,
    maxPossible: 64,
    numAwarded: 64,
    numAwardedHardcore: 64,
    distinctPlayers: 14820,
    hardcoreMasters: 412,
    casualCompletions: 85,
    medianBeatSec: 86400,
    medianMasterSec: 172800,
    playtimeSec: 194400,
    publisher: 'Squareline Soft',
    developer: 'Aether Studio',
    genre: 'RPG',
    released: '1995-03-11',
    year: '1995',
  },
  {
    id: 1002,
    title: 'Super Starlight Odyssey',
    consoleId: 12,
    consoleName: 'PlayStation',
    accent: '#DCB65D',
    award: 'mastered',
    awardedAt: '2026-12-08T18:30:00+00:00',
    displayOrder: 2,
    maxPossible: 72,
    numAwarded: 72,
    numAwardedHardcore: 72,
    distinctPlayers: 19300,
    hardcoreMasters: 290,
    casualCompletions: 44,
    medianBeatSec: 112000,
    medianMasterSec: 238000,
    playtimeSec: 252000,
    publisher: 'Nocturne Interactive',
    developer: 'Moonrail Works',
    genre: 'Action RPG',
    released: '1997-08-14',
    year: '1997',
  },
  {
    id: 1003,
    title: '~Hack~ Emerald Horizons DX',
    consoleId: 5,
    consoleName: 'Game Boy Advance',
    accent: '#39C49B',
    award: 'mastered',
    awardedAt: '2026-11-18T03:45:00+00:00',
    displayOrder: 3,
    maxPossible: 104,
    numAwarded: 102, // Deliberate "Set Updated" demo!
    numAwardedHardcore: 102,
    distinctPlayers: 8240,
    hardcoreMasters: 94,
    casualCompletions: 16,
    medianBeatSec: 124000,
    medianMasterSec: 342000,
    playtimeSec: 367200,
    publisher: 'Community Patch',
    developer: 'Romcraft Collective',
    genre: 'RPG',
    released: '2022-06-02',
    year: '2022',
  },
  {
    id: 1004,
    title: 'Neon Drift Zero [Subset - Time Trial]',
    consoleId: 16,
    consoleName: 'GameCube',
    accent: '#FF6B6B',
    award: 'mastered',
    awardedAt: '2026-10-29T23:05:00+00:00',
    displayOrder: 4,
    maxPossible: 36,
    numAwarded: 36,
    numAwardedHardcore: 36,
    distinctPlayers: 2150,
    hardcoreMasters: 19,
    casualCompletions: 3,
    medianBeatSec: null,
    medianMasterSec: null, // Deliberate missing median demo!
    playtimeSec: 88200,
    publisher: 'Velocity Works',
    developer: 'Pulse Nine',
    genre: 'Racing',
    released: '2003-07-25',
    year: '2003',
  },
  {
    id: 1005,
    title: 'Crimson Castle: Symphony of Mist',
    consoleId: 12,
    consoleName: 'PlayStation',
    accent: '#D65B7A',
    award: 'mastered',
    awardedAt: '2026-09-12T15:20:00+00:00',
    displayOrder: 5,
    maxPossible: 58,
    numAwarded: 58,
    numAwardedHardcore: 58,
    distinctPlayers: 22100,
    hardcoreMasters: 1410,
    casualCompletions: 280,
    medianBeatSec: 34200,
    medianMasterSec: 79200,
    playtimeSec: 86400,
    publisher: 'Kestrel Games',
    developer: 'Velvet Spire',
    genre: 'Action Platformer',
    released: '1997-03-20',
    year: '1997',
  },
  {
    id: 1006,
    title: 'Astral Fox 64',
    consoleId: 2,
    consoleName: 'Nintendo 64',
    accent: '#59B4FF',
    award: 'completed',
    awardedAt: '2026-08-22T01:12:00+00:00',
    displayOrder: 6,
    maxPossible: 45,
    numAwarded: 45,
    numAwardedHardcore: 12,
    distinctPlayers: 11400,
    hardcoreMasters: 298,
    casualCompletions: 74,
    medianBeatSec: 18000,
    medianMasterSec: 54000,
    playtimeSec: 46800,
    publisher: 'Orbital Ltd.',
    developer: 'Skywing Team',
    genre: 'Rail Shooter',
    released: '1997-04-27',
    year: '1997',
  },
  {
    id: 1007,
    title: '~Homebrew~ Harbor Courier',
    consoleId: 5,
    consoleName: 'Game Boy Advance',
    accent: '#49C7A7',
    award: 'mastered',
    awardedAt: '2026-07-04T19:00:00+00:00',
    displayOrder: 7,
    maxPossible: 48,
    numAwarded: 48,
    numAwardedHardcore: 48,
    distinctPlayers: 1640,
    hardcoreMasters: 118,
    casualCompletions: 29,
    medianBeatSec: 14400,
    medianMasterSec: 32400,
    playtimeSec: 28800,
    publisher: 'Indigo Cartridge',
    developer: 'Tideworks',
    genre: 'Puzzle Platformer',
    released: '2023-11-10',
    year: '2023',
  },
  {
    id: 1008,
    title: 'Solar Blade III',
    consoleId: 1,
    consoleName: 'Genesis/Mega Drive',
    accent: '#F09D4F',
    award: 'beaten-hardcore',
    awardedAt: '2026-06-14T16:40:00+00:00',
    displayOrder: 8,
    maxPossible: 40,
    numAwarded: 27,
    numAwardedHardcore: 27,
    distinctPlayers: 9420,
    hardcoreMasters: 510,
    casualCompletions: 120,
    medianBeatSec: 10800,
    medianMasterSec: 28800,
    playtimeSec: 16200,
    publisher: 'Vectorforge',
    developer: 'Iron Arcade',
    genre: 'Action',
    released: '1994-02-02',
    year: '1994',
  },
  {
    id: 1009,
    title: 'Windward Isle: The Glass Compass',
    consoleId: 16,
    consoleName: 'GameCube',
    accent: '#4FB8D9',
    award: 'beaten-hardcore',
    awardedAt: '2026-05-03T11:10:00+00:00',
    displayOrder: 9,
    maxPossible: 84,
    numAwarded: 59,
    numAwardedHardcore: 59,
    distinctPlayers: 12900,
    hardcoreMasters: 365,
    casualCompletions: 91,
    medianBeatSec: 93600,
    medianMasterSec: 190800,
    playtimeSec: 104400,
    publisher: 'Maritime Interactive',
    developer: 'Lighthouse Nine',
    genre: 'Adventure',
    released: '2002-12-13',
    year: '2002',
  },
  {
    id: 1010,
    title: 'Metal Sector 2099',
    consoleId: 27,
    consoleName: 'Arcade',
    accent: '#E8A848',
    award: 'beaten-softcore',
    awardedAt: '2026-04-19T04:22:00+00:00',
    displayOrder: 10,
    maxPossible: 32,
    numAwarded: 19,
    numAwardedHardcore: 4,
    distinctPlayers: 6780,
    hardcoreMasters: 112,
    casualCompletions: 68,
    medianBeatSec: 7200,
    medianMasterSec: 43200,
    playtimeSec: 9600,
    publisher: 'Coin-Op Labs',
    developer: 'Sparkline',
    genre: 'Run and Gun',
    released: '1996-05-20',
    year: '1996',
  },
  {
    id: 1011,
    title: 'スターライト伝説 / Starlight Legend',
    consoleId: 3,
    consoleName: 'SNES/Super Famicom',
    accent: '#98A8FF',
    award: 'mastered',
    awardedAt: '2026-03-02T09:50:00+00:00',
    displayOrder: 11,
    maxPossible: 52,
    numAwarded: 52,
    numAwardedHardcore: 52,
    distinctPlayers: 5340,
    hardcoreMasters: 204,
    casualCompletions: 31,
    medianBeatSec: 50400,
    medianMasterSec: 115200,
    playtimeSec: 129600,
    publisher: 'Akatsuki Works',
    developer: 'Kaze Studio',
    genre: 'JRPG',
    released: '1994-11-26',
    year: '1994',
  },
  {
    id: 1012,
    title: 'Skyline Rally Championship',
    consoleId: 40,
    consoleName: 'Dreamcast',
    accent: '#FF8A5C',
    award: 'beaten-hardcore',
    awardedAt: '2026-01-27T22:15:00+00:00',
    displayOrder: 12,
    maxPossible: 38,
    numAwarded: 24,
    numAwardedHardcore: 24,
    distinctPlayers: 3910,
    hardcoreMasters: 88,
    casualCompletions: 17,
    medianBeatSec: 18000,
    medianMasterSec: 64800,
    playtimeSec: 25200,
    publisher: 'Tarmac Digital',
    developer: 'Apex Seven',
    genre: 'Racing',
    released: '2000-09-07',
    year: '2000',
  },
  {
    id: 1013,
    title: 'Quiet Harbor Mysteries',
    consoleId: 21,
    consoleName: 'PlayStation 2',
    accent: '#6893B8',
    award: 'mastered',
    awardedAt: '2025-11-11T02:04:00+00:00',
    displayOrder: 13,
    maxPossible: 60,
    numAwarded: 60,
    numAwardedHardcore: 60,
    distinctPlayers: 7850,
    hardcoreMasters: 196,
    casualCompletions: 28,
    medianBeatSec: 39600,
    medianMasterSec: 108000,
    playtimeSec: 118800,
    publisher: 'Foglight',
    developer: 'Bellweather',
    genre: 'Survival Horror',
    released: '2001-09-24',
    year: '2001',
  },
  {
    id: 1014,
    title: 'Pocket Automaton DX',
    consoleId: 4,
    consoleName: 'Game Boy',
    accent: '#A9C864',
    award: 'mastered',
    awardedAt: '2025-09-05T14:15:00+00:00',
    displayOrder: 14,
    maxPossible: 28,
    numAwarded: 28,
    numAwardedHardcore: 28,
    distinctPlayers: 10200,
    hardcoreMasters: 980,
    casualCompletions: 210,
    medianBeatSec: 9000,
    medianMasterSec: 21600,
    playtimeSec: 25200,
    publisher: 'Monochrome Inc.',
    developer: 'Dotmatrix',
    genre: 'Platformer',
    released: '1992-10-21',
    year: '1992',
  },
  {
    id: 1015,
    title: 'Valkyrie Tactics: Iron Crown',
    consoleId: 41,
    consoleName: 'PlayStation Portable',
    accent: '#C998E0',
    award: 'beaten-hardcore',
    awardedAt: '2025-07-19T19:45:00+00:00',
    displayOrder: 15,
    maxPossible: 78,
    numAwarded: 49,
    numAwardedHardcore: 49,
    distinctPlayers: 6120,
    hardcoreMasters: 167,
    casualCompletions: 35,
    medianBeatSec: 115200,
    medianMasterSec: 288000,
    playtimeSec: 147600,
    publisher: 'Halcyon Press',
    developer: 'Tactics Guild',
    genre: 'Strategy RPG',
    released: '2007-05-10',
    year: '2007',
  },
  {
    id: 1016,
    title: 'Midnight Metro Express',
    consoleId: 18,
    consoleName: 'Nintendo DS',
    accent: '#54C6D9',
    award: 'completed',
    awardedAt: '2025-05-22T12:00:00+00:00',
    displayOrder: 16,
    maxPossible: 42,
    numAwarded: 42,
    numAwardedHardcore: 18,
    distinctPlayers: 4320,
    hardcoreMasters: 145,
    casualCompletions: 52,
    medianBeatSec: 28800,
    medianMasterSec: 61200,
    playtimeSec: 50400,
    publisher: 'Railroad Soft',
    developer: 'Twinscreen',
    genre: 'Adventure',
    released: '2008-02-14',
    year: '2008',
  },
  {
    id: 1017,
    title: 'Echoes of Castleridge II',
    consoleId: 7,
    consoleName: 'NES/Famicom',
    accent: '#E07058',
    award: 'mastered',
    awardedAt: '2025-03-08T17:30:00+00:00',
    displayOrder: 17,
    maxPossible: 34,
    numAwarded: 34,
    numAwardedHardcore: 34,
    distinctPlayers: 16400,
    hardcoreMasters: 612,
    casualCompletions: 144,
    medianBeatSec: 12600,
    medianMasterSec: 36000,
    playtimeSec: 39600,
    publisher: '8-Bit Classics',
    developer: 'Brickwork',
    genre: 'Action Adventure',
    released: '1988-12-01',
    year: '1988',
  },
  {
    id: 1018,
    title: '~Prototype~ Hyperion Test Cart',
    consoleId: 3,
    consoleName: 'SNES/Super Famicom',
    accent: '#88A2BA',
    award: 'beaten-softcore',
    awardedAt: '2025-01-15T08:00:00+00:00',
    displayOrder: 18,
    maxPossible: 16,
    numAwarded: 12,
    numAwardedHardcore: 0,
    distinctPlayers: 780,
    hardcoreMasters: 32,
    casualCompletions: 18,
    medianBeatSec: null,
    medianMasterSec: null,
    playtimeSec: 5400,
    publisher: 'Unreleased',
    developer: 'Archive Lab',
    genre: 'Shoot em Up',
    released: '1993-01-01',
    year: '1993',
  },
  // Unfinished games ("Almost there")
  {
    id: 2001,
    title: 'Horizon Shrine: Broken Crown',
    consoleId: 21,
    consoleName: 'PlayStation 2',
    accent: '#7D9EFF',
    award: null,
    awardedAt: null,
    displayOrder: 0,
    maxPossible: 50,
    numAwarded: 46,
    numAwardedHardcore: 45,
    distinctPlayers: 8900,
    hardcoreMasters: 410,
    casualCompletions: 62,
    medianBeatSec: 46800,
    medianMasterSec: 122400,
    playtimeSec: 111600,
    publisher: 'Atelier West',
    developer: 'Stonearch',
    genre: 'Action RPG',
    released: '2004-06-15',
    year: '2004',
  },
  {
    id: 2002,
    title: 'Clockwork Alchemist',
    consoleId: 12,
    consoleName: 'PlayStation',
    accent: '#D4A55A',
    award: null,
    awardedAt: null,
    displayOrder: 0,
    maxPossible: 40,
    numAwarded: 34,
    numAwardedHardcore: 32,
    distinctPlayers: 5210,
    hardcoreMasters: 208,
    casualCompletions: 41,
    medianBeatSec: 36000,
    medianMasterSec: 90000,
    playtimeSec: 68400,
    publisher: 'Brasswork',
    developer: 'Pendulum',
    genre: 'RPG',
    released: '1999-11-04',
    year: '1999',
  },
  {
    id: 2003,
    title: 'Sky Fortress Brigade',
    consoleId: 5,
    consoleName: 'Game Boy Advance',
    accent: '#59C78F',
    award: null,
    awardedAt: null,
    displayOrder: 0,
    maxPossible: 30,
    numAwarded: 21,
    numAwardedHardcore: 21,
    distinctPlayers: 4100,
    hardcoreMasters: 315,
    casualCompletions: 48,
    medianBeatSec: 21600,
    medianMasterSec: 50400,
    playtimeSec: 32400,
    publisher: 'Cloudnine',
    developer: 'Stratos',
    genre: 'Tactics',
    released: '2003-04-01',
    year: '2003',
  },
  {
    id: 2004,
    title: 'Frostline Express',
    consoleId: 3,
    consoleName: 'SNES/Super Famicom',
    accent: '#7D96B8',
    award: null,
    awardedAt: null,
    displayOrder: 0,
    maxPossible: 36,
    numAwarded: 0,
    numAwardedHardcore: 0,
    distinctPlayers: 1940,
    hardcoreMasters: 48,
    casualCompletions: 12,
    medianBeatSec: 25200,
    medianMasterSec: 68400,
    playtimeSec: 1800,
    publisher: 'Northrail',
    developer: 'Signal Six',
    genre: 'Action',
    released: '1995-10-12',
    year: '1995',
  },
];

export function isDemoHandle(handle: string): boolean {
  const lower = handle.trim().toLowerCase();
  return (
    lower === APP_CONFIG.demoUsername.toLowerCase() ||
    lower === APP_CONFIG.demoUlid.toLowerCase() ||
    lower === 'demo' ||
    lower === 'emptyplayer' ||
    lower === 'onegameplayer' ||
    lower === 'unrankedplayer' ||
    lower === 'megalibrary1000' ||
    lower === 'starrunner'
  );
}

export function getDemoGameSeed(gameId: number): DemoGameSeed | undefined {
  return DEMO_GAMES.find((g) => g.id === gameId);
}

export function buildDemoProfileShelf(handle: string): ProfileShelfPayload {
  const key = handle.trim().toLowerCase();
  const isEmpty = key === 'emptyplayer';
  const isOneGame = key === 'onegameplayer';
  const isUnranked = key === 'unrankedplayer';
  const isMega = key === 'megalibrary1000';
  const isRival = key === 'starrunner';

  let sourceGames = DEMO_GAMES;
  if (isEmpty) sourceGames = DEMO_GAMES.filter((g) => g.award === null);
  else if (isOneGame) sourceGames = DEMO_GAMES.slice(0, 1);
  else if (isRival) {
    // Distinct demo rival with overlapping + swapped awards for /compare demos
    sourceGames = DEMO_GAMES.slice(0, 14).map((g, idx) => ({
      ...g,
      award:
        idx === 0 || idx === 1 || idx === 4 || idx === 7
          ? 'mastered'
          : idx === 2 || idx === 5
            ? 'beaten-hardcore'
            : idx === 6
              ? 'completed'
              : idx === 9
                ? 'beaten-softcore'
                : idx < 11
                  ? 'mastered'
                  : null,
      numAwardedHardcore: idx === 2 || idx === 5 ? Math.max(1, Math.floor(g.maxPossible * 0.72)) : g.numAwardedHardcore,
    }));
  } else if (isMega) {
    // Generate 1,050 deterministic games for virtualization verification
    sourceGames = Array.from({ length: 1050 }, (_, idx) => {
      const base = DEMO_GAMES[idx % 18]!;
      const month = String((idx % 12) + 1).padStart(2, '0');
      const day = String((idx % 28) + 1).padStart(2, '0');
      const year = 2020 + (idx % 7);
      return {
        ...base,
        id: 5000 + idx,
        title: `${base.title} Vol. ${idx + 1}`,
        awardedAt: `${year}-${month}-${day}T12:00:00+00:00`,
        displayOrder: idx,
      };
    });
  }

  const visibleAwards: RawVisibleAward[] = [];
  const completionProgress: RawCompletionEntry[] = [];

  for (const g of sourceGames) {
    if (g.award) {
      visibleAwards.push({
        AwardedAt: g.awardedAt ?? '2025-01-01T00:00:00+00:00',
        AwardType: g.award === 'mastered' || g.award === 'completed' ? 'Mastery/Completion' : 'Game Beaten',
        AwardData: g.id,
        AwardDataExtra: g.award === 'mastered' || g.award === 'beaten-hardcore' ? 1 : 0,
        DisplayOrder: g.displayOrder,
        Title: g.title,
        ConsoleID: g.consoleId,
        ConsoleName: g.consoleName,
        ImageIcon: null,
      });
    }
    completionProgress.push({
      GameID: g.id,
      Title: g.title,
      ImageIcon: null,
      ConsoleID: g.consoleId,
      ConsoleName: g.consoleName,
      MaxPossible: g.maxPossible,
      NumAwarded: g.numAwarded,
      NumAwardedHardcore: g.numAwardedHardcore,
      MostRecentAwardedDate: g.awardedAt ?? '2026-12-22T20:00:00+00:00',
      HighestAwardKind: g.award,
      HighestAwardDate: g.awardedAt,
    });
  }

  // Always inject an Event award (ConsoleID 101) to prove filtering works
  visibleAwards.push({
    AwardedAt: '2026-01-01T00:00:00+00:00',
    AwardType: 'Mastery/Completion',
    AwardData: 99999,
    AwardDataExtra: 1,
    DisplayOrder: 0,
    Title: 'Winter Event Showcase',
    ConsoleID: 101,
    ConsoleName: 'Events',
    ImageIcon: null,
  });

  const { trophies, allGames, unfinished, counts, beatenHardcoreCount } = buildShelfFromAwardsAndProgress({
    visibleAwards,
    completionProgress,
  });

  const seedById = new Map(sourceGames.map((g) => [g.id, g]));
  const enrichItem = (t: ShelfTrophy): ShelfTrophy => {
    const seed = seedById.get(t.gameId);
    let highestEarnedTier: 'bronze' | 'silver' | 'gold' | null = null;
    if (seed && !t.trophyKind && seed.numAwarded > 0) {
      const ratio = seed.numAwarded / Math.max(1, seed.maxPossible);
      if (ratio >= 0.25) highestEarnedTier = 'gold';
      else if (ratio >= 0.1) highestEarnedTier = 'silver';
      else highestEarnedTier = 'bronze';
    }
    return {
      ...t,
      highestEarnedTier,
      accentColor: seed?.accent ?? '#9FB6DA',
      rarity: seed
        ? computeMasteryRarity({
            hardcoreMasters: seed.hardcoreMasters,
            casualCompletions: seed.casualCompletions,
            distinctPlayers: seed.distinctPlayers,
          })
        : null,
      medianTimeToMasterSec: seed?.medianMasterSec ?? null,
      medianTimeToBeatSec: seed?.medianBeatSec ?? null,
    };
  };
  const enrichedTrophies = trophies.map(enrichItem);
  const enrichedAllGames = allGames.map(enrichItem);

  const totals = computeCompletionTotals(completionProgress);
  const hardcorePoints = isEmpty ? 1240 : isOneGame ? 1680 : isRival ? 22140 : isMega ? 184250 : 28450;
  const casualPoints = isEmpty ? 0 : isOneGame ? 0 : isRival ? 1980 : isMega ? 14200 : 4120;
  const retroPoints = Math.round(hardcorePoints * (isRival ? 2.15 : 2.48));

  const consoleMap = new Map<number, { id: number; name: string; count: number }>();
  for (const t of enrichedAllGames) {
    const existing = consoleMap.get(t.consoleId);
    if (existing) existing.count += 1;
    else consoleMap.set(t.consoleId, { id: t.consoleId, name: t.consoleName, count: 1 });
  }

  return {
    profile: {
      username: isEmpty
        ? 'EmptyPlayer'
        : isOneGame
          ? 'OneGamePlayer'
          : isUnranked
            ? 'UnrankedPlayer'
            : isRival
              ? 'StarRunner'
              : isMega
                ? 'MegaLibrary1000'
                : APP_CONFIG.demoUsername,
      ulid: isRival ? '01JRETROCAB1DEMO00000000R1' : APP_CONFIG.demoUlid,
      avatarUrl: null,
      motto: isEmpty
        ? 'Warming up the cabinet — first Platinum incoming.'
        : isRival
          ? 'Routing 16-bit speedruns and no-damage boss clears.'
          : 'Curating classic RPGs, arcade runs, and late-night masteries.',
      memberSince: isRival ? '2022-09-03T12:00:00.000Z' : '2021-04-12T18:00:00.000Z',
      richPresenceMsg: 'Demo showcase shelf — enter any real RA username above',
      hardcorePoints,
      casualPoints,
      retroPoints,
      rank: isUnranked || isEmpty ? null : isRival ? 7412 : isMega ? 142 : 4821,
      totalRanked: 177787,
      contribCount: isEmpty ? 0 : 14,
      contribYield: isEmpty ? 0 : 1240,
      trophyCounts: counts,
      shelfLevel: computeShelfLevel(hardcorePoints, counts, beatenHardcoreCount),
      completionPctHardcore: totals.completionPctHardcore,
      completionPctAll: totals.completionPctAll,
      startedGamesCount: totals.startedGamesCount,
      earnedAchievementsHardcore: totals.earnedHardcore,
      earnedAchievementsAll: totals.earnedAll,
      maxPossibleAchievements: totals.maxPossible,
      isDemo: true,
      dataAgeSec: 0,
      isStale: false,
      isRateLimitedFallback: false,
    },
    trophies: enrichedTrophies,
    allGames: enrichedAllGames,
    unfinished,
    milestones: computeMilestones(enrichedTrophies),
    consoles: [...consoleMap.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name)),
    ownerShowcase: isEmpty
      ? null
      : {
          pinnedGameIds: enrichedTrophies.slice(0, 3).map((t) => t.gameId),
          theme: 'vault',
        },
    fetchedAt: new Date().toISOString(),
  };
}

export function buildDemoGameDetail(gameId: number): GameDetailPayload {
  const seed = getDemoGameSeed(gameId) ?? DEMO_GAMES[0]!;
  const parsed = parseGameTitle(seed.title);
  const achTemplates = [
    { title: 'First Spark', desc: 'Complete the opening chapter and leave the harbor.', pts: 5, type: 'progression' as const, pct: 0.78 },
    { title: 'Lantern Bearer', desc: 'Locate all three clockwork lanterns before nightfall.', pts: 10, type: 'missable' as const, pct: 0.24 },
    { title: 'No-Heal Citadel', desc: 'Defeat the Obsidian Warden without using a healing item.', pts: 25, type: null, pct: 0.042 },
    { title: 'Cartographer’s Vow', desc: 'Reveal 100% of the sunken sanctuary map.', pts: 10, type: 'missable' as const, pct: 0.14 },
    { title: 'Zero-Save Timekeeper', desc: 'Clear the final gauntlet under 45 minutes.', pts: 50, type: null, pct: 0.018 },
    { title: 'Credits Roll', desc: 'Reach the true ending sequence.', pts: 25, type: 'win_condition' as const, pct: 0.31 },
    { title: 'Bonus Commemorative', desc: 'Inspect the archive plaque in the secret lounge.', pts: 0, type: null, pct: 0.12 },
    { title: 'Quiet Footsteps', desc: 'Cross the belltower without triggering an alarm.', pts: 10, type: 'missable' as const, pct: 0.09 },
    { title: 'Archivist', desc: 'Collect every lore fragment across all eras.', pts: 25, type: null, pct: 0.065 },
    { title: 'Twin Suns', desc: 'Beat the mid-game tournament bracket.', pts: 10, type: 'progression' as const, pct: 0.51 },
    { title: 'Iron Will', desc: 'Finish the arena rush at level 15 or below.', pts: 25, type: null, pct: 0.029 },
    { title: 'Curtain Call', desc: 'Unlock the hidden epilogue scene.', pts: 5, type: null, pct: 0.18 },
  ];

  const totalCount = Math.min(24, Math.max(8, achTemplates.length));
  const rawEarnedTarget = Math.min(totalCount, Math.round((seed.numAwarded / Math.max(1, seed.maxPossible)) * totalCount));
  const rawHcTarget = Math.min(totalCount, Math.round((seed.numAwardedHardcore / Math.max(1, seed.maxPossible)) * totalCount));
  const earnedTarget = seed.numAwarded < seed.maxPossible ? Math.min(totalCount - 1, rawEarnedTarget) : totalCount;
  const hcTarget = seed.numAwardedHardcore < seed.maxPossible ? Math.min(totalCount - 1, rawHcTarget) : totalCount;

  const achievements = achTemplates.slice(0, totalCount).map((tpl, idx) => {
    const isEarnedHc = idx < hcTarget;
    const isEarnedCasual = idx < earnedTarget;
    const unlockedDate = `2026-${String(Math.max(1, 12 - (idx % 6))).padStart(2, '0')}-${String(20 - (idx % 15)).padStart(2, '0')} 18:${String((idx * 7) % 60).padStart(2, '0')}:00`;
    const numAwarded = Math.max(1, Math.round(seed.distinctPlayers * tpl.pct));
    const numAwardedHc = Math.max(1, Math.round(numAwarded * 0.62));
    return normalizeAchievement(
      {
        ID: seed.id * 100 + idx + 1,
        Title: tpl.title,
        Description: tpl.desc,
        Points: tpl.pts,
        TrueRatio: tpl.pts === 0 ? 0 : Math.round(tpl.pts * (1.2 + (1 - tpl.pct) * 3.1)),
        Type: tpl.type,
        BadgeName: '00000',
        NumAwarded: numAwarded,
        NumAwardedHardcore: numAwardedHc,
        DisplayOrder: idx + 1,
        Author: 'VaultDev',
        DateEarned: isEarnedCasual ? unlockedDate : null,
        DateEarnedHardcore: isEarnedHc ? unlockedDate : null,
      },
      seed.distinctPlayers,
    );
  });

  const trophyKind =
    seed.award === 'mastered'
      ? 'sapphire'
      : seed.award === 'completed'
        ? 'platinum'
        : seed.award === 'beaten-hardcore'
          ? 'beaten-hardcore'
          : seed.award === 'beaten-softcore'
            ? 'beaten-casual'
            : null;

  const setUpdated =
    (seed.award === 'mastered' && seed.numAwardedHardcore < seed.maxPossible) ||
    (seed.award === 'completed' && seed.numAwarded < seed.maxPossible);

  const trophyLabel =
    seed.award === 'mastered'
      ? 'Sapphire · Hardcore'
      : seed.award === 'completed'
        ? 'Platinum · Casual'
        : seed.award === 'beaten-hardcore'
          ? 'Beaten · Hardcore'
          : seed.award === 'beaten-softcore'
            ? 'Beaten · Casual'
            : null;

  return {
    gameId: seed.id,
    title: parsed.displayTitle,
    originalTitle: parsed.originalTitle,
    chips: parsed.chips,
    consoleId: seed.consoleId,
    consoleName: seed.consoleName,
    parentGameId: parsed.subsetName ? 1004 : null,
    publisher: seed.publisher,
    developer: seed.developer,
    genre: seed.genre,
    released: seed.released,
    forumTopicId: 12345,
    raGameUrl: toRaGameUrl(seed.id),
    raForumUrl: toRaForumTopicUrl(12345),
    imageIcon: null,
    boxArtUrl: null,
    titleImageUrl: null,
    ingameImageUrl: null,
    accentColor: seed.accent,
    numDistinctPlayers: seed.distinctPlayers,
    numAchievements: seed.maxPossible,
    numAwardedToUser: seed.numAwarded,
    numAwardedToUserHardcore: seed.numAwardedHardcore,
    userTotalPlaytimeSec: seed.playtimeSec,
    highestAwardKind: seed.award,
    trophyKind,
    trophyLabel,
    highestAwardDate: seed.awardedAt,
    setUpdated,
    rarity: computeMasteryRarity({
      hardcoreMasters: seed.hardcoreMasters,
      casualCompletions: seed.casualCompletions,
      distinctPlayers: seed.distinctPlayers,
    }),
    progression:
      seed.medianBeatSec !== null || seed.medianMasterSec !== null
        ? {
            medianTimeToBeatSec: seed.medianBeatSec,
            medianTimeToBeatHardcoreSec: seed.medianBeatSec ? Math.round(seed.medianBeatSec * 1.18) : null,
            medianTimeToCompleteSec: seed.medianMasterSec ? Math.round(seed.medianMasterSec * 0.72) : null,
            medianTimeToMasterSec: seed.medianMasterSec,
            sampleBeat: 184,
            sampleBeatHardcore: 92,
            sampleComplete: 21,
            sampleMaster: seed.hardcoreMasters,
          }
        : null,
    achievements,
    isDemo: true,
    fetchedAt: new Date().toISOString(),
  };
}

export function buildDemoStats(handle: string): StatsPayload {
  const shelf = buildDemoProfileShelf(handle);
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

    const yr = t.awardedAt ? new Date(t.awardedAt).getUTCFullYear() : 2026;
    const y = yearAgg.get(yr) ?? { year: yr, count: 0, sapphire: 0, platinum: 0, beatenHardcore: 0, beatenCasual: 0 };
    y.count += 1;
    if (t.trophyKind === 'sapphire') y.sapphire += 1;
    else if (t.trophyKind === 'platinum') y.platinum += 1;
    else if (t.trophyKind === 'beaten-hardcore') y.beatenHardcore += 1;
    else if (t.trophyKind === 'beaten-casual') y.beatenCasual += 1;
    yearAgg.set(yr, y);
  }

  const trophyLog: UnlockLogEntry[] = shelf.trophies.slice(0, 14).flatMap((t, idx) => {
    const date = new Date(Date.now() - idx * 86_400_000 * 2).toISOString();
    const pts = idx % 3 === 0 ? 25 : idx % 2 === 0 ? 10 : 5;
    const retroPts = pts * (idx % 3 === 0 ? 4 : 2);
    return {
      achievementId: t.gameId * 10 + 1,
      title: idx % 3 === 0 ? 'Zero-Save Timekeeper' : idx % 2 === 0 ? 'No-Heal Citadel' : 'Credits Roll',
      description: 'Demo unlock entry showcasing the chronological Trophy Log.',
      gameId: t.gameId,
      gameTitle: t.title,
      consoleName: t.consoleName,
      points: pts,
      retroPoints: retroPts,
      retroRatio: getRetroRatio(pts, retroPts),
      tier: getAchievementTier(pts),
      type: idx % 4 === 0 ? 'missable' : idx % 3 === 0 ? 'win_condition' : 'progression',
      mode: translateMode(t.mode),
      unlockedAt: date,
      badgeUrl: null,
      raUrl: toRaAchievementUrl(t.gameId * 10 + 1),
    };
  });

  const activityMap = new Map<string, number>();
  for (let i = 0; i < 84; i++) {
    const day = new Date(Date.now() - i * 86_400_000).toISOString().slice(0, 10);
    const val = (i * 7 + 3) % 5 === 0 ? 0 : ((i * 3) % 6) + 1;
    if (val > 0) activityMap.set(day, val);
  }
  const activityDays = [...activityMap.entries()].map(([date, count]) => ({ date, count })).sort((a, b) => a.date.localeCompare(b.date));
  const streaks = computeStreaks(activityDays.map((d) => d.date));

  const hardcoreCount = trophyLog.filter((u) => u.mode === 'hardcore').length;
  return {
    ulid: shelf.profile.ulid,
    periodStart: new Date(Date.now() - 365 * 86_400_000).toISOString(),
    periodEnd: new Date().toISOString(),
    totalUnlocksInPeriod: trophyLog.length,
    hardcoreSharePct: trophyLog.length ? Math.round((hardcoreCount / trophyLog.length) * 100) : 0,
    longestStreakDays: streaks.longestStreakDays,
    currentStreakDays: streaks.currentStreakDays,
    byConsole: [...consoleAgg.values()].sort((a, b) => b.count - a.count),
    byYear: [...yearAgg.values()].sort((a, b) => a.year - b.year),
    activityDays,
    hardestUnlocks: [...trophyLog].sort((a, b) => b.retroPoints - a.retroPoints).slice(0, 6),
    trophyLog,
    isDemo: true,
  };
}
