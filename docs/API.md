# RetroAchievements API Verified Facts

Status: **pending live verification in Step 2**. Every claim below will be checked against live responses using `node --env-file=.env.local` (anonymized fixtures saved under `src/lib/ra/__fixtures__/`).

## Endpoints planned
| Endpoint | Purpose | Live verified? |
|---|---|---|
| `API_GetConsoleIDs.php` | System list, `IsGameSystem`, Console ID `101` (`Events`) | Pending |
| `API_GetUserProfile.php` | Avatar, ULID, points, TruePoints, motto, memberSince, fresh motto verification | Pending |
| `API_GetUserAwards.php` | `VisibleUserAwards`, `HiddenAwardsCount`, `AwardType`, `AwardDataExtra`, `DisplayOrder` | Pending |
| `API_GetUserCompletionProgress.php` | Paginated game progress (`c` max 500, `o` offset), `MostRecentAwardedDate`, `HighestAwardKind` | Pending |
| `API_GetUserSummary.php` | `g=0&a=0` non-blocking fetch for player Rank | Pending |
| `API_GetGame.php` | Lazy box art / title / ingame screenshot / console | Pending |
| `API_GetGameInfoAndUserProgress.php` | Full achievement list, `TrueRatio`, `Type`, `UserTotalPlaytime`, user unlock dates | Pending |
| `API_GetGameProgression.php` | Median time to master/beat | Pending |
| `API_GetAchievementDistribution.php` | Mastery/completion counts (`h=1`/`0`, `f=3`/`5`) | Pending |
| `API_GetAchievementsEarnedBetween.php` | Lazy unlock history for Stats room & Trophy Log | Pending |

## Known caveats to verify live
- Exact JSON key casing per endpoint (PascalCase vs camelCase).
- `UserTotalPlaytime` unit (seconds expected).
- `API_GetAchievementDistribution` denominator and `h`/`f` behavior.
- `Motto` live max length and cache propagation delay.
- Username allowed characters, min/max length, case-insensitivity, and ULID lookup support.
- `media.retroachievements.org` (`/Images/`, `/UserPic/`) browser hotlink, referrer, and CORS behavior.
