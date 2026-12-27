import { z } from 'zod';

export const ConsoleSchema = z
  .object({
    ID: z.number(),
    Name: z.string(),
    IconURL: z.string().nullable().optional(),
    Active: z.boolean().optional(),
    IsGameSystem: z.boolean().optional(),
  })
  .passthrough();

export const ConsoleListSchema = z.array(ConsoleSchema);

export const UserProfileSchema = z
  .object({
    User: z.string(),
    ULID: z.string().min(1),
    UserPic: z.string().nullable().optional(),
    MemberSince: z.string().nullable().optional(),
    RichPresenceMsg: z.string().nullable().optional(),
    LastGameID: z.number().nullable().optional(),
    ContribCount: z.number().optional().default(0),
    ContribYield: z.number().optional().default(0),
    TotalPoints: z.number().optional().default(0),
    TotalSoftcorePoints: z.number().optional().default(0),
    TotalTruePoints: z.number().optional().default(0),
    Motto: z.string().nullable().optional(),
  })
  .passthrough();

export const VisibleAwardSchema = z
  .object({
    AwardedAt: z.string(),
    AwardType: z.string(),
    AwardData: z.number().nullable().optional().transform((v) => v ?? 0),
    AwardDataExtra: z.number().nullable().optional().transform((v) => v ?? 0),
    DisplayOrder: z.number().nullable().optional().transform((v) => v ?? 0),
    Title: z.string().nullable().optional().transform((v) => v ?? ''),
    ConsoleID: z.number().nullable().optional().transform((v) => v ?? 0),
    ConsoleName: z.string().nullable().optional().transform((v) => v ?? ''),
    ImageIcon: z.string().nullable().optional(),
    display_award_tier: z.unknown().optional(),
  })
  .passthrough();

export const UserAwardsSchema = z
  .object({
    TotalAwardsCount: z.number().optional().default(0),
    HiddenAwardsCount: z.number().optional().default(0),
    VisibleUserAwards: z.array(VisibleAwardSchema).optional().default([]),
  })
  .passthrough();

export const CompletionProgressEntrySchema = z
  .object({
    GameID: z.number(),
    Title: z.string(),
    ImageIcon: z.string().nullable().optional(),
    ConsoleID: z.number(),
    ConsoleName: z.string(),
    MaxPossible: z.number().optional().default(0),
    NumAwarded: z.number().optional().default(0),
    NumAwardedHardcore: z.number().optional().default(0),
    MostRecentAwardedDate: z.string().nullable().optional(),
    HighestAwardKind: z
      .enum(['mastered', 'completed', 'beaten-hardcore', 'beaten-softcore'])
      .nullable()
      .optional()
      .default(null),
    HighestAwardDate: z.string().nullable().optional(),
  })
  .passthrough();

export const UserCompletionProgressSchema = z
  .object({
    Count: z.number().optional().default(0),
    Total: z.number().optional().default(0),
    Results: z.array(CompletionProgressEntrySchema).optional().default([]),
  })
  .passthrough();

export const UserSummarySchema = z
  .object({
    Rank: z.number().nullable().optional().default(null),
    TotalRanked: z.number().nullable().optional().default(null),
    Status: z.string().nullable().optional(),
  })
  .passthrough();

export const GameBasicSchema = z
  .object({
    Title: z.string().optional(),
    GameTitle: z.string().optional(),
    ConsoleID: z.number().optional(),
    ConsoleName: z.string().optional(),
    ForumTopicID: z.number().nullable().optional(),
    ImageIcon: z.string().nullable().optional(),
    ImageTitle: z.string().nullable().optional(),
    ImageIngame: z.string().nullable().optional(),
    ImageBoxArt: z.string().nullable().optional(),
    Publisher: z.string().nullable().optional(),
    Developer: z.string().nullable().optional(),
    Genre: z.string().nullable().optional(),
    Released: z.string().nullable().optional(),
  })
  .passthrough();

export const GameAchievementSchema = z
  .object({
    ID: z.number(),
    Title: z.string(),
    Description: z.string().optional().default(''),
    Points: z.number().optional().default(0),
    TrueRatio: z.number().optional().default(0),
    Type: z.string().nullable().optional(),
    BadgeName: z.string().optional().default('00000'),
    NumAwarded: z.number().optional().default(0),
    NumAwardedHardcore: z.number().optional().default(0),
    DisplayOrder: z.number().optional().default(0),
    Author: z.string().nullable().optional(),
    DateEarned: z.string().nullable().optional(),
    DateEarnedHardcore: z.string().nullable().optional(),
  })
  .passthrough();

export const GameInfoAndUserProgressSchema = z
  .object({
    ID: z.number(),
    Title: z.string(),
    ConsoleID: z.number(),
    ConsoleName: z.string(),
    ParentGameID: z.number().nullable().optional().default(null),
    NumDistinctPlayers: z.number().optional().default(0),
    NumAchievements: z.number().optional().default(0),
    NumAwardedToUser: z.number().optional().default(0),
    NumAwardedToUserHardcore: z.number().optional().default(0),
    UserTotalPlaytime: z.number().nullable().optional().default(null),
    ForumTopicID: z.number().nullable().optional().default(null),
    ImageIcon: z.string().nullable().optional(),
    ImageTitle: z.string().nullable().optional(),
    ImageIngame: z.string().nullable().optional(),
    ImageBoxArt: z.string().nullable().optional(),
    Publisher: z.string().nullable().optional(),
    Developer: z.string().nullable().optional(),
    Genre: z.string().nullable().optional(),
    Released: z.string().nullable().optional(),
    HighestAwardKind: z
      .enum(['mastered', 'completed', 'beaten-hardcore', 'beaten-softcore'])
      .nullable()
      .optional()
      .default(null),
    HighestAwardDate: z.string().nullable().optional(),
    Achievements: z
      .union([z.record(z.string(), GameAchievementSchema), z.array(z.unknown())])
      .optional()
      .default({}),
  })
  .passthrough();

export const GameProgressionSchema = z
  .object({
    NumDistinctPlayers: z.number().optional().default(0),
    TimesUsedInBeatMedian: z.number().nullable().optional().default(null),
    TimesUsedInHardcoreBeatMedian: z.number().nullable().optional().default(null),
    TimesUsedInCompletionMedian: z.number().nullable().optional().default(null),
    TimesUsedInMasteryMedian: z.number().nullable().optional().default(null),
    MedianTimeToBeat: z.number().nullable().optional().default(null),
    MedianTimeToBeatHardcore: z.number().nullable().optional().default(null),
    MedianTimeToComplete: z.number().nullable().optional().default(null),
    MedianTimeToMaster: z.number().nullable().optional().default(null),
  })
  .passthrough();

export const AchievementDistributionSchema = z.record(z.string(), z.number());

export const EarnedBetweenItemSchema = z
  .object({
    Date: z.string(),
    HardcoreMode: z.union([z.number(), z.string(), z.boolean()]),
    AchievementID: z.number(),
    Title: z.string(),
    Description: z.string().optional().default(''),
    BadgeName: z.string().optional().default('00000'),
    Points: z.number().optional().default(0),
    TrueRatio: z.number().optional().default(0),
    Type: z.string().nullable().optional(),
    GameTitle: z.string(),
    GameID: z.number(),
    ConsoleName: z.string(),
  })
  .passthrough();

export const EarnedBetweenSchema = z.array(EarnedBetweenItemSchema);
