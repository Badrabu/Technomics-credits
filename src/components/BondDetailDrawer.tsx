import React, { useMemo, useState, useEffect } from 'react';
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
  BellPlus,
  ExternalLink,
  Globe,
  RotateCcw,
  Star,
  Target,
  X,
  Zap,
} from 'lucide-react';
import {
  buildBondHistoricalSeries,
  CAKE_LAYER_MAP,
  formatAiShareBadgeLabel,
  formatBondCoupon,
  getBondSourceType,
  isBondStale,
  type LiveBenchmark,
  type LiveBond,
  type SourceTypeLabel,
  type TimeframeKey,
} from '../data/bondUniverse';
import {
  STRESS_SCENARIOS,
  type SelectedBondStressImpact,
  type ShockScope,
  type StressScenarioId,
} from '../hooks/useLiveMarketFeed';
import type { InsightNoteDoc } from '../contexts/AuthContext';

interface BondDetailDrawerProps {
  bond: LiveBond | null;
  sofr: number;
  activeBenchmark: LiveBenchmark;
  activeScenario: StressScenarioId;
  shockScope: ShockScope;
  stressImpact: SelectedBondStressImpact | null;
  onApplyStressScenario: (
    scenario: StressScenarioId,
    options?: { scope?: ShockScope; targetBondId?: string | null }
  ) => void;
  onChangeShockScope: (scope: ShockScope) => void;
  onSimulateGpuShock: (bondId: string) => void;
  onResetStressScenario: () => void;
  isPinned: boolean;
  isAuthenticated: boolean;
  bondNotes: InsightNoteDoc[];
  onClose: () => void;
  onToggleWatchlist: (bondId: string) => void;
  onCreateAlertForBond: (bond: LiveBond) => void;
  onOpenInsightsForBond: (bond: LiveBond) => void;
  onRequestSignIn: () => void;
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

function getInstrumentSubTagClasses(instrumentType: string): string {
  if (instrumentType === 'Convertible Notes') {
    return 'bg-violet-950/90 text-violet-200 border-violet-500/70';
  }
  if (instrumentType === 'OEM / Equipment Financing') {
    return 'bg-teal-950/90 text-teal-200 border-teal-500/70';
  }
  return 'bg-slate-800/90 text-slate-200 border-slate-600/80';
}

function getSourceTypePillClasses(sourceType: SourceTypeLabel): string {
  if (sourceType === 'SEC Filing') {
    return 'bg-emerald-950/85 text-emerald-300 border-emerald-600/70';
  }
  if (sourceType === 'Press-Reported (Syndication — No 8-K Yet)') {
    return 'bg-amber-950/90 text-amber-300 border-amber-500/80';
  }
  return 'bg-slate-800/90 text-slate-200 border-slate-600/80';
}

export function BondDetailDrawer({
  bond,
  sofr,
  activeBenchmark,
  activeScenario,
  shockScope,
  stressImpact,
  onApplyStressScenario,
  onChangeShockScope,
  onSimulateGpuShock,
  onResetStressScenario,
  isPinned,
  isAuthenticated,
  bondNotes,
  onClose,
  onToggleWatchlist,
  onCreateAlertForBond,
  onOpenInsightsForBond,
}: BondDetailDrawerProps) {
  const [timeframe, setTimeframe] = useState<TimeframeKey>('6M');
  const [chartView, setChartView] = useState<'oas' | 'price'>('oas');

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

  const layerMeta = CAKE_LAYER_MAP[bond.cakeLayer];
  const structureAccent =
    bond.structureBucket === 'Senior Unsecured'
      ? 'text-cyan-300'
      : bond.structureBucket === 'SPV / Project-Backed'
      ? 'text-amber-300'
      : 'text-red-300';

  const hasSafeSourceUrl = isSafeHttpUrl(bond.sourceUrl);
  const bondStale = isBondStale(bond);
  const sourceType = getBondSourceType(bond);
  const filingSourceDate = bond.asOf ?? bond.pricingDate ?? bond.lastVerified;
  const maturitySummary = bond.maturityLabel
    ? `${bond.maturityLabel} (${bond.duration.toFixed(1)}y dur)`
    : `due ${bond.maturityDate}`;

  return (
    <div
      className="fixed inset-x-0 top-12 bottom-0 z-40 flex justify-end bg-black/65 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="bond-drawer-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-[#0B111E] h-full overflow-y-auto border-l border-[#1F2937] flex flex-col text-slate-100"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="sticky top-0 z-10 bg-[#0B111E] border-b border-[#1F2937] px-6 py-4 flex items-start justify-between gap-4">
          <div className="min-w-0">
            <div className={`text-[11px] font-mono ${structureAccent}`}>
              {layerMeta.code} {layerMeta.name} · {bond.structureBucket}
            </div>
            <h2
              id="bond-drawer-title"
              className="text-lg font-semibold text-slate-100 mt-0.5 flex flex-wrap items-center gap-2"
            >
              <span className="truncate">{bond.issuer}</span>
              {bond.dealStatus === 'Pending Syndication' && (
                <span className="font-mono text-[10px] font-bold tracking-wider uppercase px-1.5 py-0.5 rounded bg-amber-950/90 text-amber-300 border border-amber-500/80 whitespace-nowrap shrink-0">
                  PENDING SYNDICATION
                </span>
              )}
            </h2>
            <p className="text-xs text-slate-400 font-mono tabular-nums mt-0.5 flex flex-wrap items-center gap-1.5">
              <span>
                {bond.ticker} {formatBondCoupon(bond)} {maturitySummary} · CUSIP {bond.cusip}
              </span>
              {bond.rating === 'Expected IG' ? (
                <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-amber-950/90 text-amber-300 border border-amber-500/70">
                  Expected IG
                </span>
              ) : (
                <span>
                  · {bond.rating} ({bond.creditTier})
                </span>
              )}
              {bond.instrumentType && (
                <span
                  className={`text-[10px] font-semibold px-1.5 py-0.5 rounded border ${getInstrumentSubTagClasses(
                    bond.instrumentType
                  )}`}
                >
                  {bond.instrumentType}
                </span>
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close bond tearsheet"
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-md text-slate-400 hover:text-white hover:bg-slate-800 transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* High-Contrast Selected Bond Stress Tearsheet (when a shock scenario is active) */}
          {stressImpact && (
            <section
              aria-label="Selected Bond Stress Tearsheet"
              className={`rounded-lg border p-4 space-y-3 ${
                stressImpact.scenarioId === 'gpu_obsolescence'
                  ? 'bg-[#210D12] border-[#EF4444]/80 shadow-[0_0_24px_-8px_rgba(239,68,68,0.55)]'
                  : stressImpact.scenarioId === 'capex_pause'
                  ? 'bg-[#21160A] border-[#F59E0B]/80 shadow-[0_0_24px_-8px_rgba(245,158,11,0.5)]'
                  : 'bg-[#091D26] border-[#06B6D4]/80 shadow-[0_0_24px_-8px_rgba(6,182,212,0.5)]'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2 min-w-0">
                  <AlertTriangle
                    className={`w-4 h-4 shrink-0 ${
                      stressImpact.scenarioId === 'gpu_obsolescence'
                        ? 'text-red-400'
                        : stressImpact.scenarioId === 'capex_pause'
                        ? 'text-amber-400'
                        : 'text-cyan-400'
                    }`}
                    aria-hidden="true"
                  />
                  <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-white">
                    Selected Bond Stress Tearsheet
                  </span>
                  <span
                    className={`font-mono text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded border whitespace-nowrap ${
                      shockScope === 'selected'
                        ? 'bg-amber-950/90 text-amber-200 border-amber-500/70'
                        : 'bg-red-950/90 text-red-200 border-red-500/70'
                    }`}
                  >
                    {shockScope === 'selected' ? 'Selected Bond Only' : 'Full Market Shock'}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      onChangeShockScope(shockScope === 'selected' ? 'market' : 'selected')
                    }
                    className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-mono font-semibold text-amber-200 bg-amber-950/80 hover:bg-amber-900/80 border border-amber-600/70 rounded transition-colors whitespace-nowrap"
                  >
                    {shockScope === 'selected' ? (
                      <>
                        <Globe className="w-3 h-3" aria-hidden="true" />
                        Expand to Full Market Shock
                      </>
                    ) : (
                      <>
                        <Target className="w-3 h-3" aria-hidden="true" />
                        Target Selected Bond Only
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={onResetStressScenario}
                    className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-mono font-semibold text-slate-100 bg-slate-900/90 hover:bg-slate-800 border border-slate-600 rounded transition-colors shrink-0"
                  >
                    <RotateCcw className="w-3 h-3 text-cyan-400" aria-hidden="true" />
                    Reset Base
                  </button>
                </div>
              </div>

              <div className="text-[11px] font-mono text-slate-300">
                Scenario: <strong className="text-white">{stressImpact.scenarioTitle}</strong>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div className="bg-[#090D16]/90 border border-slate-700/80 rounded-md p-3">
                  <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                    Price (Base → Shock)
                  </div>
                  <div className="mt-1 font-mono tabular-nums text-xs font-bold text-white flex items-baseline gap-1">
                    <span className="text-slate-400 font-normal">
                      {stressImpact.basePrice.toFixed(2)}
                    </span>
                    <span className="text-slate-500">→</span>
                    <span>{stressImpact.shockedPrice.toFixed(2)}</span>
                  </div>
                  <div
                    className={`mt-0.5 text-[11px] font-mono tabular-nums font-semibold ${
                      stressImpact.priceDeltaPts < 0 ? 'text-red-400' : 'text-emerald-400'
                    }`}
                  >
                    {stressImpact.priceDeltaPts >= 0 ? '+' : ''}
                    {stressImpact.priceDeltaPts.toFixed(2)} pts (
                    {stressImpact.priceDeltaPct >= 0 ? '+' : ''}
                    {stressImpact.priceDeltaPct.toFixed(1)}%)
                  </div>
                </div>

                <div className="bg-[#090D16]/90 border border-slate-700/80 rounded-md p-3">
                  <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                    OAS (Base → Shock)
                  </div>
                  <div className="mt-1 font-mono tabular-nums text-xs font-bold text-white flex items-baseline gap-1">
                    <span className="text-slate-400 font-normal">{stressImpact.baseOas}</span>
                    <span className="text-slate-500">→</span>
                    <span>{stressImpact.shockedOas} bp</span>
                  </div>
                  <div className="mt-0.5 text-[11px] font-mono tabular-nums font-semibold text-amber-300">
                    {stressImpact.oasDeltaBps >= 0 ? '+' : ''}
                    {stressImpact.oasDeltaBps} bps
                  </div>
                </div>

                <div className="bg-[#090D16]/90 border border-slate-700/80 rounded-md p-3">
                  <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                    YTW (Base → Shock)
                  </div>
                  <div className="mt-1 font-mono tabular-nums text-xs font-bold text-white flex items-baseline gap-1">
                    <span className="text-slate-400 font-normal">
                      {stressImpact.baseYtw.toFixed(2)}%
                    </span>
                    <span className="text-slate-500">→</span>
                    <span>{stressImpact.shockedYtw.toFixed(2)}%</span>
                  </div>
                  <div className="mt-0.5 text-[11px] font-mono tabular-nums font-semibold text-amber-300">
                    {stressImpact.ytwDeltaPct >= 0 ? '+' : ''}
                    {stressImpact.ytwDeltaPct.toFixed(2)}%
                  </div>
                </div>

                <div className="bg-[#090D16]/90 border border-slate-700/80 rounded-md p-3">
                  <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                    Est. Dollar Loss ($M)
                  </div>
                  <div
                    className={`mt-1 font-mono tabular-nums text-sm font-bold ${
                      stressImpact.estDollarLossM < 0 ? 'text-red-400' : 'text-emerald-400'
                    }`}
                  >
                    {stressImpact.estDollarLossM < 0 ? '-' : '+'}$
                    {Math.abs(stressImpact.estDollarLossM).toLocaleString(undefined, {
                      minimumFractionDigits: 1,
                      maximumFractionDigits: 1,
                    })}
                    M
                  </div>
                  <div className="mt-0.5 text-[10.5px] font-mono tabular-nums text-slate-400">
                    on ${stressImpact.parBasisM.toLocaleString()}M par
                  </div>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-2 border-t border-white/10 text-[11px] leading-snug">
                <p className="text-slate-200">
                  <span className="font-mono text-amber-300 font-semibold">
                    Rec {stressImpact.baseRecoveryPct}% → {stressImpact.shockedRecoveryPct}%:
                  </span>{' '}
                  {stressImpact.collateralCoverageNote}
                </p>
                <span className="font-mono tabular-nums text-slate-300 whitespace-nowrap shrink-0">
                  {shockScope === 'selected'
                    ? 'Other bonds at Base'
                    : `Mkt Avg: ${stressImpact.marketAvgOasDeltaBps >= 0 ? '+' : ''}${
                        stressImpact.marketAvgOasDeltaBps
                      } bp / ${stressImpact.marketAvgPriceDeltaPts >= 0 ? '+' : ''}${stressImpact.marketAvgPriceDeltaPts.toFixed(
                        2
                      )} pts`}
                </span>
              </div>
            </section>
          )}

          {/* Action Row + Primary Filing Link + Quick Scenario Strip */}
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onSimulateGpuShock(bond.id)}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-amber-100 bg-amber-950/80 border border-amber-600/80 hover:bg-amber-900/80 rounded-md transition-colors whitespace-nowrap"
              >
                <Zap className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
                Simulate GPU Shock
              </button>
              <button
                type="button"
                onClick={() => onCreateAlertForBond(bond)}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-950 bg-cyan-400 hover:bg-cyan-300 rounded-md transition-colors whitespace-nowrap"
              >
                <BellPlus className="w-3.5 h-3.5" aria-hidden="true" />
                Set Spread Alert
              </button>
              <button
                type="button"
                onClick={() => onToggleWatchlist(bond.id)}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-200 bg-[#111827] border border-[#1F2937] hover:border-slate-600 rounded-md transition-colors whitespace-nowrap"
              >
                <Star
                  className={`w-3.5 h-3.5 ${isPinned ? 'fill-amber-400 text-amber-400' : ''}`}
                  aria-hidden="true"
                />
                {isPinned ? 'Pinned' : 'Pin'}
              </button>
              {hasSafeSourceUrl && (
                <div className="inline-flex flex-wrap items-center gap-1.5">
                  <a
                    href={bond.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-mono font-medium text-cyan-200 bg-[#0D1E2B] border border-cyan-500/50 hover:border-cyan-400 hover:text-white rounded-md transition-colors whitespace-nowrap"
                  >
                    Primary Filing / Source
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                  <span
                    className={`font-mono text-[10px] font-semibold px-2 py-0.5 rounded-full border whitespace-nowrap ${getSourceTypePillClasses(
                      sourceType
                    )}`}
                  >
                    {sourceType}
                  </span>
                  {filingSourceDate && (
                    <span className="font-mono text-[10.5px] tabular-nums text-slate-400 px-2 py-1 rounded bg-[#090D16] border border-[#1F2937] whitespace-nowrap">
                      Filing / Source Date: {filingSourceDate}
                    </span>
                  )}
                  {bondStale && (
                    <span className="font-mono text-[10px] font-bold tracking-wider uppercase px-2 py-0.5 rounded-full bg-amber-950/90 text-amber-300 border border-amber-500/80 whitespace-nowrap">
                      STALE (&gt;90d)
                    </span>
                  )}
                </div>
              )}
            </div>

            {/* Inline Stress-Test Switcher for One-Click Issue Shocking */}
            <div
              role="group"
              aria-label="Stress-test this issue"
              className="inline-flex items-center p-0.5 bg-[#090D16] border border-[#1F2937] rounded-md"
            >
              {STRESS_SCENARIOS.map((sc) => {
                const active = activeScenario === sc.id;
                const activeCls =
                  sc.id === 'gpu_obsolescence'
                    ? 'bg-[#EF4444] text-white font-semibold'
                    : sc.id === 'capex_pause'
                    ? 'bg-[#F59E0B] text-slate-950 font-semibold'
                    : sc.id === 'rates_100bps'
                    ? 'bg-[#06B6D4] text-slate-950 font-semibold'
                    : 'bg-slate-800 text-slate-100 font-medium';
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
                    className={`px-2 py-1 text-[10.5px] font-mono rounded-xs transition-colors whitespace-nowrap ${
                      active ? activeCls : 'text-slate-400 hover:text-slate-100'
                    }`}
                  >
                    {sc.shortLabel}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Live Pricing Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 bg-[#111827] border border-[#1F2937] rounded-lg divide-y sm:divide-y-0 sm:divide-x divide-[#1F2937]">
            <div className="p-3.5">
              <div className="text-xs text-slate-400">Bid / Ask</div>
              <div className="mt-1 text-sm font-mono tabular-nums font-semibold text-slate-100">
                {bond.bidPrice.toFixed(2)} / {bond.askPrice.toFixed(2)}
              </div>
              <div className="text-xs font-mono tabular-nums text-slate-400 mt-0.5">
                1D: {bond.priceChange1D >= 0 ? '+' : ''}
                {bond.priceChange1D.toFixed(2)} pts
              </div>
            </div>
            <div className="p-3.5">
              <div className="text-xs text-slate-400">Yield-to-Worst</div>
              <div className="mt-1 text-sm font-mono tabular-nums font-semibold text-slate-100">
                {bond.ytw.toFixed(2)}%
              </div>
              <div className="text-xs font-mono tabular-nums text-slate-400 mt-0.5">
                {bond.isFloatingRate
                  ? `SOFR ${sofr.toFixed(2)}% + ${bond.oas}bp${
                      bond.oidAmortizationPct
                        ? ` + ${bond.oidAmortizationPct.toFixed(2)}% OID`
                        : ''
                    }`
                  : bond.couponDisplay
                  ? `Rate: ${bond.couponDisplay}`
                  : `Coupon: ${formatBondCoupon(bond)}`}
                {bond.oid && !bond.isFloatingRate ? ` · OID ${bond.oid}` : ''}
              </div>
            </div>
            <div className="p-3.5">
              <div className="text-xs text-slate-400">Option-Adjusted Spread</div>
              <div className="mt-1 text-sm font-mono tabular-nums font-semibold text-slate-100">
                {bond.oas} bps
              </div>
              <div
                className={`text-xs font-mono tabular-nums mt-0.5 ${
                  bond.oasChange1D > 0
                    ? 'text-red-400'
                    : bond.oasChange1D < 0
                    ? 'text-emerald-400'
                    : 'text-slate-400'
                }`}
              >
                1D: {bond.oasChange1D > 0 ? '+' : ''}
                {bond.oasChange1D} bps
              </div>
            </div>
            <div className="p-3.5">
              <div className="text-xs text-slate-400">vs {activeBenchmark.code}</div>
              <div className="mt-1 text-sm font-mono tabular-nums font-semibold text-slate-100">
                {bond.spreadVsBenchmark >= 0 ? '+' : ''}
                {bond.spreadVsBenchmark} bps
              </div>
              <div className="text-xs font-mono tabular-nums text-slate-400 mt-0.5">
                Eff Dur: {bond.duration.toFixed(2)}y
              </div>
            </div>
          </div>

          {/* Historical Chart */}
          <div className="bg-[#111827] border border-[#1F2937] rounded-lg p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div className="inline-flex items-center p-0.5 bg-[#090D16] border border-[#1F2937] rounded-md">
                <button
                  type="button"
                  onClick={() => setChartView('oas')}
                  className={`px-2.5 py-1 text-xs font-medium rounded transition-colors ${
                    chartView === 'oas'
                      ? 'bg-slate-800 text-white'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  OAS vs Benchmark
                </button>
                <button
                  type="button"
                  onClick={() => setChartView('price')}
                  className={`px-2.5 py-1 text-xs font-medium rounded transition-colors ${
                    chartView === 'price'
                      ? 'bg-slate-800 text-white'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Dollar Price
                </button>
              </div>
              <div className="inline-flex items-center p-0.5 bg-[#090D16] border border-[#1F2937] rounded-md">
                {TIMEFRAMES.map((tf) => (
                  <button
                    key={tf}
                    type="button"
                    onClick={() => setTimeframe(tf)}
                    className={`px-2 py-1 text-xs font-mono rounded transition-colors ${
                      timeframe === tf
                        ? 'bg-slate-800 text-white'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {tf}
                  </button>
                ))}
              </div>
            </div>

            <div className="h-[220px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={history} margin={{ top: 6, right: 10, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1F2937" vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 11, fill: '#94A3B8' }}
                    axisLine={{ stroke: '#334155' }}
                    tickLine={false}
                    minTickGap={24}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: '#94A3B8', fontFamily: 'IBM Plex Mono, monospace' }}
                    axisLine={false}
                    tickLine={false}
                    width={48}
                    domain={['auto', 'auto']}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0B111E',
                      borderColor: '#334155',
                      borderRadius: '6px',
                      fontSize: '12px',
                      fontFamily: 'IBM Plex Mono, monospace',
                      color: '#F1F5F9',
                    }}
                  />
                  {chartView === 'oas' ? (
                    <>
                      <Area
                        type="monotone"
                        dataKey="bondOas"
                        name={`${bond.ticker} OAS (bps)`}
                        stroke={
                          bond.structureBucket === 'Senior Unsecured'
                            ? '#06B6D4'
                            : bond.structureBucket === 'SPV / Project-Backed'
                            ? '#F59E0B'
                            : '#EF4444'
                        }
                        strokeWidth={2}
                        fill={
                          bond.structureBucket === 'Senior Unsecured'
                            ? '#06B6D4'
                            : bond.structureBucket === 'SPV / Project-Backed'
                            ? '#F59E0B'
                            : '#EF4444'
                        }
                        fillOpacity={0.18}
                        isAnimationActive={false}
                      />
                      <Area
                        type="monotone"
                        dataKey="benchmarkOas"
                        name="ICE BofA US HY (bps)"
                        stroke="#64748B"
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
                      stroke="#10B981"
                      strokeWidth={2}
                      fill="#10B981"
                      fillOpacity={0.18}
                      isAnimationActive={false}
                    />
                  )}
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Credit Structure & Collateral Summary */}
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-slate-100">
              Credit Structure &amp; AI Infrastructure Backing
            </h3>
            <p className="text-sm text-slate-300 leading-relaxed">{bond.projectSummary}</p>
            <dl className="grid grid-cols-2 gap-x-6 gap-y-3 pt-3 border-t border-[#1F2937] text-xs">
              <div>
                <dt className="text-slate-400">Capital Stack Tier</dt>
                <dd className="font-medium text-slate-100 mt-0.5">
                  {layerMeta.code} · {layerMeta.name}
                </dd>
              </div>
              <div>
                <dt className="text-slate-400">Debt Structure &amp; Credit Tier</dt>
                <dd className={`font-medium mt-0.5 flex flex-wrap items-center gap-1.5 ${structureAccent}`}>
                  <span>{bond.structureType}</span>
                  {bond.rating === 'Expected IG' ? (
                    <span className="font-mono text-[10px] font-semibold px-1.5 py-0.5 rounded bg-amber-950/90 text-amber-300 border border-amber-500/70">
                      Expected IG
                    </span>
                  ) : (
                    <span className="font-mono text-slate-300">
                      · {bond.rating} ({bond.creditTier})
                    </span>
                  )}
                  {bond.instrumentType && (
                    <span
                      className={`font-mono text-[10px] font-medium px-1.5 py-0.5 rounded border ${getInstrumentSubTagClasses(
                        bond.instrumentType
                      )}`}
                    >
                      {bond.instrumentType}
                    </span>
                  )}
                </dd>
              </div>
              <div>
                <dt className="text-slate-400">Recourse / Backstop</dt>
                <dd className="font-medium text-slate-100 mt-0.5">{bond.recourseLabel}</dd>
              </div>
              <div>
                <dt className="text-slate-400">
                  Issue Size &amp; AI-Capex Share{bond.pricingDate ? ' / Pricing' : ''}
                </dt>
                <dd className="font-mono tabular-nums font-medium text-slate-100 mt-0.5">
                  ${bond.issueSizeM.toLocaleString()}M ·{' '}
                  <span className="text-cyan-300">
                    {bond.aiSharePct}% AI ($
                    {Math.round(bond.issueSizeM * (bond.aiSharePct / 100)).toLocaleString()}M)
                  </span>
                  {bond.pricingDate ? ` · ${bond.pricingDate}` : ''}
                </dd>
              </div>
              <div
                className={`col-span-2 rounded-md px-3 py-2.5 border ${
                  bond.aiSharePct === 100
                    ? 'bg-[#091D19] border-emerald-700/60'
                    : 'bg-[#0D1526] border-cyan-900/60'
                }`}
              >
                <dt
                  className={`text-[11px] font-mono uppercase tracking-wider flex flex-wrap items-center justify-between gap-2 ${
                    bond.aiSharePct === 100 ? 'text-emerald-300' : 'text-cyan-300'
                  }`}
                >
                  <span>{formatAiShareBadgeLabel(bond.aiSharePct)}</span>
                  <span className="font-semibold tabular-nums">{bond.aiSharePct}% AI Share</span>
                </dt>
                <dd className="text-xs text-slate-200 leading-relaxed mt-1">
                  {bond.aiShareRationale}
                </dd>
              </div>
              <div>
                <dt className="text-slate-400">Debt-to-Asset / Net Leverage</dt>
                <dd className="font-mono tabular-nums font-medium text-slate-100 mt-0.5">
                  {bond.debtToAssetPct}% D/A · {bond.netLeverage.toFixed(1)}x EBITDA
                </dd>
              </div>
              <div>
                <dt className="text-slate-400">Interest Coverage / Call</dt>
                <dd className="font-mono tabular-nums font-medium text-slate-100 mt-0.5">
                  {bond.interestCoverage.toFixed(1)}x · {bond.nextCallDate}
                </dd>
              </div>
              <div className="col-span-2">
                <dt className="text-slate-400">Collateral Package</dt>
                <dd className="font-medium text-slate-200 mt-0.5">{bond.collateralType}</dd>
              </div>
              <div className="col-span-2">
                <dt className="text-slate-400">Key Indenture Covenant</dt>
                <dd className="font-medium text-slate-200 mt-0.5">{bond.specialCovenant}</dd>
              </div>
              {hasSafeSourceUrl && (
                <div className="col-span-2 pt-1 flex flex-wrap items-center justify-between gap-3">
                  <dt className="text-slate-400">Primary Source Documentation</dt>
                  <dd className="flex flex-wrap items-center gap-2">
                    <a
                      href={bond.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-mono text-xs text-cyan-400 hover:text-cyan-300 underline underline-offset-2"
                    >
                      Primary Filing / Source ↗
                    </a>
                    <span
                      className={`font-mono text-[10px] font-semibold px-2 py-0.5 rounded-full border whitespace-nowrap ${getSourceTypePillClasses(
                        sourceType
                      )}`}
                    >
                      {sourceType}
                    </span>
                    {filingSourceDate && (
                      <span className="font-mono text-[10.5px] tabular-nums text-slate-400">
                        Filing / Source Date: {filingSourceDate}
                      </span>
                    )}
                    {bondStale && (
                      <span className="font-mono text-[10px] font-bold tracking-wider uppercase px-2 py-0.5 rounded-full bg-amber-950/90 text-amber-300 border border-amber-500/80 whitespace-nowrap">
                        STALE (&gt;90d)
                      </span>
                    )}
                  </dd>
                </div>
              )}
              {bond.ticker === 'CRWV' && (
                <div className="col-span-2 pt-1 border-t border-[#1F2937]/70 text-[11px] text-slate-400 italic">
                  Note: Legacy CoreWeave loan rates reflect Q3 2026 Form 10-Q effective interest rates.
                </div>
              )}
            </dl>
          </div>

          {/* Proprietary Desk Insights */}
          <div className="pt-4 border-t border-[#1F2937] space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-slate-100">
                Proprietary Credit Analytics &amp; Analyst Notes
              </h3>
              {isAuthenticated && (
                <button
                  type="button"
                  onClick={() => onOpenInsightsForBond(bond)}
                  className="text-xs font-medium text-cyan-400 hover:text-cyan-300"
                >
                  Open in Desk Notes
                </button>
              )}
            </div>

            {!isAuthenticated ? null : (
              <div className="space-y-3">
                <dl className="grid grid-cols-3 gap-3 bg-[#111827] border border-[#1F2937] rounded-lg p-3.5 text-xs">
                  <div>
                    <dt className="text-slate-400">Stress Recovery</dt>
                    <dd className="font-mono tabular-nums font-semibold text-slate-100 mt-0.5">
                      {bond.haircutRecoveryStressPct}% (Base {bond.haircutRecoveryBasePct}%)
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-400">Take-or-Pay</dt>
                    <dd className="font-mono tabular-nums font-semibold text-slate-100 mt-0.5">
                      {bond.takeOrPayCoveragePct}%
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-400">Leakage Risk</dt>
                    <dd className="font-medium text-slate-100 mt-0.5">
                      {bond.unrestrictedSubLeakageRisk} ({bond.covenantScore}/10)
                    </dd>
                  </div>
                </dl>

                {bondNotes.length === 0 ? (
                  <p className="text-xs text-slate-400">
                    No private analyst memos logged for {bond.ticker} yet.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {bondNotes.map((note) => (
                      <div
                        key={note.id}
                        className="bg-[#111827] border border-[#1F2937] rounded-lg p-3 text-xs space-y-1"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-slate-100">{note.title}</span>
                          <span className="font-mono text-cyan-400">
                            {note.conviction} · Target {note.targetSpreadBps} bps
                          </span>
                        </div>
                        <p className="text-slate-300 leading-relaxed">{note.thesis}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
