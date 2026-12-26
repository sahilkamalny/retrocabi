'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { ArrowRight, Star, X } from 'lucide-react';
import type { ShelfTrophy } from '@/lib/domain/types';
import { formatDurationCompact, formatModeLabel } from '@/lib/domain/rules';
import { LazyTrophyStage } from '@/components/trophy3d/LazyTrophyStage';
import { GameCoverTile } from '@/components/ui/GameCoverTile';
import { TrophyKindChip } from '@/components/ui/TrophyBadgeIcon';

interface FocusSheetProps {
  trophy: ShelfTrophy | null;
  handle: string;
  isChasing: boolean;
  onToggleChase: (gameId: number) => void;
  showMasteryNumber: boolean;
  onClose: () => void;
}

/**
 * Touch / narrow-viewport Focus Preview bottom sheet.
 * Pushes its own history entry so hardware/browser Back closes it naturally.
 */
export function FocusSheet({
  trophy,
  handle,
  isChasing,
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
    if (window.history.state?.retrocabiSheet) {
      window.history.back();
    } else {
      onClose();
    }
  };

  const medianStr = formatDurationCompact(trophy.medianTimeToMasterSec ?? trophy.medianTimeToBeatSec);
  const hcPct = trophy.maxPossible > 0 ? Math.round((trophy.numAwardedHardcore / trophy.maxPossible) * 100) : 0;
  const allPct = trophy.maxPossible > 0 ? Math.round((trophy.numAwarded / trophy.maxPossible) * 100) : 0;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="focus-sheet-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 backdrop-blur-xs lg:hidden"
      onClick={(e) => {
        if (e.target === e.currentTarget) dismiss();
      }}
    >
      <div className="vault-glass-strong relative max-h-[88dvh] w-full max-w-xl overflow-y-auto rounded-t-3xl border-t border-white/15 px-5 pt-3 pb-safe shadow-2xl">
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-white/25" aria-hidden="true" />
        <button
          type="button"
          onClick={dismiss}
          aria-label="Close preview"
          className="absolute right-3 top-3 flex h-11 w-11 cursor-pointer items-center justify-center rounded-full text-[#B2BFD4] hover:bg-white/10 hover:text-white"
        >
          <X className="h-5 w-5" />
        </button>

        <LazyTrophyStage
          kind={trophy.trophyKind}
          title={trophy.title}
          label={trophy.trophyLabel}
          accentColor={trophy.accentColor}
          awardedAt={trophy.awardedAt}
          masteryIndex={trophy.masteryIndex}
          showMasteryNumber={showMasteryNumber}
          compact
        />

        <div className="mt-4 flex items-start gap-3.5">
          <GameCoverTile
            title={trophy.title}
            consoleName={trophy.consoleName}
            boxArtUrl={trophy.boxArtUrl}
            iconUrl={trophy.imageIcon}
            accentColor={trophy.accentColor}
            className="h-24 w-20 shrink-0"
          />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium text-[#8797B2]">{trophy.consoleName}</p>
            <h2
              id="focus-sheet-title"
              className="mt-0.5 font-display text-lg font-semibold leading-snug text-[#F0F4FA] [overflow-wrap:anywhere]"
            >
              {trophy.title}
            </h2>
            <div className="mt-2 flex flex-wrap gap-1.5">
              <TrophyKindChip kind={trophy.trophyKind} compact />
              <span className="rounded-full border border-white/12 bg-white/5 px-2 py-0.5 text-[11px] text-[#B2BFD4]">
                {formatModeLabel(trophy.mode)}
              </span>
              {trophy.setUpdated && (
                <span className="rounded-full border border-[#E3B552]/40 bg-[#E3B552]/12 px-2 py-0.5 text-[11px] text-[#F6DFA2]">
                  Set updated
                </span>
              )}
              {trophy.chips.map((c) => (
                <span
                  key={c.raw}
                  className="rounded-full border border-white/12 bg-white/5 px-2 py-0.5 text-[11px] text-[#DDE7F3]"
                >
                  {c.label}
                </span>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl border border-white/8 bg-black/25 p-3 text-xs tabular-nums">
          <div>
            <span className="text-[#8797B2]">Hardcore progress</span>
            <p className="mt-0.5 font-semibold text-[#F0F4FA]">
              {trophy.numAwardedHardcore}/{trophy.maxPossible} ({hcPct}%)
            </p>
          </div>
          <div>
            <span className="text-[#8797B2]">All progress</span>
            <p className="mt-0.5 font-semibold text-[#F0F4FA]">
              {trophy.numAwarded}/{trophy.maxPossible} ({allPct}%)
            </p>
          </div>
          {trophy.rarity?.hardcoreMasteryPct !== null && trophy.rarity?.hardcoreMasteryPct !== undefined && (
            <div>
              <span className="text-[#8797B2]">Mastery rate</span>
              <p className="mt-0.5 font-semibold text-[#F0F4FA]">
                {trophy.rarity.hardcoreMasteryPct.toFixed(2)}% ({trophy.rarity.hardcoreMasteryLabel})
              </p>
            </div>
          )}
          {medianStr && (
            <div>
              <span className="text-[#8797B2]">Median time</span>
              <p className="mt-0.5 font-semibold text-[#F0F4FA]">{medianStr}</p>
            </div>
          )}
        </div>

        <div className="mt-5 flex items-center gap-2.5 pb-2">
          <Link
            href={`/u/${encodeURIComponent(handle)}/game/${trophy.gameId}`}
            className="inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-full bg-[#F0F4FA] px-5 text-sm font-semibold text-[#0A0F1F]"
          >
            Open trophy list
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <button
            type="button"
            onClick={() => onToggleChase(trophy.gameId)}
            aria-label={isChasing ? 'Remove from chasing list' : 'Add to chasing list'}
            className={`flex h-12 w-12 shrink-0 cursor-pointer items-center justify-center rounded-full border transition ${
              isChasing
                ? 'border-[#E3B552]/60 bg-[#E3B552]/18 text-[#F6DFA2]'
                : 'border-white/15 bg-white/5 text-[#B2BFD4]'
            }`}
          >
            <Star className={`h-5 w-5 ${isChasing ? 'fill-current' : ''}`} />
          </button>
        </div>
      </div>
    </div>
  );
}
