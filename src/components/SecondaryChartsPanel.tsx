import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  Treemap,
  XAxis,
  YAxis,
} from 'recharts';
import { X } from 'lucide-react';
import type { CakeLayer, LiveBond, ParViewMode } from '../data/bondUniverse';
import {
  getAiShareColor,
  getChartThemeColors,
  getIssuerFamilyName,
  getLayerColor,
  getLayerTreemapFill,
  LAYER_LIST,
  LAYER_PALETTE,
  type ThemeMode,
} from '../lib/themeAndPalette';
import { useRechartsSvgA11y } from '../lib/useRechartsSvgA11y';

export type SecondaryChartTab = 'layer_stack' | 'issuer_treemap' | 'maturity_wall';

interface SecondaryChartsPanelProps {
  bonds: LiveBond[];
  parViewMode: ParViewMode;
  theme: ThemeMode;
  selectedLayer: CakeLayer | null;
  selectedIssuerTicker: string;
  selectedIssuerLabel: string | null;
  onSelectLayer: (layer: CakeLayer | null) => void;
  onSelectIssuerTicker: (ticker: string) => void;
  onResetFilters: () => void;
}

interface TreemapItem {
  name: string;
  ticker: string;
  size: number;
  parB: number;
  closedParM: number;
  pendingParM: number;
  pendingParB: number;
  hasPending: number;
  count: number;
  layer: CakeLayer;
  aiSharePct: number;
  fill: string;
  [key: string]: string | number;
}

const TABS: Array<{ id: SecondaryChartTab; label: string }> = [
  { id: 'layer_stack', label: 'Capital Stack by Layer' },
  { id: 'issuer_treemap', label: 'Issuer Treemap' },
  { id: 'maturity_wall', label: 'Maturity Wall' },
];

export function SecondaryChartsPanel({
  bonds,
  parViewMode,
  theme,
  selectedLayer,
  selectedIssuerTicker,
  selectedIssuerLabel,
  onSelectLayer,
  onSelectIssuerTicker,
  onResetFilters,
}: SecondaryChartsPanelProps) {
  const [activeTab, setActiveTab] = useState<SecondaryChartTab>('layer_stack');
  const [treemapColorMode, setTreemapColorMode] = useState<'layer' | 'ai_share'>('layer');
  const chartColors = useMemo(() => getChartThemeColors(theme), [theme]);

  const svgAriaLabel =
    activeTab === 'layer_stack'
      ? 'Stacked bar chart of capital stack par by layer and debt structure'
      : activeTab === 'issuer_treemap'
      ? 'Treemap chart of bond par size by issuer family'
      : 'Stacked bar chart of bond maturity wall by calendar year';

  const chartWrapperRef = useRechartsSvgA11y(svgAriaLabel);

  // (a) Capital stack by layer stacked by debt structure
  const layerStackData = useMemo(() => {
    return LAYER_LIST.map((spec) => {
      const inLayer = bonds.filter((b) => b.cakeLayer === spec.layer);
      const unsecuredM = inLayer
        .filter((b) => b.structureBucket === 'Senior Unsecured')
        .reduce((s, b) => s + b.effectiveParM, 0);
      const spvM = inLayer
        .filter((b) => b.structureBucket === 'SPV / Project-Backed')
        .reduce((s, b) => s + b.effectiveParM, 0);
      const gpuM = inLayer
        .filter((b) => b.structureBucket === 'GPU-Collateralized')
        .reduce((s, b) => s + b.effectiveParM, 0);
      return {
        layer: spec.layer,
        code: spec.code,
        label: `${spec.code} ${spec.shortLabel}`,
        unsecuredB: Number((unsecuredM / 1000).toFixed(2)),
        spvB: Number((spvM / 1000).toFixed(2)),
        gpuB: Number((gpuM / 1000).toFixed(2)),
        totalB: Number(((unsecuredM + spvM + gpuM) / 1000).toFixed(2)),
        count: inLayer.length,
      };
    });
  }, [bonds]);

  // (b) Treemap of par by issuer family (tracking closed vs pending separately)
  const treemapData = useMemo<TreemapItem[]>(() => {
    const map = new Map<
      string,
      {
        ticker: string;
        name: string;
        parM: number;
        closedParM: number;
        pendingParM: number;
        aiWeightedM: number;
        count: number;
        layer: CakeLayer;
      }
    >();

    for (const b of bonds) {
      const isPending = b.dealStatus === 'Pending Syndication';
      const existing = map.get(b.ticker);
      if (existing) {
        existing.parM += b.effectiveParM;
        if (isPending) existing.pendingParM += b.effectiveParM;
        else existing.closedParM += b.effectiveParM;
        existing.aiWeightedM += b.aiSharePct * b.effectiveParM;
        existing.count += 1;
      } else {
        map.set(b.ticker, {
          ticker: b.ticker,
          name: getIssuerFamilyName(b),
          parM: b.effectiveParM,
          closedParM: isPending ? 0 : b.effectiveParM,
          pendingParM: isPending ? b.effectiveParM : 0,
          aiWeightedM: b.aiSharePct * b.effectiveParM,
          count: 1,
          layer: b.cakeLayer,
        });
      }
    }

    return [...map.values()]
      .filter((x) => x.parM > 0)
      .sort((a, b) => b.parM - a.parM)
      .map((x) => {
        const aiSharePct = Math.round(x.aiWeightedM / Math.max(1, x.parM));
        const fill =
          treemapColorMode === 'layer'
            ? getLayerTreemapFill(x.layer)
            : getAiShareColor(aiSharePct, theme);
        return {
          name: x.name,
          ticker: x.ticker,
          size: x.parM,
          parB: Number((x.parM / 1000).toFixed(2)),
          closedParM: Math.round(x.closedParM),
          pendingParM: Math.round(x.pendingParM),
          pendingParB: Number((x.pendingParM / 1000).toFixed(1)),
          hasPending: x.pendingParM > 0 ? 1 : 0,
          count: x.count,
          layer: x.layer,
          aiSharePct,
          fill,
        };
      });
  }, [bonds, treemapColorMode, theme]);

  const anyPendingInTreemap = useMemo(
    () => treemapData.some((item) => item.hasPending === 1),
    [treemapData]
  );

  // (c) Maturity wall (par by maturity year, stacked by Layer L1-L5)
  const maturityWallData = useMemo(() => {
    const yearsMap = new Map<
      number,
      { year: string; yearNum: number; L1: number; L2: number; L3: number; L4: number; L5: number }
    >();

    for (const b of bonds) {
      const yr = b.maturityYear;
      let row = yearsMap.get(yr);
      if (!row) {
        row = { year: String(yr), yearNum: yr, L1: 0, L2: 0, L3: 0, L4: 0, L5: 0 };
        yearsMap.set(yr, row);
      }
      const parB = b.effectiveParM / 1000;
      if (b.cakeLayer === 1) row.L1 += parB;
      else if (b.cakeLayer === 2) row.L2 += parB;
      else if (b.cakeLayer === 3) row.L3 += parB;
      else if (b.cakeLayer === 4) row.L4 += parB;
      else row.L5 += parB;
    }

    return [...yearsMap.values()]
      .sort((a, b) => a.yearNum - b.yearNum)
      .map((r) => ({
        year: r.year,
        L1: Number(r.L1.toFixed(2)),
        L2: Number(r.L2.toFixed(2)),
        L3: Number(r.L3.toFixed(2)),
        L4: Number(r.L4.toFixed(2)),
        L5: Number(r.L5.toFixed(2)),
      }));
  }, [bonds]);

  const structureColors = useMemo(
    () => ({
      unsecured: theme === 'dark' ? '#38bdf8' : '#0284c7',
      spv: theme === 'dark' ? '#f59e0b' : '#d97706',
      gpu: theme === 'dark' ? '#fb7185' : '#e11d48',
    }),
    [theme]
  );

  const renderTreemapCell = (props: unknown) => {
    const p = props as {
      x?: number;
      y?: number;
      width?: number;
      height?: number;
      name?: string;
      ticker?: string;
      parB?: number;
      closedParM?: number;
      pendingParB?: number;
      hasPending?: number;
      aiSharePct?: number;
      fill?: string;
      depth?: number;
    };
    if (
      p.depth !== 1 ||
      typeof p.x !== 'number' ||
      typeof p.y !== 'number' ||
      typeof p.width !== 'number' ||
      typeof p.height !== 'number'
    ) {
      return <g />;
    }
    const isSelected = Boolean(p.ticker && selectedIssuerTicker === p.ticker);
    const includesPending = p.hasPending === 1 && typeof p.pendingParB === 'number' && p.pendingParB > 0;
    const showTicker = p.width >= 38 && p.height >= 22;
    const showPar = p.width >= 56 && p.height >= 38;
    const showName = p.width >= 96 && p.height >= 54;
    const showPendingCaption = includesPending && p.width >= 135 && p.height >= 70;
    const stroke = isSelected
      ? theme === 'dark'
        ? '#ffffff'
        : '#0f172a'
      : theme === 'dark'
      ? '#09090b'
      : '#ffffff';

    const handleSelect = () => {
      if (p.ticker) {
        onSelectIssuerTicker(selectedIssuerTicker === p.ticker ? 'ALL' : p.ticker);
      }
    };

    const maxNameChars = Math.max(6, Math.floor((p.width - 14) / 6.2));
    const displayName =
      p.name && p.name.length > maxNameChars ? `${p.name.slice(0, maxNameChars - 1)}…` : p.name ?? '';

    const parLine = includesPending
      ? p.width >= 165
        ? `$${p.parB?.toFixed(1)}B (incl. $${p.pendingParB?.toFixed(1)}B pending)`
        : p.width >= 115
        ? `$${p.parB?.toFixed(1)}B (incl. pend.)`
        : `$${p.parB?.toFixed(1)}B*`
      : `$${p.parB?.toFixed(1)}B${
          treemapColorMode === 'ai_share' && typeof p.aiSharePct === 'number'
            ? ` · ${p.aiSharePct}%`
            : ''
        }`;

    const ariaParText = includesPending
      ? `$${p.parB?.toFixed(1) ?? '0'}B tracked par incl. $${p.pendingParB?.toFixed(1)}B pending ($${(p.closedParM ?? 0).toLocaleString()}M closed)`
      : `$${p.parB?.toFixed(1) ?? '0'}B closed par`;

    return (
      <g
        role="button"
        tabIndex={0}
        aria-label={`Filter by ${p.name ?? p.ticker ?? 'issuer'}: ${ariaParText}`}
        onClick={handleSelect}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            handleSelect();
          }
        }}
        style={{ cursor: 'pointer' }}
      >
        <rect
          x={p.x}
          y={p.y}
          width={p.width}
          height={p.height}
          rx={4}
          ry={4}
          fill={p.fill || '#0369a1'}
          fillOpacity={isSelected ? 1 : 0.94}
          stroke={stroke}
          strokeWidth={isSelected ? 2.5 : 1.5}
        />
        {showTicker && (
          <text
            x={p.x + 7}
            y={p.y + 16}
            fill="#ffffff"
            fontSize={11}
            fontWeight={600}
            fontFamily="IBM Plex Mono, monospace"
            style={{ pointerEvents: 'none' }}
          >
            {p.ticker}
          </text>
        )}
        {showPar && (
          <text
            x={p.x + 7}
            y={p.y + 31}
            fill="#f8fafc"
            fontSize={10.5}
            fontFamily="IBM Plex Mono, monospace"
            style={{ pointerEvents: 'none' }}
          >
            {parLine}
          </text>
        )}
        {showName && (
          <text
            x={p.x + 7}
            y={p.y + 46}
            fill="rgba(248,250,252,0.9)"
            fontSize={10}
            fontFamily="Public Sans, sans-serif"
            style={{ pointerEvents: 'none' }}
          >
            {displayName}
          </text>
        )}
        {showPendingCaption && (
          <text
            x={p.x + 7}
            y={p.y + 60}
            fill="#fde68a"
            fontSize={9.5}
            fontWeight={500}
            fontFamily="IBM Plex Mono, monospace"
            style={{ pointerEvents: 'none' }}
          >
            Tracked par incl. pending
          </text>
        )}
      </g>
    );
  };

  return (
    <section
      aria-label="Secondary Capital Stack Analytics"
      className="bg-white dark:bg-[#111216] border border-slate-200 dark:border-zinc-800 rounded-xl flex flex-col overflow-hidden"
    >
      {/* Header with Horizontally Scrollable Tab Switcher & Active Filter Clear Chips */}
      <div className="px-3 sm:px-5 py-2.5 border-b border-slate-200 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2 min-w-0 w-full sm:w-auto">
          <div className="w-full sm:w-auto overflow-x-auto pb-0.5">
            <div
              role="tablist"
              aria-label="Secondary chart views"
              className="inline-flex items-center gap-0.5 p-0.5 pr-2 bg-slate-100 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-lg min-w-max"
            >
              {TABS.map((tab) => {
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setActiveTab(tab.id)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-white dark:bg-zinc-800 text-sky-700 dark:text-sky-400 shadow-xs'
                        : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-100'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          {selectedIssuerTicker !== 'ALL' && (
            <button
              type="button"
              onClick={() => onSelectIssuerTicker('ALL')}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-sky-800 dark:text-sky-300 bg-sky-50 dark:bg-sky-400/15 border border-sky-300 dark:border-sky-400/50 rounded-lg hover:bg-sky-100 dark:hover:bg-sky-400/25 transition-colors whitespace-nowrap"
            >
              <span>
                Filtered: {selectedIssuerLabel ?? selectedIssuerTicker}
              </span>
              <span className="text-[11px] underline">Clear filter</span>
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}

          {selectedLayer !== null && (
            <button
              type="button"
              onClick={() => onSelectLayer(null)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-sky-800 dark:text-sky-300 bg-sky-50 dark:bg-sky-400/15 border border-sky-300 dark:border-sky-400/50 rounded-lg hover:bg-sky-100 dark:hover:bg-sky-400/25 transition-colors whitespace-nowrap"
            >
              <span>Layer: {LAYER_PALETTE[selectedLayer].code}</span>
              <span className="text-[11px] underline">Clear</span>
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}
        </div>

        {/* Contextual sub-control for Treemap color encoding */}
        {activeTab === 'issuer_treemap' ? (
          <div
            role="group"
            aria-label="Treemap color mode"
            className="inline-flex items-center p-0.5 bg-slate-100 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-lg"
          >
            <button
              type="button"
              onClick={() => setTreemapColorMode('layer')}
              aria-pressed={treemapColorMode === 'layer'}
              className={`px-2.5 py-1 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap ${
                treemapColorMode === 'layer'
                  ? 'bg-white dark:bg-zinc-800 text-sky-700 dark:text-sky-400 shadow-xs'
                  : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-100'
              }`}
            >
              By Layer
            </button>
            <button
              type="button"
              onClick={() => setTreemapColorMode('ai_share')}
              aria-pressed={treemapColorMode === 'ai_share'}
              className={`px-2.5 py-1 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap ${
                treemapColorMode === 'ai_share'
                  ? 'bg-white dark:bg-zinc-800 text-sky-700 dark:text-sky-400 shadow-xs'
                  : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-100'
              }`}
            >
              By AI Share %
            </button>
          </div>
        ) : (
          <span className="text-[11px] text-slate-500 dark:text-zinc-400 font-mono">
            {parViewMode === 'ai_capex' ? 'AI-Capex Share ($B)' : 'Tracked Par ($B)'}
          </span>
        )}
      </div>

      {/* Tab Body */}
      <div className="p-4 flex-1 flex flex-col justify-between">
        {bonds.length === 0 ? (
          <div className="h-[260px] flex flex-col items-center justify-center text-center">
            <p className="text-xs text-slate-500 dark:text-zinc-400">
              No issues match the active filters.
            </p>
            <button
              type="button"
              onClick={onResetFilters}
              className="mt-2 px-3 py-1.5 text-xs font-medium text-sky-700 dark:text-sky-300 bg-sky-50 dark:bg-sky-400/10 rounded-lg"
            >
              Reset filters
            </button>
          </div>
        ) : activeTab === 'layer_stack' ? (
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-zinc-400">
              <div className="flex flex-wrap items-center gap-3">
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="w-2.5 h-2.5 rounded-xs"
                    style={{ backgroundColor: structureColors.unsecured }}
                  />
                  Senior Unsecured
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="w-2.5 h-2.5 rounded-xs"
                    style={{ backgroundColor: structureColors.spv }}
                  />
                  SPV / Project-Backed
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="w-2.5 h-2.5 rounded-xs"
                    style={{ backgroundColor: structureColors.gpu }}
                  />
                  GPU-Collateralized
                </span>
              </div>
              <span>Click any bar to filter by layer</span>
            </div>

            <div ref={chartWrapperRef} className="h-[250px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={layerStackData}
                  layout="vertical"
                  margin={{ top: 4, right: 18, bottom: 4, left: 10 }}
                  onClick={(state) => {
                    const activeLabel = state?.activeLabel;
                    const match = layerStackData.find((d) => d.label === activeLabel);
                    if (match) {
                      onSelectLayer(selectedLayer === match.layer ? null : match.layer);
                    }
                  }}
                >
                  <CartesianGrid strokeDasharray="2 4" stroke={chartColors.grid} horizontal={false} />
                  <XAxis
                    type="number"
                    tickFormatter={(v: number) => `$${v}B`}
                    tick={{
                      fill: chartColors.tick,
                      fontSize: 11,
                      fontFamily: 'IBM Plex Mono, monospace',
                    }}
                    axisLine={{ stroke: chartColors.axis }}
                    tickLine={{ stroke: chartColors.axis }}
                  />
                  <YAxis
                    type="category"
                    dataKey="label"
                    width={122}
                    tick={{
                      fill: chartColors.tick,
                      fontSize: 11,
                      fontFamily: 'Public Sans, sans-serif',
                    }}
                    axisLine={{ stroke: chartColors.axis }}
                    tickLine={false}
                  />
                  <Tooltip
                    cursor={{
                      fill: theme === 'dark' ? 'rgba(255,255,255,0.04)' : 'rgba(15,23,42,0.04)',
                    }}
                    contentStyle={{
                      backgroundColor: chartColors.tooltipBg,
                      borderColor: chartColors.tooltipBorder,
                      color: chartColors.tooltipText,
                      borderRadius: '10px',
                      fontSize: '12px',
                      fontFamily: 'IBM Plex Mono, monospace',
                    }}
                    labelStyle={{ color: chartColors.tooltipText, fontWeight: 600 }}
                    formatter={(value: unknown, name: unknown) => [
                      `$${Number(value ?? 0).toFixed(1)}B`,
                      String(name),
                    ]}
                  />
                  <Bar
                    dataKey="unsecuredB"
                    name="Senior Unsecured"
                    stackId="stack"
                    fill={structureColors.unsecured}
                    radius={[0, 0, 0, 0]}
                    isAnimationActive={false}
                  />
                  <Bar
                    dataKey="spvB"
                    name="SPV / Project-Backed"
                    stackId="stack"
                    fill={structureColors.spv}
                    radius={[0, 0, 0, 0]}
                    isAnimationActive={false}
                  />
                  <Bar
                    dataKey="gpuB"
                    name="GPU-Collateralized"
                    stackId="stack"
                    fill={structureColors.gpu}
                    radius={[0, 4, 4, 0]}
                    isAnimationActive={false}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        ) : activeTab === 'issuer_treemap' ? (
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-zinc-400">
              <span>
                {treemapColorMode === 'ai_share'
                  ? 'Shaded by Desk-Estimated AI-Capex Share % (darker blue = higher AI attribution)'
                  : 'Colored by Capital Stack Layer (L1–L5)'}
                {anyPendingInTreemap ? ' · Includes pending syndication where labeled' : ''}
              </span>
              <span>Click any tile to filter the chart and blotter</span>
            </div>

            <div ref={chartWrapperRef} className="h-[280px] min-h-[260px] w-full">
              <ResponsiveContainer width="100%" height="100%" minHeight={260}>
                <Treemap
                  data={treemapData}
                  dataKey="size"
                  aspectRatio={4 / 3}
                  content={renderTreemapCell}
                  isAnimationActive={false}
                >
                  <Tooltip
                    wrapperStyle={{ pointerEvents: 'none', zIndex: 20 }}
                    content={({ active, payload }) => {
                      const item = payload?.[0]?.payload as TreemapItem | undefined;
                      if (!active || !item) return null;
                      const includesPending = item.hasPending === 1 && item.pendingParB > 0;
                      return (
                        <div className="bg-white dark:bg-[#111216] border border-slate-200 dark:border-zinc-800 rounded-lg px-3 py-2 shadow-md text-xs font-mono tabular-nums pointer-events-none">
                          <div className="font-semibold text-slate-900 dark:text-zinc-100 font-sans">
                            {item.name} ({item.ticker})
                          </div>
                          {includesPending ? (
                            <>
                              <div className="mt-1 text-amber-700 dark:text-amber-300 font-semibold">
                                Tracked par incl. pending: ${item.parB.toFixed(1)}B (incl. $
                                {item.pendingParB.toFixed(1)}B pending)
                              </div>
                              <div className="text-slate-600 dark:text-zinc-300">
                                Closed par: ${item.closedParM.toLocaleString()}M · {item.count}{' '}
                                {item.count === 1 ? 'issue' : 'issues'}
                              </div>
                            </>
                          ) : (
                            <div className="mt-1 text-slate-600 dark:text-zinc-300">
                              Closed par: ${item.closedParM.toLocaleString()}M (${item.parB.toFixed(2)}
                              B) · {item.count} {item.count === 1 ? 'issue' : 'issues'}
                            </div>
                          )}
                          <div className="text-sky-700 dark:text-sky-400">
                            {LAYER_PALETTE[item.layer].code} · {item.aiSharePct}% AI Share (Desk
                            Estimate)
                          </div>
                        </div>
                      );
                    }}
                  />
                </Treemap>
              </ResponsiveContainer>
            </div>
          </div>
        ) : (
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-zinc-400">
              <div className="flex flex-wrap items-center gap-3">
                {LAYER_LIST.map((spec) => (
                  <span key={spec.layer} className="inline-flex items-center gap-1.5">
                    <span
                      className="w-2 h-2 rounded-full"
                      style={{ backgroundColor: getLayerColor(spec.layer, theme) }}
                    />
                    <span className="font-mono">{spec.code}</span>
                  </span>
                ))}
              </div>
              <span>Par maturing by calendar year ($B)</span>
            </div>

            <div ref={chartWrapperRef} className="h-[250px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={maturityWallData}
                  margin={{ top: 6, right: 12, bottom: 4, left: 4 }}
                >
                  <CartesianGrid strokeDasharray="2 4" stroke={chartColors.grid} vertical={false} />
                  <XAxis
                    dataKey="year"
                    tick={{
                      fill: chartColors.tick,
                      fontSize: 10.5,
                      fontFamily: 'IBM Plex Mono, monospace',
                    }}
                    axisLine={{ stroke: chartColors.axis }}
                    tickLine={{ stroke: chartColors.axis }}
                    interval="preserveStartEnd"
                  />
                  <YAxis
                    tickFormatter={(v: number) => `$${v}B`}
                    tick={{
                      fill: chartColors.tick,
                      fontSize: 11,
                      fontFamily: 'IBM Plex Mono, monospace',
                    }}
                    axisLine={{ stroke: chartColors.axis }}
                    tickLine={false}
                    width={48}
                  />
                  <Tooltip
                    cursor={{
                      fill: theme === 'dark' ? 'rgba(255,255,255,0.04)' : 'rgba(15,23,42,0.04)',
                    }}
                    contentStyle={{
                      backgroundColor: chartColors.tooltipBg,
                      borderColor: chartColors.tooltipBorder,
                      color: chartColors.tooltipText,
                      borderRadius: '10px',
                      fontSize: '12px',
                      fontFamily: 'IBM Plex Mono, monospace',
                    }}
                    labelStyle={{ color: chartColors.tooltipText, fontWeight: 600 }}
                    formatter={(value: unknown, name: unknown) => [
                      `$${Number(value ?? 0).toFixed(2)}B`,
                      String(name),
                    ]}
                  />
                  <Bar
                    dataKey="L1"
                    name="L1 Hyperscalers"
                    stackId="mat"
                    fill={getLayerColor(1, theme)}
                    isAnimationActive={false}
                  />
                  <Bar
                    dataKey="L2"
                    name="L2 Chips & HW"
                    stackId="mat"
                    fill={getLayerColor(2, theme)}
                    isAnimationActive={false}
                  />
                  <Bar
                    dataKey="L3"
                    name="L3 DC Shells & SPVs"
                    stackId="mat"
                    fill={getLayerColor(3, theme)}
                    isAnimationActive={false}
                  />
                  <Bar
                    dataKey="L4"
                    name="L4 Neoclouds"
                    stackId="mat"
                    fill={getLayerColor(4, theme)}
                    isAnimationActive={false}
                  />
                  <Bar
                    dataKey="L5"
                    name="L5 Model Labs"
                    stackId="mat"
                    fill={getLayerColor(5, theme)}
                    radius={[3, 3, 0, 0]}
                    isAnimationActive={false}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
