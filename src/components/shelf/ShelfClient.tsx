'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useWindowVirtualizer } from '@tanstack/react-virtual';
import {
  ArrowLeft,
  ArrowLeftRight,
  ArrowRight,
  BarChart3,
  Check,
  ExternalLink,
  Grid2x2,
  List,
  LogOut,
  Palette,
  Pin,
  Rotate3d,
  Search,
  Share2,
  SlidersHorizontal,
  Star,
  UserPlus,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type {
  PinnedAchievementItem,
  ProfileShelfPayload,
  ProgressDelta,
  ShelfTheme,
  ShelfTrophy,
  UserPreferences,
} from '@/lib/domain/types';
import { computePercent, formatDurationCompact, sortByDisplayOrder } from '@/lib/domain/rules';
import {
  getGuestPreferences,
  getLastSeenAwardedAt,
  GUEST_DEFAULT_PREFS,
  saveGuestPreferences,
  setLastSeenAwardedAt,
} from '@/lib/client/storage';
import { playTrophyChime } from '@/lib/client/chime';
import { useGamepadNav } from '@/lib/client/useGamepadNav';
import { APP_CONFIG, toRaUserUrl } from '@/lib/config';
import type { TrophyVisualKind } from '@/lib/trophy3d/geometry';
import { Wordmark } from '@/components/ui/Wordmark';
import { Footer } from '@/components/ui/Footer';
import { LocalTime } from '@/components/ui/LocalTime';
import { ShelfLedge } from '@/components/ui/ShelfLedge';
import { GameCoverTile, shortConsoleName } from '@/components/ui/GameCoverTile';
import { GoldStarIcon, TrophyKindChip } from '@/components/ui/TrophyBadgeIcon';
import { useAnnounce } from '@/components/ui/LiveAnnouncer';
import { LazyTrophyStage } from '@/components/trophy3d/LazyTrophyStage';
import { FocusSheet } from './FocusSheet';

type ShelfTab = 'all' | 'mastered' | 'incomplete' | 'chasing' | 'progress';
type TrophyFilterKind = 'all' | 'sapphire' | 'platinum' | 'beaten';
const GAMES_PER_PAGE = 24;
const FOCUS_RESTORE_KEY = 'retrocabi:last-focus:';

const THEME_OPTIONS: Array<{ id: ShelfTheme; name: string; desc: string; wall: string; ledge: string }> = [
  { id: 'vault', name: 'Vault', desc: 'Charcoal graphite', wall: '#111214', ledge: 'linear-gradient(180deg, #3D424D 0%, #1A1D23 100%)' },
  { id: 'obsidian', name: 'Obsidian', desc: 'Deep matte slate', wall: '#090A0C', ledge: 'linear-gradient(180deg, #272B33 0%, #101216 100%)' },
  { id: 'brass', name: 'Brass', desc: 'Warm walnut & bronze', wall: '#13110F', ledge: 'linear-gradient(180deg, #625039 0%, #261E16 100%)' },
  { id: 'frost', name: 'Frost', desc: 'Cool gallery slate', wall: '#12161D', ledge: 'linear-gradient(180deg, #4B5B72 0%, #1D2430 100%)' },
];

interface ShelfClientProps {
  initialData: ProfileShelfPayload;
  routeHandle: string;
  previewPinGameIds: number[];
  signInEnabled: boolean;
}

/**
 * Dual-ring RetroAchievements-style circular progress indicator:
 * - Track: subtle hairline
 * - Base arc (casual/all earned): crisp white (#E5E7EB)
 * - Overlaid arc (hardcore earned): RA warm amber-orange (#F5A623)
 * - Center %: orange if hcPct > 0 && hcPct >= casualPct, white if casualPct > 0, muted at 0%
 */
function DualProgressRing({
  casualPct,
  hardcorePct,
  size = 50,
  stroke = 2.75,
}: {
  casualPct: number;
  hardcorePct: number;
  size?: number;
  stroke?: number;
}) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const clampedCasual = Math.max(0, Math.min(100, casualPct));
  const clampedHc = Math.max(0, Math.min(100, hardcorePct));
  const casualDash = c * (1 - clampedCasual / 100);
  const hcDash = c * (1 - clampedHc / 100);
  const isHcDominant = clampedHc > 0 && clampedHc >= clampedCasual;
  const displayPct = Math.round(isHcDominant ? clampedHc : clampedCasual);
  const textColor = isHcDominant
    ? 'text-[#F5A623]'
    : clampedCasual > 0
      ? 'text-[#F2F3F5]'
      : 'text-[#838A96]';

  return (
    <div className="relative flex shrink-0 items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90" aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth={stroke} />
        {clampedCasual > 0 && (
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke="#E5E7EB"
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={c}
            strokeDashoffset={casualDash}
          />
        )}
        {clampedHc > 0 && (
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke="#F5A623"
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={c}
            strokeDashoffset={hcDash}
          />
        )}
      </svg>
      <span className={`absolute font-mono text-[10px] font-semibold tabular-nums ${textColor}`}>
        {displayPct}%
      </span>
    </div>
  );
}

function getDisplayTrophyKind(t: ShelfTrophy): TrophyVisualKind | null {
  return t.trophyKind ?? t.highestEarnedTier ?? null;
}

function getDisplayTrophyLabel(t: ShelfTrophy): string {
  if (t.trophyKind) return t.trophyLabel;
  if (t.highestEarnedTier) {
    return `${t.highestEarnedTier[0]!.toUpperCase()}${t.highestEarnedTier.slice(1)} tier · In progress`;
  }
  return t.trophyLabel;
}

function getMonogram(username: string): string {
  const caps = username.match(/[A-Z]/g);
  if (caps && caps.length >= 2) return `${caps[0]}${caps[1]}`;
  return username.slice(0, 2).toUpperCase();
}

export function ShelfClient({
  initialData,
  routeHandle,
  previewPinGameIds,
  signInEnabled,
}: ShelfClientProps) {
  const router = useRouter();
  const announce = useAnnounce();
  const { profile } = initialData;

  const [trophies, setTrophies] = useState<ShelfTrophy[]>(initialData.allGames);
  const [page, setPage] = useState(1);
  const [rankInfo, setRankInfo] = useState<{ rank: number | null; totalRanked: number | null }>({
    rank: profile.rank,
    totalRanked: profile.totalRanked,
  });
  // Deterministic default on SSR to avoid hydration mismatches
  const [prefs, setPrefs] = useState<UserPreferences>(GUEST_DEFAULT_PREFS);
  const [tab, setTab] = useState<ShelfTab>(initialData.trophies.length === 0 ? 'progress' : 'all');
  const [searchTerm, setSearchTerm] = useState('');
  const [kindFilter, setKindFilter] = useState<TrophyFilterKind>('all');
  const [consoleFilter, setConsoleFilter] = useState<string>('all');
  const [recentlyActiveOnly, setRecentlyActiveOnly] = useState(false);
  const [filterOpen, setFilterOpen] = useState(false);
  const [appearanceOpen, setAppearanceOpen] = useState(false);
  const [headerSearch, setHeaderSearch] = useState('');
  const [copiedShare, setCopiedShare] = useState(false);
  const [avatarBroken, setAvatarBroken] = useState(false);
  const [focusedGameId, setFocusedGameId] = useState<number | null>(null);
  const [hoveredTooltip, setHoveredTooltip] = useState<{ gameId: number; rect: DOMRect } | null>(null);
  const [inspect3dGameId, setInspect3dGameId] = useState<number | null>(null);
  const [sheetGameId, setSheetGameId] = useState<number | null>(null);
  const [newAwardsCeremony, setNewAwardsCeremony] = useState<ShelfTrophy[]>([]);
  const [gamepadConnected, setGamepadConnected] = useState(false);
  const [signedInUser, setSignedInUser] = useState<string | null>(null);
  const [csrfToken, setCsrfToken] = useState<string | null>(null);
  const [monthlyDelta, setMonthlyDelta] = useState<{ hasSnapshot: boolean; delta: ProgressDelta | null }>({
    hasSnapshot: false,
    delta: null,
  });
  const [isWatching, setIsWatching] = useState(false);
  const [editingShowcase, setEditingShowcase] = useState(false);
  const [easyOnlyProgress, setEasyOnlyProgress] = useState(false);
  const [nowMs, setNowMs] = useState(0);
  const [scrollMargin, setScrollMargin] = useState(0);
  const [isDesktop, setIsDesktop] = useState(true);

  const enrichedRef = useRef<Set<number>>(new Set());
  const boxArtQueuedRef = useRef<Set<number>>(new Set());
  const lastFocusedTriggerRef = useRef<HTMLElement | null>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const isProfileOwner = Boolean(signedInUser && signedInUser.toUpperCase() === profile.ulid.toUpperCase());

  useEffect(() => {
    const updateViewport = () => setIsDesktop(window.innerWidth >= 1024);
    updateViewport();
    window.addEventListener('resize', updateViewport);
    return () => window.removeEventListener('resize', updateViewport);
  }, []);

  useEffect(() => {
    const hydrateTimer = window.setTimeout(() => {
      setNowMs(Date.now());
      setPrefs(getGuestPreferences());

      const latest = initialData.trophies.reduce<string | null>(
        (max, t) => (!max || (t.awardedAt ?? '') > max ? t.awardedAt : max),
        null,
      );
      const lastSeen = getLastSeenAwardedAt(profile.ulid);
      if (lastSeen && latest && latest > lastSeen) {
        const fresh = initialData.trophies.filter((t) => t.awardedAt && t.awardedAt > lastSeen);
        if (fresh.length > 0 && fresh.length <= 12) {
          setNewAwardsCeremony(fresh);
          announce(`${fresh.length} new trophies.`);
        }
      }
      if (latest) setLastSeenAwardedAt(profile.ulid, latest);
    }, 0);

    if (signInEnabled && document.cookie.split(';').some((c) => c.trim() === 'rc_signed_in=1')) {
      fetch('/api/me', { credentials: 'same-origin' })
        .then((r) => (r.ok ? r.json() : null))
        .then((me: { ulid?: string; csrfToken?: string; preferences?: UserPreferences } | null) => {
          if (me?.ulid) {
            setSignedInUser(me.ulid);
            if (me.csrfToken) setCsrfToken(me.csrfToken);
            const isOwner = me.ulid.toUpperCase() === profile.ulid.toUpperCase();
            if (me.preferences && isOwner) {
              setPrefs({
                ...GUEST_DEFAULT_PREFS,
                ...me.preferences,
                chasingGameIds: Array.from(new Set(me.preferences.chasingGameIds ?? [])),
                showcase: {
                  ...GUEST_DEFAULT_PREFS.showcase,
                  ...(me.preferences.showcase ?? {}),
                  pinnedGameIds: Array.from(new Set(me.preferences.showcase?.pinnedGameIds ?? [])),
                },
              });
            }
            if (isOwner && me.csrfToken && !profile.isDemo) {
              fetch('/api/me/snapshots', {
                method: 'POST',
                headers: { 'x-csrf-token': me.csrfToken },
              })
                .then((sr) => (sr.ok ? sr.json() : null))
                .then((sd: { latest?: unknown; delta30d?: ProgressDelta | null } | null) => {
                  if (sd?.latest) {
                    setMonthlyDelta({ hasSnapshot: true, delta: sd.delta30d ?? null });
                  }
                })
                .catch(() => {});
            } else if (!isOwner && !profile.isDemo) {
              fetch('/api/me/watchlist', { credentials: 'same-origin' })
                .then((wr) => (wr.ok ? wr.json() : null))
                .then((wd: { entries?: Array<{ friendUlid: string }> } | null) => {
                  if (wd?.entries?.some((e) => e.friendUlid.toUpperCase() === profile.ulid.toUpperCase())) {
                    setIsWatching(true);
                  }
                })
                .catch(() => {});
            }
          }
        })
        .catch(() => {});
    }

    return () => window.clearTimeout(hydrateTimer);
  }, [initialData.trophies, profile.isDemo, profile.ulid, announce, signInEnabled]);

  useEffect(() => {
    if (profile.rank !== null || profile.isDemo) return;
    const ctrl = new AbortController();
    fetch(`/api/profile/${encodeURIComponent(profile.ulid)}/summary`, { signal: ctrl.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { rank: number | null; totalRanked: number | null } | null) => {
        if (d) setRankInfo({ rank: d.rank, totalRanked: d.totalRanked });
      })
      .catch(() => {});
    return () => ctrl.abort();
  }, [profile.isDemo, profile.rank, profile.ulid]);

  // Dismiss tooltip on scroll so it never drifts away from its tile
  useEffect(() => {
    if (!hoveredTooltip) return;
    const clear = () => setHoveredTooltip(null);
    window.addEventListener('scroll', clear, { passive: true });
    return () => window.removeEventListener('scroll', clear);
  }, [hoveredTooltip]);

  // Pure state updater — never call announce() inside setPrefs!
  const updatePrefs = useCallback(
    (updater: (prev: UserPreferences) => UserPreferences) => {
      setPrefs((prev) => {
        const next = updater(prev);
        saveGuestPreferences(next);
        if (signedInUser && csrfToken) {
          fetch('/api/me/preferences', {
            method: 'PATCH',
            headers: {
              'Content-Type': 'application/json',
              'x-csrf-token': csrfToken,
            },
            body: JSON.stringify({ preferences: next }),
          }).catch(() => {});
        }
        return next;
      });
    },
    [csrfToken, signedInUser],
  );

  const allGamesById = useMemo(() => {
    const map = new Map<number, ShelfTrophy>();
    for (const g of trophies) map.set(g.gameId, g);
    return map;
  }, [trophies]);

  // Strictly deduplicated list of owned games the owner is chasing (ZERO duplicates, ZERO non-owned ghosts)
  const ownedChasingIds = useMemo(
    () => Array.from(new Set(prefs.chasingGameIds)).filter((id) => allGamesById.has(id)),
    [allGamesById, prefs.chasingGameIds],
  );

  const effectiveTab: ShelfTab = tab === 'chasing' && !isProfileOwner ? 'all' : tab;

  // Mastered includes Sapphire, Platinum, AND Beaten (Gold Star)!
  const masteredCount = useMemo(
    () => trophies.filter((t) => t.trophyKind !== null).length,
    [trophies],
  );
  const incompleteCount = useMemo(
    () => trophies.filter((t) => t.trophyKind === null).length,
    [trophies],
  );

  // Progress tab: ALL played games with maxPossible > 0, sorted highest -> lowest completion %
  const progressGames = useMemo(() => {
    const list = trophies
      .filter((t) => t.maxPossible > 0)
      .map((t) => {
        const completionPct = computePercent(t.numAwarded, t.maxPossible) ?? 0;
        const hardcorePct = computePercent(t.numAwardedHardcore, t.maxPossible) ?? 0;
        return {
          ...t,
          completionPct,
          hardcorePct,
          remaining: Math.max(0, t.maxPossible - t.numAwardedHardcore),
        };
      });
    list.sort(
      (a, b) =>
        b.completionPct - a.completionPct ||
        b.hardcorePct - a.hardcorePct ||
        a.remaining - b.remaining ||
        (b.mostRecentAwardedDate ?? '').localeCompare(a.mostRecentAwardedDate ?? ''),
    );
    return list;
  }, [trophies]);

  const filteredProgress = useMemo(() => {
    if (!easyOnlyProgress) return progressGames;
    return progressGames.filter((g) => g.completionPct >= 75 || g.remaining <= 5);
  }, [easyOnlyProgress, progressGames]);

  const filteredTrophies = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    const ninetyDaysAgo = nowMs > 0 ? nowMs - 90 * 86_400_000 : 0;

    const list = trophies.filter((t) => {
      if (effectiveTab === 'mastered' && t.trophyKind === null) return false;
      if (effectiveTab === 'incomplete' && t.trophyKind !== null) return false;
      if (kindFilter !== 'all' && t.trophyKind !== kindFilter) return false;
      if (prefs.defaultMode !== 'all' && t.mode !== prefs.defaultMode) return false;
      if (consoleFilter !== 'all' && String(t.consoleId) !== consoleFilter) return false;
      if (recentlyActiveOnly && ninetyDaysAgo > 0) {
        const ms = Date.parse(t.mostRecentAwardedDate ?? t.awardedAt ?? '');
        if (!Number.isFinite(ms) || ms < ninetyDaysAgo) return false;
      }
      if (q) {
        const hay = `${t.title} ${t.originalTitle} ${t.consoleName} ${t.chips.map((c) => c.label).join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const sorted = [...list];
    switch (prefs.defaultSort) {
      case 'display-order':
        sorted.sort(sortByDisplayOrder);
        break;
      case 'rarest':
        sorted.sort((a, b) => {
          const aPct = a.rarity?.hardcoreMasteryPct ?? 999;
          const bPct = b.rarity?.hardcoreMasteryPct ?? 999;
          if (aPct !== bPct) return aPct - bPct;
          const aProg = a.maxPossible > 0 ? a.numAwardedHardcore / a.maxPossible : 0;
          const bProg = b.maxPossible > 0 ? b.numAwardedHardcore / b.maxPossible : 0;
          return aProg - bProg || a.title.localeCompare(b.title);
        });
        break;
      case 'title':
        sorted.sort((a, b) => a.title.localeCompare(b.title));
        break;
      case 'console':
        sorted.sort((a, b) => a.consoleName.localeCompare(b.consoleName) || a.title.localeCompare(b.title));
        break;
      default:
        sorted.sort(
          (a, b) =>
            (b.awardedAt ?? b.mostRecentAwardedDate ?? '').localeCompare(a.awardedAt ?? a.mostRecentAwardedDate ?? '') ||
            a.title.localeCompare(b.title),
        );
    }
    return sorted;
  }, [consoleFilter, effectiveTab, kindFilter, nowMs, prefs.defaultMode, prefs.defaultSort, recentlyActiveOnly, searchTerm, trophies]);

  const totalPages = Math.max(1, Math.ceil(filteredTrophies.length / GAMES_PER_PAGE));
  const safePage = Math.min(page, totalPages);
  const pagedTrophies = useMemo(() => {
    const start = (safePage - 1) * GAMES_PER_PAGE;
    return filteredTrophies.slice(start, start + GAMES_PER_PAGE);
  }, [filteredTrophies, safePage]);

  const indexByGameId = useMemo(() => {
    const map = new Map<number, number>();
    pagedTrophies.forEach((t, i) => map.set(t.gameId, i));
    return map;
  }, [pagedTrophies]);

  const showcaseIds = useMemo(() => {
    if (previewPinGameIds.length > 0) return Array.from(new Set(previewPinGameIds));
    if (isProfileOwner) {
      return prefs.showcase.pinnedGameIds.length > 0
        ? Array.from(new Set(prefs.showcase.pinnedGameIds))
        : (initialData.ownerShowcase?.pinnedGameIds ?? []);
    }
    return initialData.ownerShowcase?.pinnedGameIds ?? [];
  }, [initialData.ownerShowcase, isProfileOwner, prefs.showcase.pinnedGameIds, previewPinGameIds]);

  const showcaseAchievements = useMemo<PinnedAchievementItem[]>(() => {
    if (isProfileOwner) return prefs.showcase.pinnedAchievements;
    return initialData.ownerShowcase?.pinnedAchievements ?? [];
  }, [initialData.ownerShowcase, isProfileOwner, prefs.showcase.pinnedAchievements]);

  const activeTheme: ShelfTheme =
    isProfileOwner || profile.isDemo || !initialData.ownerShowcase?.theme
      ? prefs.showcase.theme
      : initialData.ownerShowcase.theme;

  const showcaseTrophies = useMemo(() => {
    return showcaseIds
      .map((id) => allGamesById.get(id))
      .filter((t): t is ShelfTrophy => Boolean(t))
      .slice(0, APP_CONFIG.maxSharePins);
  }, [allGamesById, showcaseIds]);

  const hoveredTrophy = useMemo(
    () => (hoveredTooltip ? allGamesById.get(hoveredTooltip.gameId) ?? null : null),
    [allGamesById, hoveredTooltip],
  );

  const inspect3dTrophy = useMemo(
    () => (inspect3dGameId !== null ? allGamesById.get(inspect3dGameId) ?? null : null),
    [allGamesById, inspect3dGameId],
  );

  const sheetTrophy = useMemo(
    () => (sheetGameId !== null ? allGamesById.get(sheetGameId) ?? null : null),
    [allGamesById, sheetGameId],
  );

  // Debounced (260ms) lazy enrichment for hovered tile (rarity + median time)
  useEffect(() => {
    if (!hoveredTrophy || profile.isDemo || enrichedRef.current.has(hoveredTrophy.gameId)) return;
    const ctrl = new AbortController();
    const timer = window.setTimeout(() => {
      enrichedRef.current.add(hoveredTrophy.gameId);
      fetch(`/api/game/${hoveredTrophy.gameId}/enrich`, { signal: ctrl.signal })
        .then((r) => (r.ok ? r.json() : null))
        .then((enriched: Partial<ShelfTrophy> | null) => {
          if (!enriched) return;
          setTrophies((prev) =>
            prev.map((item) =>
              item.gameId === hoveredTrophy.gameId
                ? {
                    ...item,
                    boxArtUrl: enriched.boxArtUrl ?? item.boxArtUrl,
                    accentColor: enriched.accentColor ?? item.accentColor,
                    rarity: enriched.rarity ?? item.rarity,
                    medianTimeToMasterSec: enriched.medianTimeToMasterSec ?? item.medianTimeToMasterSec,
                    medianTimeToBeatSec: enriched.medianTimeToBeatSec ?? item.medianTimeToBeatSec,
                  }
                : item,
            ),
          );
        })
        .catch(() => {
          enrichedRef.current.delete(hoveredTrophy.gameId);
        });
    }, 260);
    return () => {
      window.clearTimeout(timer);
      ctrl.abort();
    };
  }, [hoveredTrophy, profile.isDemo]);

  // Full-width gallery columns: 4 desktop, 3 tablet, 2 mobile!
  const [cols, setCols] = useState(4);
  useEffect(() => {
    const updateCols = () => {
      if (prefs.defaultView === 'list') setCols(1);
      else if (window.innerWidth >= 1024) setCols(4);
      else if (window.innerWidth >= 640) setCols(3);
      else setCols(2);
    };
    updateCols();
    window.addEventListener('resize', updateCols);
    return () => window.removeEventListener('resize', updateCols);
  }, [prefs.defaultView]);

  const defaultGroup = prefs.defaultGroup;
  const rows = useMemo(() => {
    if (defaultGroup === 'none') {
      const out: Array<{ type: 'row'; items: ShelfTrophy[]; key: string }> = [];
      for (let i = 0; i < pagedTrophies.length; i += cols) {
        const slice = pagedTrophies.slice(i, i + cols);
        out.push({ type: 'row', items: slice, key: `r-${slice[0]?.gameId ?? i}` });
      }
      return out;
    }

    const groups = new Map<string, ShelfTrophy[]>();
    for (const t of pagedTrophies) {
      const gKey =
        defaultGroup === 'console'
          ? t.consoleName
          : (t.awardedAt ?? t.mostRecentAwardedDate)
            ? String(new Date((t.awardedAt ?? t.mostRecentAwardedDate)!).getUTCFullYear())
            : 'In progress';
      const arr = groups.get(gKey) ?? [];
      arr.push(t);
      groups.set(gKey, arr);
    }

    const sortedKeys = [...groups.keys()].sort((a, b) =>
      defaultGroup === 'year' ? b.localeCompare(a) : a.localeCompare(b),
    );
    const out: Array<
      | { type: 'header'; label: string; count: number; key: string }
      | { type: 'row'; items: ShelfTrophy[]; key: string }
    > = [];
    for (const label of sortedKeys) {
      const items = groups.get(label) ?? [];
      out.push({ type: 'header', label, count: items.length, key: `h-${label}` });
      for (let i = 0; i < items.length; i += cols) {
        const slice = items.slice(i, i + cols);
        out.push({ type: 'row', items: slice, key: `r-${label}-${slice[0]?.gameId ?? i}` });
      }
    }
    return out;
  }, [cols, pagedTrophies, defaultGroup]);

  useEffect(() => {
    const measure = () => {
      if (listRef.current) setScrollMargin(listRef.current.offsetTop);
    };
    measure();
    window.addEventListener('resize', measure);
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    if (observer && document.body) observer.observe(document.body);
    return () => {
      window.removeEventListener('resize', measure);
      observer?.disconnect();
    };
  }, [effectiveTab, showcaseTrophies.length, newAwardsCeremony.length]);

  const virtualizer = useWindowVirtualizer({
    count: rows.length,
    estimateSize: (idx) => {
      const row = rows[idx];
      if (!row) return 260;
      if (row.type === 'header') return 52;
      return prefs.defaultView === 'list' ? 68 : 260;
    },
    overscan: 4,
    scrollMargin,
  });

  // Load real RA box art + highestEarnedTier (for non-awarded started games with numAwarded > 0)
  const visibleRowIds = virtualizer
    .getVirtualItems()
    .flatMap((v) => {
      const row = rows[v.index];
      return row?.type === 'row' ? row.items.map((item) => item.gameId) : [];
    })
    .join(',');

  useEffect(() => {
    if (profile.isDemo || !visibleRowIds) return;
    if (boxArtQueuedRef.current.size >= 48) return;
    const ids = visibleRowIds
      .split(',')
      .map(Number)
      .filter((id) => Number.isFinite(id) && id > 0 && !boxArtQueuedRef.current.has(id));
    if (ids.length === 0) return;

    const queue = ids
      .map((id) => allGamesById.get(id))
      .filter((item): item is ShelfTrophy => {
        if (!item) return false;
        const needsArt = !item.boxArtUrl;
        const needsTier = !item.trophyKind && item.numAwarded > 0 && item.highestEarnedTier === undefined;
        return needsArt || needsTier;
      })
      .slice(0, 12);
    if (queue.length === 0) return;

    const ctrl = new AbortController();
    let active = true;
    queue.forEach((item) => boxArtQueuedRef.current.add(item.gameId));

    const timer = window.setTimeout(() => {
      const worker = async () => {
        while (active && queue.length > 0) {
          const item = queue.shift();
          if (!item) break;
          const needsTier = !item.trophyKind && item.numAwarded > 0 && item.highestEarnedTier === undefined;
          const query = needsTier
            ? `/api/game/${item.gameId}/enrich?lite=1&handle=${encodeURIComponent(profile.ulid)}`
            : `/api/game/${item.gameId}/enrich?lite=1`;
          try {
            const r = await fetch(query, { signal: ctrl.signal });
            if (!r.ok) continue;
            const lite: {
              boxArtUrl?: string | null;
              accentColor?: string | null;
              highestEarnedTier?: ShelfTrophy['highestEarnedTier'];
            } = await r.json();
            if (!active) continue;
            setTrophies((prev) =>
              prev.map((row) =>
                row.gameId === item.gameId
                  ? {
                      ...row,
                      boxArtUrl: lite.boxArtUrl ?? row.boxArtUrl,
                      accentColor: lite.accentColor ?? row.accentColor,
                      highestEarnedTier:
                        lite.highestEarnedTier !== undefined
                          ? lite.highestEarnedTier
                          : row.highestEarnedTier,
                    }
                  : row,
              ),
            );
          } catch {
            boxArtQueuedRef.current.delete(item.gameId);
          }
        }
      };
      void Promise.all([worker(), worker()]);
    }, 150);

    return () => {
      active = false;
      window.clearTimeout(timer);
      ctrl.abort();
    };
  }, [allGamesById, profile.isDemo, profile.ulid, visibleRowIds]);

  const moveSelection = useCallback(
    (delta: number) => {
      if (pagedTrophies.length === 0) return;
      const idx = focusedGameId !== null ? (indexByGameId.get(focusedGameId) ?? 0) : 0;
      const nextIdx = Math.max(0, Math.min(pagedTrophies.length - 1, idx + delta));
      const target = pagedTrophies[nextIdx];
      if (!target) return;
      setFocusedGameId(target.gameId);
      try {
        window.sessionStorage.setItem(`${FOCUS_RESTORE_KEY}${profile.ulid}`, String(target.gameId));
      } catch {
        // ignore
      }
      const rowIdx = rows.findIndex((r) => r.type === 'row' && r.items.some((i) => i.gameId === target.gameId));
      if (rowIdx >= 0) virtualizer.scrollToIndex(rowIdx, { align: 'auto' });
      announce(`${target.title}, ${getDisplayTrophyLabel(target)}, ${nextIdx + 1} of ${pagedTrophies.length}`);
    },
    [announce, focusedGameId, indexByGameId, pagedTrophies, profile.ulid, rows, virtualizer],
  );

  const openGamePage = useCallback(
    (gameId: number) => {
      try {
        window.sessionStorage.setItem(`${FOCUS_RESTORE_KEY}${profile.ulid}`, String(gameId));
      } catch {
        // ignore
      }
      router.push(`/u/${encodeURIComponent(routeHandle)}/game/${gameId}`);
    },
    [profile.ulid, routeHandle, router],
  );

  useGamepadNav({
    enabled: !filterOpen && !appearanceOpen && sheetGameId === null && inspect3dGameId === null,
    onConnectedChange: setGamepadConnected,
    onAction: (action) => {
      if (action === 'left') moveSelection(-1);
      else if (action === 'right') moveSelection(1);
      else if (action === 'up') moveSelection(-cols);
      else if (action === 'down') moveSelection(cols);
      else if (action === 'confirm' && focusedGameId !== null) openGamePage(focusedGameId);
      else if (action === 'prevTab') setTab((t) => (t === 'progress' ? 'incomplete' : t === 'incomplete' ? 'mastered' : 'all'));
      else if (action === 'nextTab') setTab((t) => (t === 'all' ? 'mastered' : t === 'mastered' ? 'incomplete' : 'progress'));
    },
  });

  // Owner-only chase toggle — strictly checks owned library (allGamesById) & announces outside setPrefs
  const handleToggleChase = (gameId: number) => {
    if (!isProfileOwner || !allGamesById.has(gameId)) return;
    const exists = ownedChasingIds.includes(gameId);
    const nextChasing = exists
      ? ownedChasingIds.filter((id) => id !== gameId)
      : Array.from(new Set([...ownedChasingIds, gameId]));
    updatePrefs((prev) => ({
      ...prev,
      chasingGameIds: nextChasing,
    }));
    announce(exists ? 'Removed from chasing.' : 'Added to chasing.');
  };

  // Owner-only pin toggle — announces outside setPrefs (fixes LiveAnnouncerProvider React crash!)
  const handleTogglePin = (gameId: number) => {
    if (!isProfileOwner || !allGamesById.has(gameId)) return;
    const basePins = Array.from(new Set(prefs.showcase.pinnedGameIds));
    const exists = basePins.includes(gameId);
    const nextPins = exists
      ? basePins.filter((id) => id !== gameId)
      : [...basePins, gameId].slice(0, APP_CONFIG.maxSharePins);
    updatePrefs((prev) => ({
      ...prev,
      showcase: { ...prev.showcase, pinnedGameIds: nextPins },
    }));
    announce(exists ? 'Unpinned.' : 'Pinned.');
  };

  const handleMovePinGame = (index: number, delta: -1 | 1) => {
    if (!isProfileOwner) return;
    updatePrefs((prev) => {
      const base = prev.showcase.pinnedGameIds.length > 0 ? prev.showcase.pinnedGameIds : showcaseIds;
      const next = [...base];
      const target = index + delta;
      if (target < 0 || target >= next.length) return prev;
      [next[index], next[target]] = [next[target]!, next[index]!];
      return { ...prev, showcase: { ...prev.showcase, pinnedGameIds: next } };
    });
  };

  const handleMovePinAch = (index: number, delta: -1 | 1) => {
    if (!isProfileOwner) return;
    updatePrefs((prev) => {
      const source = prev.showcase.pinnedAchievements.length > 0 ? prev.showcase.pinnedAchievements : showcaseAchievements;
      const next = [...source];
      const target = index + delta;
      if (target < 0 || target >= next.length) return prev;
      [next[index], next[target]] = [next[target]!, next[index]!];
      return { ...prev, showcase: { ...prev.showcase, pinnedAchievements: next } };
    });
  };

  const handleUpdateAchNote = (achId: number, gameId: number, note: string) => {
    if (!isProfileOwner) return;
    updatePrefs((prev) => {
      const source = prev.showcase.pinnedAchievements.length > 0 ? prev.showcase.pinnedAchievements : showcaseAchievements;
      return {
        ...prev,
        showcase: {
          ...prev.showcase,
          pinnedAchievements: source.map((item) =>
            item.achievementId === achId && item.gameId === gameId
              ? { ...item, note: note.slice(0, APP_CONFIG.maxShowcaseNoteLen) }
              : item,
          ),
        },
      };
    });
  };

  const handleRemovePinAch = (achId: number, gameId: number) => {
    if (!isProfileOwner) return;
    updatePrefs((prev) => {
      const source = prev.showcase.pinnedAchievements.length > 0 ? prev.showcase.pinnedAchievements : showcaseAchievements;
      return {
        ...prev,
        showcase: {
          ...prev.showcase,
          pinnedAchievements: source.filter(
            (item) => !(item.achievementId === achId && item.gameId === gameId),
          ),
        },
      };
    });
  };

  const handleToggleWatch = async () => {
    if (!signedInUser || !csrfToken || isProfileOwner || profile.isDemo) return;
    if (isWatching) {
      const r = await fetch('/api/me/watchlist', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json', 'x-csrf-token': csrfToken },
        body: JSON.stringify({ friendUlid: profile.ulid }),
      });
      if (r.ok) {
        setIsWatching(false);
        announce('Removed from watchlist.');
      }
    } else {
      const r = await fetch('/api/me/watchlist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-csrf-token': csrfToken },
        body: JSON.stringify({ handle: profile.ulid }),
      });
      if (r.ok) {
        setIsWatching(true);
        announce('Added to watchlist.');
      }
    }
  };

  const handleSignOut = async () => {
    try {
      await fetch('/api/auth/logout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ everywhere: false }),
      });
    } catch {
      // ignore network error; clear client indicator
    }
    setSignedInUser(null);
    announce('Signed out.');
  };

  const handleShare = async () => {
    const pinParam = showcaseIds.length > 0 ? `?pins=${showcaseIds.join(',')}` : '';
    const url = `${window.location.origin}/u/${encodeURIComponent(profile.ulid)}${pinParam}`;
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({ title: `${profile.username} · ${APP_CONFIG.name}`, url });
        return;
      } catch {
        // fallback copy
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopiedShare(true);
      announce('Link copied.');
      window.setTimeout(() => setCopiedShare(false), 1800);
    } catch {
      // ignore
    }
  };

  const handleTileActivate = (trophy: ShelfTrophy, el: HTMLElement | null) => {
    lastFocusedTriggerRef.current = el;
    setFocusedGameId(trophy.gameId);
    setHoveredTooltip(null);
    try {
      window.sessionStorage.setItem(`${FOCUS_RESTORE_KEY}${profile.ulid}`, String(trophy.gameId));
    } catch {
      // ignore
    }
    if (window.innerWidth < 1024) setSheetGameId(trophy.gameId);
    else openGamePage(trophy.gameId);
  };

  const closeSheet = useCallback(() => {
    setSheetGameId(null);
    requestAnimationFrame(() => lastFocusedTriggerRef.current?.focus());
  }, []);

  // Viewport-clamped floating tooltip coordinates on desktop
  const tooltipStyle = useMemo<React.CSSProperties | null>(() => {
    if (!hoveredTooltip || !isDesktop) return null;
    const { rect } = hoveredTooltip;
    const cardW = 280;
    const pad = 12;
    const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
    const left = Math.max(pad, Math.min(vw - cardW - pad, rect.left + rect.width / 2 - cardW / 2));
    const showAbove = rect.top > 240;
    return {
      position: 'fixed',
      left,
      top: showAbove ? undefined : rect.bottom + 10,
      bottom: showAbove ? (typeof window !== 'undefined' ? window.innerHeight - rect.top + 8 : 0) : undefined,
      width: cardW,
      zIndex: 45,
    };
  }, [hoveredTooltip, isDesktop]);

  const tabItems: Array<{ id: ShelfTab; label: string }> = [
    { id: 'all', label: `All (${trophies.length})` },
    { id: 'mastered', label: `Mastered (${masteredCount})` },
    { id: 'incomplete', label: `Incomplete (${incompleteCount})` },
    ...(isProfileOwner ? [{ id: 'chasing' as const, label: `Chasing (${ownedChasingIds.length})` }] : []),
    { id: 'progress', label: `Progress (${progressGames.length})` },
  ];

  const showShelfToolbar = effectiveTab === 'all' || effectiveTab === 'mastered' || effectiveTab === 'incomplete';

  return (
    <div data-shelf-theme={activeTheme} className="shelf-theme-root flex min-h-dvh flex-col">
      {/* Quiet sticky header */}
      <header className="overlay-glass sticky top-0 z-30 border-b border-white/[0.08] px-safe pt-safe">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Wordmark compact />
            {profile.isDemo && <span className="font-mono text-[11px] text-[#838A96]">demo</span>}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              const next = headerSearch.trim();
              if (next) router.push(`/u/${encodeURIComponent(next)}`);
            }}
            className="hidden max-w-[240px] flex-1 sm:block"
          >
            <label htmlFor="header-user-search" className="sr-only">
              Find player
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#838A96]" aria-hidden="true" />
              <input
                id="header-user-search"
                type="text"
                value={headerSearch}
                onChange={(e) => setHeaderSearch(e.target.value)}
                placeholder="Find player"
                className="h-9 w-full rounded-lg border border-white/[0.08] bg-[#17191D] pl-8 pr-3 text-[16px] sm:text-xs text-[#F2F3F5] placeholder:text-[#838A96] focus:border-[#9FB6DA] focus:outline-none"
              />
            </div>
          </form>

          <div className="flex items-center gap-1 sm:gap-2">
            <button
              type="button"
              onClick={() => {
                const next = !prefs.chimeEnabled;
                updatePrefs((p) => ({ ...p, chimeEnabled: next }));
                if (next) playTrophyChime('platinum');
              }}
              aria-label={prefs.chimeEnabled ? 'Mute chime' : 'Enable chime'}
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-md text-[#A4AAB4] hover:bg-white/[0.06] hover:text-[#F2F3F5]"
            >
              {prefs.chimeEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
            </button>
            <Link
              href={`/u/${encodeURIComponent(routeHandle)}/stats`}
              className="hidden min-h-9 items-center px-3 text-xs font-medium text-[#A4AAB4] transition hover:text-[#F2F3F5] sm:inline-flex"
            >
              Stats
            </Link>
            <Link
              href={`/compare?a=${encodeURIComponent(routeHandle)}`}
              className="hidden min-h-9 items-center gap-1 px-2.5 text-xs font-medium text-[#A4AAB4] transition hover:text-[#F2F3F5] lg:inline-flex"
            >
              <ArrowLeftRight className="h-3.5 w-3.5" aria-hidden="true" />
              Compare
            </Link>
            {signedInUser && (
              <Link
                href="/friends"
                className="hidden min-h-9 items-center gap-1 px-2.5 text-xs font-medium text-[#A4AAB4] transition hover:text-[#F2F3F5] lg:inline-flex"
              >
                <Users className="h-3.5 w-3.5" aria-hidden="true" />
                Friends
              </Link>
            )}
            {signInEnabled && (
              signedInUser ? (
                <>
                  <Link
                    href={`/signin?next=${encodeURIComponent(`/u/${routeHandle}`)}`}
                    className="hidden min-h-9 items-center px-2.5 text-xs font-medium text-[#A4AAB4] transition hover:text-[#F2F3F5] md:inline-flex"
                  >
                    Account
                  </Link>
                  <button
                    type="button"
                    onClick={handleSignOut}
                    aria-label="Sign out"
                    title="Sign out"
                    className="inline-flex min-h-9 cursor-pointer items-center gap-1 rounded-md px-2.5 text-xs font-medium text-[#A4AAB4] transition hover:bg-white/[0.06] hover:text-[#F2F3F5]"
                  >
                    <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                    <span className="hidden sm:inline">Sign out</span>
                  </button>
                </>
              ) : (
                <Link
                  href={`/signin?next=${encodeURIComponent(`/u/${routeHandle}`)}`}
                  className="inline-flex min-h-9 items-center px-2.5 text-xs font-medium text-[#A4AAB4] transition hover:text-[#F2F3F5]"
                >
                  Sign in
                </Link>
              )
            )}
            <button
              type="button"
              onClick={handleShare}
              className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-lg bg-[#F2F3F5] px-3.5 text-xs font-medium text-[#111214] transition hover:bg-white"
            >
              {copiedShare ? <Check className="h-3.5 w-3.5" /> : <Share2 className="h-3.5 w-3.5" />}
              <span className="hidden sm:inline">{copiedShare ? 'Copied' : 'Share'}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-safe pt-5 pb-24 lg:pt-10 lg:pb-16">
        {/* Status notices */}
        {(profile.isStale || profile.isRateLimitedFallback) && (
          <p className="mb-6 border-l-2 border-[#DCB65D] pl-3 text-xs text-[#DCB65D]">
            {profile.isRateLimitedFallback ? 'Rate limited — ' : 'Cached — '}
            {Math.max(1, Math.round(profile.dataAgeSec / 60))}m old
          </p>
        )}
        {previewPinGameIds.length > 0 && (
          <p className="mb-6 border-l-2 border-[#9FB6DA] pl-3 text-xs text-[#A4AAB4]">
            Previewing shared pins.
          </p>
        )}

        {newAwardsCeremony.length > 0 && (
          <section className="mb-8 flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] pb-5">
            <p className="text-xs font-medium text-[#F2F3F5]">
              {newAwardsCeremony.length} new since your last visit
            </p>
            <button
              type="button"
              onClick={() => setNewAwardsCeremony([])}
              className="cursor-pointer text-xs text-[#838A96] hover:text-[#F2F3F5]"
            >
              Dismiss
            </button>
          </section>
        )}

        {/* Open, borderless Profile Header */}
        <section className="border-b border-white/[0.08] pb-8">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="flex items-start gap-4">
              <div className="h-14 w-14 shrink-0 overflow-hidden rounded-full bg-[#1B1D22] sm:h-16 sm:w-16">
                {profile.avatarUrl && !avatarBroken ? (
                  <img
                    src={profile.avatarUrl}
                    alt={`${profile.username} avatar`}
                    referrerPolicy="no-referrer"
                    onError={() => setAvatarBroken(true)}
                    className="pixel-art h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-lg font-medium tracking-tight text-[#A4AAB4]">
                    {getMonogram(profile.username)}
                  </div>
                )}
              </div>

              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-3">
                  <h1 className="text-2xl font-semibold tracking-[-0.03em] text-[#F2F3F5] sm:text-3xl [overflow-wrap:anywhere]">
                    {profile.username}
                  </h1>
                  {signedInUser && !isProfileOwner && !profile.isDemo && (
                    <button
                      type="button"
                      onClick={handleToggleWatch}
                      className={`inline-flex min-h-8 cursor-pointer items-center gap-1.5 text-xs transition ${
                        isWatching ? 'text-[#5499F0]' : 'text-[#838A96] hover:text-[#F2F3F5]'
                      }`}
                    >
                      <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
                      {isWatching ? 'Watching' : 'Watch'}
                    </button>
                  )}
                  {!profile.isDemo && (
                    <a
                      href={toRaUserUrl(profile.username)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-8 items-center gap-1 text-xs text-[#838A96] transition hover:text-[#F2F3F5]"
                    >
                      View on RA
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </a>
                  )}
                </div>

                {monthlyDelta.delta &&
                  (monthlyDelta.delta.hardcorePoints !== 0 || monthlyDelta.delta.totalTrophies !== 0) && (
                    <p className="mt-1.5 font-mono text-[11px] text-[#9FB6DA] tabular-nums">
                      Last {monthlyDelta.delta.daysSpan}d:{' '}
                      {monthlyDelta.delta.sapphire >= 0 ? '+' : ''}
                      {monthlyDelta.delta.sapphire} Sapphire ·{' '}
                      {monthlyDelta.delta.hardcorePoints >= 0 ? '+' : ''}
                      {monthlyDelta.delta.hardcorePoints.toLocaleString()} pts
                    </p>
                  )}

                {initialData.ownerShowcase?.equippedTitle?.label && (
                  <p className="mt-0.5 text-xs text-[#9FB6DA]">
                    {initialData.ownerShowcase.equippedTitle.label}
                  </p>
                )}

                {profile.motto && !/^retrocabi-[0-9A-F]{4}-[0-9A-F]{4}$/i.test(profile.motto.trim()) && (
                  <p className="mt-2 max-w-xl text-sm text-[#A4AAB4] [overflow-wrap:anywhere]">
                    {profile.motto}
                  </p>
                )}

                <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#838A96] tabular-nums">
                  <span>
                    <span className="text-[#F2F3F5]">
                      {rankInfo.rank !== null ? `#${rankInfo.rank.toLocaleString()}` : 'Unranked'}
                    </span>
                  </span>
                  <span>
                    <span className="text-[#F2F3F5]">
                      {(profile.hardcorePoints > 0 || profile.casualPoints === 0
                        ? profile.hardcorePoints
                        : profile.casualPoints
                      ).toLocaleString()}
                    </span>{' '}
                    {profile.hardcorePoints > 0 || profile.casualPoints === 0 ? 'pts' : 'casual pts'}
                  </span>
                  {profile.memberSince && (
                    <span>
                      Since <LocalTime iso={profile.memberSince} />
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Quiet typographic mastery & beaten counts (click to filter; dim inactive) */}
            <div className="flex flex-wrap items-center gap-6 sm:gap-8 tabular-nums">
              {[
                { kind: 'sapphire' as const, count: profile.trophyCounts.sapphire, label: 'Sapphire', color: 'text-[#5499F0]' },
                { kind: 'platinum' as const, count: profile.trophyCounts.platinum, label: 'Platinum', color: 'text-[#E8F1FF]' },
                { kind: 'beaten' as const, count: profile.trophyCounts.beaten, label: 'Beaten', color: 'text-[#DCB65D]' },
              ].map((c) => {
                const isSelected = kindFilter === c.kind;
                const dimmed = kindFilter !== 'all' && !isSelected;
                return (
                  <button
                    key={c.kind}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => {
                      setPage(1);
                      setKindFilter((prev) => (prev === c.kind ? 'all' : c.kind));
                    }}
                    className={`cursor-pointer text-left transition ${
                      dimmed ? 'opacity-40 hover:opacity-80' : 'opacity-100 hover:opacity-90'
                    }`}
                  >
                    <p className={`inline-flex items-center gap-1.5 text-xl font-semibold tracking-[-0.02em] ${c.color}`}>
                      {c.kind === 'beaten' && <GoldStarIcon className="h-4 w-4" />}
                      {c.count}
                    </p>
                    <p className="text-[11px] text-[#838A96]">{c.label}</p>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Quiet Showcase row (pinned games + highlighted achievements — owner-editable only!) */}
        {(showcaseTrophies.length > 0 || showcaseAchievements.length > 0) && (
          <section aria-label="Pinned showcase" className="border-b border-white/[0.08] py-4 lg:py-6">
            <div className="flex items-center justify-between gap-3">
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#838A96]">
                <Pin className="h-3 w-3" aria-hidden="true" />
                Pinned
              </span>
              {isProfileOwner && (
                <button
                  type="button"
                  onClick={() => setEditingShowcase((v) => !v)}
                  className="cursor-pointer text-xs text-[#A4AAB4] hover:text-[#F2F3F5]"
                >
                  {editingShowcase ? 'Done' : 'Edit'}
                </button>
              )}
            </div>

            {showcaseTrophies.length > 0 && (
              <div className="mt-3 flex gap-6 overflow-x-auto pb-1 pr-6 snap-x snap-mandatory [mask-image:linear-gradient(90deg,#000_88%,transparent)] lg:[mask-image:none] lg:pr-0">
                {showcaseTrophies.map((t, idx) => {
                  const displayKind = getDisplayTrophyKind(t);
                  return (
                    <div key={`pin-${t.gameId}`} className="snap-start flex shrink-0 items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => openGamePage(t.gameId)}
                        className="group flex cursor-pointer items-center gap-2.5 text-left"
                      >
                        {displayKind ? (
                          <img
                            src={`/trophies/${displayKind}.webp`}
                            alt=""
                            width={40}
                            height={40}
                            className="h-10 w-10 shrink-0 object-contain object-bottom transition group-hover:-translate-y-0.5 lg:h-11 lg:w-11"
                          />
                        ) : null}
                        <div className="min-w-0">
                          <p className="max-w-[190px] truncate text-sm font-medium text-[#F2F3F5] group-hover:underline underline-offset-4 sm:max-w-[260px] lg:max-w-none">
                            {t.title}
                          </p>
                          <p className="text-xs text-[#838A96]">{shortConsoleName(t.consoleName)}</p>
                        </div>
                      </button>
                      {isProfileOwner && editingShowcase && (
                        <div className="flex items-center gap-1 text-[#838A96]">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => handleMovePinGame(idx, -1)}
                            aria-label={`Move ${t.title} left`}
                            className="flex h-7 w-7 cursor-pointer items-center justify-center rounded border border-white/[0.1] hover:text-[#F2F3F5] disabled:opacity-30"
                          >
                            <ArrowLeft className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === showcaseTrophies.length - 1}
                            onClick={() => handleMovePinGame(idx, 1)}
                            aria-label={`Move ${t.title} right`}
                            className="flex h-7 w-7 cursor-pointer items-center justify-center rounded border border-white/[0.1] hover:text-[#F2F3F5] disabled:opacity-30"
                          >
                            <ArrowRight className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleTogglePin(t.gameId)}
                            aria-label={`Unpin ${t.title}`}
                            className="flex h-7 w-7 cursor-pointer items-center justify-center rounded border border-white/[0.1] hover:text-[#E58A8A]"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {showcaseAchievements.length > 0 && (
              <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {showcaseAchievements.map((ach, idx) => (
                  <div
                    key={`pach-${ach.gameId}-${ach.achievementId}`}
                    className="rounded-lg border border-white/[0.08] bg-[#17191D] p-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        href={`/u/${encodeURIComponent(routeHandle)}/game/${ach.gameId}`}
                        className="min-w-0 flex-1 hover:underline"
                      >
                        <p className="truncate text-xs font-semibold text-[#F2F3F5]">
                          {ach.title ?? `Achievement #${ach.achievementId}`}
                        </p>
                        {ach.gameTitle && (
                          <p className="truncate text-[11px] text-[#838A96]">{ach.gameTitle}</p>
                        )}
                      </Link>
                      {isProfileOwner && editingShowcase && (
                        <div className="flex shrink-0 items-center gap-1 text-[#838A96]">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => handleMovePinAch(idx, -1)}
                            aria-label="Move highlight earlier"
                            className="flex h-6 w-6 cursor-pointer items-center justify-center rounded border border-white/[0.1] disabled:opacity-30"
                          >
                            <ArrowLeft className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === showcaseAchievements.length - 1}
                            onClick={() => handleMovePinAch(idx, 1)}
                            aria-label="Move highlight later"
                            className="flex h-6 w-6 cursor-pointer items-center justify-center rounded border border-white/[0.1] disabled:opacity-30"
                          >
                            <ArrowRight className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemovePinAch(ach.achievementId, ach.gameId)}
                            aria-label="Remove highlight"
                            className="flex h-6 w-6 cursor-pointer items-center justify-center rounded border border-white/[0.1] hover:text-[#E58A8A]"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </div>
                      )}
                    </div>
                    {isProfileOwner && editingShowcase ? (
                      <input
                        type="text"
                        value={ach.note ?? ''}
                        maxLength={APP_CONFIG.maxShowcaseNoteLen}
                        onChange={(e) => handleUpdateAchNote(ach.achievementId, ach.gameId, e.target.value)}
                        placeholder="Add a short caption…"
                        aria-label="Edit highlight caption"
                        className="mt-2 h-8 w-full rounded border border-white/[0.12] bg-[#111214] px-2 text-xs text-[#F2F3F5] placeholder:text-[#838A96]"
                      />
                    ) : ach.note ? (
                      <p className="mt-1.5 text-xs text-[#A4AAB4] [overflow-wrap:anywhere]">{ach.note}</p>
                    ) : null}
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* Full-Width Shelf Section */}
        <section aria-label="Shelf" className="mt-6 lg:mt-8">
          {/* Underline tab bar + Filter + dedicated Appearance popover */}
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] pb-3 lg:mb-8 lg:gap-4">
            <div role="tablist" aria-label="Sections" className="flex flex-wrap items-center gap-5 sm:gap-6">
              {tabItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={effectiveTab === item.id}
                  onClick={() => {
                    setPage(1);
                    setHoveredTooltip(null);
                    setTab(item.id);
                  }}
                  className={`relative cursor-pointer pb-1 text-sm font-medium transition ${
                    effectiveTab === item.id
                      ? 'text-[#F2F3F5] after:absolute after:inset-x-0 after:-bottom-[13px] after:h-[1.5px] after:bg-[#F2F3F5]'
                      : 'text-[#838A96] hover:text-[#F2F3F5]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <div className="flex w-full items-center gap-2 sm:w-auto">
              {showShelfToolbar && (
                <>
                  <div className="relative min-w-0 flex-1 sm:w-44 sm:flex-none">
                    <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#838A96]" aria-hidden="true" />
                    <input
                      type="search"
                      value={searchTerm}
                      onChange={(e) => {
                        setPage(1);
                        setSearchTerm(e.target.value);
                      }}
                      placeholder="Filter"
                      aria-label="Filter games on shelf"
                      className="h-9 w-full rounded-lg border border-white/[0.08] bg-[#17191D] pl-8 pr-2.5 text-[16px] sm:text-xs text-[#F2F3F5] placeholder:text-[#838A96] focus:border-[#9FB6DA] focus:outline-none"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => updatePrefs((p) => ({ ...p, defaultView: 'grid' }))}
                    aria-label="Grid view"
                    aria-pressed={prefs.defaultView === 'grid'}
                    className={`flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg border transition ${
                      prefs.defaultView === 'grid'
                        ? 'border-white/[0.16] bg-[#1E2127] text-[#F2F3F5]'
                        : 'border-transparent text-[#838A96] hover:text-[#F2F3F5]'
                    }`}
                  >
                    <Grid2x2 className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => updatePrefs((p) => ({ ...p, defaultView: 'list' }))}
                    aria-label="List view"
                    aria-pressed={prefs.defaultView === 'list'}
                    className={`flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg border transition ${
                      prefs.defaultView === 'list'
                        ? 'border-white/[0.16] bg-[#1E2127] text-[#F2F3F5]'
                        : 'border-transparent text-[#838A96] hover:text-[#F2F3F5]'
                    }`}
                  >
                    <List className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setFilterOpen(true)}
                    aria-label="Sort and filter"
                    className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-white/[0.08] bg-[#17191D] px-3 text-xs font-medium text-[#A4AAB4] transition hover:text-[#F2F3F5]"
                  >
                    <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                    <span className="hidden sm:inline">Filter</span>
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={() => setAppearanceOpen(true)}
                aria-label="Appearance"
                className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-white/[0.08] bg-[#17191D] px-3 text-xs font-medium text-[#A4AAB4] transition hover:text-[#F2F3F5]"
              >
                <Palette className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Appearance</span>
              </button>
            </div>
          </div>

          {gamepadConnected && (
            <p className="mb-4 font-mono text-[10px] text-[#838A96]">
              D-pad move · A open · LB/RB tabs
            </p>
          )}

          {showShelfToolbar && (
            <>
              {filteredTrophies.length === 0 ? (
                <div className="py-20 text-center">
                  <img src="/trophies/sapphire.webp" alt="" className="mx-auto h-24 w-24 object-contain opacity-45" />
                  <p className="mt-4 text-base font-medium text-[#F2F3F5]">
                    {effectiveTab === 'mastered'
                      ? 'No mastery accolades yet'
                      : effectiveTab === 'incomplete'
                        ? 'Every played game is mastered'
                        : trophies.length === 0
                          ? 'No games yet'
                          : 'No matches'}
                  </p>
                  <p className="mt-1.5 text-sm text-[#838A96]">
                    {effectiveTab === 'mastered'
                      ? 'Beat a game (Gold star) or reach 100% in Casual (Platinum) or Hardcore (Sapphire).'
                      : effectiveTab === 'incomplete'
                        ? 'Nothing left unmastered on this shelf.'
                        : trophies.length === 0
                          ? 'Check Progress once you unlock achievements on RetroAchievements.'
                          : 'Try clearing a filter.'}
                  </p>
                  {(searchTerm || kindFilter !== 'all' || consoleFilter !== 'all' || recentlyActiveOnly) && (
                    <button
                      type="button"
                      onClick={() => {
                        setSearchTerm('');
                        setKindFilter('all');
                        setConsoleFilter('all');
                        setRecentlyActiveOnly(false);
                        updatePrefs((p) => ({ ...p, defaultMode: 'all' }));
                      }}
                      className="mt-5 min-h-10 cursor-pointer rounded-lg border border-white/[0.14] px-4 text-xs font-medium text-[#F2F3F5] hover:bg-white/[0.05]"
                    >
                      Clear filters
                    </button>
                  )}
                </div>
              ) : (
                <div ref={listRef} role="region" aria-label="Trophies" className="min-h-[260px]">
                  <div style={{ height: `${virtualizer.getTotalSize()}px`, position: 'relative' }}>
                    {virtualizer.getVirtualItems().map((vRow) => {
                      const row = rows[vRow.index];
                      if (!row) return null;
                      const top = vRow.start - scrollMargin;

                      if (row.type === 'header') {
                        return (
                          <div
                            key={row.key}
                            style={{ position: 'absolute', top: 0, left: 0, width: '100%', transform: `translateY(${top}px)` }}
                            className="flex h-[52px] items-center justify-between border-b border-white/[0.08]"
                          >
                            <h3 className="text-sm font-medium text-[#F2F3F5]">{row.label}</h3>
                            <span className="font-mono text-xs text-[#838A96]">{row.count}</span>
                          </div>
                        );
                      }

                      return (
                        <div
                          key={row.key}
                          style={{ position: 'absolute', top: 0, left: 0, width: '100%', transform: `translateY(${top}px)` }}
                        >
                          {prefs.defaultView === 'list' ? (
                            <div className="divide-y divide-white/[0.06] border-b border-white/[0.06]">
                              {row.items.map((t) => {
                                const displayKind = getDisplayTrophyKind(t);
                                const isFocused = focusedGameId === t.gameId;
                                const pos = (indexByGameId.get(t.gameId) ?? 0) + 1;
                                return (
                                  <button
                                    key={t.gameId}
                                    type="button"
                                    onMouseEnter={(e) => {
                                      setFocusedGameId(t.gameId);
                                      if (isDesktop) setHoveredTooltip({ gameId: t.gameId, rect: e.currentTarget.getBoundingClientRect() });
                                    }}
                                    onMouseLeave={() => setHoveredTooltip(null)}
                                    onFocus={() => setFocusedGameId(t.gameId)}
                                    onKeyDown={(e) => {
                                      if (e.key === 'ArrowDown') { e.preventDefault(); moveSelection(1); }
                                      else if (e.key === 'ArrowUp') { e.preventDefault(); moveSelection(-1); }
                                    }}
                                    onClick={(e) => handleTileActivate(t, e.currentTarget)}
                                    aria-label={`${t.title}, ${t.consoleName}, ${getDisplayTrophyLabel(t)}, item ${pos} of ${pagedTrophies.length}`}
                                    className={`flex w-full min-h-[68px] cursor-pointer items-center gap-4 px-2 py-2.5 text-left transition ${
                                      isFocused ? 'bg-[#17191D]' : 'hover:bg-[#17191D]/60'
                                    }`}
                                  >
                                    {displayKind ? (
                                      <img
                                        src={`/trophies/${displayKind}.webp`}
                                        alt=""
                                        width={40}
                                        height={40}
                                        className="h-10 w-10 shrink-0 object-contain object-bottom"
                                      />
                                    ) : (
                                      <GameCoverTile
                                        title={t.title}
                                        consoleName={t.consoleName}
                                        boxArtUrl={t.boxArtUrl}
                                        iconUrl={t.imageIcon}
                                        accentColor={t.accentColor}
                                        className="h-10 w-8 shrink-0"
                                      />
                                    )}
                                    <div className="min-w-0 flex-1">
                                      <p className="truncate text-sm font-medium text-[#F2F3F5]">{t.title}</p>
                                      <p className="mt-0.5 text-xs text-[#838A96]">
                                        {shortConsoleName(t.consoleName)}
                                        {t.awardedAt && <> · <LocalTime iso={t.awardedAt} /></>}
                                        {!t.trophyKind && t.maxPossible > 0 && <> · {t.numAwarded}/{t.maxPossible}</>}
                                        {t.setUpdated && ' · Updated'}
                                      </p>
                                    </div>
                                    <div className="hidden shrink-0 sm:block">
                                      <TrophyKindChip kind={t.trophyKind} mode={t.mode} compact />
                                    </div>
                                    {prefs.showMasteryNumbers && t.masteryIndex && (
                                      <span className="shrink-0 font-mono text-xs text-[#838A96]">#{t.masteryIndex}</span>
                                    )}
                                  </button>
                                );
                              })}
                            </div>
                          ) : (
                            /* Full-width continuous wall-mounted gallery shelf */
                            <div className="pb-10">
                              <div
                                className="relative z-10 -mb-[10px] grid gap-x-4 px-3 sm:gap-x-7 sm:px-6"
                                style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
                              >
                                {row.items.map((t) => {
                                  const displayKind = getDisplayTrophyKind(t);
                                  const isFocused = focusedGameId === t.gameId;
                                  const pos = (indexByGameId.get(t.gameId) ?? 0) + 1;
                                  return (
                                    <div
                                      key={t.gameId}
                                      className="group relative flex h-[132px] w-full items-end justify-center"
                                      onMouseEnter={(e) => {
                                        setFocusedGameId(t.gameId);
                                        if (isDesktop) setHoveredTooltip({ gameId: t.gameId, rect: e.currentTarget.getBoundingClientRect() });
                                      }}
                                      onMouseLeave={() => setHoveredTooltip(null)}
                                    >
                                      {displayKind && (
                                        <button
                                          type="button"
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            setHoveredTooltip(null);
                                            setInspect3dGameId(t.gameId);
                                          }}
                                          aria-label={`Inspect ${t.title} in 3D`}
                                          title="Inspect 3D trophy"
                                          className="absolute right-1 top-1 z-20 hidden h-7 w-7 cursor-pointer items-center justify-center rounded-md border border-white/[0.12] bg-[#17191D]/90 text-[#A4AAB4] opacity-0 transition hover:text-[#F2F3F5] group-hover:opacity-100 focus-visible:opacity-100 lg:inline-flex"
                                        >
                                          <Rotate3d className="h-3.5 w-3.5" aria-hidden="true" />
                                        </button>
                                      )}
                                      <button
                                        type="button"
                                        onFocus={(e) => {
                                          setFocusedGameId(t.gameId);
                                          if (isDesktop) setHoveredTooltip({ gameId: t.gameId, rect: e.currentTarget.getBoundingClientRect() });
                                        }}
                                        onBlur={() => setHoveredTooltip(null)}
                                        onKeyDown={(e) => {
                                          if (e.key === 'ArrowRight') { e.preventDefault(); moveSelection(1); }
                                          else if (e.key === 'ArrowLeft') { e.preventDefault(); moveSelection(-1); }
                                          else if (e.key === 'ArrowDown') { e.preventDefault(); moveSelection(cols); }
                                          else if (e.key === 'ArrowUp') { e.preventDefault(); moveSelection(-cols); }
                                        }}
                                        onClick={(e) => handleTileActivate(t, e.currentTarget)}
                                        aria-label={`${t.title}, ${t.consoleName}, ${getDisplayTrophyLabel(t)}, item ${pos} of ${pagedTrophies.length}`}
                                        className={`flex h-full w-full cursor-pointer items-end justify-center gap-2 px-0.5 transition duration-200 focus-visible:outline-[#9FB6DA] sm:gap-3 sm:px-1 ${
                                          isFocused ? 'opacity-100' : 'opacity-92 hover:opacity-100'
                                        }`}
                                      >
                                        <GameCoverTile
                                          title={t.title}
                                          consoleName={t.consoleName}
                                          boxArtUrl={t.boxArtUrl}
                                          iconUrl={t.imageIcon}
                                          accentColor={t.accentColor}
                                          className="flex h-[70px] w-[54px] shrink-0 shadow-[0_8px_14px_rgba(0,0,0,0.55)] transition duration-200 group-hover:-translate-y-0.5 sm:h-[96px] sm:w-[72px]"
                                        />
                                        {displayKind && (
                                          <div className="relative flex h-[92px] w-[86px] shrink-0 items-end justify-center sm:h-[116px] sm:w-[110px]">
                                            <div className="trophy-contact-shadow h-[9px] w-[60%] sm:h-[10px]" aria-hidden="true" />
                                            <img
                                              src={`/trophies/${displayKind}.webp`}
                                              alt=""
                                              width={110}
                                              height={110}
                                              loading={vRow.index < 2 ? 'eager' : 'lazy'}
                                              className="relative z-10 h-full w-full object-contain object-bottom drop-shadow-[0_6px_10px_rgba(0,0,0,0.42)] transition duration-200 group-hover:-translate-y-1"
                                            />
                                          </div>
                                        )}
                                      </button>
                                    </div>
                                  );
                                })}
                              </div>

                              <ShelfLedge />

                              <div
                                className="-mt-1 grid gap-x-4 px-3 sm:gap-x-7 sm:px-6"
                                style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
                              >
                                {row.items.map((t) => {
                                  const isFocused = focusedGameId === t.gameId;
                                  return (
                                    <div
                                      key={`lbl-${t.gameId}`}
                                      role="presentation"
                                      onMouseEnter={() => setFocusedGameId(t.gameId)}
                                      onClick={() => handleTileActivate(t, null)}
                                      className="min-w-0 cursor-pointer text-left"
                                    >
                                      <div className="flex items-baseline justify-between gap-2">
                                        <p className={`truncate text-sm font-medium ${isFocused ? 'text-[#F2F3F5]' : 'text-[#D7DBE0]'}`}>
                                          {t.title}
                                        </p>
                                        {prefs.showMasteryNumbers && t.masteryIndex && (
                                          <span className="shrink-0 font-mono text-[11px] text-[#838A96]">#{t.masteryIndex}</span>
                                        )}
                                      </div>
                                      <p className="mt-0.5 text-xs text-[#838A96]">
                                        {shortConsoleName(t.consoleName)}
                                        {!t.trophyKind && t.maxPossible > 0 ? ` · ${t.numAwarded}/${t.maxPossible}` : ''}
                                        {t.setUpdated ? ' · Updated' : ''}
                                      </p>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {totalPages > 1 && (
                <nav aria-label="Pagination" className="mt-6 flex items-center justify-between border-t border-white/[0.08] pt-5 text-xs tabular-nums">
                  <button
                    type="button"
                    disabled={safePage <= 1}
                    onClick={() => {
                      setPage((p) => Math.max(1, p - 1));
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="inline-flex min-h-9 cursor-pointer items-center gap-1 rounded-md border border-white/[0.1] px-3 text-[#F2F3F5] disabled:cursor-not-allowed disabled:opacity-35"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                    Prev
                  </button>
                  <span className="text-[#838A96]">
                    Page <strong className="text-[#F2F3F5]">{safePage}</strong> of {totalPages} · {filteredTrophies.length} games
                  </span>
                  <button
                    type="button"
                    disabled={safePage >= totalPages}
                    onClick={() => {
                      setPage((p) => Math.min(totalPages, p + 1));
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="inline-flex min-h-9 cursor-pointer items-center gap-1 rounded-md border border-white/[0.1] px-3 text-[#F2F3F5] disabled:cursor-not-allowed disabled:opacity-35"
                  >
                    Next
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </nav>
              )}
            </>
          )}

          {/* Progress Tab: ALL played games ordered highest -> lowest % with RA-style dual circle rings */}
          {effectiveTab === 'progress' && (
            <div>
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="inline-flex flex-wrap items-center gap-3 text-[#838A96]">
                  <span>{filteredProgress.length} games</span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-[#F5A623]" aria-hidden="true" />
                    Hardcore
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-[#E5E7EB]" aria-hidden="true" />
                    Casual
                  </span>
                </span>
                <button
                  type="button"
                  aria-pressed={easyOnlyProgress}
                  onClick={() => setEasyOnlyProgress((v) => !v)}
                  className={`cursor-pointer rounded-md border px-2.5 py-1 transition ${
                    easyOnlyProgress
                      ? 'border-[#DCB65D]/60 bg-[#DCB65D]/10 text-[#DCB65D]'
                      : 'border-white/[0.1] text-[#A4AAB4] hover:text-[#F2F3F5]'
                  }`}
                >
                  Easy to finish (≥75% or ≤5 left)
                </button>
              </div>
              <div className="divide-y divide-white/[0.08]">
                {filteredProgress.length === 0 ? (
                  <p className="py-12 text-center text-sm text-[#838A96]">
                    {easyOnlyProgress ? 'No games near completion yet.' : 'No played games with achievements yet.'}
                  </p>
                ) : (
                  filteredProgress.slice(0, 120).map((g) => {
                    const chasing = ownedChasingIds.includes(g.gameId);
                    const displayKind = getDisplayTrophyKind(g);
                    return (
                      <div key={g.gameId} className="flex items-center gap-4 py-3.5">
                        <DualProgressRing casualPct={g.completionPct} hardcorePct={g.hardcorePct} />
                        {displayKind ? (
                          <img
                            src={`/trophies/${displayKind}.webp`}
                            alt=""
                            width={30}
                            height={30}
                            className="hidden h-8 w-8 shrink-0 object-contain object-bottom sm:block"
                          />
                        ) : (
                          <div className="hidden h-8 w-8 shrink-0 sm:block" aria-hidden="true" />
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium text-[#F2F3F5]">{g.title}</p>
                          <p className="text-xs text-[#838A96] tabular-nums">
                            {shortConsoleName(g.consoleName)} · {g.numAwardedHardcore}/{g.maxPossible} HC
                            {g.numAwarded > g.numAwardedHardcore ? ` (${g.numAwarded} all)` : ''}
                            {g.remaining > 0 ? ` · ${g.remaining} left` : ' · Complete'}
                          </p>
                        </div>
                        {isProfileOwner && (
                          <button
                            type="button"
                            onClick={() => handleToggleChase(g.gameId)}
                            aria-label={chasing ? 'Remove from chasing' : 'Chase'}
                            className={`flex h-9 w-9 cursor-pointer items-center justify-center rounded-md ${
                              chasing ? 'text-[#DCB65D]' : 'text-[#838A96] hover:text-[#F2F3F5]'
                            }`}
                          >
                            <Star className={`h-4 w-4 ${chasing ? 'fill-current' : ''}`} />
                          </button>
                        )}
                        <Link
                          href={`/u/${encodeURIComponent(routeHandle)}/game/${g.gameId}`}
                          className="text-xs font-medium text-[#A4AAB4] hover:text-[#F2F3F5]"
                        >
                          Open
                        </Link>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {/* Chasing Tab: OWNER ONLY, strictly deduplicated & verified against owned library */}
          {effectiveTab === 'chasing' && isProfileOwner && (
            <div className="divide-y divide-white/[0.08]">
              {ownedChasingIds.length === 0 ? (
                <p className="py-16 text-center text-sm text-[#838A96]">
                  Star any game in your library from Progress or Game Detail to track it here.
                </p>
              ) : (
                ownedChasingIds.map((id) => {
                  const g = allGamesById.get(id);
                  if (!g) return null;
                  const casualPct = computePercent(g.numAwarded, g.maxPossible) ?? 0;
                  const hcPct = computePercent(g.numAwardedHardcore, g.maxPossible) ?? 0;
                  const remaining = Math.max(0, g.maxPossible - g.numAwardedHardcore);
                  const displayKind = getDisplayTrophyKind(g);
                  return (
                    <div key={`ch-${g.gameId}`} className="flex items-center gap-4 py-4">
                      <DualProgressRing casualPct={casualPct} hardcorePct={hcPct} />
                      {displayKind ? (
                        <img
                          src={`/trophies/${displayKind}.webp`}
                          alt=""
                          width={32}
                          height={32}
                          className="hidden h-8 w-8 shrink-0 object-contain object-bottom sm:block"
                        />
                      ) : null}
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-[#F2F3F5]">{g.title}</p>
                        <p className="text-xs text-[#838A96] tabular-nums">
                          {shortConsoleName(g.consoleName)}
                          {g.maxPossible > 0 ? ` · ${g.numAwardedHardcore}/${g.maxPossible} HC · ${remaining} left` : ''}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleToggleChase(g.gameId)}
                        aria-label={`Remove ${g.title} from chasing`}
                        className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-md text-[#DCB65D] hover:bg-white/[0.06]"
                      >
                        <Star className="h-4 w-4 fill-current" />
                      </button>
                      <Link
                        href={`/u/${encodeURIComponent(routeHandle)}/game/${g.gameId}`}
                        className="text-xs font-medium text-[#F2F3F5]"
                      >
                        Open
                      </Link>
                    </div>
                  );
                })
              )}
            </div>
          )}
        </section>
      </main>

      {/* Desktop floating aesthetic Hover Tooltip (no permanent left column!) */}
      {hoveredTrophy && tooltipStyle && (
        <div
          role="tooltip"
          style={tooltipStyle}
          className="pointer-events-none rounded-xl border border-white/[0.14] bg-[#17191D] p-3.5 shadow-[0_20px_48px_rgba(0,0,0,0.82)]"
        >
          <div className="flex items-start gap-3">
            <GameCoverTile
              title={hoveredTrophy.title}
              consoleName={hoveredTrophy.consoleName}
              boxArtUrl={hoveredTrophy.boxArtUrl}
              iconUrl={hoveredTrophy.imageIcon}
              accentColor={hoveredTrophy.accentColor}
              className="h-16 w-12 shrink-0"
            />
            <div className="min-w-0 flex-1">
              <p className="truncate text-[11px] text-[#838A96]">{shortConsoleName(hoveredTrophy.consoleName)}</p>
              <p className="mt-0.5 text-sm font-semibold leading-snug text-[#F2F3F5] [overflow-wrap:anywhere]">
                {hoveredTrophy.title}
              </p>
              <p
                className={`mt-1 text-[11px] font-medium ${
                  hoveredTrophy.trophyKind === 'sapphire'
                    ? 'text-[#5499F0]'
                    : hoveredTrophy.trophyKind === 'platinum'
                      ? 'text-[#E8F1FF]'
                      : hoveredTrophy.trophyKind === 'beaten' || hoveredTrophy.highestEarnedTier === 'gold'
                        ? 'text-[#DCB65D]'
                        : hoveredTrophy.highestEarnedTier === 'silver'
                          ? 'text-[#BAC3CF]'
                          : hoveredTrophy.highestEarnedTier === 'bronze'
                            ? 'text-[#BE8357]'
                            : 'text-[#838A96]'
                }`}
              >
                {getDisplayTrophyLabel(hoveredTrophy)}
                {prefs.showMasteryNumbers && hoveredTrophy.masteryIndex ? ` · #${hoveredTrophy.masteryIndex}` : ''}
              </p>
            </div>
          </div>
          <dl className="mt-3 space-y-1.5 border-t border-white/[0.08] pt-2.5 text-[11px] tabular-nums">
            {hoveredTrophy.maxPossible > 0 && (
              <div className="flex justify-between gap-2">
                <dt className="text-[#838A96]">Progress</dt>
                <dd className="font-medium text-[#F2F3F5]">
                  {hoveredTrophy.numAwardedHardcore}/{hoveredTrophy.maxPossible} HC
                  {hoveredTrophy.numAwarded > hoveredTrophy.numAwardedHardcore
                    ? ` (+${hoveredTrophy.numAwarded - hoveredTrophy.numAwardedHardcore})`
                    : ''}
                </dd>
              </div>
            )}
            {hoveredTrophy.rarity?.hardcoreMasteryPct !== null &&
              hoveredTrophy.rarity?.hardcoreMasteryPct !== undefined && (
                <div className="flex justify-between gap-2">
                  <dt className="text-[#838A96]">Mastery rate</dt>
                  <dd className="font-medium text-[#F2F3F5]">{hoveredTrophy.rarity.hardcoreMasteryPct.toFixed(2)}%</dd>
                </div>
              )}
            {formatDurationCompact(hoveredTrophy.medianTimeToMasterSec ?? hoveredTrophy.medianTimeToBeatSec) && (
              <div className="flex justify-between gap-2">
                <dt className="text-[#838A96]">Median</dt>
                <dd className="font-medium text-[#F2F3F5]">
                  {formatDurationCompact(hoveredTrophy.medianTimeToMasterSec ?? hoveredTrophy.medianTimeToBeatSec)}
                </dd>
              </div>
            )}
            {hoveredTrophy.awardedAt && (
              <div className="flex justify-between gap-2">
                <dt className="text-[#838A96]">Earned</dt>
                <dd className="text-[#A4AAB4]">
                  <LocalTime iso={hoveredTrophy.awardedAt} />
                </dd>
              </div>
            )}
          </dl>
        </div>
      )}

      {/* Quick 3D Trophy Inspect Modal (Desktop) */}
      {inspect3dTrophy && getDisplayTrophyKind(inspect3dTrophy) && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Inspect ${inspect3dTrophy.title} trophy in 3D`}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setInspect3dGameId(null);
          }}
        >
          <div className="relative w-full max-w-sm rounded-2xl border border-white/[0.12] bg-[#17191D] p-6">
            <button
              type="button"
              onClick={() => setInspect3dGameId(null)}
              aria-label="Close 3D preview"
              className="absolute right-3 top-3 flex h-9 w-9 cursor-pointer items-center justify-center rounded-md text-[#A4AAB4] hover:bg-white/[0.06] hover:text-[#F2F3F5]"
            >
              <X className="h-4 w-4" />
            </button>
            <p className="truncate pr-8 text-xs text-[#838A96]">{shortConsoleName(inspect3dTrophy.consoleName)}</p>
            <h2 className="mt-0.5 truncate pr-8 text-base font-semibold text-[#F2F3F5]">{inspect3dTrophy.title}</h2>
            <div className="mt-4">
              <LazyTrophyStage
                kind={getDisplayTrophyKind(inspect3dTrophy)!}
                title={inspect3dTrophy.title}
                label={getDisplayTrophyLabel(inspect3dTrophy)}
                awardedAt={inspect3dTrophy.awardedAt}
                masteryIndex={inspect3dTrophy.trophyKind ? inspect3dTrophy.masteryIndex : null}
                showMasteryNumber={prefs.showMasteryNumbers}
                priority
              />
            </div>
            <div className="mt-5 flex items-center gap-2">
              <Link
                href={`/u/${encodeURIComponent(routeHandle)}/game/${inspect3dTrophy.gameId}`}
                className="inline-flex min-h-10 flex-1 items-center justify-center gap-2 rounded-lg bg-[#F2F3F5] px-4 text-xs font-semibold text-[#111214]"
              >
                View game
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
              {isProfileOwner && (
                <>
                  <button
                    type="button"
                    onClick={() => handleTogglePin(inspect3dTrophy.gameId)}
                    aria-label={prefs.showcase.pinnedGameIds.includes(inspect3dTrophy.gameId) ? 'Unpin' : 'Pin'}
                    className={`flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-lg border ${
                      prefs.showcase.pinnedGameIds.includes(inspect3dTrophy.gameId)
                        ? 'border-[#9FB6DA]/50 text-[#F2F3F5]'
                        : 'border-white/[0.1] text-[#838A96] hover:text-[#F2F3F5]'
                    }`}
                  >
                    <Pin className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggleChase(inspect3dTrophy.gameId)}
                    aria-label={ownedChasingIds.includes(inspect3dTrophy.gameId) ? 'Remove from chasing' : 'Chase'}
                    className={`flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-lg border ${
                      ownedChasingIds.includes(inspect3dTrophy.gameId)
                        ? 'border-[#DCB65D]/50 text-[#DCB65D]'
                        : 'border-white/[0.1] text-[#838A96] hover:text-[#F2F3F5]'
                    }`}
                  >
                    <Star className={`h-4 w-4 ${ownedChasingIds.includes(inspect3dTrophy.gameId) ? 'fill-current' : ''}`} />
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Mobile thumb-zone bar */}
      <nav
        aria-label="Quick controls"
        className="mobile-bottom-bar overlay-glass fixed inset-x-0 bottom-0 z-30 border-t border-white/[0.08] px-2 pt-2 pb-safe lg:hidden"
      >
        <div className="mx-auto grid max-w-md grid-cols-5 gap-1 text-[10px] font-medium text-[#A4AAB4]">
          <Link href="/" className="flex min-h-11 flex-col items-center justify-center gap-0.5 hover:text-[#F2F3F5]">
            <Search className="h-4 w-4" aria-hidden="true" />
            Search
          </Link>
          <button
            type="button"
            onClick={() => setFilterOpen(true)}
            className="flex min-h-11 cursor-pointer flex-col items-center justify-center gap-0.5 hover:text-[#F2F3F5]"
          >
            <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
            Filter
          </button>
          <button
            type="button"
            onClick={() => setAppearanceOpen(true)}
            className="flex min-h-11 cursor-pointer flex-col items-center justify-center gap-0.5 hover:text-[#F2F3F5]"
          >
            <Palette className="h-4 w-4" aria-hidden="true" />
            Theme
          </button>
          <Link
            href={`/u/${encodeURIComponent(routeHandle)}/stats`}
            className="flex min-h-11 flex-col items-center justify-center gap-0.5 hover:text-[#F2F3F5]"
          >
            <BarChart3 className="h-4 w-4" aria-hidden="true" />
            Stats
          </Link>
          <button
            type="button"
            onClick={handleShare}
            className="flex min-h-11 cursor-pointer flex-col items-center justify-center gap-0.5 hover:text-[#F2F3F5]"
          >
            <Share2 className="h-4 w-4" aria-hidden="true" />
            {copiedShare ? 'Copied' : 'Share'}
          </button>
        </div>
      </nav>

      {/* Dedicated Visual Preferences / Appearance Sheet */}
      {appearanceOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="appearance-title"
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/72 sm:items-center sm:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setAppearanceOpen(false);
          }}
        >
          <div className="w-full max-w-sm rounded-t-2xl border border-white/[0.1] bg-[#17191D] p-5 pb-safe sm:rounded-xl">
            <div className="flex items-center justify-between">
              <h2 id="appearance-title" className="text-base font-semibold text-[#F2F3F5]">
                Appearance
              </h2>
              <button
                type="button"
                onClick={() => setAppearanceOpen(false)}
                aria-label="Close appearance"
                className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-md text-[#A4AAB4] hover:bg-white/[0.06]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-5">
              <p className="mb-2.5 text-xs font-medium text-[#838A96]">Shelf material</p>
              <div className="grid grid-cols-2 gap-2.5">
                {THEME_OPTIONS.map((opt) => {
                  const selected = activeTheme === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      aria-pressed={selected}
                      onClick={() =>
                        updatePrefs((p) => ({
                          ...p,
                          showcase: { ...p.showcase, theme: opt.id },
                        }))
                      }
                      className={`cursor-pointer overflow-hidden rounded-lg border text-left transition ${
                        selected
                          ? 'border-[#9FB6DA] bg-[#1E2127]'
                          : 'border-white/[0.08] bg-[#111214] hover:border-white/[0.18]'
                      }`}
                    >
                      <div className="flex h-10 flex-col justify-end p-1.5" style={{ background: opt.wall }}>
                        <div className="h-2 w-full rounded-[2px]" style={{ background: opt.ledge }} />
                      </div>
                      <div className="px-2.5 py-2">
                        <p className="text-xs font-medium text-[#F2F3F5]">{opt.name}</p>
                        <p className="text-[10px] text-[#838A96]">{opt.desc}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
              {!isProfileOwner && signInEnabled && (
                <p className="mt-2.5 text-[11px] text-[#838A96]">
                  Saved in this browser. Sign in to sync your shelf material across devices.
                </p>
              )}
            </div>

            <div className="mt-5 space-y-2 border-t border-white/[0.08] pt-4">
              <label className="flex min-h-9 cursor-pointer items-center justify-between text-xs text-[#A4AAB4]">
                <span>Show mastery numbers (#)</span>
                <input
                  type="checkbox"
                  checked={prefs.showMasteryNumbers}
                  onChange={(e) => updatePrefs((p) => ({ ...p, showMasteryNumbers: e.target.checked }))}
                  className="h-4 w-4 accent-[#F2F3F5]"
                />
              </label>
              <label className="flex min-h-9 cursor-pointer items-center justify-between text-xs text-[#A4AAB4]">
                <span>Trophy chime sound</span>
                <input
                  type="checkbox"
                  checked={prefs.chimeEnabled}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    updatePrefs((p) => ({ ...p, chimeEnabled: checked }));
                    if (checked) playTrophyChime('platinum');
                  }}
                  className="h-4 w-4 accent-[#F2F3F5]"
                />
              </label>
            </div>

            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => setAppearanceOpen(false)}
                className="min-h-10 cursor-pointer rounded-lg bg-[#F2F3F5] px-5 text-xs font-semibold text-[#111214]"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Sort & Filter Sheet (data filters only — shelf material moved to Appearance) */}
      {filterOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="filter-title"
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/72 sm:items-center sm:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setFilterOpen(false);
          }}
        >
          <div className="w-full max-w-sm rounded-t-2xl border border-white/[0.1] bg-[#17191D] p-5 pb-safe sm:rounded-xl">
            <div className="flex items-center justify-between">
              <h2 id="filter-title" className="text-base font-semibold text-[#F2F3F5]">
                Sort &amp; Filter
              </h2>
              <button
                type="button"
                onClick={() => setFilterOpen(false)}
                aria-label="Close"
                className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-md text-[#A4AAB4] hover:bg-white/[0.06]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-5 space-y-4 text-sm">
              <div>
                <label htmlFor="sort-select" className="mb-1.5 block text-xs text-[#838A96]">Sort</label>
                <select
                  id="sort-select"
                  value={prefs.defaultSort}
                  onChange={(e) => updatePrefs((p) => ({ ...p, defaultSort: e.target.value as UserPreferences['defaultSort'] }))}
                  className="h-10 w-full rounded-lg border border-white/[0.1] bg-[#111214] px-3 text-[16px] sm:text-xs text-[#F2F3F5]"
                >
                  <option value="recent">Recent</option>
                  <option value="display-order">RA display order</option>
                  <option value="rarest">Rarest</option>
                  <option value="title">Title</option>
                  <option value="console">Console</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="mode-select" className="mb-1.5 block text-xs text-[#838A96]">Mode</label>
                  <select
                    id="mode-select"
                    value={prefs.defaultMode}
                    onChange={(e) => updatePrefs((p) => ({ ...p, defaultMode: e.target.value as UserPreferences['defaultMode'] }))}
                    className="h-10 w-full rounded-lg border border-white/[0.1] bg-[#111214] px-3 text-[16px] sm:text-xs text-[#F2F3F5]"
                  >
                    <option value="all">All</option>
                    <option value="hardcore">Hardcore</option>
                    <option value="casual">Casual</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="group-select" className="mb-1.5 block text-xs text-[#838A96]">Group</label>
                  <select
                    id="group-select"
                    value={prefs.defaultGroup}
                    onChange={(e) => updatePrefs((p) => ({ ...p, defaultGroup: e.target.value as UserPreferences['defaultGroup'] }))}
                    className="h-10 w-full rounded-lg border border-white/[0.1] bg-[#111214] px-3 text-[16px] sm:text-xs text-[#F2F3F5]"
                  >
                    <option value="none">None</option>
                    <option value="console">Console</option>
                    <option value="year">Year</option>
                  </select>
                </div>
              </div>
              <div>
                <label htmlFor="console-select" className="mb-1.5 block text-xs text-[#838A96]">Console</label>
                <select
                  id="console-select"
                  value={consoleFilter}
                  onChange={(e) => setConsoleFilter(e.target.value)}
                  className="h-10 w-full rounded-lg border border-white/[0.1] bg-[#111214] px-3 text-[16px] sm:text-xs text-[#F2F3F5]"
                >
                  <option value="all">All ({initialData.consoles.length})</option>
                  {initialData.consoles.map((c) => (
                    <option key={c.id} value={String(c.id)}>
                      {c.name} ({c.count})
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-2 border-t border-white/[0.08] pt-3">
                <label className="flex min-h-9 cursor-pointer items-center justify-between text-xs text-[#A4AAB4]">
                  <span>Active in last 90 days</span>
                  <input type="checkbox" checked={recentlyActiveOnly} onChange={(e) => setRecentlyActiveOnly(e.target.checked)} className="h-4 w-4 accent-[#F2F3F5]" />
                </label>
              </div>
            </div>

            <div className="mt-5 flex gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setKindFilter('all');
                  setConsoleFilter('all');
                  setRecentlyActiveOnly(false);
                  setSearchTerm('');
                  updatePrefs((p) => ({ ...p, defaultMode: 'all', defaultGroup: 'none', defaultSort: 'rarest' }));
                }}
                className="min-h-10 flex-1 cursor-pointer rounded-lg border border-white/[0.1] text-xs font-medium text-[#A4AAB4]"
              >
                Reset
              </button>
              <button
                type="button"
                onClick={() => {
                  setFilterOpen(false);
                  announce(`${filteredTrophies.length} games`);
                }}
                className="min-h-10 flex-1 cursor-pointer rounded-lg bg-[#F2F3F5] text-xs font-semibold text-[#111214]"
              >
                Done ({filteredTrophies.length})
              </button>
            </div>
          </div>
        </div>
      )}

      <FocusSheet
        trophy={sheetTrophy}
        handle={routeHandle}
        canManage={isProfileOwner}
        isChasing={sheetTrophy ? ownedChasingIds.includes(sheetTrophy.gameId) : false}
        onToggleChase={handleToggleChase}
        showMasteryNumber={prefs.showMasteryNumbers}
        onClose={closeSheet}
      />

      <Footer />
    </div>
  );
}
