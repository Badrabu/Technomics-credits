import React, { useEffect, useMemo } from 'react';
import {
  PolarAngleAxis,
  PolarGrid,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';
import { ExternalLink, Trash2, X } from 'lucide-react';
import {
  formatAiShareBadgeLabel,
  formatBondCoupon,
  getBondSourceType,
  listFilingCitations,
  type LiveBond,
  type ParViewMode,
} from '../data/bondUniverse';
import {
  getBondCreditTierBucket,
  getChartThemeColors,
  getLayerColor,
  LAYER_PALETTE,
  type ThemeMode,
} from '../lib/themeAndPalette';
import { useRechartsSvgA11y } from '../lib/useRechartsSvgA11y';

interface BondCompareModalProps {
  bonds: LiveBond[];
  parViewMode: ParViewMode;
  theme: ThemeMode;
  onClose: () => void;
  onRemoveBond: (bondId: string) => void;
  onOpenBondDetail: (bond: LiveBond) => void;
}

const COMPARE_SERIES_COLORS = ['#0ea5e9', '#f59e0b', '#e11d48', '#10b981'];

export function BondCompareModal({
  bonds,
  parViewMode,
  theme,
  onClose,
  onRemoveBond,
  onOpenBondDetail,
}: BondCompareModalProps) {
  const chartColors = useMemo(() => getChartThemeColors(theme), [theme]);
  const radarChartRef = useRechartsSvgA11y(
    'Radar chart comparing normalized yield, spread, duration, par size, and AI share across selected bonds'
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const radarData = useMemo(() => {
    const maxYtw = Math.max(12, ...bonds.map((b) => b.ytw));
    const maxOas = Math.max(600, ...bonds.map((b) => b.oas));
    const maxDur = Math.max(14, ...bonds.map((b) => b.duration));

    const axes = [
      {
        metric: 'Yield (YTW)',
        getValue: (b: LiveBond) => Math.round((b.ytw / maxYtw) * 100),
      },
      {
        metric: 'Spread (OAS)',
        getValue: (b: LiveBond) => Math.round((b.oas / maxOas) * 100),
      },
      {
        metric: 'Duration',
        getValue: (b: LiveBond) => Math.round((b.duration / maxDur) * 100),
      },
      {
        metric: 'AI Share %',
        getValue: (b: LiveBond) => b.aiSharePct,
      },
      {
        metric: 'Base Recovery',
        getValue: (b: LiveBond) => b.haircutRecoveryBasePct,
      },
    ];

    return axes.map((axis) => {
      const row: Record<string, string | number> = { metric: axis.metric };
      bonds.forEach((b, idx) => {
        row[`b${idx}`] = axis.getValue(b);
      });
      return row;
    });
  }, [bonds]);

  if (bonds.length === 0) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-[1px] p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="compare-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-6xl max-h-[90vh] bg-white dark:bg-[#111216] border border-slate-200 dark:border-zinc-800 rounded-2xl flex flex-col overflow-hidden text-slate-900 dark:text-zinc-100 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 dark:border-zinc-800 flex items-center justify-between gap-4 shrink-0">
          <div>
            <h2 id="compare-modal-title" className="text-base font-semibold">
              Side-by-Side Comparison ({bonds.length} bonds)
            </h2>
            <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
              Relative risk profile and aligned terms across selected issues.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close comparison dialog"
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="overflow-auto flex-1">
          {/* Radar Profile Strip */}
          <div className="px-5 py-4 border-b border-slate-200 dark:border-zinc-800 bg-slate-50/70 dark:bg-[#0d0e12] grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
            <div ref={radarChartRef} className="lg:col-span-5 h-[220px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart data={radarData} cx="50%" cy="50%" outerRadius="72%">
                  <PolarGrid stroke={chartColors.grid} />
                  <PolarAngleAxis
                    dataKey="metric"
                    tick={{ fill: chartColors.tick, fontSize: 10.5 }}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: chartColors.tooltipBg,
                      borderColor: chartColors.tooltipBorder,
                      color: chartColors.tooltipText,
                      borderRadius: '8px',
                      fontSize: '11px',
                      fontFamily: 'IBM Plex Mono, monospace',
                    }}
                    labelStyle={{ color: chartColors.tooltipText, fontWeight: 600 }}
                  />
                  {bonds.map((bond, idx) => (
                    <Radar
                      key={bond.id}
                      name={`${bond.ticker} (${bond.maturityYear})`}
                      dataKey={`b${idx}`}
                      stroke={COMPARE_SERIES_COLORS[idx % COMPARE_SERIES_COLORS.length]}
                      fill={COMPARE_SERIES_COLORS[idx % COMPARE_SERIES_COLORS.length]}
                      fillOpacity={0.14}
                      strokeWidth={2}
                      isAnimationActive={false}
                    />
                  ))}
                </RadarChart>
              </ResponsiveContainer>
            </div>
            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {bonds.map((bond, idx) => {
                const seriesColor = COMPARE_SERIES_COLORS[idx % COMPARE_SERIES_COLORS.length];
                return (
                  <div
                    key={bond.id}
                    className="rounded-xl p-3 bg-white dark:bg-[#111216] border border-slate-200 dark:border-zinc-800 flex items-start justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 text-xs font-mono">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: seriesColor }}
                        />
                        <span className="font-semibold text-slate-900 dark:text-zinc-100">
                          {bond.ticker}
                        </span>
                        <span className="text-slate-400 dark:text-zinc-500">·</span>
                        <span className="text-slate-500 dark:text-zinc-400">
                          {LAYER_PALETTE[bond.cakeLayer].code}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenBondDetail(bond);
                        }}
                        className="mt-1 text-left text-xs font-semibold text-slate-900 dark:text-zinc-100 hover:text-sky-600 dark:hover:text-sky-400 leading-snug line-clamp-2"
                      >
                        {bond.issuer}
                      </button>
                      <div className="mt-1 font-mono tabular-nums text-[11px] text-slate-500 dark:text-zinc-400">
                        {bond.ytw.toFixed(2)}% YTW · {bond.oas} bps · ${bond.effectiveParM.toLocaleString()}M
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onRemoveBond(bond.id)}
                      aria-label={`Remove ${bond.issuer} from comparison`}
                      className="p-1.5 rounded-md text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-slate-100 dark:hover:bg-zinc-800 shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Aligned Terms Table */}
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-[#09090b]">
                <th className="py-3 px-4 font-medium text-slate-500 dark:text-zinc-400 w-44 min-w-[155px] sticky left-0 bg-slate-50 dark:bg-[#09090b] z-10 border-r border-slate-200 dark:border-zinc-800">
                  Metric
                </th>
                {bonds.map((bond, idx) => (
                  <th
                    key={bond.id}
                    className="py-3 px-4 font-mono font-semibold text-slate-900 dark:text-zinc-100 min-w-[195px] border-r border-slate-200/70 dark:border-zinc-800/70 last:border-r-0"
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{
                          backgroundColor:
                            COMPARE_SERIES_COLORS[idx % COMPARE_SERIES_COLORS.length],
                        }}
                      />
                      <span>
                        {bond.ticker} · {bond.maturityYear}
                      </span>
                    </span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/80 dark:divide-zinc-800/80">
              <tr>
                <td className="py-2.5 px-4 text-slate-500 dark:text-zinc-400 font-medium sticky left-0 bg-white dark:bg-[#111216] border-r border-slate-200 dark:border-zinc-800">
                  Layer
                </td>
                {bonds.map((bond) => (
                  <td
                    key={bond.id}
                    className="py-2.5 px-4 border-r border-slate-200/70 dark:border-zinc-800/70 last:border-r-0"
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <span
                        className="w-2 h-2 rounded-full"
                        style={{ backgroundColor: getLayerColor(bond.cakeLayer, theme) }}
                      />
                      <span className="font-mono">{LAYER_PALETTE[bond.cakeLayer].code}</span>
                      <span className="text-slate-600 dark:text-zinc-400">
                        {LAYER_PALETTE[bond.cakeLayer].shortLabel}
                      </span>
                    </span>
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-2.5 px-4 text-slate-500 dark:text-zinc-400 font-medium sticky left-0 bg-white dark:bg-[#111216] border-r border-slate-200 dark:border-zinc-800">
                  Credit Tier &amp; Status
                </td>
                {bonds.map((bond) => (
                  <td
                    key={bond.id}
                    className="py-2.5 px-4 border-r border-slate-200/70 dark:border-zinc-800/70 last:border-r-0 font-mono"
                  >
                    <span>
                      {getBondCreditTierBucket(bond)}
                      {bond.rating !== 'Expected IG' ? ` (${bond.rating})` : ''}
                    </span>
                    <span className="text-slate-400 dark:text-zinc-600 mx-1.5">·</span>
                    <span
                      className={
                        bond.dealStatus === 'Pending Syndication'
                          ? 'text-amber-700 dark:text-amber-300 font-semibold'
                          : 'text-slate-600 dark:text-zinc-400'
                      }
                    >
                      {bond.dealStatus === 'Pending Syndication' ? 'Pending' : 'Closed'}
                    </span>
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-2.5 px-4 text-slate-500 dark:text-zinc-400 font-medium sticky left-0 bg-white dark:bg-[#111216] border-r border-slate-200 dark:border-zinc-800">
                  Par Size ($M)
                </td>
                {bonds.map((bond) => (
                  <td
                    key={bond.id}
                    className="py-2.5 px-4 border-r border-slate-200/70 dark:border-zinc-800/70 last:border-r-0 font-mono tabular-nums"
                  >
                    <div className="font-semibold">${bond.effectiveParM.toLocaleString()}M</div>
                    {parViewMode === 'ai_capex' && bond.aiSharePct < 100 && (
                      <div className="text-[10.5px] text-slate-500 dark:text-zinc-400">
                        Face: ${bond.issueSizeM.toLocaleString()}M
                      </div>
                    )}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-2.5 px-4 text-slate-500 dark:text-zinc-400 font-medium sticky left-0 bg-white dark:bg-[#111216] border-r border-slate-200 dark:border-zinc-800">
                  Coupon
                </td>
                {bonds.map((bond) => (
                  <td
                    key={bond.id}
                    className="py-2.5 px-4 border-r border-slate-200/70 dark:border-zinc-800/70 last:border-r-0 font-mono tabular-nums"
                  >
                    {formatBondCoupon(bond)}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-2.5 px-4 text-slate-500 dark:text-zinc-400 font-medium sticky left-0 bg-white dark:bg-[#111216] border-r border-slate-200 dark:border-zinc-800">
                  Maturity / Duration
                </td>
                {bonds.map((bond) => (
                  <td
                    key={bond.id}
                    className="py-2.5 px-4 border-r border-slate-200/70 dark:border-zinc-800/70 last:border-r-0 font-mono tabular-nums"
                  >
                    {bond.maturityLabel ?? bond.maturityDate} · {bond.duration.toFixed(1)}y
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-2.5 px-4 text-slate-500 dark:text-zinc-400 font-medium sticky left-0 bg-white dark:bg-[#111216] border-r border-slate-200 dark:border-zinc-800">
                  Yield (YTW) / OAS
                </td>
                {bonds.map((bond) => (
                  <td
                    key={bond.id}
                    className="py-2.5 px-4 border-r border-slate-200/70 dark:border-zinc-800/70 last:border-r-0 font-mono tabular-nums font-semibold"
                  >
                    {bond.ytw.toFixed(2)}% · {bond.oas} bps
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-2.5 px-4 text-slate-500 dark:text-zinc-400 font-medium sticky left-0 bg-white dark:bg-[#111216] border-r border-slate-200 dark:border-zinc-800">
                  AI Share (Desk Estimate)
                </td>
                {bonds.map((bond) => (
                  <td
                    key={bond.id}
                    className="py-2.5 px-4 border-r border-slate-200/70 dark:border-zinc-800/70 last:border-r-0"
                  >
                    <div className="font-mono tabular-nums font-semibold text-sky-700 dark:text-sky-400">
                      {bond.aiSharePct}% · {formatAiShareBadgeLabel(bond.aiSharePct)}
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-zinc-400 mt-0.5 line-clamp-2">
                      {bond.aiShareRationale}
                    </p>
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-2.5 px-4 text-slate-500 dark:text-zinc-400 font-medium sticky left-0 bg-white dark:bg-[#111216] border-r border-slate-200 dark:border-zinc-800">
                  Recovery (Base / Stress)
                </td>
                {bonds.map((bond) => (
                  <td
                    key={bond.id}
                    className="py-2.5 px-4 border-r border-slate-200/70 dark:border-zinc-800/70 last:border-r-0 font-mono tabular-nums"
                  >
                    {bond.haircutRecoveryBasePct}% /{' '}
                    <span className="text-amber-700 dark:text-amber-300">
                      {bond.haircutRecoveryStressPct}%
                    </span>
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-2.5 px-4 text-slate-500 dark:text-zinc-400 font-medium sticky left-0 bg-white dark:bg-[#111216] border-r border-slate-200 dark:border-zinc-800">
                  Primary Source
                </td>
                {bonds.map((bond) => {
                  const sourceType = getBondSourceType(bond);
                  const filingDate = bond.asOf ?? bond.pricingDate ?? bond.lastVerified;
                  const citations = listFilingCitations(bond);
                  const sourceLabel =
                    citations.length > 0
                      ? citations
                          .map((citation) =>
                            citation.filed ? `${citation.label} (filed ${citation.filed})` : citation.label
                          )
                          .join('; ')
                      : sourceType;
                  return (
                    <td
                      key={bond.id}
                      className="py-2.5 px-4 border-r border-slate-200/70 dark:border-zinc-800/70 last:border-r-0"
                    >
                      {citations.length > 0 ? (
                        <div className="flex flex-col gap-1">
                          {citations.map((citation) => (
                            <a
                              key={citation.url}
                              href={citation.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 font-mono text-xs text-sky-700 dark:text-sky-400 hover:underline underline-offset-2"
                            >
                              <span>{citation.label}</span>
                              <ExternalLink className="w-3 h-3" aria-hidden="true" />
                            </a>
                          ))}
                        </div>
                      ) : (
                        <a
                          href={bond.sourceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-mono text-xs text-sky-700 dark:text-sky-400 hover:underline underline-offset-2"
                        >
                          <span>Primary Filing / Source</span>
                          <ExternalLink className="w-3 h-3" aria-hidden="true" />
                        </a>
                      )}
                      <div className="mt-1 text-[10.5px] font-mono text-slate-500 dark:text-zinc-400">
                        {sourceLabel}
                        {citations.length === 0 && filingDate ? ` · Filing / Source Date: ${filingDate}` : ''}
                      </div>
                    </td>
                  );
                })}
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
