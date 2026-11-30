import React, { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  BENCHMARKS,
  buildBondHistoricalSeries,
  buildHistoricalSeries,
  CATEGORY_LIST,
  STRUCTURE_LIST,
  type BenchmarkId,
  type LiveBenchmark,
  type LiveBond,
  type RatingBucket,
  type TimeframeKey,
} from '../data/bondUniverse';

interface HistoricalTrendsViewProps {
  bonds: LiveBond[];
  activeBenchmark: LiveBenchmark;
  selectedBenchmark: BenchmarkId;
  onSelectBenchmark: (id: BenchmarkId) => void;
  onSelectBond: (bond: LiveBond) => void;
}

const TIMEFRAMES: TimeframeKey[] = ['1M', '3M', '6M', '1Y', '2Y'];
const OVERLAY_COLORS = ['#0f766e', '#b45309', '#be123c'];
const FEATURED_OVERLAY_IDS = [
  'stgt-abilene-9375-32',
  'sopp-meta-8125-34',
  'jptr-nm-10625-31',
  'marc-indiana-8875-32',
  'crwv-unsec-1175-31',
  'lumn-fiber-1000-32',
  'zayo-metro-950-30',
  'hut-cloud-10375-30',
  'spcx-saturn-8375-30',
  'xai-colossus2-950-30',
  'crwv-ddtl-55-31',
  'smci-8625-29',
];

export function HistoricalTrendsView({
  bonds,
  activeBenchmark,
  selectedBenchmark,
  onSelectBenchmark,
  onSelectBond,
}: HistoricalTrendsViewProps) {
  const [timeframe, setTimeframe] = useState<TimeframeKey>('1Y');
  const [attributionMode, setAttributionMode] = useState<'structure' | 'category' | 'rating'>(
    'structure'
  );
  const [overlayBondIds, setOverlayBondIds] = useState<string[]>([
    'stgt-abilene-9375-32',
    'crwv-unsec-1175-31',
    'spcx-saturn-8375-30',
  ]);

  const toggleOverlayBond = (id: string) => {
    setOverlayBondIds((prev) => {
      if (prev.includes(id)) {
        return prev.filter((item) => item !== id);
      }
      if (prev.length >= 3) {
        return [...prev.slice(1), id];
      }
      return [...prev, id];
    });
  };

  const overlayBonds = useMemo(
    () =>
      overlayBondIds
        .map((id) => bonds.find((b) => b.id === id))
        .filter((b): b is LiveBond => Boolean(b)),
    [overlayBondIds, bonds]
  );

  const overlayCandidates = useMemo(() => {
    const featured = FEATURED_OVERLAY_IDS.map((id) => bonds.find((b) => b.id === id)).filter(
      (b): b is LiveBond => Boolean(b)
    );
    return featured.length > 0 ? featured : bonds.slice(0, 12);
  }, [bonds]);

  const mergedSeries = useMemo(() => {
    const base = buildHistoricalSeries(timeframe);
    const bondSeriesList = overlayBonds.map((b) => ({
      bond: b,
      points: buildBondHistoricalSeries(b, timeframe),
    }));

    return base.map((pt, idx) => {
      const benchOas =
        selectedBenchmark === 'ICE_HY'
          ? pt.iceHyOas
          : selectedBenchmark === 'BBG_HY_TECH'
          ? pt.bbgTechOas
          : pt.iceBbBOas;

      const row: Record<string, string | number> = {
        label: pt.label,
        date: pt.date,
        aiCompositeOas: pt.aiCompositeOas,
        benchmarkOas: benchOas,
        spreadOverBench: pt.aiCompositeOas - benchOas,
        aiReturn: pt.aiCompositeReturn,
        benchReturn:
          selectedBenchmark === 'ICE_HY'
            ? pt.iceHyReturn
            : selectedBenchmark === 'BBG_HY_TECH'
            ? pt.bbgTechReturn
            : pt.iceBbBReturn,
      };

      bondSeriesList.forEach(({ bond, points }) => {
        row[bond.id] = points[idx]?.bondOas ?? bond.oas;
      });

      return row;
    });
  }, [timeframe, overlayBonds, selectedBenchmark]);

  const periodStats = useMemo(() => {
    if (mergedSeries.length < 2) {
      return {
        avgDiff: 0,
        maxDiff: 0,
        minDiff: 0,
        aiPeriodReturn: 0,
        benchPeriodReturn: 0,
      };
    }
    const diffs = mergedSeries.map((r) => Number(r.spreadOverBench));
    const avgDiff = Math.round(diffs.reduce((s, v) => s + v, 0) / diffs.length);
    const maxDiff = Math.max(...diffs);
    const minDiff = Math.min(...diffs);
    const first = mergedSeries[0];
    const last = mergedSeries[mergedSeries.length - 1];
    const aiPeriodReturn = Number(
      (((Number(last.aiReturn) - Number(first.aiReturn)) / Number(first.aiReturn)) * 100).toFixed(2)
    );
    const benchPeriodReturn = Number(
      (
        ((Number(last.benchReturn) - Number(first.benchReturn)) / Number(first.benchReturn)) *
        100
      ).toFixed(2)
    );

    return { avgDiff, maxDiff, minDiff, aiPeriodReturn, benchPeriodReturn };
  }, [mergedSeries]);

  const structureAttribution = useMemo(() => {
    return STRUCTURE_LIST.map((st) => {
      const group = bonds.filter((b) => b.structureType === st.id);
      const totalPar = group.reduce((s, b) => s + b.issueSizeM, 0);
      const avgOas = Math.round(
        group.reduce((s, b) => s + b.oas * b.issueSizeM, 0) / Math.max(1, totalPar)
      );
      const avgYtw = Number(
        (group.reduce((s, b) => s + b.ytw * b.issueSizeM, 0) / Math.max(1, totalPar)).toFixed(2)
      );
      return {
        id: st.id,
        label: st.id,
        subLabel: `${group.length} issues · ${avgOas - activeBenchmark.oas >= 0 ? '+' : ''}${
          avgOas - activeBenchmark.oas
        } bps vs ${activeBenchmark.code}`,
        parB: Number((totalPar / 1000).toFixed(2)),
        avgOas,
        avgYtw,
        ret3M: st.ret3M,
        ret1Y: st.ret1Y,
      };
    });
  }, [bonds, activeBenchmark.oas, activeBenchmark.code]);

  const categoryAttribution = useMemo(() => {
    return CATEGORY_LIST.map((cat) => {
      const group = bonds.filter((b) => b.subSector === cat.id);
      const totalPar = group.reduce((s, b) => s + b.issueSizeM, 0);
      const avgOas = Math.round(
        group.reduce((s, b) => s + b.oas * b.issueSizeM, 0) / Math.max(1, totalPar)
      );
      const avgYtw = Number(
        (group.reduce((s, b) => s + b.ytw * b.issueSizeM, 0) / Math.max(1, totalPar)).toFixed(2)
      );
      return {
        id: cat.id,
        label: cat.id,
        subLabel: `${group.length} issues · ${avgOas - activeBenchmark.oas >= 0 ? '+' : ''}${
          avgOas - activeBenchmark.oas
        } bps vs ${activeBenchmark.code}`,
        parB: Number((totalPar / 1000).toFixed(2)),
        avgOas,
        avgYtw,
        ret3M: cat.ret3M,
        ret1Y: cat.ret1Y,
      };
    });
  }, [bonds, activeBenchmark.oas, activeBenchmark.code]);

  const ratingAttribution = useMemo(() => {
    const tiers: { bucket: RatingBucket; label: string; ret1M: number; ret3M: number; ret1Y: number }[] = [
      { bucket: 'BB', label: 'BB+ to BB- (Higher-Tier HY)', ret1M: 0.74, ret3M: 2.35, ret1Y: 8.92 },
      { bucket: 'B', label: 'B+ to B- (Core AI & GPU Buildout)', ret1M: 0.42, ret3M: 2.88, ret1Y: 10.64 },
      { bucket: 'CCC', label: 'CCC+ (Speculative Greenfield)', ret1M: -1.18, ret3M: 0.94, ret1Y: 6.15 },
    ];
    return tiers.map((t) => {
      const group = bonds.filter((b) => b.ratingBucket === t.bucket);
      const totalPar = group.reduce((s, b) => s + b.issueSizeM, 0);
      const avgOas = Math.round(
        group.reduce((s, b) => s + b.oas * b.issueSizeM, 0) / Math.max(1, totalPar)
      );
      const avgYtw = Number(
        (group.reduce((s, b) => s + b.ytw * b.issueSizeM, 0) / Math.max(1, totalPar)).toFixed(2)
      );
      return {
        id: t.bucket,
        label: t.label,
        subLabel: `${group.length} issues · ${avgOas - activeBenchmark.oas >= 0 ? '+' : ''}${
          avgOas - activeBenchmark.oas
        } bps vs ${activeBenchmark.code}`,
        parB: Number((totalPar / 1000).toFixed(2)),
        avgOas,
        avgYtw,
        ret3M: t.ret3M,
        ret1Y: t.ret1Y,
      };
    });
  }, [bonds, activeBenchmark.oas, activeBenchmark.code]);

  const activeAttributionRows =
    attributionMode === 'structure'
      ? structureAttribution
      : attributionMode === 'category'
      ? categoryAttribution
      : ratingAttribution;

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Historical Trend &amp; Benchmark Spread Analysis
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Multi-period OAS trajectories, benchmark basis differentials, and rating-tier
            attribution across AI infrastructure high-yield debt.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            aria-label="Select industry benchmark"
            value={selectedBenchmark}
            onChange={(e) => onSelectBenchmark(e.target.value as BenchmarkId)}
            className="h-9 rounded-md border border-slate-300 bg-white px-3 text-sm font-medium text-slate-900"
          >
            {BENCHMARKS.map((b) => (
              <option key={b.id} value={b.id}>
                {b.shortName} ({b.code})
              </option>
            ))}
          </select>

          <div
            role="group"
            aria-label="Historical lookback window"
            className="inline-flex items-center p-0.5 bg-slate-200/70 rounded-md"
          >
            {TIMEFRAMES.map((tf) => (
              <button
                key={tf}
                type="button"
                onClick={() => setTimeframe(tf)}
                className={`px-2.5 py-1 text-xs font-mono font-medium rounded transition-colors whitespace-nowrap ${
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

      {/* Period Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 bg-white border border-slate-200 rounded-lg divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
        <div className="p-4">
          <div className="text-xs text-slate-500">{timeframe} AI Composite Return</div>
          <div className="mt-1.5 text-xl font-semibold font-mono tabular-nums text-slate-900">
            {periodStats.aiPeriodReturn >= 0 ? '+' : ''}
            {periodStats.aiPeriodReturn.toFixed(2)}%
          </div>
          <div className="mt-1 text-xs font-mono tabular-nums text-slate-500">
            {activeBenchmark.code}: {periodStats.benchPeriodReturn >= 0 ? '+' : ''}
            {periodStats.benchPeriodReturn.toFixed(2)}%
          </div>
        </div>
        <div className="p-4">
          <div className="text-xs text-slate-500">{timeframe} Excess Return vs Bench</div>
          <div
            className={`mt-1.5 text-xl font-semibold font-mono tabular-nums ${
              periodStats.aiPeriodReturn - periodStats.benchPeriodReturn >= 0
                ? 'text-emerald-700'
                : 'text-red-700'
            }`}
          >
            {periodStats.aiPeriodReturn - periodStats.benchPeriodReturn >= 0 ? '+' : ''}
            {(periodStats.aiPeriodReturn - periodStats.benchPeriodReturn).toFixed(2)}%
          </div>
          <div className="mt-1 text-xs text-slate-500">Carry plus spread roll</div>
        </div>
        <div className="p-4">
          <div className="text-xs text-slate-500">{timeframe} Mean Basis vs {activeBenchmark.code}</div>
          <div className="mt-1.5 text-xl font-semibold font-mono tabular-nums text-slate-900">
            +{periodStats.avgDiff} bps
          </div>
          <div className="mt-1 text-xs font-mono tabular-nums text-slate-500">
            Range: +{periodStats.minDiff} to +{periodStats.maxDiff} bps
          </div>
        </div>
        <div className="p-4">
          <div className="text-xs text-slate-500">Active Overlay Issues</div>
          <div className="mt-1.5 text-xl font-semibold font-mono tabular-nums text-slate-900">
            {overlayBonds.length} / 3
          </div>
          <div className="mt-1 text-xs text-slate-500 truncate">
            {overlayBonds.map((b) => b.ticker).join(', ') || 'Composite only'}
          </div>
        </div>
      </div>

      {/* Multi-Issue OAS Overlay Workbench */}
      <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 pb-3 border-b border-slate-100">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Multi-Issue OAS Comparison ({timeframe})
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Compare up to three individual AI infrastructure bonds against the AI HY Composite
              and {activeBenchmark.shortName}.
            </p>
          </div>
        </div>

        {/* Bond Overlay Selector Bar */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs font-medium text-slate-500 mr-1">Overlay Issues:</span>
          {overlayCandidates.map((b) => {
            const activeIndex = overlayBondIds.indexOf(b.id);
            const active = activeIndex !== -1;
            return (
              <button
                key={b.id}
                type="button"
                onClick={() => toggleOverlayBond(b.id)}
                aria-pressed={active}
                className={`px-2.5 py-1 text-xs font-mono rounded border transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                }`}
              >
                {b.ticker} {b.coupon}% &apos;{String(b.maturityYear).slice(2)}
              </button>
            );
          })}
        </div>

        <div className="h-[320px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={mergedSeries} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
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
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#ffffff',
                  borderColor: '#cbd5e1',
                  borderRadius: '6px',
                  fontSize: '12px',
                  fontFamily: 'IBM Plex Mono, monospace',
                }}
              />
              <Line
                type="monotone"
                dataKey="aiCompositeOas"
                name="AI Infra HY Composite"
                stroke="#1d4ed8"
                strokeWidth={2.25}
                dot={false}
                isAnimationActive={false}
              />
              <Line
                type="monotone"
                dataKey="benchmarkOas"
                name={activeBenchmark.shortName}
                stroke="#64748b"
                strokeWidth={1.75}
                strokeDasharray="4 4"
                dot={false}
                isAnimationActive={false}
              />
              {overlayBonds.map((bond, idx) => (
                <Line
                  key={bond.id}
                  type="monotone"
                  dataKey={bond.id}
                  name={`${bond.ticker} ${bond.coupon}% ${bond.maturityYear}`}
                  stroke={OVERLAY_COLORS[idx % OVERLAY_COLORS.length]}
                  strokeWidth={1.75}
                  dot={false}
                  isAnimationActive={false}
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Spread Differential Area Chart + Rating Attribution Table */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
        <section className="xl:col-span-6 bg-white border border-slate-200 rounded-lg p-5 flex flex-col">
          <div className="pb-3 border-b border-slate-100">
            <h2 className="text-base font-semibold text-slate-900">
              AI Credit Basis Over {activeBenchmark.shortName}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Spread differential (AI Composite OAS minus {activeBenchmark.code} OAS) in basis
              points. Dashed line shows {timeframe} mean (+{periodStats.avgDiff} bps).
            </p>
          </div>

          <div className="h-[240px] w-full mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={mergedSeries} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="basisFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0f172a" stopOpacity={0.14} />
                    <stop offset="95%" stopColor="#0f172a" stopOpacity={0.02} />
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
                  width={48}
                  domain={['auto', 'auto']}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#ffffff',
                    borderColor: '#cbd5e1',
                    borderRadius: '6px',
                    fontSize: '12px',
                    fontFamily: 'IBM Plex Mono, monospace',
                  }}
                  formatter={(val: unknown) => [`+${val} bps`, 'AI Basis vs Benchmark']}
                />
                <ReferenceLine
                  y={periodStats.avgDiff}
                  stroke="#b45309"
                  strokeDasharray="3 3"
                  strokeWidth={1.5}
                />
                <Area
                  type="monotone"
                  dataKey="spreadOverBench"
                  stroke="#0f172a"
                  strokeWidth={2}
                  fill="url(#basisFill)"
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="xl:col-span-6 bg-white border border-slate-200 rounded-lg overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Cohort Attribution &amp; Return Dispersion
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Compare spreads and historical returns by debt structure, credit category, or rating tier.
              </p>
            </div>
            <div
              role="group"
              aria-label="Attribution grouping"
              className="inline-flex items-center p-0.5 bg-slate-100 rounded-md"
            >
              <button
                type="button"
                onClick={() => setAttributionMode('structure')}
                className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                  attributionMode === 'structure'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                By Structure
              </button>
              <button
                type="button"
                onClick={() => setAttributionMode('category')}
                className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                  attributionMode === 'category'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                By Category
              </button>
              <button
                type="button"
                onClick={() => setAttributionMode('rating')}
                className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                  attributionMode === 'rating'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                By Rating
              </button>
            </div>
          </div>

          <div className="overflow-x-auto flex-1">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                  <th className="py-2.5 px-5">
                    {attributionMode === 'structure'
                      ? 'Debt Structure'
                      : attributionMode === 'category'
                      ? 'Category Group'
                      : 'Credit Tier'}
                  </th>
                  <th className="py-2.5 px-3 text-right">Par ($B)</th>
                  <th className="py-2.5 px-3 text-right">OAS</th>
                  <th className="py-2.5 px-3 text-right">YTW</th>
                  <th className="py-2.5 px-3 text-right">3M Ret</th>
                  <th className="py-2.5 px-5 text-right">1Y Ret</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {activeAttributionRows.map((row) => (
                  <tr key={row.id}>
                    <td className="py-3 px-5">
                      <div className="font-medium text-slate-900">{row.label}</div>
                      <div className="text-xs text-slate-500">{row.subLabel}</div>
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-700">
                      ${row.parB.toFixed(2)}B
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums font-medium text-slate-900">
                      {row.avgOas}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-900">
                      {row.avgYtw.toFixed(2)}%
                    </td>
                    <td
                      className={`py-3 px-3 text-right font-mono tabular-nums ${
                        row.ret3M >= 0 ? 'text-emerald-700' : 'text-red-700'
                      }`}
                    >
                      {row.ret3M >= 0 ? '+' : ''}
                      {row.ret3M.toFixed(2)}%
                    </td>
                    <td
                      className={`py-3 px-5 text-right font-mono tabular-nums font-medium ${
                        row.ret1Y >= 0 ? 'text-emerald-700' : 'text-red-700'
                      }`}
                    >
                      {row.ret1Y >= 0 ? '+' : ''}
                      {row.ret1Y.toFixed(2)}%
                    </td>
                  </tr>
                ))}
                <tr className="bg-slate-50/70">
                  <td className="py-3.5 px-5">
                    <div className="font-medium text-slate-700">{activeBenchmark.name}</div>
                    <div className="text-xs text-slate-500">Benchmark baseline ({activeBenchmark.code})</div>
                  </td>
                  <td className="py-3.5 px-3 text-right font-mono tabular-nums text-slate-500">—</td>
                  <td className="py-3.5 px-3 text-right font-mono tabular-nums font-medium text-slate-900">
                    {activeBenchmark.oas}
                  </td>
                  <td className="py-3.5 px-3 text-right font-mono tabular-nums text-slate-900">
                    {activeBenchmark.ytw.toFixed(2)}%
                  </td>
                  <td className="py-3.5 px-3 text-right font-mono tabular-nums text-slate-700">+2.14%</td>
                  <td className="py-3.5 px-5 text-right font-mono tabular-nums font-medium text-slate-900">
                    +{activeBenchmark.totalReturn1Y.toFixed(2)}%
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="px-5 py-3 border-t border-slate-200 bg-slate-50/50 text-xs text-slate-500 flex items-center justify-between">
            <span>Click any overlay ticker to inspect its full tearsheet:</span>
            <div className="flex items-center gap-3">
              {overlayBonds.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => onSelectBond(b)}
                  className="font-mono font-medium text-blue-700 hover:text-blue-900 underline-offset-2 hover:underline"
                >
                  {b.ticker}
                </button>
              ))}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
