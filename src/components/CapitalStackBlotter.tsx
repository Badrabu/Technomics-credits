import React, { useEffect, useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, Check } from 'lucide-react';
import {
  FILING_SOURCE_DATE_DEFINITION,
  formatAiShareBadgeLabel,
  formatBondCoupon,
  getBondSourceType,
  isBondStale,
  type LiveBond,
  type ParViewMode,
} from '../data/bondUniverse';
import type { StressScenarioId } from '../hooks/useLiveMarketFeed';
import {
  CREDIT_TIER_PALETTE,
  getBondCreditTierBucket,
  getLayerColor,
  LAYER_PALETTE,
  type ThemeMode,
} from '../lib/themeAndPalette';

export interface CapitalStackBlotterProps {
  bonds: LiveBond[];
  totalBondsCount: number;
  parViewMode: ParViewMode;
  theme: ThemeMode;
  activeScenario: StressScenarioId;
  baselineOasById: Record<string, number>;
  hoveredBondId: string | null;
  selectedBondId: string | null;
  compareIds: string[];
  isHydrating: boolean;
  onHoverBond: (bondId: string | null) => void;
  onSelectBond: (bond: LiveBond) => void;
  onToggleCompare: (bondId: string) => void;
  onResetFilters: () => void;
}

type SortKey = 'issuer' | 'cakeLayer' | 'effectiveParM' | 'ytw' | 'oas';

const MOBILE_PAGE_SIZE = 20;

export function CapitalStackBlotter({
  bonds,
  totalBondsCount,
  parViewMode,
  theme,
  activeScenario,
  baselineOasById,
  hoveredBondId,
  selectedBondId,
  compareIds,
  isHydrating,
  onHoverBond,
  onSelectBond,
  onToggleCompare,
  onResetFilters,
}: CapitalStackBlotterProps) {
  const [sortKey, setSortKey] = useState<SortKey>('oas');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [mobileVisibleCount, setMobileVisibleCount] = useState<number>(MOBILE_PAGE_SIZE);

  const compareIdSet = useMemo(() => new Set(compareIds), [compareIds]);
  const compareAtLimit = compareIds.length >= 4;
  const isStressActive = activeScenario !== 'base';

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((prev) => (prev === 'desc' ? 'asc' : 'desc'));
    } else {
      setSortKey(key);
      setSortDir(key === 'issuer' || key === 'cakeLayer' ? 'asc' : 'desc');
    }
  };

  const sortedBonds = useMemo(() => {
    return [...bonds].sort((a, b) => {
      if (sortKey === 'issuer') {
        const cmp = a.issuer.localeCompare(b.issuer);
        return sortDir === 'desc' ? -cmp : cmp;
      }
      const diff = a[sortKey] - b[sortKey];
      if (diff !== 0) return sortDir === 'desc' ? -diff : diff;
      return b.effectiveParM - a.effectiveParM;
    });
  }, [bonds, sortKey, sortDir]);

  // Reset mobile pagination whenever filter set or sort changes
  useEffect(() => {
    setMobileVisibleCount(MOBILE_PAGE_SIZE);
  }, [bonds.length, sortKey, sortDir]);

  const mobileDisplayedBonds = useMemo(
    () => sortedBonds.slice(0, mobileVisibleCount),
    [sortedBonds, mobileVisibleCount]
  );
  const mobileRemaining = Math.max(0, sortedBonds.length - mobileDisplayedBonds.length);

  const SortArrow = ({ col }: { col: SortKey }) => {
    if (sortKey !== col) return null;
    return sortDir === 'desc' ? (
      <ArrowDown className="w-3 h-3 inline ml-1 text-sky-600 dark:text-sky-400" aria-hidden="true" />
    ) : (
      <ArrowUp className="w-3 h-3 inline ml-1 text-sky-600 dark:text-sky-400" aria-hidden="true" />
    );
  };

  return (
    <section
      aria-label="Capital Stack Issue Blotter"
      className="bg-white dark:bg-[#111216] border border-slate-200 dark:border-zinc-800 rounded-xl overflow-hidden"
    >
      {/* Header Bar */}
      <div className="px-4 sm:px-5 py-3 border-b border-slate-200 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-zinc-100">
            Bond Blotter
          </h2>
          {/* Desktop count */}
          <span className="hidden md:inline font-mono tabular-nums text-xs text-slate-500 dark:text-zinc-400">
            Showing {sortedBonds.length} of {totalBondsCount}
          </span>
          {/* Mobile paginated count */}
          <span className="md:hidden font-mono tabular-nums text-xs text-slate-500 dark:text-zinc-400">
            Showing {mobileDisplayedBonds.length} of {sortedBonds.length}
            {sortedBonds.length !== totalBondsCount ? ` (${totalBondsCount} total)` : ''}
          </span>
        </div>

        <span className="hidden md:inline text-xs text-slate-500 dark:text-zinc-400">
          Hover a row to spotlight on chart · Click to inspect · Tick 2–4 to compare
        </span>
        <span className="md:hidden text-xs text-slate-500 dark:text-zinc-400">
          Tap a bond to inspect · Tick 2–4 to compare
        </span>
      </div>

      {/* Desktop Sticky-Headed Table (5 key columns + compare checkbox) */}
      <div className="hidden md:block overflow-auto max-h-[560px]">
        <table className="w-full text-left border-collapse">
          <thead className="sticky top-0 z-10 bg-slate-50 dark:bg-[#0d0e12] border-b border-slate-200 dark:border-zinc-800 shadow-[0_1px_0_0_rgba(148,163,184,0.15)]">
            <tr className="text-[11px] font-medium text-slate-500 dark:text-zinc-400">
              <th className="py-2.5 pl-4 pr-2 w-11 text-center" aria-label="Compare selection">
                <span className="font-mono text-[10px]">Cmp</span>
              </th>
              <th className="py-2.5 px-3">
                <button
                  type="button"
                  onClick={() => toggleSort('issuer')}
                  className="hover:text-slate-900 dark:hover:text-zinc-100 transition-colors"
                >
                  Issuer &amp; Instrument
                  <SortArrow col="issuer" />
                </button>
              </th>
              <th className="py-2.5 px-3 whitespace-nowrap">
                <button
                  type="button"
                  onClick={() => toggleSort('cakeLayer')}
                  className="hover:text-slate-900 dark:hover:text-zinc-100 transition-colors"
                >
                  Layer &amp; Tier
                  <SortArrow col="cakeLayer" />
                </button>
              </th>
              <th className="py-2.5 px-3 text-right whitespace-nowrap">
                <button
                  type="button"
                  onClick={() => toggleSort('effectiveParM')}
                  className="hover:text-slate-900 dark:hover:text-zinc-100 transition-colors"
                >
                  {parViewMode === 'ai_capex' ? 'AI-Share Par ($M)' : 'Par Size ($M)'}
                  <SortArrow col="effectiveParM" />
                </button>
              </th>
              <th className="py-2.5 px-3 text-right whitespace-nowrap">
                <button
                  type="button"
                  onClick={() => toggleSort('ytw')}
                  className="hover:text-slate-900 dark:hover:text-zinc-100 transition-colors"
                >
                  Yield / Coupon
                  <SortArrow col="ytw" />
                </button>
              </th>
              <th className="py-2.5 pl-3 pr-5 text-right whitespace-nowrap">
                <button
                  type="button"
                  onClick={() => toggleSort('oas')}
                  className="hover:text-slate-900 dark:hover:text-zinc-100 transition-colors"
                >
                  Spread (OAS)
                  <SortArrow col="oas" />
                </button>
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/70 text-xs">
            {isHydrating && sortedBonds.length === 0 ? (
              Array.from({ length: 6 }).map((_, idx) => (
                <tr key={`skel-${idx}`} className="animate-pulse">
                  <td colSpan={6} className="py-3.5 px-5">
                    <div className="h-4 rounded bg-slate-100 dark:bg-zinc-900 w-full" />
                  </td>
                </tr>
              ))
            ) : sortedBonds.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-10 px-5 text-center text-slate-500 dark:text-zinc-400">
                  No bonds match your current filter criteria.{' '}
                  <button
                    type="button"
                    onClick={onResetFilters}
                    className="text-sky-600 dark:text-sky-400 hover:underline font-medium ml-1"
                  >
                    Reset all filters
                  </button>
                </td>
              </tr>
            ) : (
              sortedBonds.map((bond) => {
                const layerSpec = LAYER_PALETTE[bond.cakeLayer];
                const layerColor = getLayerColor(bond.cakeLayer, theme);
                const tierBucket = getBondCreditTierBucket(bond);
                const tierSpec = CREDIT_TIER_PALETTE[tierBucket];
                const isPending = bond.dealStatus === 'Pending Syndication';
                const filingSourceDate = bond.asOf ?? bond.pricingDate;
                const stale = isBondStale(bond);
                const isNonSecSource = getBondSourceType(bond) !== 'SEC Filing';
                const isCompared = compareIdSet.has(bond.id);
                const isHovered = hoveredBondId === bond.id;
                const isSelected = selectedBondId === bond.id;
                const disableCheck = !isCompared && compareAtLimit;
                const oasDelta = isStressActive
                  ? Math.round(bond.oas - (baselineOasById[bond.id] ?? bond.oas))
                  : 0;

                return (
                  <tr
                    key={bond.id}
                    onClick={() => onSelectBond(bond)}
                    onMouseEnter={() => onHoverBond(bond.id)}
                    onMouseLeave={() => onHoverBond(null)}
                    className={`cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-sky-50/90 dark:bg-sky-400/10'
                        : isHovered
                        ? 'bg-slate-50 dark:bg-zinc-900/90'
                        : 'hover:bg-slate-50/80 dark:hover:bg-zinc-900/60'
                    }`}
                  >
                    {/* Compare Checkbox */}
                    <td
                      className="py-2.5 pl-4 pr-2 text-center"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        role="checkbox"
                        aria-checked={isCompared}
                        disabled={disableCheck}
                        onClick={() => onToggleCompare(bond.id)}
                        aria-label={
                          isCompared
                            ? `Remove ${bond.issuer} from comparison`
                            : `Add ${bond.issuer} to comparison`
                        }
                        title={
                          disableCheck
                            ? 'Maximum 4 bonds can be compared at once'
                            : isCompared
                            ? 'Remove from comparison'
                            : 'Select for comparison'
                        }
                        className={`w-4 h-4 rounded border inline-flex items-center justify-center transition-colors ${
                          isCompared
                            ? 'bg-sky-600 dark:bg-sky-400 border-sky-600 dark:border-sky-400 text-white dark:text-zinc-950'
                            : disableCheck
                            ? 'bg-slate-100 dark:bg-zinc-900 border-slate-200 dark:border-zinc-800 opacity-40 cursor-not-allowed'
                            : 'bg-white dark:bg-zinc-950 border-slate-300 dark:border-zinc-700 hover:border-sky-500'
                        }`}
                      >
                        {isCompared && <Check className="w-3 h-3 stroke-[3]" aria-hidden="true" />}
                      </button>
                    </td>

                    {/* 1. Issuer & Instrument */}
                    <td className="py-2.5 px-3 min-w-[280px]">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-mono text-[11px] font-semibold text-slate-600 dark:text-zinc-300">
                          {bond.ticker}
                        </span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectBond(bond);
                          }}
                          className="font-medium text-left text-slate-900 dark:text-zinc-100 hover:text-sky-700 dark:hover:text-sky-300 leading-snug rounded-xs"
                        >
                          {bond.issuer}
                        </button>
                        {isPending && (
                          <span className="font-mono text-[10.5px] font-semibold text-amber-700 dark:text-amber-300 whitespace-nowrap">
                            · Pending Syndication
                          </span>
                        )}
                        {isNonSecSource && (
                          <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-slate-100 dark:bg-zinc-800/90 text-[10px] font-mono text-slate-600 dark:text-zinc-300 whitespace-nowrap">
                            IR / press source
                          </span>
                        )}
                        {stale && (
                          <span
                            title={`Filing / Source Date (${filingSourceDate}) is older than 90 days.`}
                            className="inline-flex items-center px-1.5 py-0.5 rounded bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800/60 text-[10px] font-mono font-medium text-amber-800 dark:text-amber-300 whitespace-nowrap"
                          >
                            Stale (&gt;90d)
                          </span>
                        )}
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-500 dark:text-zinc-400 flex flex-wrap items-center gap-x-1.5">
                        <span>{bond.structureBucket}</span>
                        {bond.instrumentType && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{bond.instrumentType}</span>
                          </>
                        )}
                        {filingSourceDate && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span
                              title={`Filing / Source Date: ${FILING_SOURCE_DATE_DEFINITION}`}
                              className="font-mono underline decoration-dotted decoration-slate-400 dark:decoration-zinc-600 underline-offset-2 cursor-help"
                            >
                              Filing / Source Date: {filingSourceDate}
                            </span>
                          </>
                        )}
                      </div>
                    </td>

                    {/* 2. Layer & Credit Tier */}
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 font-mono text-xs text-slate-800 dark:text-zinc-200">
                          <span
                            className="w-2 h-2 rounded-full shrink-0"
                            style={{ backgroundColor: layerColor }}
                            aria-hidden="true"
                          />
                          <span>{layerSpec.code}</span>
                        </span>
                        <span className="text-slate-300 dark:text-zinc-700">·</span>
                        <span className={`font-mono text-[11px] font-semibold ${tierSpec.textClass}`}>
                          {tierBucket}
                        </span>
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-500 dark:text-zinc-400">
                        {layerSpec.shortLabel}
                        {bond.rating !== 'Expected IG' ? ` · ${bond.rating}` : ''}
                      </div>
                    </td>

                    {/* 3. Par Size ($M) */}
                    <td
                      className="py-2.5 px-3 text-right font-mono tabular-nums whitespace-nowrap"
                      title={formatAiShareBadgeLabel(bond.aiSharePct)}
                    >
                      <div
                        className={
                          parViewMode === 'ai_capex'
                            ? 'font-semibold text-sky-700 dark:text-sky-400'
                            : 'font-medium text-slate-900 dark:text-zinc-100'
                        }
                      >
                        ${bond.effectiveParM.toLocaleString()}M
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-zinc-400">
                        {parViewMode === 'ai_capex'
                          ? `${bond.aiSharePct}% of $${bond.issueSizeM.toLocaleString()}M`
                          : `${bond.aiSharePct}% AI est.`}
                      </div>
                    </td>

                    {/* 4. Yield / Coupon */}
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                      <div className="font-semibold text-slate-900 dark:text-zinc-100">
                        {bond.ytw.toFixed(2)}%
                        {bond.ytwChange1D !== 0 && (
                          <span
                            className={`ml-1 text-[10.5px] font-normal ${
                              bond.ytwChange1D > 0
                                ? 'text-amber-700 dark:text-amber-300'
                                : 'text-emerald-700 dark:text-emerald-300'
                            }`}
                          >
                            ({bond.ytwChange1D > 0 ? '+' : ''}
                            {bond.ytwChange1D.toFixed(2)}%)
                          </span>
                        )}
                      </div>
                      <div
                        className="text-[11px] text-slate-500 dark:text-zinc-400"
                        title="Rate-adjusted desk mark repriced from official US Treasury (FRED) & NY Fed SOFR prints"
                      >
                        {formatBondCoupon(bond)} · px {bond.price.toFixed(2)}
                        {bond.priceChange1D !== 0 && (
                          <span
                            className={`ml-1 ${
                              bond.priceChange1D > 0
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : 'text-rose-700 dark:text-rose-400'
                            }`}
                          >
                            {bond.priceChange1D > 0 ? '+' : ''}
                            {bond.priceChange1D.toFixed(2)}
                          </span>
                        )}
                      </div>
                    </td>

                    {/* 5. Spread (OAS) */}
                    <td className="py-2.5 pl-3 pr-5 text-right font-mono tabular-nums whitespace-nowrap">
                      <div className="font-semibold text-slate-900 dark:text-zinc-100">
                        {bond.oas} bps
                        {oasDelta !== 0 && (
                          <span className="ml-1 text-[10.5px] text-amber-700 dark:text-amber-300">
                            ({oasDelta > 0 ? '+' : ''}
                            {oasDelta})
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-zinc-400">
                        {bond.maturityLabel ?? `Due ${bond.maturityYear}`}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Mobile Stacked Card List (< 768px) — 20 cards at a time with Load more */}
      <div className="md:hidden divide-y divide-slate-200 dark:divide-zinc-800">
        {sortedBonds.length === 0 ? (
          <div className="py-10 px-4 text-center text-xs text-slate-500 dark:text-zinc-400">
            No bonds match your current filters.{' '}
            <button
              type="button"
              onClick={onResetFilters}
              className="text-sky-600 dark:text-sky-400 hover:underline font-medium ml-1"
            >
              Reset all filters
            </button>
          </div>
        ) : (
          <>
            {mobileDisplayedBonds.map((bond) => {
              const layerSpec = LAYER_PALETTE[bond.cakeLayer];
              const layerColor = getLayerColor(bond.cakeLayer, theme);
              const tierBucket = getBondCreditTierBucket(bond);
              const tierSpec = CREDIT_TIER_PALETTE[tierBucket];
              const isPending = bond.dealStatus === 'Pending Syndication';
              const filingSourceDate = bond.asOf ?? bond.pricingDate;
              const stale = isBondStale(bond);
              const isNonSecSource = getBondSourceType(bond) !== 'SEC Filing';
              const isCompared = compareIdSet.has(bond.id);
              const disableCheck = !isCompared && compareAtLimit;

              return (
                <div
                  key={bond.id}
                  onClick={() => onSelectBond(bond)}
                  className="p-4 active:bg-slate-50 dark:active:bg-zinc-900/90 transition-colors cursor-pointer"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-mono">
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: layerColor }}
                          aria-hidden="true"
                        />
                        <span className="font-semibold text-slate-800 dark:text-zinc-200">
                          {bond.ticker}
                        </span>
                        <span className="text-slate-400 dark:text-zinc-600">·</span>
                        <span className="text-slate-500 dark:text-zinc-400">{layerSpec.code}</span>
                        <span className="text-slate-400 dark:text-zinc-600">·</span>
                        <span className={`font-semibold ${tierSpec.textClass}`}>{tierBucket}</span>
                        {isPending && (
                          <>
                            <span className="text-slate-400 dark:text-zinc-600">·</span>
                            <span className="font-semibold text-amber-700 dark:text-amber-300">
                              Pending
                            </span>
                          </>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectBond(bond);
                        }}
                        className="mt-1 text-left text-sm font-medium text-slate-900 dark:text-zinc-100 leading-snug"
                      >
                        {bond.issuer}
                      </button>
                      {(isNonSecSource || stale) && (
                        <div className="mt-1 flex flex-wrap items-center gap-1.5">
                          {isNonSecSource && (
                            <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-slate-100 dark:bg-zinc-800 text-[10px] font-mono text-slate-600 dark:text-zinc-300">
                              IR / press source
                            </span>
                          )}
                          {stale && (
                            <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800/60 text-[10px] font-mono font-medium text-amber-800 dark:text-amber-300">
                              Stale (&gt;90d)
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    {/* 44px touch-friendly compare toggle */}
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={isCompared}
                      disabled={disableCheck}
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleCompare(bond.id);
                      }}
                      aria-label={
                        isCompared
                          ? `Remove ${bond.issuer} from comparison`
                          : `Add ${bond.issuer} to comparison`
                      }
                      className="min-w-[44px] min-h-[44px] -mr-2 -mt-2 flex items-center justify-center shrink-0"
                    >
                      <span
                        className={`w-5 h-5 rounded border flex items-center justify-center transition-colors ${
                          isCompared
                            ? 'bg-sky-600 dark:bg-sky-400 border-sky-600 dark:border-sky-400 text-white dark:text-zinc-950'
                            : disableCheck
                            ? 'bg-slate-100 dark:bg-zinc-900 border-slate-200 dark:border-zinc-800 opacity-40'
                            : 'bg-white dark:bg-zinc-950 border-slate-300 dark:border-zinc-700'
                        }`}
                      >
                        {isCompared && (
                          <Check className="w-3.5 h-3.5 stroke-[3]" aria-hidden="true" />
                        )}
                      </span>
                    </button>
                  </div>

                  <div className="mt-2.5 pt-2.5 border-t border-slate-100 dark:border-zinc-800/70 grid grid-cols-3 gap-2 font-mono tabular-nums text-xs">
                    <div>
                      <div className="text-[10px] text-slate-500 dark:text-zinc-400">
                        {parViewMode === 'ai_capex' ? 'AI Size' : 'Par Size'}
                      </div>
                      <div
                        className={
                          parViewMode === 'ai_capex'
                            ? 'font-semibold text-sky-700 dark:text-sky-400'
                            : 'font-semibold text-slate-900 dark:text-zinc-100'
                        }
                      >
                        ${bond.effectiveParM.toLocaleString()}M
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-500 dark:text-zinc-400">
                        YTW / Cpn
                      </div>
                      <div className="font-semibold text-slate-900 dark:text-zinc-100">
                        {bond.ytw.toFixed(2)}%
                      </div>
                      <div className="text-[10px] text-slate-500 dark:text-zinc-400 truncate">
                        {formatBondCoupon(bond)}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-[10px] text-slate-500 dark:text-zinc-400">Spread</div>
                      <div className="font-semibold text-slate-900 dark:text-zinc-100">
                        {bond.oas} bps
                      </div>
                      <div className="text-[10px] text-slate-500 dark:text-zinc-400">
                        {bond.maturityLabel ?? bond.maturityYear}
                      </div>
                    </div>
                  </div>

                  {filingSourceDate && (
                    <div
                      title={`Filing / Source Date: ${FILING_SOURCE_DATE_DEFINITION}`}
                      className="mt-2 text-[10.5px] font-mono text-slate-500 dark:text-zinc-400"
                    >
                      Filing / Source Date: {filingSourceDate}
                    </div>
                  )}
                </div>
              );
            })}

            {mobileRemaining > 0 && (
              <div className="p-4 flex flex-col items-center gap-2 bg-slate-50/70 dark:bg-[#0d0e12]">
                <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-zinc-400">
                  Showing {mobileDisplayedBonds.length} of {sortedBonds.length}
                </span>
                <button
                  type="button"
                  onClick={() => setMobileVisibleCount((prev) => prev + MOBILE_PAGE_SIZE)}
                  className="w-full min-h-[44px] px-4 py-2 rounded-lg bg-white dark:bg-zinc-900 border border-slate-300 dark:border-zinc-700 text-xs font-semibold text-slate-800 dark:text-zinc-100 hover:border-sky-500 transition-colors"
                >
                  Load more ({Math.min(MOBILE_PAGE_SIZE, mobileRemaining)} of {mobileRemaining}{' '}
                  remaining)
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}
