import React, { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowDownRight,
  ArrowUpRight,
  BellRing,
  ChevronRight,
  Zap,
} from 'lucide-react';
import {
  BENCHMARKS,
  buildHistoricalSeries,
  CATEGORY_LIST,
  STRUCTURE_LIST,
  type BenchmarkId,
  type BondStructure,
  type LiveBenchmark,
  type LiveBond,
  type SubSector,
  type TimeframeKey,
} from '../data/bondUniverse';

interface OverviewViewProps {
  bonds: LiveBond[];
  activeBenchmark: LiveBenchmark;
  selectedBenchmark: BenchmarkId;
  onSelectBenchmark: (id: BenchmarkId) => void;
  ust10y: number;
  compositeMetrics: {
    totalParB: number;
    weightedOas: number;
    weightedYtw: number;
    weightedPrice: number;
    weightedOasChg1D: number;
    spreadVsBench: number;
    wideningCount: number;
  };
  openAlertCount: number;
  onSelectBond: (bond: LiveBond) => void;
  onNavigate: (tab: 'screener' | 'trends' | 'alerts' | 'insights') => void;
  onInspectCategory: (category: SubSector) => void;
  onInspectStructure: (structure: BondStructure) => void;
  onSimulateShock: () => void;
}

type ChartMetric = 'oas' | 'ytw' | 'return';

const TIMEFRAMES: TimeframeKey[] = ['1M', '3M', '6M', '1Y', '2Y'];

export function OverviewView({
  bonds,
  activeBenchmark,
  selectedBenchmark,
  onSelectBenchmark,
  ust10y,
  compositeMetrics,
  openAlertCount,
  onSelectBond,
  onNavigate,
  onInspectCategory,
  onInspectStructure,
  onSimulateShock,
}: OverviewViewProps) {
  const [timeframe, setTimeframe] = useState<TimeframeKey>('6M');
  const [chartMetric, setChartMetric] = useState<ChartMetric>('oas');
  const [groupLens, setGroupLens] = useState<'structure' | 'category'>('structure');

  const chartData = useMemo(() => {
    const raw = buildHistoricalSeries(timeframe);
    return raw.map((pt, idx) => {
      const isLast = idx === raw.length - 1;
      const aiVal =
        chartMetric === 'oas'
          ? isLast
            ? compositeMetrics.weightedOas
            : pt.aiCompositeOas
          : chartMetric === 'ytw'
          ? isLast
            ? compositeMetrics.weightedYtw
            : pt.aiCompositeYtw
          : pt.aiCompositeReturn;

      let benchVal = 0;
      if (selectedBenchmark === 'ICE_HY') {
        benchVal =
          chartMetric === 'oas'
            ? isLast
              ? activeBenchmark.oas
              : pt.iceHyOas
            : chartMetric === 'ytw'
            ? isLast
              ? activeBenchmark.ytw
              : pt.iceHyYtw
            : pt.iceHyReturn;
      } else if (selectedBenchmark === 'BBG_HY_TECH') {
        benchVal =
          chartMetric === 'oas'
            ? isLast
              ? activeBenchmark.oas
              : pt.bbgTechOas
            : chartMetric === 'ytw'
            ? isLast
              ? activeBenchmark.ytw
              : pt.bbgTechYtw
            : pt.bbgTechReturn;
      } else {
        benchVal =
          chartMetric === 'oas'
            ? isLast
              ? activeBenchmark.oas
              : pt.iceBbBOas
            : chartMetric === 'ytw'
            ? isLast
              ? activeBenchmark.ytw
              : pt.iceBbBYtw
            : pt.iceBbBReturn;
      }

      return {
        label: pt.label,
        date: pt.date,
        aiComposite: aiVal,
        benchmark: benchVal,
        differential: Number((aiVal - benchVal).toFixed(2)),
      };
    });
  }, [timeframe, chartMetric, selectedBenchmark, compositeMetrics, activeBenchmark]);

  const categoryData = useMemo(() => {
    return CATEGORY_LIST.map((cat) => {
      const group = bonds.filter((b) => b.subSector === cat.id);
      const totalPar = group.reduce((s, b) => s + b.issueSizeM, 0);
      const weightedOas = Math.round(
        group.reduce((s, b) => s + b.oas * b.issueSizeM, 0) / Math.max(1, totalPar)
      );
      const weightedYtw = Number(
        (group.reduce((s, b) => s + b.ytw * b.issueSizeM, 0) / Math.max(1, totalPar)).toFixed(2)
      );
      return {
        ...cat,
        oas: weightedOas,
        ytw: weightedYtw,
        vsBench: weightedOas - activeBenchmark.oas,
        parB: Number((totalPar / 1000).toFixed(2)),
        count: group.length,
        tickers: Array.from(new Set(group.map((g) => g.ticker))).slice(0, 4),
      };
    });
  }, [bonds, activeBenchmark.oas]);

  const structureData = useMemo(() => {
    return STRUCTURE_LIST.map((st) => {
      const group = bonds.filter((b) => b.structureType === st.id);
      const totalPar = group.reduce((s, b) => s + b.issueSizeM, 0);
      const weightedOas = Math.round(
        group.reduce((s, b) => s + b.oas * b.issueSizeM, 0) / Math.max(1, totalPar)
      );
      const weightedYtw = Number(
        (group.reduce((s, b) => s + b.ytw * b.issueSizeM, 0) / Math.max(1, totalPar)).toFixed(2)
      );
      return {
        ...st,
        oas: weightedOas,
        ytw: weightedYtw,
        vsBench: weightedOas - activeBenchmark.oas,
        parB: Number((totalPar / 1000).toFixed(2)),
        count: group.length,
        tickers: Array.from(new Set(group.map((g) => g.ticker))).slice(0, 4),
      };
    });
  }, [bonds, activeBenchmark.oas]);

  const barChartData = useMemo(
    () =>
      (groupLens === 'structure' ? structureData : categoryData).map((item) => ({
        id: item.id,
        shortLabel: item.shortLabel,
        oas: item.oas,
      })),
    [groupLens, structureData, categoryData]
  );

  const topMovers = useMemo(() => {
    return [...bonds]
      .sort((a, b) => Math.abs(b.oasChange1D) - Math.abs(a.oasChange1D))
      .slice(0, 6);
  }, [bonds]);

  const metricUnit = chartMetric === 'oas' ? ' bps' : chartMetric === 'ytw' ? '%' : '';

  return (
    <div className="space-y-6">
      {/* Section Header & Benchmark Bar */}
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            AI &amp; GPU Infrastructure High-Yield Credit Monitor
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Real-time sub-investment-grade debt tracking across {bonds.length} AI &amp; GPU issues ($
            {compositeMetrics.totalParB}B par) spanning Contract-Backed SPVs, Unsecured Corporate
            Junk, GPU Lease SPVs, and 1L Secured Debt.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <label
              htmlFor="benchmark-select"
              className="text-xs font-medium text-slate-500 whitespace-nowrap"
            >
              Benchmark
            </label>
            <select
              id="benchmark-select"
              value={selectedBenchmark}
              onChange={(e) => onSelectBenchmark(e.target.value as BenchmarkId)}
              className="h-9 rounded-md border border-slate-300 bg-white px-3 text-sm font-medium text-slate-900 hover:border-slate-400 focus:border-blue-700"
            >
              {BENCHMARKS.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.shortName} ({b.code})
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={onSimulateShock}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-medium text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            <Zap className="w-3.5 h-3.5 text-amber-600" aria-hidden="true" />
            Simulate Spread Shock
          </button>
        </div>
      </div>

      {/* 4-Column Flat KPI Strip */}
      <section
        aria-label="Key market metrics"
        className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 bg-white border border-slate-200 rounded-lg divide-y sm:divide-y-0 sm:divide-x divide-slate-200"
      >
        <div className="p-5">
          <div className="text-xs font-medium text-slate-500">AI &amp; GPU HY Composite OAS</div>
          <div className="mt-2 flex items-baseline gap-2.5">
            <span className="text-2xl font-semibold font-mono tabular-nums text-slate-900">
              {compositeMetrics.weightedOas} bps
            </span>
            <span
              className={`inline-flex items-center text-xs font-mono tabular-nums font-medium ${
                compositeMetrics.weightedOasChg1D > 0
                  ? 'text-red-700'
                  : compositeMetrics.weightedOasChg1D < 0
                  ? 'text-emerald-700'
                  : 'text-slate-600'
              }`}
            >
              {compositeMetrics.weightedOasChg1D > 0 ? (
                <ArrowUpRight className="w-3.5 h-3.5 mr-0.5" aria-hidden="true" />
              ) : (
                <ArrowDownRight className="w-3.5 h-3.5 mr-0.5" aria-hidden="true" />
              )}
              {compositeMetrics.weightedOasChg1D > 0 ? '+' : ''}
              {compositeMetrics.weightedOasChg1D} bps 1D
            </span>
          </div>
          <div className="mt-1.5 text-xs text-slate-500 font-mono tabular-nums">
            {compositeMetrics.spreadVsBench >= 0 ? '+' : ''}
            {compositeMetrics.spreadVsBench} bps vs {activeBenchmark.shortName} ({activeBenchmark.oas})
          </div>
        </div>

        <div className="p-5">
          <div className="text-xs font-medium text-slate-500">Weighted Yield-to-Worst</div>
          <div className="mt-2 flex items-baseline gap-2.5">
            <span className="text-2xl font-semibold font-mono tabular-nums text-slate-900">
              {compositeMetrics.weightedYtw.toFixed(2)}%
            </span>
            <span className="text-xs font-mono tabular-nums text-slate-600">
              +{(compositeMetrics.weightedYtw - activeBenchmark.ytw).toFixed(2)}% pickup
            </span>
          </div>
          <div className="mt-1.5 text-xs text-slate-500 font-mono tabular-nums">
            UST 10Y: {ust10y.toFixed(2)}% · {activeBenchmark.code}: {activeBenchmark.ytw.toFixed(2)}%
          </div>
        </div>

        <div className="p-5">
          <div className="text-xs font-medium text-slate-500">Par-Weighted Dollar Price</div>
          <div className="mt-2 flex items-baseline gap-2.5">
            <span className="text-2xl font-semibold font-mono tabular-nums text-slate-900">
              ${compositeMetrics.weightedPrice.toFixed(2)}
            </span>
            <span className="text-xs font-mono tabular-nums text-slate-600">
              ${compositeMetrics.totalParB}B tracked
            </span>
          </div>
          <div className="mt-1.5 text-xs text-slate-500">
            {bonds.filter((b) => b.ratingBucket === 'BB').length} BB ·{' '}
            {bonds.filter((b) => b.ratingBucket === 'B').length} B ·{' '}
            {bonds.filter((b) => b.ratingBucket === 'CCC').length} CCC issues
          </div>
        </div>

        <div className="p-5">
          <div className="text-xs font-medium text-slate-500">Automated Market Shift Alerts</div>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <div className="flex items-baseline gap-2.5">
              <span
                className={`text-2xl font-semibold font-mono tabular-nums ${
                  openAlertCount > 0 ? 'text-red-700' : 'text-slate-900'
                }`}
              >
                {openAlertCount}
              </span>
              <span className="text-xs text-slate-600">
                {openAlertCount === 1 ? 'open shift' : 'open shifts'}
              </span>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('alerts')}
              className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:text-blue-900 whitespace-nowrap"
            >
              <BellRing className="w-3.5 h-3.5" aria-hidden="true" />
              Review
            </button>
          </div>
          <div className="mt-1.5 text-xs text-slate-500">
            {compositeMetrics.wideningCount} issues widening &ge; 10 bps intraday
          </div>
        </div>
      </section>

      {/* Credit Group Breakdown: Toggleable between Debt Structure (Contract SPVs vs Unsecured Junk) & Industry Category */}
      <section
        aria-label="AI and GPU Bond Group Breakdown"
        className="bg-white border border-slate-200 rounded-lg overflow-hidden"
      >
        <div className="px-5 py-3.5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              {groupLens === 'structure'
                ? 'Debt Structure & Backing Breakdown'
                : 'Industry Category Breakdown'}
            </h2>
            <p className="text-xs text-slate-500">
              {groupLens === 'structure'
                ? 'Compare Contract-Backed SPV Projects, Unsecured Corporate Junk, GPU Lease SPVs, and 1L Secured Debt. Click any group to inspect.'
                : 'Click any AI & GPU sector category to open its grouped issues in the Bond Screener.'}
            </p>
          </div>

          <div
            role="group"
            aria-label="Group breakdown dimension"
            className="inline-flex items-center p-0.5 bg-slate-100 rounded-md self-start sm:self-auto"
          >
            <button
              type="button"
              onClick={() => setGroupLens('structure')}
              className={`px-3 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                groupLens === 'structure'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              By Debt Structure (4)
            </button>
            <button
              type="button"
              onClick={() => setGroupLens('category')}
              className={`px-3 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                groupLens === 'category'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              By Sector Category (5)
            </button>
          </div>
        </div>

        {groupLens === 'structure' ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
            {structureData.map((st) => (
              <button
                key={st.id}
                type="button"
                onClick={() => onInspectStructure(st.id)}
                className="text-left p-4 hover:bg-slate-50 transition-colors flex flex-col justify-between gap-2.5 group"
              >
                <div>
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-sm font-semibold text-slate-900 group-hover:text-blue-700 transition-colors">
                      {st.id}
                    </span>
                    <ChevronRight
                      className="w-3.5 h-3.5 text-slate-400 group-hover:text-blue-700 shrink-0"
                      aria-hidden="true"
                    />
                  </div>
                  <div className="mt-1 text-xs font-mono tabular-nums text-slate-500">
                    {st.count} issues · ${st.parB.toFixed(2)}B par · {st.ytw.toFixed(2)}% YTW
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="flex items-baseline justify-between gap-2 text-xs font-mono tabular-nums">
                    <span className="font-semibold text-slate-900">{st.oas} bps OAS</span>
                    <span className={st.vsBench > 0 ? 'text-red-700' : 'text-emerald-700'}>
                      {st.vsBench >= 0 ? '+' : ''}
                      {st.vsBench} vs {activeBenchmark.code}
                    </span>
                  </div>
                  <div className="text-xs text-slate-500 font-mono truncate">
                    {st.tickers.join(' · ')}
                  </div>
                </div>
              </button>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
            {categoryData.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => onInspectCategory(cat.id)}
                className="text-left p-4 hover:bg-slate-50 transition-colors flex flex-col justify-between gap-2.5 group"
              >
                <div>
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-sm font-semibold text-slate-900 group-hover:text-blue-700 transition-colors">
                      {cat.id}
                    </span>
                    <ChevronRight
                      className="w-3.5 h-3.5 text-slate-400 group-hover:text-blue-700 shrink-0"
                      aria-hidden="true"
                    />
                  </div>
                  <div className="mt-1 text-xs font-mono tabular-nums text-slate-500">
                    {cat.count} issues · ${cat.parB.toFixed(2)}B par
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="flex items-baseline justify-between gap-2 text-xs font-mono tabular-nums">
                    <span className="font-semibold text-slate-900">{cat.oas} bps OAS</span>
                    <span className={cat.vsBench > 0 ? 'text-red-700' : 'text-emerald-700'}>
                      {cat.vsBench >= 0 ? '+' : ''}
                      {cat.vsBench}
                    </span>
                  </div>
                  <div className="text-xs text-slate-500 font-mono truncate">
                    {cat.tickers.join(' · ')}
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Main Chart + Group Spread Dispersion */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
        <section className="xl:col-span-8 bg-white border border-slate-200 rounded-lg p-5 flex flex-col">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-slate-100">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Performance vs {activeBenchmark.name}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {chartMetric === 'oas'
                  ? 'Option-Adjusted Spread (bps) — lower indicates tightening credit risk'
                  : chartMetric === 'ytw'
                  ? 'Yield-to-Worst (%) across non-investment-grade AI & GPU bond universe'
                  : 'Indexed Total Return (Base = 100 at period start)'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div
                role="group"
                aria-label="Chart metric"
                className="inline-flex items-center p-0.5 bg-slate-100 rounded-md"
              >
                {(
                  [
                    { id: 'oas', label: 'OAS' },
                    { id: 'ytw', label: 'YTW' },
                    { id: 'return', label: 'Total Return' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setChartMetric(item.id)}
                    className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                      chartMetric === item.id
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              <div
                role="group"
                aria-label="Chart timeframe"
                className="inline-flex items-center p-0.5 bg-slate-100 rounded-md"
              >
                {TIMEFRAMES.map((tf) => (
                  <button
                    key={tf}
                    type="button"
                    onClick={() => setTimeframe(tf)}
                    className={`px-2 py-1 text-xs font-mono tabular-nums font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                      timeframe === tf
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {tf}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-6 py-3 text-xs text-slate-600">
            <div className="flex items-center gap-2">
              <span className="w-3 h-0.5 bg-blue-700 inline-block" aria-hidden="true" />
              <span>AI &amp; GPU HY Composite</span>
            </div>
            <div className="flex items-center gap-2">
              <span
                className="w-3 h-0.5 bg-slate-500 inline-block border-t border-dashed border-slate-500"
                aria-hidden="true"
              />
              <span>{activeBenchmark.shortName}</span>
            </div>
          </div>

          <div className="h-[300px] w-full mt-auto">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="aiCompositeFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#1d4ed8" stopOpacity={0.14} />
                    <stop offset="95%" stopColor="#1d4ed8" stopOpacity={0.01} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  axisLine={{ stroke: '#cbd5e1' }}
                  tickLine={false}
                  minTickGap={28}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: '#64748b', fontFamily: 'IBM Plex Mono, monospace' }}
                  axisLine={false}
                  tickLine={false}
                  width={54}
                  domain={['auto', 'auto']}
                  tickFormatter={(v) =>
                    chartMetric === 'oas' ? `${v}` : chartMetric === 'ytw' ? `${v}%` : `${v}`
                  }
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#ffffff',
                    borderColor: '#cbd5e1',
                    borderRadius: '6px',
                    fontSize: '12px',
                    fontFamily: 'IBM Plex Mono, monospace',
                  }}
                  formatter={(value: unknown, name: unknown) => [
                    `${Number(value).toFixed(chartMetric === 'oas' ? 0 : 2)}${metricUnit}`,
                    name === 'aiComposite' ? 'AI & GPU HY Composite' : activeBenchmark.shortName,
                  ]}
                />
                <Area
                  type="monotone"
                  dataKey="aiComposite"
                  stroke="#1d4ed8"
                  strokeWidth={2}
                  fill="url(#aiCompositeFill)"
                  isAnimationActive={false}
                />
                <Area
                  type="monotone"
                  dataKey="benchmark"
                  stroke="#64748b"
                  strokeWidth={1.75}
                  strokeDasharray="4 4"
                  fill="transparent"
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Group OAS Dispersion Bar Chart synced with active lens */}
        <section className="xl:col-span-4 bg-white border border-slate-200 rounded-lg p-5 flex flex-col">
          <div className="pb-4 border-b border-slate-100">
            <h2 className="text-base font-semibold text-slate-900">
              {groupLens === 'structure'
                ? `Structure OAS vs ${activeBenchmark.code}`
                : `Category OAS vs ${activeBenchmark.code}`}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Par-weighted OAS (bps) relative to {activeBenchmark.shortName} ({activeBenchmark.oas}{' '}
              bps)
            </p>
          </div>

          <div className="h-[220px] w-full mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={barChartData}
                layout="vertical"
                margin={{ top: 4, right: 16, left: 4, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                <XAxis
                  type="number"
                  tick={{ fontSize: 11, fill: '#64748b', fontFamily: 'IBM Plex Mono, monospace' }}
                  axisLine={{ stroke: '#cbd5e1' }}
                  tickLine={false}
                />
                <YAxis
                  type="category"
                  dataKey="shortLabel"
                  tick={{ fontSize: 11, fill: '#334155' }}
                  axisLine={false}
                  tickLine={false}
                  width={104}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#ffffff',
                    borderColor: '#cbd5e1',
                    borderRadius: '6px',
                    fontSize: '12px',
                    fontFamily: 'IBM Plex Mono, monospace',
                  }}
                  formatter={(value: unknown) => [`${value} bps`, 'Weighted OAS']}
                />
                <ReferenceLine
                  x={activeBenchmark.oas}
                  stroke="#0f172a"
                  strokeDasharray="3 3"
                  strokeWidth={1.5}
                />
                <Bar
                  dataKey="oas"
                  fill="#1d4ed8"
                  radius={[0, 3, 3, 0]}
                  barSize={18}
                  isAnimationActive={false}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 space-y-2 text-xs">
            {(groupLens === 'structure' ? structureData : categoryData).map((row) => (
              <div key={row.id} className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (groupLens === 'structure') {
                      onInspectStructure(row.id as BondStructure);
                    } else {
                      onInspectCategory(row.id as SubSector);
                    }
                  }}
                  className="text-slate-700 hover:text-blue-700 font-medium truncate text-left"
                >
                  {row.id} <span className="text-slate-400 font-normal">({row.count})</span>
                </button>
                <span className="font-mono tabular-nums text-slate-900 whitespace-nowrap">
                  {row.ytw.toFixed(2)}% YTW ·{' '}
                  <span className={row.vsBench > 0 ? 'text-red-700' : 'text-emerald-700'}>
                    {row.vsBench >= 0 ? '+' : ''}
                    {row.vsBench}
                  </span>
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Live Intraday Movers Table */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Largest Intraday Spread Movers
            </h2>
            <p className="text-xs text-slate-500">
              Select any bond row to inspect live collateral terms, special covenants, historical
              spread trajectory, and alert rules.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('screener')}
            className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:text-blue-900 whitespace-nowrap self-start sm:self-auto"
          >
            View All {bonds.length} Bonds
            <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-medium text-slate-500">
                <th className="py-2.5 px-5">Issuer &amp; Issue</th>
                <th className="py-2.5 px-3">Rating · Debt Structure · Category</th>
                <th className="py-2.5 px-3 text-right">Price</th>
                <th className="py-2.5 px-3 text-right">YTW</th>
                <th className="py-2.5 px-3 text-right">OAS</th>
                <th className="py-2.5 px-3 text-right">vs {activeBenchmark.code}</th>
                <th className="py-2.5 px-5 text-right">1D OAS Shift</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {topMovers.map((bond) => (
                <tr
                  key={bond.id}
                  onClick={() => onSelectBond(bond)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectBond(bond);
                    }
                  }}
                  tabIndex={0}
                  className="hover:bg-slate-50 cursor-pointer transition-colors"
                >
                  <td className="py-3 px-5">
                    <div className="font-medium text-slate-900">{bond.issuer}</div>
                    <div className="text-xs text-slate-500 font-mono tabular-nums">
                      {bond.ticker} {bond.coupon.toFixed(3).replace(/0$/, '')}% {bond.maturityYear} ·{' '}
                      {bond.seniority}
                    </div>
                  </td>
                  <td className="py-3 px-3 text-xs text-slate-600 whitespace-nowrap">
                    <span className="font-mono font-semibold text-slate-900">{bond.rating}</span>
                    <span className="mx-1.5 text-slate-300" aria-hidden="true">
                      ·
                    </span>
                    <span className="font-medium text-slate-800">{bond.structureType}</span>
                    <span className="mx-1.5 text-slate-300" aria-hidden="true">
                      ·
                    </span>
                    <span className="text-slate-500">{bond.subSector}</span>
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-900">
                    {bond.price.toFixed(2)}
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-900">
                    {bond.ytw.toFixed(2)}%
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums font-medium text-slate-900">
                    {bond.oas} bps
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-600">
                    {bond.spreadVsBenchmark >= 0 ? '+' : ''}
                    {bond.spreadVsBenchmark} bps
                  </td>
                  <td className="py-3 px-5 text-right font-mono tabular-nums font-medium whitespace-nowrap">
                    <span
                      className={
                        bond.oasChange1D > 0
                          ? 'text-red-700'
                          : bond.oasChange1D < 0
                          ? 'text-emerald-700'
                          : 'text-slate-600'
                      }
                    >
                      {bond.oasChange1D > 0 ? 'Wider +' : bond.oasChange1D < 0 ? 'Tighter ' : ''}
                      {bond.oasChange1D} bps
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
