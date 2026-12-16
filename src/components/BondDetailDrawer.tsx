import React, { useEffect, useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertTriangle,
  Check,
  Columns2,
  ExternalLink,
  Globe,
  RotateCcw,
  Target,
  X,
  Zap,
} from 'lucide-react';
import {
  buildBondHistoricalSeries,
  FILING_SOURCE_DATE_DEFINITION,
  formatAiShareBadgeLabel,
  formatBondCoupon,
  getBondSourceType,
  isBondStale,
  listFilingCitations,
  type LiveBenchmark,
  type LiveBond,
  type TimeframeKey,
} from '../data/bondUniverse';
import {
  STRESS_SCENARIOS,
  type SelectedBondStressImpact,
  type ShockScope,
  type StressScenarioId,
} from '../hooks/useLiveMarketFeed';
import {
  CREDIT_TIER_PALETTE,
  getBondCreditTierBucket,
  getChartThemeColors,
  getLayerColor,
  LAYER_PALETTE,
  type ThemeMode,
} from '../lib/themeAndPalette';
import { useRechartsSvgA11y } from '../lib/useRechartsSvgA11y';

interface BondDetailDrawerProps {
  bond: LiveBond | null;
  sofr: number;
  theme: ThemeMode;
  activeBenchmark: LiveBenchmark;
  activeScenario: StressScenarioId;
  shockScope: ShockScope;
  stressImpact: SelectedBondStressImpact | null;
  isCompared: boolean;
  compareCount: number;
  onToggleCompare: (bondId: string) => void;
  onApplyStressScenario: (
    scenario: StressScenarioId,
    options?: { scope?: ShockScope; targetBondId?: string | null }
  ) => void;
  onChangeShockScope: (scope: ShockScope) => void;
  onSimulateGpuShock: (bondId: string) => void;
  onResetStressScenario: () => void;
  onClose: () => void;
}

const TIMEFRAMES: TimeframeKey[] = ['1M', '3M', '6M', '1Y'];

function isSafeHttpUrl(url: string | undefined): url is string {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function BondDetailDrawer({
  bond,
  sofr,
  theme,
  activeBenchmark,
  activeScenario,
  shockScope,
  stressImpact,
  isCompared,
  compareCount,
  onToggleCompare,
  onApplyStressScenario,
  onChangeShockScope,
  onSimulateGpuShock,
  onResetStressScenario,
  onClose,
}: BondDetailDrawerProps) {
  const [timeframe, setTimeframe] = useState<TimeframeKey>('6M');
  const [chartView, setChartView] = useState<'oas' | 'price'>('oas');
  const chartColors = useMemo(() => getChartThemeColors(theme), [theme]);
  const historyChartRef = useRechartsSvgA11y(
    chartView === 'oas'
      ? `Area chart of ${bond?.ticker ?? 'bond'} historical OAS spread versus ICE BofA US HY`
      : `Area chart of ${bond?.ticker ?? 'bond'} historical clean dollar price`
  );

  useEffect(() => {
    if (!bond) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [bond, onClose]);

  const history = useMemo(() => {
    if (!bond) return [];
    return buildBondHistoricalSeries(bond, timeframe);
  }, [bond, timeframe]);

  if (!bond) return null;

  const layerSpec = LAYER_PALETTE[bond.cakeLayer];
  const layerColor = getLayerColor(bond.cakeLayer, theme);
  const tierBucket = getBondCreditTierBucket(bond);
  const tierSpec = CREDIT_TIER_PALETTE[tierBucket];
  const filingCitations = listFilingCitations(bond);
  const hasSafeSourceUrl = isSafeHttpUrl(bond.sourceUrl);
  const bondStale = isBondStale(bond);
  const sourceType = getBondSourceType(bond);
  const isNonSecSource = sourceType !== 'SEC Filing';
  const filingSourceDate = bond.asOf ?? bond.pricingDate;
  const sourceLabel =
    filingCitations.length > 0
      ? filingCitations
          .map((citation) =>
            citation.filed ? `${citation.label} (filed ${citation.filed})` : citation.label
          )
          .join('; ')
      : sourceType;
  const maturitySummary = bond.maturityLabel
    ? `${bond.maturityLabel} (${bond.duration.toFixed(1)}y dur)`
    : `Due ${bond.maturityDate}`;
  const compareDisabled = !isCompared && compareCount >= 4;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end md:items-stretch md:justify-end bg-black/55 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="bond-drawer-title"
      onClick={onClose}
    >
      {/* Mobile Bottom Sheet (< md) / Desktop Right Side Panel (md+) */}
      <div
        className="w-full md:max-w-xl bg-white dark:bg-[#09090b] max-h-[88vh] md:max-h-full md:h-full rounded-t-2xl md:rounded-none overflow-y-auto border-t md:border-t-0 md:border-l border-slate-200 dark:border-zinc-800 flex flex-col text-slate-900 dark:text-zinc-100 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile bottom-sheet drag indicator */}
        <div className="md:hidden pt-2.5 pb-1 flex justify-center shrink-0">
          <span className="w-10 h-1 rounded-full bg-slate-300 dark:bg-zinc-700" aria-hidden="true" />
        </div>

        {/* Sticky Header */}
        <div className="sticky top-0 z-10 bg-white/95 dark:bg-[#09090b]/95 backdrop-blur-sm border-b border-slate-200 dark:border-zinc-800 px-5 py-4 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-zinc-400">
              <span className="inline-flex items-center gap-1.5 font-mono text-slate-800 dark:text-zinc-200">
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: layerColor }}
                  aria-hidden="true"
                />
                <span>
                  {layerSpec.code} {layerSpec.label}
                </span>
              </span>
              <span aria-hidden="true">·</span>
              <span>{bond.structureBucket}</span>
            </div>

            <h2
              id="bond-drawer-title"
              className="text-base sm:text-lg font-semibold text-slate-900 dark:text-zinc-100 mt-1 leading-snug"
            >
              {bond.issuer}
            </h2>

            <div className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs font-mono tabular-nums text-slate-500 dark:text-zinc-400">
              <span className="text-slate-800 dark:text-zinc-200 font-medium">{bond.ticker}</span>
              <span aria-hidden="true">·</span>
              <span>{formatBondCoupon(bond)}</span>
              <span aria-hidden="true">·</span>
              <span>{maturitySummary}</span>
              <span aria-hidden="true">·</span>
              <span className={`font-semibold ${tierSpec.textClass}`}>
                {tierBucket}
                {bond.rating !== 'Expected IG' ? ` (${bond.rating})` : ''}
              </span>
              {bond.dealStatus === 'Pending Syndication' && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-semibold text-amber-700 dark:text-amber-300">
                    Pending Syndication
                  </span>
                </>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close bond detail panel"
            className="min-w-[44px] min-h-[44px] -mr-2 -mt-1 flex items-center justify-center rounded-lg text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-zinc-900 transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          {/* Action Row */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={compareDisabled}
              onClick={() => onToggleCompare(bond.id)}
              aria-pressed={isCompared}
              className={`inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                isCompared
                  ? 'bg-sky-50 dark:bg-sky-400/15 text-sky-700 dark:text-sky-300 border-sky-300 dark:border-sky-400/50'
                  : compareDisabled
                  ? 'bg-slate-100 dark:bg-zinc-900 text-slate-400 dark:text-zinc-600 border-slate-200 dark:border-zinc-800 cursor-not-allowed'
                  : 'bg-white dark:bg-[#111216] text-slate-800 dark:text-zinc-100 border-slate-200 dark:border-zinc-800 hover:border-sky-500'
              }`}
            >
              {isCompared ? (
                <Check className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" aria-hidden="true" />
              ) : (
                <Columns2 className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" aria-hidden="true" />
              )}
              <span>{isCompared ? `In Compare (${compareCount}/4)` : 'Add to Compare'}</span>
            </button>

            <button
              type="button"
              onClick={() => onSimulateGpuShock(bond.id)}
              className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-1.5 text-xs font-medium text-slate-800 dark:text-zinc-100 bg-white dark:bg-[#111216] border border-slate-200 dark:border-zinc-800 hover:border-amber-500 rounded-lg transition-colors whitespace-nowrap"
            >
              <Zap className="w-3.5 h-3.5 text-amber-500" aria-hidden="true" />
              <span>Run GPU Shock</span>
            </button>

            {filingCitations.length > 0
              ? filingCitations.map((citation) => (
                  <a
                    key={citation.url}
                    href={citation.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-1.5 text-xs font-medium text-sky-700 dark:text-sky-300 bg-sky-50 dark:bg-sky-400/10 border border-sky-200 dark:border-sky-400/40 hover:bg-sky-100 dark:hover:bg-sky-400/20 rounded-lg transition-colors whitespace-nowrap"
                  >
                    <span>{citation.label}</span>
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                ))
              : hasSafeSourceUrl && (
                  <a
                    href={bond.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-1.5 text-xs font-medium text-sky-700 dark:text-sky-300 bg-sky-50 dark:bg-sky-400/10 border border-sky-200 dark:border-sky-400/40 hover:bg-sky-100 dark:hover:bg-sky-400/20 rounded-lg transition-colors whitespace-nowrap"
                  >
                    <span>Primary Filing / Source</span>
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                )}
          </div>

          {/* Provenance metadata line */}
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-mono text-slate-500 dark:text-zinc-400">
            <span className="text-slate-700 dark:text-zinc-300">{sourceLabel}</span>
            {isNonSecSource && (
              <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-slate-100 dark:bg-zinc-800 text-[10px] text-slate-600 dark:text-zinc-300">
                IR / press source
              </span>
            )}
            {filingSourceDate && filingCitations.length === 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span
                  title={`Filing / Source Date: ${FILING_SOURCE_DATE_DEFINITION}`}
                  className="underline decoration-dotted decoration-slate-400 dark:decoration-zinc-600 underline-offset-2 cursor-help"
                >
                  Filing / Source Date: {filingSourceDate}
                </span>
              </>
            )}
            <span aria-hidden="true">·</span>
            <span>CUSIP {bond.cusip}</span>
            {bondStale && (
              <>
                <span aria-hidden="true">·</span>
                <span
                  title={`Filing / Source Date (${filingSourceDate}) is older than 90 days.`}
                  className="inline-flex items-center px-1.5 py-0.5 rounded bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800/60 text-[10.5px] text-amber-800 dark:text-amber-300 font-semibold"
                >
                  Stale (&gt;90d)
                </span>
              </>
            )}
          </div>

          {/* Bond Stress Result Card (active or quick switcher) */}
          <section
            aria-label="Bond Stress Test Result"
            className={`rounded-xl border p-4 space-y-3 ${
              stressImpact
                ? 'bg-amber-50/60 dark:bg-amber-950/20 border-amber-300 dark:border-amber-700/60'
                : 'bg-slate-50 dark:bg-[#111216] border-slate-200 dark:border-zinc-800'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900 dark:text-zinc-100">
                <AlertTriangle
                  className={`w-3.5 h-3.5 ${
                    stressImpact ? 'text-amber-600 dark:text-amber-400' : 'text-slate-400'
                  }`}
                  aria-hidden="true"
                />
                <span>
                  {stressImpact
                    ? `Stress Result · ${stressImpact.scenarioTitle}`
                    : 'Bond Stress Result'}
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                {stressImpact && (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        onChangeShockScope(shockScope === 'selected' ? 'market' : 'selected')
                      }
                      className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-slate-700 dark:text-zinc-200 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-md"
                    >
                      {shockScope === 'selected' ? (
                        <>
                          <Globe className="w-3 h-3 text-sky-600 dark:text-sky-400" />
                          <span>Full Market</span>
                        </>
                      ) : (
                        <>
                          <Target className="w-3 h-3 text-sky-600 dark:text-sky-400" />
                          <span>This Bond Only</span>
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={onResetStressScenario}
                      className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-slate-700 dark:text-zinc-200 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-md"
                    >
                      <RotateCcw className="w-3 h-3 text-sky-600 dark:text-sky-400" />
                      <span>Reset</span>
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* Inline scenario quick-picker */}
            <div
              role="group"
              aria-label="Apply stress scenario to this bond"
              className="inline-flex flex-wrap items-center gap-1 p-0.5 bg-white dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-lg"
            >
              {STRESS_SCENARIOS.map((sc) => {
                const active = activeScenario === sc.id;
                return (
                  <button
                    key={sc.id}
                    type="button"
                    onClick={() =>
                      onApplyStressScenario(sc.id, {
                        scope: sc.id === 'base' ? 'market' : 'selected',
                        targetBondId: sc.id === 'base' ? null : bond.id,
                      })
                    }
                    aria-pressed={active}
                    className={`px-2.5 py-1 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-sky-50 dark:bg-sky-400/15 text-sky-700 dark:text-sky-300'
                        : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-100'
                    }`}
                  >
                    {sc.shortLabel}
                  </button>
                );
              })}
            </div>

            {stressImpact ? (
              <>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 font-mono tabular-nums">
                  <div className="bg-white dark:bg-[#09090b] border border-slate-200 dark:border-zinc-800 rounded-lg p-2.5">
                    <div className="text-[10px] text-slate-500 dark:text-zinc-400">Price</div>
                    <div className="mt-0.5 text-xs font-semibold">
                      {stressImpact.basePrice.toFixed(1)} → {stressImpact.shockedPrice.toFixed(1)}
                    </div>
                    <div
                      className={`text-[11px] ${
                        stressImpact.priceDeltaPts < 0
                          ? 'text-rose-600 dark:text-rose-400'
                          : 'text-emerald-600 dark:text-emerald-400'
                      }`}
                    >
                      {stressImpact.priceDeltaPts >= 0 ? '+' : ''}
                      {stressImpact.priceDeltaPts.toFixed(2)} pts
                    </div>
                  </div>
                  <div className="bg-white dark:bg-[#09090b] border border-slate-200 dark:border-zinc-800 rounded-lg p-2.5">
                    <div className="text-[10px] text-slate-500 dark:text-zinc-400">OAS</div>
                    <div className="mt-0.5 text-xs font-semibold">
                      {stressImpact.baseOas} → {stressImpact.shockedOas} bp
                    </div>
                    <div className="text-[11px] text-amber-700 dark:text-amber-300">
                      {stressImpact.oasDeltaBps >= 0 ? '+' : ''}
                      {stressImpact.oasDeltaBps} bps
                    </div>
                  </div>
                  <div className="bg-white dark:bg-[#09090b] border border-slate-200 dark:border-zinc-800 rounded-lg p-2.5">
                    <div className="text-[10px] text-slate-500 dark:text-zinc-400">YTW</div>
                    <div className="mt-0.5 text-xs font-semibold">
                      {stressImpact.baseYtw.toFixed(2)}% → {stressImpact.shockedYtw.toFixed(2)}%
                    </div>
                    <div className="text-[11px] text-amber-700 dark:text-amber-300">
                      {stressImpact.ytwDeltaPct >= 0 ? '+' : ''}
                      {stressImpact.ytwDeltaPct.toFixed(2)}%
                    </div>
                  </div>
                  <div className="bg-white dark:bg-[#09090b] border border-slate-200 dark:border-zinc-800 rounded-lg p-2.5">
                    <div className="text-[10px] text-slate-500 dark:text-zinc-400">Est. MTM</div>
                    <div
                      className={`mt-0.5 text-xs font-semibold ${
                        stressImpact.estDollarLossM < 0
                          ? 'text-rose-600 dark:text-rose-400'
                          : 'text-emerald-600 dark:text-emerald-400'
                      }`}
                    >
                      {stressImpact.estDollarLossM < 0 ? '-' : '+'}$
                      {Math.abs(stressImpact.estDollarLossM).toLocaleString(undefined, {
                        minimumFractionDigits: 1,
                        maximumFractionDigits: 1,
                      })}
                      M
                    </div>
                    <div className="text-[10px] text-slate-500 dark:text-zinc-400">
                      on ${stressImpact.parBasisM.toLocaleString()}M
                    </div>
                  </div>
                </div>
                <p className="text-xs text-slate-700 dark:text-zinc-300 leading-relaxed">
                  <strong className="font-mono text-amber-700 dark:text-amber-300">
                    Recovery {stressImpact.baseRecoveryPct}% → {stressImpact.shockedRecoveryPct}%:
                  </strong>{' '}
                  {stressImpact.collateralCoverageNote}
                </p>
              </>
            ) : (
              <p className="text-xs text-slate-500 dark:text-zinc-400">
                Currently showing unshocked baseline terms. Select a scenario above to inspect this
                bond&apos;s spread, price, and recovery impact.
              </p>
            )}
          </section>

          {/* Key Figures Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 bg-slate-50 dark:bg-[#111216] border border-slate-200 dark:border-zinc-800 rounded-xl divide-y sm:divide-y-0 sm:divide-x divide-slate-200 dark:divide-zinc-800 font-mono tabular-nums">
            <div className="p-3.5">
              <div className="text-[11px] font-sans text-slate-500 dark:text-zinc-400">Par Size</div>
              <div className="mt-1 text-sm font-semibold">${bond.issueSizeM.toLocaleString()}M</div>
              <div className="text-[11px] text-slate-500 dark:text-zinc-400 mt-0.5">
                {bond.dealStatus === 'Pending Syndication' ? 'Pending' : 'Closed'}
              </div>
            </div>
            <div className="p-3.5">
              <div className="text-[11px] font-sans text-slate-500 dark:text-zinc-400">YTW</div>
              <div className="mt-1 text-sm font-semibold">
                {bond.ytw.toFixed(2)}%
                {bond.ytwChange1D !== 0 && (
                  <span
                    className={`ml-1.5 text-[11px] font-normal ${
                      bond.ytwChange1D > 0
                        ? 'text-amber-700 dark:text-amber-300'
                        : 'text-emerald-700 dark:text-emerald-300'
                    }`}
                  >
                    {bond.ytwChange1D > 0 ? '+' : ''}
                    {bond.ytwChange1D.toFixed(2)}% 1D
                  </span>
                )}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-zinc-400 mt-0.5 truncate">
                {bond.isFloatingRate
                  ? `SOFR ${sofr.toFixed(2)}% + ${bond.oas}bp`
                  : formatBondCoupon(bond)}
              </div>
            </div>
            <div className="p-3.5">
              <div className="text-[11px] font-sans text-slate-500 dark:text-zinc-400">OAS</div>
              <div className="mt-1 text-sm font-semibold">{bond.oas} bps</div>
              <div className="text-[11px] text-slate-500 dark:text-zinc-400 mt-0.5">
                vs {activeBenchmark.code}: {bond.spreadVsBenchmark >= 0 ? '+' : ''}
                {bond.spreadVsBenchmark}bp
              </div>
            </div>
            <div
              className="p-3.5"
              title="Rate-adjusted desk mark repriced daily from official US Treasury curve (FRED) and NY Fed SOFR via duration/convexity — not a FINRA TRACE quote"
            >
              <div className="text-[11px] font-sans text-slate-500 dark:text-zinc-400">
                Desk Mark / Dur
              </div>
              <div className="mt-1 text-sm font-semibold">{bond.price.toFixed(2)}</div>
              <div className="text-[11px] text-slate-500 dark:text-zinc-400 mt-0.5">
                {bond.priceChange1D !== 0 && (
                  <span
                    className={
                      bond.priceChange1D > 0
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : 'text-rose-700 dark:text-rose-400'
                    }
                  >
                    {bond.priceChange1D > 0 ? '+' : ''}
                    {bond.priceChange1D.toFixed(2)} pts 1D ·{' '}
                  </span>
                )}
                {bond.duration.toFixed(2)}y dur
              </div>
            </div>
          </div>

          {/* AI Share & Desk Estimate Rationale */}
          <div className="rounded-xl p-4 bg-slate-50 dark:bg-[#111216] border border-slate-200 dark:border-zinc-800 space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
              <span className="font-semibold text-sky-700 dark:text-sky-400">
                {formatAiShareBadgeLabel(bond.aiSharePct)}
              </span>
              <span className="tabular-nums text-slate-700 dark:text-zinc-200 font-semibold">
                {bond.aiSharePct}% ($
                {Math.round(bond.issueSizeM * (bond.aiSharePct / 100)).toLocaleString()}M AI-share)
              </span>
            </div>
            <p className="text-xs text-slate-600 dark:text-zinc-300 leading-relaxed">
              {bond.aiShareRationale}
            </p>
          </div>

          {/* Historical Chart */}
          <div className="bg-slate-50 dark:bg-[#111216] border border-slate-200 dark:border-zinc-800 rounded-xl p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div className="inline-flex items-center p-0.5 bg-white dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-lg">
                <button
                  type="button"
                  onClick={() => setChartView('oas')}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors ${
                    chartView === 'oas'
                      ? 'bg-sky-50 dark:bg-sky-400/15 text-sky-700 dark:text-sky-300'
                      : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-100'
                  }`}
                >
                  OAS History
                </button>
                <button
                  type="button"
                  onClick={() => setChartView('price')}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors ${
                    chartView === 'price'
                      ? 'bg-sky-50 dark:bg-sky-400/15 text-sky-700 dark:text-sky-300'
                      : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-100'
                  }`}
                >
                  Dollar Price
                </button>
              </div>
              <div className="inline-flex items-center p-0.5 bg-white dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-lg">
                {TIMEFRAMES.map((tf) => (
                  <button
                    key={tf}
                    type="button"
                    onClick={() => setTimeframe(tf)}
                    className={`px-2 py-1 text-xs font-mono rounded-md transition-colors ${
                      timeframe === tf
                        ? 'bg-slate-200/80 dark:bg-zinc-800 text-slate-900 dark:text-zinc-100'
                        : 'text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-100'
                    }`}
                  >
                    {tf}
                  </button>
                ))}
              </div>
            </div>

            <div ref={historyChartRef} className="h-[190px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={history} margin={{ top: 6, right: 10, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="2 4" stroke={chartColors.grid} vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 10.5, fill: chartColors.tick }}
                    axisLine={{ stroke: chartColors.axis }}
                    tickLine={false}
                    minTickGap={24}
                  />
                  <YAxis
                    tick={{
                      fontSize: 10.5,
                      fill: chartColors.tick,
                      fontFamily: 'IBM Plex Mono, monospace',
                    }}
                    axisLine={false}
                    tickLine={false}
                    width={44}
                    domain={['auto', 'auto']}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: chartColors.tooltipBg,
                      borderColor: chartColors.tooltipBorder,
                      color: chartColors.tooltipText,
                      borderRadius: '8px',
                      fontSize: '11.5px',
                      fontFamily: 'IBM Plex Mono, monospace',
                    }}
                    labelStyle={{ color: chartColors.tooltipText, fontWeight: 600 }}
                  />
                  {chartView === 'oas' ? (
                    <>
                      <Area
                        type="monotone"
                        dataKey="bondOas"
                        name={`${bond.ticker} OAS (bps)`}
                        stroke={layerColor}
                        strokeWidth={2}
                        fill={layerColor}
                        fillOpacity={0.16}
                        isAnimationActive={false}
                      />
                      <Area
                        type="monotone"
                        dataKey="benchmarkOas"
                        name="ICE BofA US HY (bps)"
                        stroke={chartColors.ghostStroke}
                        strokeDasharray="4 4"
                        strokeWidth={1.5}
                        fill="transparent"
                        isAnimationActive={false}
                      />
                    </>
                  ) : (
                    <Area
                      type="monotone"
                      dataKey="bondPrice"
                      name="Clean Price ($)"
                      stroke="#10b981"
                      strokeWidth={2}
                      fill="#10b981"
                      fillOpacity={0.16}
                      isAnimationActive={false}
                    />
                  )}
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Credit Structure & Covenants */}
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-zinc-100">
              Credit Structure &amp; Covenants
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-zinc-300 leading-relaxed">
              {bond.projectSummary}
            </p>
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3 pt-3 border-t border-slate-200 dark:border-zinc-800 text-xs">
              <div>
                <dt className="text-slate-500 dark:text-zinc-400">Instrument &amp; Structure</dt>
                <dd className="mt-0.5 font-medium text-slate-900 dark:text-zinc-100">
                  {bond.structureType}
                  {bond.instrumentType ? ` · ${bond.instrumentType}` : ''}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500 dark:text-zinc-400">Recourse / Backstop</dt>
                <dd className="mt-0.5 font-medium text-slate-900 dark:text-zinc-100">
                  {bond.recourseLabel}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500 dark:text-zinc-400">Debt-to-Asset / Net Leverage</dt>
                <dd className="mt-0.5 font-mono tabular-nums font-medium text-slate-900 dark:text-zinc-100">
                  {bond.debtToAssetPct}% D/A · {bond.netLeverage.toFixed(1)}x EBITDA
                </dd>
              </div>
              <div>
                <dt className="text-slate-500 dark:text-zinc-400">Recovery (Base / Stress)</dt>
                <dd className="mt-0.5 font-mono tabular-nums font-medium text-slate-900 dark:text-zinc-100">
                  {bond.haircutRecoveryBasePct}% /{' '}
                  <span className="text-amber-700 dark:text-amber-300">
                    {bond.haircutRecoveryStressPct}%
                  </span>
                </dd>
              </div>
              <div>
                <dt className="text-slate-500 dark:text-zinc-400">Interest Coverage / Call</dt>
                <dd className="mt-0.5 font-mono tabular-nums font-medium text-slate-900 dark:text-zinc-100">
                  {bond.interestCoverage.toFixed(1)}x · {bond.nextCallDate}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500 dark:text-zinc-400">Take-or-Pay / Leakage Risk</dt>
                <dd className="mt-0.5 font-mono tabular-nums font-medium text-slate-900 dark:text-zinc-100">
                  {bond.takeOrPayCoveragePct}% · {bond.unrestrictedSubLeakageRisk}
                </dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-slate-500 dark:text-zinc-400">Collateral Package</dt>
                <dd className="mt-0.5 text-slate-700 dark:text-zinc-300">{bond.collateralType}</dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-slate-500 dark:text-zinc-400">Key Indenture Covenant</dt>
                <dd className="mt-0.5 text-slate-700 dark:text-zinc-300">{bond.specialCovenant}</dd>
              </div>
              {bond.ticker === 'CRWV' && (
                <div className="sm:col-span-2 pt-1 text-[11px] text-slate-500 dark:text-zinc-400 italic">
                  Note: Legacy CoreWeave loan rates reflect Q3 2026 Form 10-Q effective interest
                  rates.
                </div>
              )}
            </dl>
          </div>
        </div>
      </div>
    </div>
  );
}
