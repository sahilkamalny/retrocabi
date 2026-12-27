# RetroAchievements API Verified Facts

Verified live against `https://retroachievements.org/API/` on **2026-12-26** using `RA_API_KEY` and `RA_USERNAME` at runtime (anonymized fixtures saved in `src/lib/ra/__fixtures__/`). No secrets or real user identifiers stored.

## General behavior
- All 10 endpoints return **HTTP 200** with **PascalCase** keys (one snake_case exception noted below).
- **No `x-ratelimit-*` headers** are returned on 200 responses; `cache-control: no-cache, private`. Our own conservative limiter (max 3 in flight + `Retry-After` on 429 + global budget) is mandatory.
- **Two date styles appear across responses**:
  - ISO 8601 (`2025-06-11T20:26:40+00:00`): `AwardedAt`, `MostRecentAwardedDate`, `HighestAwardDate`.
  - UTC SQL (`2024-05-10 05:47:58`): `MemberSince`, `DateEarned`, `DateEarnedHardcore`, `AchievementsEarnedBetween[].Date`.
- **`media.retroachievements.org`** (`/Images/*.png`, `/UserPic/*.png`): returns `200`, `content-type: image/png`, `access-control-allow-origin: *`, `cache-control: max-age=31536000` **both with and without `Referer`**. Direct `<img referrerPolicy="no-referrer">` works with zero proxy cost and 1-year browser cache.

## Verified endpoints

### `API_GetConsoleIDs.php?a=0&g=0`
- Array of 85 objects: `ID`, `Name`, `IconURL`, `Active`, `IsGameSystem`.
- Non-game systems (`IsGameSystem: false`): **`100` (`Hubs`, `Active: false`)** and **`101` (`Events`, `Active: true`)**.
- Always filter out `IsGameSystem === false` (not only ID `101`).

### `API_GetUserProfile.php?u=<username|ULID>`
- Accepts **both username AND 26-char `ULID`** directly (live test matched exact `User`).
- Keys: `User`, `ULID`, `UserPic`, `MemberSince`, `RichPresenceMsg`, `LastGameID`, `ContribCount`, `ContribYield`, `TotalPoints`, `TotalSoftcorePoints`, `TotalTruePoints`, `Permissions`, `Untracked`, `ID`, `UserWallActive`, `Motto`.
- Note: `TotalPoints` = hardcore points; `TotalSoftcorePoints` = casual points; `TotalTruePoints` = RetroPoints.

### `API_GetUserAwards.php?u=<username|ULID>`
- Counts: `TotalAwardsCount`, `HiddenAwardsCount`, `MasteryAwardsCount`, `CompletionAwardsCount`, `BeatenHardcoreAwardsCount`, `BeatenSoftcoreAwardsCount`, `EventAwardsCount`, `SiteAwardsCount`.
- Array `VisibleUserAwards[]`: `AwardedAt`, `Title` *(nullable on site awards!)*, `ConsoleID` *(nullable on site awards!)*, `ConsoleName` *(nullable on site awards!)*, `Flags`, `ImageIcon`, **`display_award_tier`** *(undocumented snake_case field!)*, `AwardType`, `AwardData`, `AwardDataExtra`, `DisplayOrder`. *Verified live (`MaxMilyin`, `RAEvents`):* site awards like `Certified Legend` / `Achievement Unlocks Yield` return `Title: null`, `ConsoleID: null`, `ConsoleName: null`; `VisibleAwardSchema` accepts nullable fields and `isGameAward()` requires `AwardData > 0 && ConsoleID > 0`.
- `AwardDataExtra === 1` means hardcore. Deduplicate per `AwardData` (game ID) when both beaten and mastery/completion appear.
- Build trophy counts **only** from games present in `VisibleUserAwards` (never infer or resurrect completely hidden games from `HiddenAwardsCount` or `CompletionProgress`). *Live quirk verified on `#1` player (`HiddenAwardsCount: 1333`):* players may hide duplicate `Mastery/Completion` badges on their showcase wall while leaving `Game Beaten` visible; for games already publicly visible in `VisibleUserAwards`, `buildShelfFromAwardsAndProgress()` upgrades to a strictly higher public `CompletionProgress.HighestAwardKind` so Shelf and Game Detail remain consistent.

### `API_GetUserCompletionProgress.php?u=<username|ULID>&c=500&o=0`
- `c` max `500` verified live; returns `{ Count, Total, Results[] }`.
- `Results[]`: `GameID`, `Title`, `ImageIcon`, `ConsoleID`, `ConsoleName`, `MaxPossible`, `NumAwarded`, `NumAwardedHardcore`, `MostRecentAwardedDate`, `HighestAwardKind` (`"mastered" | "completed" | "beaten-hardcore" | "beaten-softcore" | null`), `HighestAwardDate`.
- Live titles include `~Hack~`, `~Homebrew~` markers (also support `~Prototype~`, `~Demo~`, `~Unlicensed~`, `~Test Kit~`, `[Subset - ...]`).

### `API_GetUserSummary.php?u=<username|ULID>&g=0&a=0`
- Returns `Rank` (number or null), `TotalRanked`, `Status`, `UserPic`, `ULID`, `MemberSince`, etc. Slow endpoint per docs; fetch lazily/non-blocking for first paint.

### `API_GetGame.php?i=<gameId>`
- Keys: `Title`, `GameTitle`, `ConsoleID`, `ConsoleName`, `Console`, `ForumTopicID`, `Flags`, `GameIcon`, `ImageIcon`, `ImageTitle`, `ImageIngame`, `ImageBoxArt`, `Publisher`, `Developer`, `Genre`, `Released`, `ReleasedAtGranularity`.

### `API_GetGameInfoAndUserProgress.php?g=<gameId>&u=<username|ULID>&a=1`
- Includes **`ParentGameID`** (null or parent game ID — ideal for grouping subsets!).
- **`UserTotalPlaytime`** is a number in **seconds** (e.g., `46523` = 12h 55m).
- `NumDistinctPlayers`, `NumDistinctPlayersCasual`, `NumDistinctPlayersHardcore` all returned the same distinct total (`25133`) in our live sample.
- `Achievements` map keyed by string ID: `ID`, `Title`, `Description`, `Points`, `TrueRatio`, `Type` (`"missable" | "progression" | "win_condition" | null`), `BadgeName`, `NumAwarded`, `NumAwardedHardcore`, `DisplayOrder`, `Author`, `AuthorULID`, `DateCreated`, `DateModified`, `MemAddr`, `DateEarned`, `DateEarnedHardcore`.
- Includes `ForumTopicID` for direct forum/guide link (`https://retroachievements.org/viewtopic.php?t=<ForumTopicID>`).

### `API_GetGameProgression.php?i=<gameId>`
- All times in **seconds**: `MedianTimeToBeat`, `MedianTimeToBeatHardcore`, `MedianTimeToComplete`, `MedianTimeToMaster`.
- Includes sample sizes: `TimesUsedInBeatMedian`, `TimesUsedInHardcoreBeatMedian`, `TimesUsedInCompletionMedian`, `TimesUsedInMasteryMedian`. Handle `null` gracefully.

### `API_GetAchievementDistribution.php?i=<gameId>&h=<0|1>&f=3`
- **Critical live finding** on Game `17530` (`NumDistinctPlayers = 25133`, `129` achievements):
  - `h=1, f=3` (Hardcore): sum = `7737`, bucket `"129"` = `69` hardcore masteries.
  - `h=0, f=3` (Casual-ONLY in live data!): sum = `18278`, bucket `"129"` = `10` casual completions.
  - `7737 + 18278 = 26015 ≈ 25133` (overlap = players active in both modes).
  - **Do NOT assume `h=0` includes `h=1`.** Report Hardcore mastery rate (`hc[max] / NumDistinctPlayers`) and Casual completion rate (`casual[max] / NumDistinctPlayers`) honestly with exact numerator/denominator tooltips.

### `API_GetAchievementsEarnedBetween.php?u=<username|ULID>&f=<unixSec>&t=<unixSec>`
- Returns array of unlocks: `Date` (UTC SQL format), `HardcoreMode` (`0`/`1`), `AchievementID`, `Title`, `Description`, `BadgeName`, `Points`, `TrueRatio`, `Type`, `Author`, `AuthorULID`, `GameTitle`, `GameIcon`, `GameID`, `ConsoleName`, `CumulScore`, `BadgeURL`, `GameURL`.

## Still unverified live (handle defensively)
- Exact RA motto max length (treat as server-verified UI guidance; keep generated codes short, e.g., `retrocabi-XXXX-XXXX` = 19 chars, well below any motto cap).
- Exact RA username regex (allow `[a-zA-Z0-9]` plus standard `_` / `-` / `.` up to 32 chars in validation, never trust raw input, always resolve via RA API & ULID).
- RA motto edit propagation delay (offer a "Check again" button and always bypass cache on Verify).
- Official RA v2 / OAuth 2.0 public launch timeline (keep adapter seam in `src/lib/ra/`).
