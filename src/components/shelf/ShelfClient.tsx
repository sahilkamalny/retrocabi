'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useVirtualizer } from '@tanstack/react-virtual';
import {
  ArrowRight,
  BarChart3,
  Bookmark,
  Check,
  Filter,
  Grid2x2,
  List,
  Pin,
  Search,
  Share2,
  Sparkles,
  Star,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { ProfileShelfPayload, ShelfTrophy, UnfinishedGame, UserPreferences } from '@/lib/domain/types';
import { formatDurationCompact, sortByDisplayOrder } from '@/lib/domain/rules';
import {
  getGuestPreferences,
  getLastSeenAwardedAt,
  getSavedHomeProfile,
  isStandalonePwa,
  markStandalonePrompted,
  saveGuestPreferences,
  saveHomeProfile,
  setLastSeenAwardedAt,
  wasStandalonePrompted,
} from '@/lib/client/storage';
import { playTrophyChime } from '@/lib/client/chime';
import { useGamepadNav } from '@/lib/client/useGamepadNav';
import { APP_CONFIG } from '@/lib/config';
import { Wordmark } from '@/components/ui/Wordmark';
import { Footer } from '@/components/ui/Footer';
import { LocalTime } from '@/components/ui/LocalTime';
import { GameCoverTile, shortConsoleName } from '@/components/ui/GameCoverTile';
import { TrophyKindChip } from '@/components/ui/TrophyBadgeIcon';
import { useAnnounce } from '@/components/ui/LiveAnnouncer';
import { LazyTrophyStage } from '@/components/trophy3d/LazyTrophyStage';
import { FocusSheet } from './FocusSheet';

type ShelfTab = 'shelf' | 'chasing' | 'almost';
type TrophyFilterKind = 'all' | 'platinum' | 'completed' | 'gold' | 'silver';

interface ShelfClientProps {
  initialData: ProfileShelfPayload;
  routeHandle: string;
  previewPinGameIds: number[];
  signInEnabled: boolean;
}

const FOCUS_RESTORE_KEY = 'retrocabi:last-focus:';

function ProgressRing({ pct, size = 48, stroke = 3.5, color = '#4C8DFF' }: { pct: number; size?: number; stroke?: number; color?: string }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const dash = c * (1 - Math.max(0, Math.min(100, pct)) / 100);
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90" aria-hidden="true">
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(221,231,243,0.14)" strokeWidth={stroke} />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke={color}
        strokeWidth={stroke}
        strokeLinecap="round"
        strokeDasharray={c}
        strokeDashoffset={dash}
      />
    </svg>
  );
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

  const [trophies, setTrophies] = useState<ShelfTrophy[]>(initialData.trophies);
  const [rankInfo, setRankInfo] = useState<{ rank: number | null; totalRanked: number | null }>({
    rank: profile.rank,
    totalRanked: profile.totalRanked,
  });
  const [prefs, setPrefs] = useState<UserPreferences>(() => getGuestPreferences());
  const [isHome, setIsHome] = useState(false);
  const [showPwaHomePrompt, setShowPwaHomePrompt] = useState(false);
  const [tab, setTab] = useState<ShelfTab>(initialData.trophies.length === 0 ? 'almost' : 'shelf');
  const [searchTerm, setSearchTerm] = useState('');
  const [kindFilter, setKindFilter] = useState<TrophyFilterKind>('all');
  const [consoleFilter, setConsoleFilter] = useState<string>('all');
  const [recentlyActiveOnly, setRecentlyActiveOnly] = useState(false);
  const [filterOpen, setFilterOpen] = useState(false);
  const [headerSearch, setHeaderSearch] = useState('');
  const [copiedShare, setCopiedShare] = useState(false);
  const [avatarBroken, setAvatarBroken] = useState(false);
  const [focusedGameId, setFocusedGameId] = useState<number | null>(initialData.trophies[0]?.gameId ?? null);
  const [sheetGameId, setSheetGameId] = useState<number | null>(null);
  const [newAwardsCeremony, setNewAwardsCeremony] = useState<ShelfTrophy[]>([]);
  const [gamepadConnected, setGamepadConnected] = useState(false);
  const [signedInUser, setSignedInUser] = useState<string | null>(null);

  const enrichedRef = useRef<Set<number>>(new Set());
  const lastFocusedTriggerRef = useRef<HTMLElement | null>(null);
  const listScrollRef = useRef<HTMLDivElement>(null);

  // Hydrate browser preferences, home status, signed-in session, and New-Since-Last-Visit
  useEffect(() => {
    const guest = getGuestPreferences();
    setPrefs(guest);
    const savedHome = getSavedHomeProfile();
    setIsHome(savedHome?.ulid.toUpperCase() === profile.ulid.toUpperCase());

    if (!savedHome && isStandalonePwa() && !wasStandalonePrompted()) {
      setShowPwaHomePrompt(true);
    }

    // Restore focus after returning from a game page
    try {
      const prevId = Number(window.sessionStorage.getItem(`${FOCUS_RESTORE_KEY}${profile.ulid}`));
      if (Number.isFinite(prevId) && prevId > 0) {
        setFocusedGameId(prevId);
      }
    } catch {
      // ignore
    }

    // New since last visit (never on first visit!)
    const latest = initialData.trophies.reduce<string | null>(
      (max, t) => (!max || (t.awardedAt ?? '') > max ? t.awardedAt : max),
      null,
    );
    const lastSeen = getLastSeenAwardedAt(profile.ulid);
    if (lastSeen && latest && latest > lastSeen) {
      const fresh = initialData.trophies.filter((t) => t.awardedAt && t.awardedAt > lastSeen);
      if (fresh.length > 0 && fresh.length <= 12) {
        setNewAwardsCeremony(fresh);
        announce(`${fresh.length} new trophies since your last visit.`);
      }
    }
    if (latest) {
      setLastSeenAwardedAt(profile.ulid, latest);
    }

    // Check optional signed-in account silently
    if (signInEnabled) {
      fetch('/api/me', { credentials: 'same-origin' })
        .then((r) => (r.ok ? r.json() : null))
        .then((me: { ulid?: string; preferences?: UserPreferences } | null) => {
          if (me?.ulid) {
            setSignedInUser(me.ulid);
            if (me.preferences && me.ulid.toUpperCase() === profile.ulid.toUpperCase()) {
              setPrefs(me.preferences);
            }
          }
        })
        .catch(() => {});
    }
  }, [initialData.trophies, profile.ulid, announce, signInEnabled]);

  // Non-blocking Rank fetch (API_GetUserSummary g=0, a=0)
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

  const updatePrefs = useCallback(
    (updater: (prev: UserPreferences) => UserPreferences) => {
      setPrefs((prev) => {
        const next = updater(prev);
        saveGuestPreferences(next);
        if (signedInUser) {
          fetch('/api/me/preferences', {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ preferences: next }),
          }).catch(() => {});
        }
        return next;
      });
    },
    [signedInUser],
  );

  // Filtered & sorted trophies
  const filteredTrophies = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    const ninetyDaysAgo = Date.now() - 90 * 86_400_000;

    let list = trophies.filter((t) => {
      if (tab === 'chasing' && !prefs.chasingGameIds.includes(t.gameId)) return false;
      if (kindFilter !== 'all' && t.trophyKind !== kindFilter) return false;
      if (prefs.defaultMode !== 'all' && t.mode !== prefs.defaultMode) return false;
      if (consoleFilter !== 'all' && String(t.consoleId) !== consoleFilter) return false;
      if (recentlyActiveOnly) {
        const ms = Date.parse(t.mostRecentAwardedDate ?? t.awardedAt ?? '');
        if (!Number.isFinite(ms) || ms < ninetyDaysAgo) return false;
      }
      if (q) {
        const hay = `${t.title} ${t.originalTitle} ${t.consoleName} ${t.chips.map((c) => c.label).join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    list = [...list];
    switch (prefs.defaultSort) {
      case 'display-order':
        list.sort(sortByDisplayOrder);
        break;
      case 'rarest':
        list.sort((a, b) => {
          const ar = a.rarity?.hardcoreMasteryPct ?? 999;
          const br = b.rarity?.hardcoreMasteryPct ?? 999;
          return ar - br || a.title.localeCompare(b.title);
        });
        break;
      case 'title':
        list.sort((a, b) => a.title.localeCompare(b.title));
        break;
      case 'console':
        list.sort((a, b) => a.consoleName.localeCompare(b.consoleName) || a.title.localeCompare(b.title));
        break;
      default:
        list.sort((a, b) => (b.awardedAt ?? '').localeCompare(a.awardedAt ?? '') || a.title.localeCompare(b.title));
    }
    return list;
  }, [consoleFilter, kindFilter, prefs.chasingGameIds, prefs.defaultMode, prefs.defaultSort, recentlyActiveOnly, searchTerm, tab, trophies]);

  const chasingUnfinished: UnfinishedGame[] = useMemo(
    () => initialData.unfinished.filter((u) => prefs.chasingGameIds.includes(u.gameId)),
    [initialData.unfinished, prefs.chasingGameIds],
  );

  // Showcase display (verified preview share pins take priority without overwriting saved owner showcase)
  const showcaseIds = useMemo(() => {
    if (previewPinGameIds.length > 0) return previewPinGameIds;
    if (initialData.ownerShowcase?.pinnedGameIds?.length) return initialData.ownerShowcase.pinnedGameIds;
    return prefs.showcase.pinnedGameIds;
  }, [initialData.ownerShowcase?.pinnedGameIds, prefs.showcase.pinnedGameIds, previewPinGameIds]);

  const showcaseTrophies = useMemo(() => {
    const map = new Map(trophies.map((t) => [t.gameId, t]));
    return showcaseIds.map((id) => map.get(id)).filter((t): t is ShelfTrophy => Boolean(t)).slice(0, APP_CONFIG.maxSharePins);
  }, [showcaseIds, trophies]);

  const focusedTrophy = useMemo(
    () =>
      filteredTrophies.find((t) => t.gameId === focusedGameId) ??
      trophies.find((t) => t.gameId === focusedGameId) ??
      filteredTrophies[0] ??
      null,
    [filteredTrophies, focusedGameId, trophies],
  );

  const sheetTrophy = useMemo(
    () => trophies.find((t) => t.gameId === sheetGameId) ?? null,
    [sheetGameId, trophies],
  );

  // Debounced (300 ms) lazy enrichment for focused trophy — never floods API when holding arrow keys!
  useEffect(() => {
    if (!focusedTrophy || profile.isDemo || enrichedRef.current.has(focusedTrophy.gameId)) return;
    const ctrl = new AbortController();
    const timer = window.setTimeout(() => {
      enrichedRef.current.add(focusedTrophy.gameId);
      fetch(`/api/game/${focusedTrophy.gameId}/enrich`, { signal: ctrl.signal })
        .then((r) => (r.ok ? r.json() : null))
        .then((enriched: Partial<ShelfTrophy> | null) => {
          if (!enriched) return;
          setTrophies((prev) =>
            prev.map((item) =>
              item.gameId === focusedTrophy.gameId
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
          enrichedRef.current.delete(focusedTrophy.gameId);
        });
    }, 300);

    return () => {
      window.clearTimeout(timer);
      ctrl.abort();
    };
  }, [focusedTrophy, profile.isDemo]);

  // Pre-group rows for virtualized rendering (4 cols desktop / 2 cols mobile grid, or 1 col list)
  const [cols, setCols] = useState(4);
  useEffect(() => {
    const updateCols = () => {
      const w = window.innerWidth;
      if (prefs.defaultView === 'list') setCols(1);
      else if (w >= 1280) setCols(4);
      else if (w >= 768) setCols(3);
      else setCols(2);
    };
    updateCols();
    window.addEventListener('resize', updateCols);
    return () => window.removeEventListener('resize', updateCols);
  }, [prefs.defaultView]);

  const rows = useMemo(() => {
    if (prefs.defaultGroup === 'none') {
      const out: Array<{ type: 'row'; items: ShelfTrophy[]; key: string }> = [];
      for (let i = 0; i < filteredTrophies.length; i += cols) {
        const slice = filteredTrophies.slice(i, i + cols);
        out.push({ type: 'row', items: slice, key: `r-${slice[0]?.gameId ?? i}` });
      }
      return out;
    }

    const groups = new Map<string, ShelfTrophy[]>();
    for (const t of filteredTrophies) {
      const gKey =
        prefs.defaultGroup === 'console'
          ? t.consoleName
          : t.awardedAt
            ? String(new Date(t.awardedAt).getUTCFullYear())
            : 'Unknown year';
      const arr = groups.get(gKey) ?? [];
      arr.push(t);
      groups.set(gKey, arr);
    }

    const sortedKeys = [...groups.keys()].sort((a, b) =>
      prefs.defaultGroup === 'year' ? b.localeCompare(a) : a.localeCompare(b),
    );
    const out: Array<{ type: 'header'; label: string; count: number; key: string } | { type: 'row'; items: ShelfTrophy[]; key: string }> = [];
    for (const label of sortedKeys) {
      const items = groups.get(label) ?? [];
      out.push({ type: 'header', label, count: items.length, key: `h-${label}` });
      for (let i = 0; i < items.length; i += cols) {
        const slice = items.slice(i, i + cols);
        out.push({ type: 'row', items: slice, key: `r-${label}-${slice[0]?.gameId ?? i}` });
      }
    }
    return out;
  }, [cols, filteredTrophies, prefs.defaultGroup]);

  const virtualizer = useVirtualizer({
    count: rows.length,
    getScrollElement: () => listScrollRef.current,
    estimateSize: (idx) => {
      const row = rows[idx];
      if (!row) return 220;
      if (row.type === 'header') return 46;
      return prefs.defaultView === 'list' ? 76 : 232;
    },
    overscan: 4,
  });

  // Keyboard & Gamepad shelf navigation
  const moveSelection = useCallback(
    (delta: number) => {
      if (filteredTrophies.length === 0) return;
      const idx = filteredTrophies.findIndex((t) => t.gameId === focusedTrophy?.gameId);
      const nextIdx = Math.max(0, Math.min(filteredTrophies.length - 1, (idx === -1 ? 0 : idx) + delta));
      const target = filteredTrophies[nextIdx];
      if (!target) return;
      setFocusedGameId(target.gameId);
      try {
        window.sessionStorage.setItem(`${FOCUS_RESTORE_KEY}${profile.ulid}`, String(target.gameId));
      } catch {
        // ignore
      }
      const rowIdx = rows.findIndex((r) => r.type === 'row' && r.items.some((i) => i.gameId === target.gameId));
      if (rowIdx >= 0) {
        virtualizer.scrollToIndex(rowIdx, { align: 'auto' });
      }
      announce(`${target.title}, ${target.trophyLabel}, ${nextIdx + 1} of ${filteredTrophies.length}`);
    },
    [announce, filteredTrophies, focusedTrophy?.gameId, profile.ulid, rows, virtualizer],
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
    enabled: !filterOpen && sheetGameId === null,
    onConnectedChange: setGamepadConnected,
    onAction: (action) => {
      if (action === 'left') moveSelection(-1);
      else if (action === 'right') moveSelection(1);
      else if (action === 'up') moveSelection(-cols);
      else if (action === 'down') moveSelection(cols);
      else if (action === 'confirm' && focusedTrophy) openGamePage(focusedTrophy.gameId);
      else if (action === 'prevTab') setTab((t) => (t === 'almost' ? 'chasing' : 'shelf'));
      else if (action === 'nextTab') setTab((t) => (t === 'shelf' ? 'chasing' : 'almost'));
    },
  });

  const handleToggleChase = (gameId: number) => {
    updatePrefs((prev) => {
      const exists = prev.chasingGameIds.includes(gameId);
      announce(exists ? 'Removed from chasing list.' : 'Added to chasing list.');
      return {
        ...prev,
        chasingGameIds: exists
          ? prev.chasingGameIds.filter((id) => id !== gameId)
          : [...prev.chasingGameIds, gameId],
      };
    });
  };

  const handleTogglePin = (gameId: number) => {
    updatePrefs((prev) => {
      const exists = prev.showcase.pinnedGameIds.includes(gameId);
      const nextPins = exists
        ? prev.showcase.pinnedGameIds.filter((id) => id !== gameId)
        : [...prev.showcase.pinnedGameIds, gameId].slice(0, APP_CONFIG.maxSharePins);
      announce(exists ? 'Unpinned from showcase.' : 'Pinned to showcase.');
      return {
        ...prev,
        showcase: { ...prev.showcase, pinnedGameIds: nextPins },
      };
    });
  };

  const handleToggleHome = () => {
    if (isHome) {
      saveHomeProfile(null);
      setIsHome(false);
      announce('Cleared home shelf from this browser.');
    } else {
      saveHomeProfile({ ulid: profile.ulid, username: profile.username });
      setIsHome(true);
      announce(`${profile.username} saved as your home shelf.`);
    }
    setShowPwaHomePrompt(false);
    markStandalonePrompted();
  };

  const handleShare = async () => {
    const pinParam = prefs.showcase.pinnedGameIds.length > 0 ? `?pins=${prefs.showcase.pinnedGameIds.join(',')}` : '';
    const url = `${window.location.origin}/u/${encodeURIComponent(profile.ulid)}${pinParam}`;
    const shareData = {
      title: `${profile.username} · ${APP_CONFIG.name}`,
      text: `${profile.trophyCounts.platinum} Platinum · ${profile.trophyCounts.gold} Gold on RetroAchievements`,
      url,
    };
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share(shareData);
        return;
      } catch {
        // user cancelled or unsupported fallback to copy
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopiedShare(true);
      announce('Share link copied to clipboard.');
      window.setTimeout(() => setCopiedShare(false), 2000);
    } catch {
      // ignore
    }
  };

  const handleTileActivate = (trophy: ShelfTrophy, el: HTMLElement | null) => {
    lastFocusedTriggerRef.current = el;
    setFocusedGameId(trophy.gameId);
    try {
      window.sessionStorage.setItem(`${FOCUS_RESTORE_KEY}${profile.ulid}`, String(trophy.gameId));
    } catch {
      // ignore
    }
    // Touch/narrow viewport opens preview bottom sheet; desktop navigates directly on click
    if (window.innerWidth < 1024) {
      setSheetGameId(trophy.gameId);
    } else {
      openGamePage(trophy.gameId);
    }
  };

  const closeSheet = useCallback(() => {
    setSheetGameId(null);
    requestAnimationFrame(() => {
      lastFocusedTriggerRef.current?.focus();
    });
  }, []);

  const accent =
    focusedTrophy?.accentColor && /^#[0-9a-f]{6}$/i.test(focusedTrophy.accentColor)
      ? focusedTrophy.accentColor
      : '#4C8DFF';

  const medianPreview = focusedTrophy
    ? formatDurationCompact(focusedTrophy.medianTimeToMasterSec ?? focusedTrophy.medianTimeToBeatSec)
    : null;

  return (
    <div
      className="relative flex min-h-dvh flex-col bg-[#0A0F1F]"
      style={{ '--vault-accent': accent } as React.CSSProperties}
    >
      {/* Dynamic blurred accent room wash reacting to focused game */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 transition-colors duration-700"
        style={{
          background: `radial-gradient(ellipse 70% 50% at 18% 18%, color-mix(in srgb, ${accent} 24%, transparent), transparent 68%), radial-gradient(ellipse 55% 45% at 85% 10%, rgba(76, 141, 255, 0.1), transparent 65%)`,
        }}
      />

      {/* Top header */}
      <header className="sticky top-0 z-30 border-b border-white/8 bg-[#0A0F1F]/80 px-safe pt-safe backdrop-blur-xl">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Wordmark compact />
            {profile.isDemo && (
              <span className="rounded-full border border-[#E3B552]/40 bg-[#E3B552]/12 px-2.5 py-0.5 text-[11px] font-medium text-[#F6DFA2]">
                Demo
              </span>
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              const next = headerSearch.trim();
              if (next) router.push(`/u/${encodeURIComponent(next)}`);
            }}
            className="hidden max-w-xs flex-1 sm:block"
          >
            <label htmlFor="header-user-search" className="sr-only">
              Search another RetroAchievements username
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8797B2]" aria-hidden="true" />
              <input
                id="header-user-search"
                type="text"
                value={headerSearch}
                onChange={(e) => setHeaderSearch(e.target.value)}
                placeholder="Look up player…"
                className="h-9 w-full rounded-full border border-white/12 bg-white/5 pl-9 pr-3 text-[16px] sm:text-sm text-[#F0F4FA] placeholder:text-[#8797B2] focus:border-[#4C8DFF] focus:outline-none"
              />
            </div>
          </form>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                updatePrefs((p) => {
                  const next = !p.chimeEnabled;
                  if (next) playTrophyChime('platinum');
                  return { ...p, chimeEnabled: next };
                });
              }}
              aria-label={prefs.chimeEnabled ? 'Mute trophy chime' : 'Enable trophy chime'}
              title={prefs.chimeEnabled ? 'Chime on' : 'Chime off'}
              className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full text-[#B2BFD4] hover:bg-white/8 hover:text-white"
            >
              {prefs.chimeEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
            </button>
            <Link
              href={`/u/${encodeURIComponent(routeHandle)}/stats`}
              className="hidden min-h-10 items-center gap-1.5 rounded-full border border-white/12 bg-white/5 px-3.5 text-sm font-medium text-[#F0F4FA] transition hover:bg-white/10 sm:inline-flex"
            >
              <BarChart3 className="h-4 w-4" aria-hidden="true" />
              Stats
            </Link>
            <button
              type="button"
              onClick={handleShare}
              className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-full bg-[#F0F4FA] px-3.5 text-sm font-semibold text-[#0A0F1F] transition hover:bg-white"
            >
              {copiedShare ? <Check className="h-4 w-4" /> : <Share2 className="h-4 w-4" />}
              <span className="hidden sm:inline">{copiedShare ? 'Copied' : 'Share'}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="relative z-10 mx-auto w-full max-w-7xl flex-1 px-safe py-3.5 pb-24 lg:pb-10">
        {/* Honest status banners */}
        {(profile.isStale || profile.isRateLimitedFallback) && (
          <div className="mb-4 rounded-xl border border-[#E3B552]/35 bg-[#E3B552]/10 px-4 py-2.5 text-xs text-[#F6DFA2]">
            {profile.isRateLimitedFallback
              ? 'RetroAchievements rate limit reached temporarily. '
              : 'Showing cached snapshot while refreshing. '}
            Data age: {Math.max(1, Math.round(profile.dataAgeSec / 60))} min.
          </div>
        )}
        {previewPinGameIds.length > 0 && (
          <div className="mb-4 rounded-xl border border-[#4C8DFF]/35 bg-[#4C8DFF]/10 px-4 py-2.5 text-xs text-[#DCEBFF]">
            Viewing shared showcase pins (verified against earned trophies). Saved owner showcase is unchanged.
          </div>
        )}
        {showPwaHomePrompt && (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#4C8DFF]/35 bg-[#16203A]/90 px-4 py-3 text-xs text-[#DDE7F3]">
            <span>Installed app storage is separate from your browser. Remember {profile.username} as your home shelf?</span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleToggleHome}
                className="min-h-9 cursor-pointer rounded-full bg-[#4C8DFF] px-3.5 font-semibold text-white"
              >
                Remember
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowPwaHomePrompt(false);
                  markStandalonePrompted();
                }}
                className="min-h-9 cursor-pointer rounded-full border border-white/15 px-3.5 text-[#B2BFD4]"
              >
                Not now
              </button>
            </div>
          </div>
        )}

        {/* New since last visit ceremony */}
        {newAwardsCeremony.length > 0 && (
          <section className="mb-5 rounded-2xl border border-[#E3B552]/35 bg-gradient-to-r from-[#16203A]/90 via-[#1E2A4A]/90 to-[#16203A]/90 p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#F6DFA2]">
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                New since your last visit ({newAwardsCeremony.length})
              </div>
              <button
                type="button"
                onClick={() => setNewAwardsCeremony([])}
                className="cursor-pointer rounded-full px-2.5 py-1 text-xs text-[#B2BFD4] hover:bg-white/10"
              >
                Skip
              </button>
            </div>
            <div className="mt-3 flex gap-3 overflow-x-auto pb-1">
              {newAwardsCeremony.map((t) => (
                <button
                  key={t.gameId}
                  type="button"
                  onClick={() => openGamePage(t.gameId)}
                  className="flex shrink-0 cursor-pointer items-center gap-2.5 rounded-xl border border-white/12 bg-black/25 px-3 py-2 text-left hover:border-[#E3B552]/50"
                >
                  <img src={`/trophies/${t.trophyKind}.webp`} alt="" className="h-10 w-10 object-contain" />
                  <div>
                    <p className="text-xs font-semibold text-[#F0F4FA]">{t.title}</p>
                    <p className="text-[11px] text-[#8797B2]">{t.trophyLabel}</p>
                  </div>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* Profile Header */}
        <section className="vault-glass rounded-2xl p-3.5 sm:px-5 sm:py-4">
          <div className="flex flex-col gap-3.5 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-start gap-3.5">
              {/* Avatar */}
              <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-2xl border border-white/18 bg-[#0E162B] sm:h-16 sm:w-16">
                {profile.avatarUrl && !avatarBroken ? (
                  <img
                    src={profile.avatarUrl}
                    alt={`${profile.username} avatar`}
                    referrerPolicy="no-referrer"
                    onError={() => setAvatarBroken(true)}
                    className="pixel-art h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#1F315D] to-[#0A0F1F] font-display text-xl font-semibold text-[#DDE7F3]">
                    {(() => {
                      const caps = profile.username.match(/[A-Z]/g);
                      if (caps && caps.length >= 2) return `${caps[0]}${caps[1]}`;
                      return profile.username.slice(0, 2).toUpperCase();
                    })()}
                  </div>
                )}
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                  <h1 className="font-display text-xl font-semibold tracking-[-0.02em] text-[#F0F4FA] sm:text-2xl [overflow-wrap:anywhere]">
                    {profile.username}
                  </h1>
                  <button
                    type="button"
                    onClick={handleToggleHome}
                    className={`inline-flex min-h-8 cursor-pointer items-center gap-1 rounded-full border px-2.5 text-xs font-medium transition ${
                      isHome
                        ? 'border-[#4C8DFF]/60 bg-[#4C8DFF]/18 text-[#DCEBFF]'
                        : 'border-white/14 bg-white/5 text-[#B2BFD4] hover:text-white'
                    }`}
                  >
                    <Bookmark className={`h-3 w-3 ${isHome ? 'fill-current' : ''}`} aria-hidden="true" />
                    {isHome ? 'Home shelf' : 'This is me'}
                  </button>
                </div>

                {initialData.ownerShowcase?.equippedTitle?.label && (
                  <p className="mt-0.5 text-xs font-medium text-[#9CC2FF]">
                    {initialData.ownerShowcase.equippedTitle.label}
                  </p>
                )}

                {profile.motto && (
                  <p className="mt-1.5 max-w-2xl text-sm text-[#B2BFD4] [overflow-wrap:anywhere]">
                    {profile.motto}
                  </p>
                )}

                <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#8797B2] tabular-nums">
                  <span>
                    Rank:{' '}
                    <strong className="font-medium text-[#F0F4FA]">
                      {rankInfo.rank !== null
                        ? `#${rankInfo.rank.toLocaleString()}${rankInfo.totalRanked ? ` / ${rankInfo.totalRanked.toLocaleString()}` : ''}`
                        : 'Unranked'}
                    </strong>
                  </span>
                  <span>
                    Hardcore <strong className="font-medium text-[#F0F4FA]">{profile.hardcorePoints.toLocaleString()}</strong> pts
                  </span>
                  <span>
                    Casual <strong className="font-medium text-[#DDE7F3]">{profile.casualPoints.toLocaleString()}</strong> pts
                  </span>
                  <span>
                    RetroPoints <strong className="font-medium text-[#DDE7F3]">{profile.retroPoints.toLocaleString()}</strong>
                  </span>
                  {profile.completionPctHardcore !== null && (
                    <span title="Hardcore earned / max possible across started games (excluding hidden awards). Not an official RA metric.">
                      Completion <strong className="font-medium text-[#F0F4FA]">{profile.completionPctHardcore}%</strong> HC
                    </span>
                  )}
                  {profile.memberSince && (
                    <span>
                      Since <LocalTime iso={profile.memberSince} />
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Right: Shelf Level ring + Trophy count row */}
            <div className="flex flex-wrap items-center gap-4 border-t border-white/8 pt-4 lg:border-t-0 lg:pt-0">
              <div
                className="flex items-center gap-3 pr-2"
                title={`Original retrocabi.net shelf level: ${profile.shelfLevel.formulaLabel}. Not an RA or PlayStation level.`}
              >
                <div className="relative flex h-14 w-14 items-center justify-center">
                  <ProgressRing pct={profile.shelfLevel.progressPct} size={56} stroke={4} color="#E3B552" />
                  <span className="absolute font-display text-base font-semibold text-[#F0F4FA] tabular-nums">
                    {profile.shelfLevel.level}
                  </span>
                </div>
                <div className="text-xs leading-tight">
                  <p className="font-medium text-[#F0F4FA]">Shelf level</p>
                  <p className="text-[#8797B2] tabular-nums">{profile.shelfLevel.progressPct}% to {profile.shelfLevel.level + 1}</p>
                </div>
              </div>

              <div className="grid grid-cols-4 gap-2 text-center tabular-nums">
                {[
                  { kind: 'platinum' as const, count: profile.trophyCounts.platinum, label: 'Plat' },
                  { kind: 'completed' as const, count: profile.trophyCounts.completed, label: 'Comp' },
                  { kind: 'gold' as const, count: profile.trophyCounts.gold, label: 'Gold' },
                  { kind: 'silver' as const, count: profile.trophyCounts.silver, label: 'Silv' },
                ].map((c) => (
                  <button
                    key={c.kind}
                    type="button"
                    onClick={() => setKindFilter((prev) => (prev === c.kind ? 'all' : c.kind))}
                    className={`flex min-w-[54px] cursor-pointer flex-col items-center rounded-xl border px-2 py-1.5 transition ${
                      kindFilter === c.kind
                        ? 'border-[#4C8DFF]/60 bg-[#4C8DFF]/15'
                        : 'border-white/8 bg-black/20 hover:bg-white/6'
                    }`}
                  >
                    <span className="font-display text-base font-semibold text-[#F0F4FA]">{c.count}</span>
                    <span className="text-[10px] text-[#8797B2]">{c.label}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Pinned Showcase Row */}
        {showcaseTrophies.length > 0 && (
          <section aria-label="Pinned showcase" className="mt-3.5">
            <div className="flex items-center gap-2.5 overflow-x-auto pb-1 snap-x snap-mandatory scroll-pr-4">
              <span className="inline-flex shrink-0 items-center gap-1.5 pr-1 font-display text-xs font-semibold text-[#B2BFD4]">
                <Pin className="h-3.5 w-3.5 text-[#4C8DFF]" aria-hidden="true" />
                Showcase
              </span>
              {showcaseTrophies.map((t) => (
                <button
                  key={`pin-${t.gameId}`}
                  type="button"
                  onClick={() => openGamePage(t.gameId)}
                  className="vault-glass snap-start flex shrink-0 min-w-[220px] max-w-[260px] cursor-pointer items-center gap-2.5 rounded-xl px-2.5 py-2 text-left transition hover:border-[#4C8DFF]/50"
                >
                  <img
                    src={`/trophies/${t.trophyKind}.webp`}
                    alt=""
                    width={36}
                    height={36}
                    className="h-9 w-9 shrink-0 object-contain"
                  />
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-[#F0F4FA]">{t.title}</p>
                    <p className="truncate text-[10px] text-[#8797B2]">{shortConsoleName(t.consoleName)} · {t.trophyKind === 'platinum' ? 'Mastered' : t.trophyKind === 'completed' ? 'Completed' : t.trophyKind === 'gold' ? 'Beaten HC' : 'Beaten Casual'}</p>
                  </div>
                </button>
              ))}
              {signInEnabled && !signedInUser && (
                <Link href={`/signin?next=${encodeURIComponent(`/u/${routeHandle}`)}`} className="shrink-0 pl-2 text-xs text-[#9CC2FF] hover:underline whitespace-nowrap">
                  Sign in to sync
                </Link>
              )}
            </div>
          </section>
        )}

        {/* Two-zone Console Stage (Desktop) + Vertical Shelf (Mobile) */}
        <div className="mt-4 grid gap-5 lg:grid-cols-[350px_minmax(0,1fr)] xl:grid-cols-[370px_minmax(0,1fr)]">
          {/* Desktop sticky Featured Trophy Stage */}
          <aside className="hidden lg:block">
            <div className="vault-glass sticky top-20 rounded-2xl p-5">
              {focusedTrophy ? (
                <>
                  <LazyTrophyStage
                    kind={focusedTrophy.trophyKind}
                    title={focusedTrophy.title}
                    label={focusedTrophy.trophyLabel}
                    accentColor={focusedTrophy.accentColor}
                    awardedAt={focusedTrophy.awardedAt}
                    masteryIndex={focusedTrophy.masteryIndex}
                    showMasteryNumber={prefs.showMasteryNumbers}
                  />

                  <div className="mt-5 flex items-start gap-3">
                    <GameCoverTile
                      title={focusedTrophy.title}
                      consoleName={focusedTrophy.consoleName}
                      boxArtUrl={focusedTrophy.boxArtUrl}
                      iconUrl={focusedTrophy.imageIcon}
                      accentColor={focusedTrophy.accentColor}
                      className="h-24 w-20 shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-medium text-[#8797B2]">{focusedTrophy.consoleName}</p>
                      <h2 className="mt-0.5 font-display text-lg font-semibold leading-snug text-[#F0F4FA] [overflow-wrap:anywhere]">
                        {focusedTrophy.title}
                      </h2>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        <TrophyKindChip kind={focusedTrophy.trophyKind} compact />
                        {focusedTrophy.setUpdated && (
                          <span className="rounded-full border border-[#E3B552]/40 bg-[#E3B552]/12 px-2 py-0.5 text-[11px] text-[#F6DFA2]">
                            Set updated
                          </span>
                        )}
                        {focusedTrophy.chips.map((c) => (
                          <span
                            key={c.raw}
                            className="rounded-full border border-white/12 bg-white/6 px-2 py-0.5 text-[11px] text-[#DDE7F3]"
                          >
                            {c.label}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Honest stats block */}
                  <div className="mt-4 grid grid-cols-2 gap-2.5 rounded-xl border border-white/8 bg-black/25 p-3 text-xs tabular-nums">
                    <div>
                      <span className="text-[#8797B2]">Hardcore</span>
                      <p className="mt-0.5 font-semibold text-[#F0F4FA]">
                        {focusedTrophy.numAwardedHardcore}/{focusedTrophy.maxPossible}
                      </p>
                    </div>
                    <div>
                      <span className="text-[#8797B2]">All unlocks</span>
                      <p className="mt-0.5 font-semibold text-[#F0F4FA]">
                        {focusedTrophy.numAwarded}/{focusedTrophy.maxPossible}
                      </p>
                    </div>
                    {focusedTrophy.rarity?.hardcoreMasteryPct !== null &&
                      focusedTrophy.rarity?.hardcoreMasteryPct !== undefined && (
                        <div
                          className="col-span-2"
                          title={
                            focusedTrophy.rarity.distinctPlayers
                              ? `${focusedTrophy.rarity.hardcoreMasters ?? 0} of ${focusedTrophy.rarity.distinctPlayers.toLocaleString()} distinct players mastered hardcore`
                              : undefined
                          }
                        >
                          <span className="text-[#8797B2]">Mastery rate (Hardcore)</span>
                          <p className="mt-0.5 font-semibold text-[#F0F4FA]">
                            {focusedTrophy.rarity.hardcoreMasteryPct.toFixed(2)}% · {focusedTrophy.rarity.hardcoreMasteryLabel}
                          </p>
                        </div>
                      )}
                    {medianPreview && (
                      <div className="col-span-2">
                        <span className="text-[#8797B2]">
                          {focusedTrophy.medianTimeToMasterSec ? 'Median time to master' : 'Median time to beat'}
                        </span>
                        <p className="mt-0.5 font-semibold text-[#F0F4FA]">{medianPreview}</p>
                      </div>
                    )}
                  </div>

                  <div className="mt-4 flex items-center gap-2">
                    <Link
                      href={`/u/${encodeURIComponent(routeHandle)}/game/${focusedTrophy.gameId}`}
                      className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-full bg-[#F0F4FA] px-4 text-sm font-semibold text-[#0A0F1F] transition hover:bg-white"
                    >
                      Open trophy list
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                    <button
                      type="button"
                      onClick={() => handleTogglePin(focusedTrophy.gameId)}
                      aria-label={prefs.showcase.pinnedGameIds.includes(focusedTrophy.gameId) ? 'Unpin trophy' : 'Pin trophy to showcase'}
                      className={`flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full border transition ${
                        prefs.showcase.pinnedGameIds.includes(focusedTrophy.gameId)
                          ? 'border-[#4C8DFF]/60 bg-[#4C8DFF]/18 text-[#DCEBFF]'
                          : 'border-white/15 bg-white/5 text-[#B2BFD4] hover:text-white'
                      }`}
                    >
                      <Pin className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleChase(focusedTrophy.gameId)}
                      aria-label={prefs.chasingGameIds.includes(focusedTrophy.gameId) ? 'Remove from chasing' : 'Add to chasing'}
                      className={`flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full border transition ${
                        prefs.chasingGameIds.includes(focusedTrophy.gameId)
                          ? 'border-[#E3B552]/60 bg-[#E3B552]/18 text-[#F6DFA2]'
                          : 'border-white/15 bg-white/5 text-[#B2BFD4] hover:text-white'
                      }`}
                    >
                      <Star className={`h-4 w-4 ${prefs.chasingGameIds.includes(focusedTrophy.gameId) ? 'fill-current' : ''}`} />
                    </button>
                  </div>

                  {gamepadConnected && (
                    <p className="mt-3 text-center font-mono text-[10px] text-[#8797B2]">
                      D-pad Move · Confirm Open · Bumpers Tabs
                    </p>
                  )}
                </>
              ) : (
                <div className="py-12 text-center text-sm text-[#8797B2]">
                  Select a trophy to illuminate it here.
                </div>
              )}
            </div>
          </aside>

          {/* Right column: Shelf Toolbar + Virtualized Glass Shelves */}
          <section aria-label="Trophy cabinet" className="min-w-0">
            {/* Toolbar */}
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2.5">
              <div role="tablist" aria-label="Cabinet sections" className="inline-flex rounded-full border border-white/12 bg-[#0E162B]/80 p-1">
                {[
                  { id: 'shelf' as const, label: `Shelf (${trophies.length})` },
                  { id: 'chasing' as const, label: `Chasing (${prefs.chasingGameIds.length})` },
                  { id: 'almost' as const, label: `Almost (${initialData.unfinished.length})` },
                ].map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={tab === item.id}
                    onClick={() => setTab(item.id)}
                    className={`min-h-9 cursor-pointer rounded-full px-3.5 text-xs font-medium transition ${
                      tab === item.id
                        ? 'bg-[#F0F4FA] text-[#0A0F1F]'
                        : 'text-[#B2BFD4] hover:text-white'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              {tab === 'shelf' && (
                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative min-w-0 flex-1 sm:flex-none">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8797B2]" aria-hidden="true" />
                    <input
                      type="search"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      placeholder="Filter games…"
                      aria-label="Filter games on shelf"
                      className="h-9 w-full min-w-[140px] rounded-full border border-white/12 bg-[#0E162B]/80 pl-8 pr-3 text-[16px] sm:w-44 sm:text-xs text-[#F0F4FA] placeholder:text-[#8797B2] focus:border-[#4C8DFF] focus:outline-none"
                    />
                  </div>
                  <div className="inline-flex rounded-full border border-white/12 bg-[#0E162B]/80 p-0.5">
                    <button
                      type="button"
                      onClick={() => updatePrefs((p) => ({ ...p, defaultView: 'grid' }))}
                      aria-label="Glass shelf grid view"
                      aria-pressed={prefs.defaultView === 'grid'}
                      className={`flex h-8 w-8 cursor-pointer items-center justify-center rounded-full ${
                        prefs.defaultView === 'grid' ? 'bg-white/15 text-white' : 'text-[#8797B2]'
                      }`}
                    >
                      <Grid2x2 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => updatePrefs((p) => ({ ...p, defaultView: 'list' }))}
                      aria-label="Compact vertical list view"
                      aria-pressed={prefs.defaultView === 'list'}
                      className={`flex h-8 w-8 cursor-pointer items-center justify-center rounded-full ${
                        prefs.defaultView === 'list' ? 'bg-white/15 text-white' : 'text-[#8797B2]'
                      }`}
                    >
                      <List className="h-4 w-4" />
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => setFilterOpen(true)}
                    className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full border border-white/12 bg-[#0E162B]/80 px-3 text-xs font-medium text-[#DDE7F3] hover:bg-white/10"
                  >
                    <Filter className="h-3.5 w-3.5" aria-hidden="true" />
                    Sort & Filter
                  </button>
                </div>
              )}
            </div>

            {/* Active Shelf Tab */}
            {tab === 'shelf' && (
              <>
                {filteredTrophies.length === 0 ? (
                  <div className="vault-glass rounded-2xl px-6 py-12 text-center">
                    <img src="/trophies/completed.webp" alt="" className="mx-auto h-24 w-24 object-contain opacity-45" />
                    <h3 className="mt-3 font-display text-lg font-semibold text-[#F0F4FA]">
                      {trophies.length === 0 ? 'First trophy incoming' : 'No trophies match these filters'}
                    </h3>
                    <p className="mx-auto mt-1.5 max-w-md text-sm text-[#B2BFD4]">
                      {trophies.length === 0
                        ? 'This cabinet has no earned awards yet—check the Almost there tab to see the games closest to completion.'
                        : 'Clear a filter or try another search term.'}
                    </p>
                    <div className="mt-5 flex justify-center gap-2.5">
                      {trophies.length === 0 ? (
                        <button
                          type="button"
                          onClick={() => setTab('almost')}
                          className="min-h-11 cursor-pointer rounded-full bg-[#F0F4FA] px-5 text-sm font-semibold text-[#0A0F1F]"
                        >
                          See Almost there
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setSearchTerm('');
                            setKindFilter('all');
                            setConsoleFilter('all');
                            setRecentlyActiveOnly(false);
                            updatePrefs((p) => ({ ...p, defaultMode: 'all' }));
                          }}
                          className="min-h-11 cursor-pointer rounded-full border border-white/18 bg-white/6 px-5 text-sm font-medium text-[#F0F4FA]"
                        >
                          Clear filters
                        </button>
                      )}
                    </div>
                  </div>
                ) : (
                  <div
                    ref={listScrollRef}
                    className="max-h-[calc(100dvh-210px)] min-h-[360px] overflow-y-auto pr-1"
                    role="region"
                    aria-label="Trophy shelf items"
                  >
                    <div style={{ height: `${virtualizer.getTotalSize()}px`, position: 'relative' }}>
                      {virtualizer.getVirtualItems().map((vRow) => {
                        const row = rows[vRow.index];
                        if (!row) return null;

                        if (row.type === 'header') {
                          return (
                            <div
                              key={row.key}
                              style={{
                                position: 'absolute',
                                top: 0,
                                left: 0,
                                width: '100%',
                                transform: `translateY(${vRow.start}px)`,
                              }}
                              className="flex h-[46px] items-center justify-between border-b border-white/8 px-1"
                            >
                              <h3 className="font-display text-sm font-semibold text-[#DDE7F3]">{row.label}</h3>
                              <span className="font-mono text-xs text-[#8797B2]">{row.count}</span>
                            </div>
                          );
                        }

                        return (
                          <div
                            key={row.key}
                            style={{
                              position: 'absolute',
                              top: 0,
                              left: 0,
                              width: '100%',
                              transform: `translateY(${vRow.start}px)`,
                            }}
                            className="pb-4"
                          >
                            {prefs.defaultView === 'list' ? (
                              <div className="space-y-2">
                                {row.items.map((t) => {
                                  const isFocused = focusedTrophy?.gameId === t.gameId;
                                  const pos = filteredTrophies.findIndex((i) => i.gameId === t.gameId) + 1;
                                  return (
                                    <button
                                      key={t.gameId}
                                      type="button"
                                      onMouseEnter={() => setFocusedGameId(t.gameId)}
                                      onFocus={() => setFocusedGameId(t.gameId)}
                                      onKeyDown={(e) => {
                                        if (e.key === 'ArrowDown') { e.preventDefault(); moveSelection(1); }
                                        else if (e.key === 'ArrowUp') { e.preventDefault(); moveSelection(-1); }
                                      }}
                                      onClick={(e) => handleTileActivate(t, e.currentTarget)}
                                      aria-label={`${t.title}, ${t.consoleName}, ${t.trophyLabel}, item ${pos} of ${filteredTrophies.length}`}
                                      className={`flex w-full min-h-16 cursor-pointer items-center gap-3 rounded-xl border px-3 py-2 text-left transition ${
                                        isFocused
                                          ? 'border-[#4C8DFF]/65 bg-[#16203A]/90'
                                          : 'border-white/8 bg-[#0E162B]/65 hover:border-white/20'
                                      }`}
                                    >
                                      <img
                                        src={`/trophies/${t.trophyKind}.webp`}
                                        alt=""
                                        width={40}
                                        height={40}
                                        className="h-10 w-10 shrink-0 object-contain"
                                      />
                                      <div className="min-w-0 flex-1">
                                        <p className="truncate text-sm font-semibold text-[#F0F4FA]">{t.title}</p>
                                        <p className="text-xs text-[#8797B2]">
                                          {shortConsoleName(t.consoleName)}
                                          {t.awardedAt && (
                                            <> · <LocalTime iso={t.awardedAt} /></>
                                          )}
                                          {t.setUpdated && ' · Set updated'}
                                        </p>
                                      </div>
                                      <div className="hidden shrink-0 sm:block">
                                        <TrophyKindChip kind={t.trophyKind} compact />
                                      </div>
                                      {prefs.showMasteryNumbers && t.masteryIndex && (
                                        <span className="shrink-0 font-mono text-xs text-[#8797B2]">#{t.masteryIndex}</span>
                                      )}
                                    </button>
                                  );
                                })}
                              </div>
                            ) : (
                              /* Physical Lit Glass Shelf Row */
                              <div>
                                <div
                                  className="grid gap-3 px-1 pb-2"
                                  style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
                                >
                                  {row.items.map((t) => {
                                    const isFocused = focusedTrophy?.gameId === t.gameId;
                                    const pos = filteredTrophies.findIndex((i) => i.gameId === t.gameId) + 1;
                                    return (
                                      <button
                                        key={t.gameId}
                                        type="button"
                                        onMouseEnter={() => setFocusedGameId(t.gameId)}
                                        onFocus={() => setFocusedGameId(t.gameId)}
                                        onKeyDown={(e) => {
                                          if (e.key === 'ArrowRight') { e.preventDefault(); moveSelection(1); }
                                          else if (e.key === 'ArrowLeft') { e.preventDefault(); moveSelection(-1); }
                                          else if (e.key === 'ArrowDown') { e.preventDefault(); moveSelection(cols); }
                                          else if (e.key === 'ArrowUp') { e.preventDefault(); moveSelection(-cols); }
                                        }}
                                        onClick={(e) => handleTileActivate(t, e.currentTarget)}
                                        aria-label={`${t.title}, ${t.consoleName}, ${t.trophyLabel}, item ${pos} of ${filteredTrophies.length}`}
                                        className={`group relative flex cursor-pointer flex-col items-center rounded-xl px-2 pt-3 pb-1 text-center transition duration-200 focus-visible:outline-[#4C8DFF] ${
                                          isFocused ? '-translate-y-1.5' : 'hover:-translate-y-1'
                                        }`}
                                      >
                                        {isFocused && (
                                          <div
                                            aria-hidden="true"
                                            className="pointer-events-none absolute inset-x-2 top-3 bottom-6 rounded-full opacity-30 blur-2xl"
                                            style={{ backgroundColor: t.accentColor ?? '#4C8DFF' }}
                                          />
                                        )}
                                        <div className="relative flex h-28 w-full items-end justify-center">
                                          <GameCoverTile
                                            title={t.title}
                                            consoleName={t.consoleName}
                                            boxArtUrl={t.boxArtUrl}
                                            iconUrl={t.imageIcon}
                                            accentColor={t.accentColor}
                                            className="h-24 w-[72px] -mr-5 shadow-[0_14px_24px_rgba(0,0,0,0.75)] transition group-hover:-rotate-1"
                                          />
                                          <img
                                            src={`/trophies/${t.trophyKind}.webp`}
                                            alt=""
                                            width={92}
                                            height={92}
                                            loading="lazy"
                                            className="relative z-10 h-24 w-20 object-contain drop-shadow-[0_16px_22px_rgba(0,0,0,0.9)]"
                                          />
                                          {prefs.showMasteryNumbers && t.masteryIndex && (
                                            <span className="absolute left-1 top-0 z-20 rounded bg-black/65 px-1.5 py-0.5 font-mono text-[10px] font-medium text-[#DDE7F3] backdrop-blur-xs">
                                              #{t.masteryIndex}
                                            </span>
                                          )}
                                          {t.setUpdated && (
                                            <span
                                              title="Achievement set was updated after this trophy was earned"
                                              className="absolute right-1 top-0 z-20 rounded bg-[#E3B552]/20 px-1.5 py-0.5 text-[9px] font-semibold text-[#F6DFA2] ring-1 ring-[#E3B552]/40"
                                            >
                                              Upd.
                                            </span>
                                          )}
                                        </div>
                                        <p className="mt-2 line-clamp-1 w-full text-xs font-medium text-[#F0F4FA] [overflow-wrap:anywhere]">
                                          {t.title}
                                        </p>
                                        <p className="mt-0.5 text-[10px] text-[#8797B2]">
                                          {shortConsoleName(t.consoleName)} · {t.trophyKind === 'platinum' ? 'Plat' : t.trophyKind === 'completed' ? 'Comp' : t.trophyKind === 'gold' ? 'Gold' : 'Silv'}
                                        </p>
                                      </button>
                                    );
                                  })}
                                </div>
                                <div className="shelf-ledge w-full" aria-hidden="true" />
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </>
            )}

            {/* Almost There & Trophy Advisor */}
            {tab === 'almost' && (
              <div className="space-y-3">
                <p className="text-xs text-[#B2BFD4]">
                  Games closest to mastery — unfinished items stay off the main trophy shelf as unlit pedestals.
                </p>
                {initialData.unfinished.length === 0 ? (
                  <div className="vault-glass rounded-2xl p-8 text-center text-sm text-[#B2BFD4]">
                    No unfinished games found.
                  </div>
                ) : (
                  <div className="grid gap-3 sm:grid-cols-2">
                    {initialData.unfinished.slice(0, 40).map((u) => {
                      const chasing = prefs.chasingGameIds.includes(u.gameId);
                      return (
                        <div
                          key={u.gameId}
                          className="vault-glass flex items-center gap-3.5 rounded-2xl p-3.5"
                        >
                          <div className="relative flex h-14 w-14 shrink-0 items-center justify-center">
                            <ProgressRing pct={u.hardcorePct} size={56} stroke={4} color={u.hardcorePct >= 80 ? '#E3B552' : '#4C8DFF'} />
                            <span className="absolute font-mono text-[11px] font-semibold text-[#F0F4FA] tabular-nums">
                              {Math.round(u.hardcorePct)}%
                            </span>
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-semibold text-[#F0F4FA]">{u.title}</p>
                            <p className="text-xs text-[#8797B2]">{u.consoleName}</p>
                            <p className="mt-1 text-xs text-[#B2BFD4] tabular-nums">
                              {u.remaining} left for Platinum ({u.numAwardedHardcore}/{u.maxPossible} HC)
                            </p>
                          </div>
                          <div className="flex shrink-0 flex-col gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleToggleChase(u.gameId)}
                              aria-label={chasing ? 'Remove from chasing' : 'Chase next'}
                              className={`flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border ${
                                chasing ? 'border-[#E3B552]/60 bg-[#E3B552]/18 text-[#F6DFA2]' : 'border-white/12 bg-white/5 text-[#8797B2]'
                              }`}
                            >
                              <Star className={`h-4 w-4 ${chasing ? 'fill-current' : ''}`} />
                            </button>
                            <Link
                              href={`/u/${encodeURIComponent(routeHandle)}/game/${u.gameId}`}
                              aria-label={`Open ${u.title}`}
                              className="flex h-9 w-9 items-center justify-center rounded-full border border-white/12 bg-white/5 text-[#DDE7F3]"
                            >
                              <ArrowRight className="h-4 w-4" />
                            </Link>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* Chasing List */}
            {tab === 'chasing' && (
              <div className="space-y-3">
                {chasingUnfinished.length === 0 && filteredTrophies.length === 0 ? (
                  <div className="vault-glass rounded-2xl p-8 text-center">
                    <Star className="mx-auto h-7 w-7 text-[#8797B2]" aria-hidden="true" />
                    <p className="mt-3 text-sm font-medium text-[#F0F4FA]">Your chasing list is empty</p>
                    <p className="mt-1 text-xs text-[#B2BFD4]">Tap the star on any trophy or Almost there game to keep it front and center.</p>
                  </div>
                ) : (
                  <div className="grid gap-3 sm:grid-cols-2">
                    {chasingUnfinished.map((u) => (
                      <div key={`ch-${u.gameId}`} className="vault-glass flex items-center gap-3.5 rounded-2xl p-3.5">
                        <div className="relative flex h-14 w-14 shrink-0 items-center justify-center">
                          <ProgressRing pct={u.hardcorePct} size={56} stroke={4} color="#E3B552" />
                          <span className="absolute font-mono text-[11px] font-semibold text-[#F0F4FA] tabular-nums">
                            {Math.round(u.hardcorePct)}%
                          </span>
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-[#F0F4FA]">{u.title}</p>
                          <p className="text-xs text-[#B2BFD4] tabular-nums">{u.remaining} left · {u.consoleName}</p>
                        </div>
                        <Link
                          href={`/u/${encodeURIComponent(routeHandle)}/game/${u.gameId}`}
                          className="inline-flex min-h-9 items-center rounded-full bg-white/10 px-3 text-xs font-medium text-[#F0F4FA]"
                        >
                          Open
                        </Link>
                      </div>
                    ))}
                    {trophies
                      .filter((t) => prefs.chasingGameIds.includes(t.gameId))
                      .map((t) => (
                        <div key={`cht-${t.gameId}`} className="vault-glass flex items-center gap-3.5 rounded-2xl p-3.5">
                          <img src={`/trophies/${t.trophyKind}.webp`} alt="" className="h-12 w-12 object-contain" />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-semibold text-[#F0F4FA]">{t.title}</p>
                            <p className="text-xs text-[#8797B2]">{t.trophyLabel}</p>
                          </div>
                          <Link
                            href={`/u/${encodeURIComponent(routeHandle)}/game/${t.gameId}`}
                            className="inline-flex min-h-9 items-center rounded-full bg-white/10 px-3 text-xs font-medium text-[#F0F4FA]"
                          >
                            Open
                          </Link>
                        </div>
                      ))}
                  </div>
                )}
              </div>
            )}
          </section>
        </div>
      </main>

      {/* Mobile thumb-zone bottom bar (hidden on short landscape viewports so shelves stay unobstructed) */}
      <nav
        aria-label="Quick controls"
        className="mobile-bottom-bar fixed inset-x-0 bottom-0 z-30 border-t border-white/12 bg-[#0A0F1F]/92 px-4 pt-2 pb-safe backdrop-blur-xl lg:hidden"
      >
        <div className="mx-auto grid max-w-md grid-cols-4 gap-1 text-[11px] font-medium text-[#B2BFD4]">
          <Link href="/" className="flex min-h-11 flex-col items-center justify-center gap-0.5 hover:text-white">
            <Search className="h-4.5 w-4.5" aria-hidden="true" />
            Search
          </Link>
          <button
            type="button"
            onClick={() => setFilterOpen(true)}
            className="flex min-h-11 cursor-pointer flex-col items-center justify-center gap-0.5 hover:text-white"
          >
            <Filter className="h-4.5 w-4.5" aria-hidden="true" />
            Sort
          </button>
          <Link
            href={`/u/${encodeURIComponent(routeHandle)}/stats`}
            className="flex min-h-11 flex-col items-center justify-center gap-0.5 hover:text-white"
          >
            <BarChart3 className="h-4.5 w-4.5" aria-hidden="true" />
            Stats
          </Link>
          <button
            type="button"
            onClick={handleShare}
            className="flex min-h-11 cursor-pointer flex-col items-center justify-center gap-0.5 hover:text-white"
          >
            <Share2 className="h-4.5 w-4.5" aria-hidden="true" />
            {copiedShare ? 'Copied' : 'Share'}
          </button>
        </div>
      </nav>

      {/* Sort & Filter Modal / Bottom Sheet */}
      {filterOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="filter-dialog-title"
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 backdrop-blur-xs sm:items-center sm:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setFilterOpen(false);
          }}
        >
          <div className="vault-glass-strong w-full max-w-md rounded-t-3xl p-5 pb-safe sm:rounded-2xl">
            <div className="flex items-center justify-between">
              <h2 id="filter-dialog-title" className="font-display text-lg font-semibold text-[#F0F4FA]">
                Sort & Filter
              </h2>
              <button
                type="button"
                onClick={() => setFilterOpen(false)}
                aria-label="Close sort and filter"
                className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full text-[#B2BFD4] hover:bg-white/10"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-4 text-sm">
              <div>
                <label htmlFor="sort-select" className="mb-1.5 block text-xs font-medium text-[#8797B2]">
                  Sort by
                </label>
                <select
                  id="sort-select"
                  value={prefs.defaultSort}
                  onChange={(e) => updatePrefs((p) => ({ ...p, defaultSort: e.target.value as UserPreferences['defaultSort'] }))}
                  className="h-11 w-full rounded-xl border border-white/15 bg-[#0A0F1F] px-3 text-[16px] sm:text-sm text-[#F0F4FA]"
                >
                  <option value="recent">Recently earned</option>
                  <option value="display-order">Player&apos;s RA display order</option>
                  <option value="rarest">Rarest first</option>
                  <option value="title">Title (A–Z)</option>
                  <option value="console">Console</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="mode-select" className="mb-1.5 block text-xs font-medium text-[#8797B2]">
                    Mode
                  </label>
                  <select
                    id="mode-select"
                    value={prefs.defaultMode}
                    onChange={(e) => updatePrefs((p) => ({ ...p, defaultMode: e.target.value as UserPreferences['defaultMode'] }))}
                    className="h-11 w-full rounded-xl border border-white/15 bg-[#0A0F1F] px-3 text-[16px] sm:text-sm text-[#F0F4FA]"
                  >
                    <option value="all">All modes</option>
                    <option value="hardcore">Hardcore only</option>
                    <option value="casual">Casual only</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="group-select" className="mb-1.5 block text-xs font-medium text-[#8797B2]">
                    Group by
                  </label>
                  <select
                    id="group-select"
                    value={prefs.defaultGroup}
                    onChange={(e) => updatePrefs((p) => ({ ...p, defaultGroup: e.target.value as UserPreferences['defaultGroup'] }))}
                    className="h-11 w-full rounded-xl border border-white/15 bg-[#0A0F1F] px-3 text-[16px] sm:text-sm text-[#F0F4FA]"
                  >
                    <option value="none">None</option>
                    <option value="console">Console</option>
                    <option value="year">Year earned</option>
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="console-select" className="mb-1.5 block text-xs font-medium text-[#8797B2]">
                  Console
                </label>
                <select
                  id="console-select"
                  value={consoleFilter}
                  onChange={(e) => setConsoleFilter(e.target.value)}
                  className="h-11 w-full rounded-xl border border-white/15 bg-[#0A0F1F] px-3 text-[16px] sm:text-sm text-[#F0F4FA]"
                >
                  <option value="all">All consoles ({initialData.consoles.length})</option>
                  {initialData.consoles.map((c) => (
                    <option key={c.id} value={String(c.id)}>
                      {c.name} ({c.count})
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-2.5 pt-1">
                <label className="flex min-h-10 cursor-pointer items-center justify-between rounded-xl border border-white/10 bg-black/20 px-3">
                  <span className="text-xs text-[#DDE7F3]">Recently active (last 90 days)</span>
                  <input
                    type="checkbox"
                    checked={recentlyActiveOnly}
                    onChange={(e) => setRecentlyActiveOnly(e.target.checked)}
                    className="h-4 w-4 accent-[#4C8DFF]"
                  />
                </label>
                <label className="flex min-h-10 cursor-pointer items-center justify-between rounded-xl border border-white/10 bg-black/20 px-3">
                  <span className="text-xs text-[#DDE7F3]">Show #N mastery numbers</span>
                  <input
                    type="checkbox"
                    checked={prefs.showMasteryNumbers}
                    onChange={(e) => updatePrefs((p) => ({ ...p, showMasteryNumbers: e.target.checked }))}
                    className="h-4 w-4 accent-[#4C8DFF]"
                  />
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
                  updatePrefs((p) => ({ ...p, defaultMode: 'all', defaultGroup: 'none', defaultSort: 'recent' }));
                }}
                className="min-h-11 flex-1 cursor-pointer rounded-full border border-white/15 px-4 text-sm font-medium text-[#B2BFD4]"
              >
                Reset
              </button>
              <button
                type="button"
                onClick={() => {
                  setFilterOpen(false);
                  announce(`Showing ${filteredTrophies.length} trophies`);
                }}
                className="min-h-11 flex-1 cursor-pointer rounded-full bg-[#F0F4FA] px-4 text-sm font-semibold text-[#0A0F1F]"
              >
                Show {filteredTrophies.length}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Touch / mobile Focus Preview Bottom Sheet */}
      <FocusSheet
        trophy={sheetTrophy}
        handle={routeHandle}
        isChasing={sheetTrophy ? prefs.chasingGameIds.includes(sheetTrophy.gameId) : false}
        onToggleChase={handleToggleChase}
        showMasteryNumber={prefs.showMasteryNumbers}
        onClose={closeSheet}
      />

      <Footer />
    </div>
  );
}
