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
import { BellPlus, Lock, Star, X } from 'lucide-react';
import {
  buildBondHistoricalSeries,
  CAKE_LAYER_MAP,
  formatBondCoupon,
  type LiveBenchmark,
  type LiveBond,
  type TimeframeKey,
} from '../data/bondUniverse';
import type { InsightNoteDoc } from '../contexts/AuthContext';

interface BondDetailDrawerProps {
  bond: LiveBond | null;
  sofr: number;
  activeBenchmark: LiveBenchmark;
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

export function BondDetailDrawer({
  bond,
  sofr,
  activeBenchmark,
  isPinned,
  isAuthenticated,
  bondNotes,
  onClose,
  onToggleWatchlist,
  onCreateAlertForBond,
  onOpenInsightsForBond,
  onRequestSignIn,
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

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-[1px]"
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
              className="text-lg font-semibold text-slate-100 truncate mt-0.5"
            >
              {bond.issuer}
            </h2>
            <p className="text-xs text-slate-400 font-mono tabular-nums mt-0.5 flex flex-wrap items-center gap-1.5">
              <span>
                {bond.ticker} {formatBondCoupon(bond)} due {bond.maturityDate} · CUSIP {bond.cusip}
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

        <div className="p-6 space-y-6">
          {/* Action Row */}
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => onCreateAlertForBond(bond)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-950 bg-cyan-400 hover:bg-cyan-300 rounded-md transition-colors whitespace-nowrap"
            >
              <BellPlus className="w-3.5 h-3.5" aria-hidden="true" />
              Set Spread Alert
            </button>
            <button
              type="button"
              onClick={() => {
                if (!isAuthenticated) {
                  onRequestSignIn();
                  return;
                }
                onToggleWatchlist(bond.id);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-200 bg-[#111827] border border-[#1F2937] hover:border-slate-600 rounded-md transition-colors whitespace-nowrap"
            >
              <Star
                className={`w-3.5 h-3.5 ${isPinned ? 'fill-amber-400 text-amber-400' : ''}`}
                aria-hidden="true"
              />
              {isPinned ? 'Pinned to Watchlist' : 'Pin to Watchlist'}
            </button>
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
                    <span className="font-mono text-[10px] font-medium px-1.5 py-0.5 rounded bg-slate-800/90 text-slate-200 border border-slate-700">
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
            </dl>
          </div>

          {/* Proprietary Desk Insights Preview / Auth Gate */}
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

            {!isAuthenticated ? (
              <div className="border border-[#1F2937] rounded-lg p-4 bg-[#111827] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  <Lock className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" aria-hidden="true" />
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Sign in to unlock proprietary GPU haircut recovery estimates, covenant leakage
                    risk scores, and your private analyst memos for {bond.ticker}.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onRequestSignIn}
                  className="px-3.5 py-2 text-xs font-medium text-slate-950 bg-cyan-400 hover:bg-cyan-300 rounded-md whitespace-nowrap shrink-0"
                >
                  Sign In
                </button>
              </div>
            ) : (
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
