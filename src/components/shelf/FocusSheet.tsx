'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { ArrowRight, Pin, Star, X } from 'lucide-react';
import type { ShelfTrophy } from '@/lib/domain/types';
import { formatDurationCompact } from '@/lib/domain/rules';
import { LazyTrophyStage } from '@/components/trophy3d/LazyTrophyStage';
import { GameCoverTile } from '@/components/ui/GameCoverTile';

interface FocusSheetProps {
  trophy: ShelfTrophy | null;
  handle: string;
  canManage: boolean; // True ONLY for the signed-in profile owner
  isPinned: boolean;
  isChasing: boolean;
  onTogglePin: (gameId: number) => void;
  onToggleChase: (gameId: number) => void;
  showMasteryNumber: boolean;
  onClose: () => void;
}

export function FocusSheet({
  trophy,
  handle,
  canManage,
  isPinned,
  isChasing,
  onTogglePin,
  onToggleChase,
  showMasteryNumber,
  onClose,
}: FocusSheetProps) {
  useEffect(() => {
    if (!trophy) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const stateKey = `sheet-${trophy.gameId}`;
    window.history.pushState({ retrocabiSheet: stateKey }, '');

    const onPop = () => onClose();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (window.history.state?.retrocabiSheet === stateKey) {
          window.history.back();
        } else {
          onClose();
        }
      }
    };

    window.addEventListener('popstate', onPop);
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('popstate', onPop);
      window.removeEventListener('keydown', onKey);
    };
  }, [trophy, onClose]);

  if (!trophy) return null;

  const dismiss = () => {
    if (window.history.state?.retrocabiSheet) window.history.back();
    else onClose();
  };

  const medianStr = formatDurationCompact(trophy.medianTimeToMasterSec ?? trophy.medianTimeToBeatSec);
  const displayKind = trophy.trophyKind ?? trophy.highestEarnedTier ?? null;
  const displayLabel = trophy.trophyKind
    ? trophy.trophyLabel
    : trophy.highestEarnedTier
      ? `${trophy.highestEarnedTier[0]!.toUpperCase()}${trophy.highestEarnedTier.slice(1)} tier · In progress`
      : trophy.trophyLabel;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="focus-sheet-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/72 lg:hidden"
      onClick={(e) => {
        if (e.target === e.currentTarget) dismiss();
      }}
    >
      <div className="relative max-h-[88dvh] w-full max-w-lg overflow-y-auto rounded-t-2xl border-t border-white/[0.12] bg-[#17191D] px-5 pt-3 pb-safe">
        <div className="mx-auto mb-2 h-1 w-9 rounded-full bg-white/20" aria-hidden="true" />
        <button
          type="button"
          onClick={dismiss}
          aria-label="Close"
          className="absolute right-3 top-3 flex h-10 w-10 cursor-pointer items-center justify-center rounded-md text-[#A4AAB4] hover:bg-white/6 hover:text-white"
        >
          <X className="h-5 w-5" />
        </button>

        {displayKind ? (
          <LazyTrophyStage
            kind={displayKind}
            title={trophy.title}
            label={displayLabel}
            awardedAt={trophy.awardedAt}
            masteryIndex={trophy.trophyKind ? trophy.masteryIndex : null}
            showMasteryNumber={showMasteryNumber}
            compact
          />
        ) : (
          <div className="flex justify-center py-6">
            <GameCoverTile
              title={trophy.title}
              consoleName={trophy.consoleName}
              boxArtUrl={trophy.boxArtUrl}
              iconUrl={trophy.imageIcon}
              accentColor={trophy.accentColor}
              className="h-36 w-28"
            />
          </div>
        )}

        <div className="mt-5 flex items-start gap-4 border-t border-white/[0.08] pt-5">
          <GameCoverTile
            title={trophy.title}
            consoleName={trophy.consoleName}
            boxArtUrl={trophy.boxArtUrl}
            iconUrl={trophy.imageIcon}
            accentColor={trophy.accentColor}
            className="h-24 w-[74px] shrink-0"
          />
          <div className="min-w-0 flex-1">
            <p className="text-xs text-[#838A96]">{trophy.consoleName}</p>
            <h2
              id="focus-sheet-title"
              className="mt-0.5 text-lg font-semibold leading-snug text-[#F2F3F5] [overflow-wrap:anywhere]"
            >
              {trophy.title}
            </h2>
            {(trophy.setUpdated || trophy.chips.length > 0) && (
              <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
                {trophy.setUpdated && (
                  <span className="text-[11px] font-medium text-[#DCB65D]">Set updated</span>
                )}
                {trophy.chips.map((c) => (
                  <span key={c.raw} className="text-[11px] text-[#838A96]">
                    {c.label}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        <dl className="mt-5 grid grid-cols-2 gap-y-3 border-t border-white/[0.08] pt-4 text-xs tabular-nums">
          <div>
            <dt className="text-[#838A96]">Progress</dt>
            <dd className="mt-0.5 font-medium text-[#F2F3F5]">
              {trophy.numAwardedHardcore}/{trophy.maxPossible} HC
              {trophy.numAwarded > trophy.numAwardedHardcore
                ? ` · +${trophy.numAwarded - trophy.numAwardedHardcore} casual`
                : ''}
            </dd>
          </div>
          {trophy.rarity?.hardcoreMasteryPct !== null && trophy.rarity?.hardcoreMasteryPct !== undefined && (
            <div>
              <dt className="text-[#838A96]">Mastery rate</dt>
              <dd className="mt-0.5 font-medium text-[#F2F3F5]">
                {trophy.rarity.hardcoreMasteryPct.toFixed(2)}%
              </dd>
            </div>
          )}
          {medianStr && (
            <div>
              <dt className="text-[#838A96]">Median time</dt>
              <dd className="mt-0.5 font-medium text-[#F2F3F5]">{medianStr}</dd>
            </div>
          )}
        </dl>

        <div className="mt-6 flex items-center gap-2.5 pb-2">
          <Link
            href={`/u/${encodeURIComponent(handle)}/game/${trophy.gameId}`}
            className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-lg bg-[#F2F3F5] px-5 text-sm font-medium text-[#111214]"
          >
            View game
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          {canManage && (
            <>
              <button
                type="button"
                onClick={() => onTogglePin(trophy.gameId)}
                aria-label={isPinned ? 'Unpin game' : 'Pin game'}
                className={`flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-lg border transition ${
                  isPinned
                    ? 'border-[#9FB6DA]/50 text-[#F2F3F5]'
                    : 'border-white/[0.12] text-[#A4AAB4]'
                }`}
              >
                <Pin className="h-4.5 w-4.5" />
              </button>
              <button
                type="button"
                onClick={() => onToggleChase(trophy.gameId)}
                aria-label={isChasing ? 'Remove from chasing' : 'Add to chasing'}
                className={`flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-lg border transition ${
                  isChasing
                    ? 'border-[#DCB65D]/50 text-[#DCB65D]'
                    : 'border-white/[0.12] text-[#A4AAB4]'
                }`}
              >
                <Star className={`h-4.5 w-4.5 ${isChasing ? 'fill-current' : ''}`} />
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
