import React, { useMemo, useState } from 'react';
import {
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  formatBondCoupon,
  type CakeLayer,
  type LiveBond,
  type ParViewMode,
} from '../data/bondUniverse';
import type { StressScenarioId } from '../hooks/useLiveMarketFeed';
import {
  CREDIT_TIER_LIST,
  getBondCreditTierBucket,
  getChartThemeColors,
  getCreditTierColor,
  getLayerColor,
  LAYER_LIST,
  LAYER_PALETTE,
  type CreditTierBucket,
  type ThemeMode,
} from '../lib/themeAndPalette';
import { useRechartsSvgA11y } from '../lib/useRechartsSvgA11y';

export type ScatterAxisPreset = 'yield_maturity' | 'spread_duration' | 'size_spread';
export type ScatterColorBy = 'layer' | 'credit_tier';

interface HeroScatterPlotProps {
  bonds: LiveBond[];
  allBondsCount: number;
  parViewMode: ParViewMode;
  theme: ThemeMode;
  activeScenario: StressScenarioId;
  baselineOasById: Record<string, number>;
  baselineYtwById: Record<string, number>;
  selectedLayer: CakeLayer | null;
  selectedCreditTier: 'All' | CreditTierBucket;
  hoveredBondId: string | null;
  selectedBondId: string | null;
  compareIds: string[];
  isHydrating: boolean;
  onSelectLayer: (layer: CakeLayer | null) => void;
  onSelectCreditTier: (tier: 'All' | CreditTierBucket) => void;
  onHoverBond: (bondId: string | null) => void;
  onSelectBond: (bond: LiveBond) => void;
  onResetFilters: () => void;
}

interface ScatterDatum {
  bond: LiveBond;
  x: number;
  y: number;
  baseX: number;
  baseY: number;
  moved: boolean;
  radius: number;
  color: string;
  tierBucket: CreditTierBucket;
  isPending: boolean;
  isGhost?: boolean;
}

const AXIS_PRESETS: Array<{ id: ScatterAxisPreset; label: string; shortLabel: string }> = [
  { id: 'yield_maturity', label: 'Yield vs. Maturity', shortLabel: 'Yield / Mat' },
  { id: 'spread_duration', label: 'Spread vs. Duration', shortLabel: 'Spread / Dur' },
  { id: 'size_spread', label: 'Par Size vs. Spread', shortLabel: 'Par / Spread' },
];

function formatSizeTick(val: number): string {
  if (val >= 1000) {
    const b = val / 1000;
    return `$${b >= 10 ? Math.round(b) : b.toFixed(1).replace(/\.0$/, '')}B`;
  }
  return `$${Math.round(val)}M`;
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function HeroScatterPlot({
  bonds,
  allBondsCount,
  parViewMode,
  theme,
  activeScenario,
  baselineOasById,
  baselineYtwById,
  selectedLayer,
  selectedCreditTier,
  hoveredBondId,
  selectedBondId,
  compareIds,
  isHydrating,
  onSelectLayer,
  onSelectCreditTier,
  onHoverBond,
  onSelectBond,
  onResetFilters,
}: HeroScatterPlotProps) {
  const [axisPreset, setAxisPreset] = useState<ScatterAxisPreset>('yield_maturity');
  const [colorBy, setColorBy] = useState<ScatterColorBy>('layer');
  const [focusedBondId, setFocusedBondId] = useState<string | null>(null);

  const compareIdSet = useMemo(() => new Set(compareIds), [compareIds]);
  const chartColors = useMemo(() => getChartThemeColors(theme), [theme]);
  const isStressActive = activeScenario !== 'base';

  const svgAriaLabel =
    axisPreset === 'yield_maturity'
      ? 'Scatter chart of bond yield versus maturity'
      : axisPreset === 'spread_duration'
      ? 'Scatter chart of bond spread versus effective duration'
      : 'Scatter chart of bond par size versus spread';

  const chartWrapperRef = useRechartsSvgA11y(svgAriaLabel);

  const { data, ghostData, connectors, xDomain, yDomain, xTicks } = useMemo(() => {
    const safeBonds = bonds.filter((b) => b.effectiveParM > 0);
    const sqrtValues = safeBonds.map((b) => Math.sqrt(Math.max(100, b.effectiveParM)));
    const minSqrt = sqrtValues.length > 0 ? Math.min(...sqrtValues) : Math.sqrt(195);
    const maxSqrt = sqrtValues.length > 0 ? Math.max(...sqrtValues) : Math.sqrt(27300);
    const span = Math.max(1, maxSqrt - minSqrt);

    const points: ScatterDatum[] = safeBonds.map((bond) => {
      const tierBucket = getBondCreditTierBucket(bond);
      const color =
        colorBy === 'layer'
          ? getLayerColor(bond.cakeLayer, theme)
          : getCreditTierColor(tierBucket, theme);

      const s = Math.sqrt(Math.max(100, bond.effectiveParM));
      const radius = Number(clamp(5 + ((s - minSqrt) / span) * 16, 5, 21).toFixed(1));

      const baseYtw = baselineYtwById[bond.id] ?? bond.ytw;
      const baseOas = baselineOasById[bond.id] ?? bond.oas;

      let x = bond.maturityYear;
      let y = bond.ytw;
      let baseX = bond.maturityYear;
      let baseY = baseYtw;

      if (axisPreset === 'spread_duration') {
        x = bond.duration;
        y = bond.oas;
        baseX = bond.duration;
        baseY = baseOas;
      } else if (axisPreset === 'size_spread') {
        x = Math.max(100, bond.effectiveParM);
        y = bond.oas;
        baseX = Math.max(100, bond.effectiveParM);
        baseY = baseOas;
      }

      const moved =
        isStressActive &&
        (axisPreset === 'yield_maturity'
          ? Math.abs(y - baseY) >= 0.05
          : Math.abs(y - baseY) >= 3);

      return {
        bond,
        x,
        y,
        baseX,
        baseY,
        moved,
        radius,
        color,
        tierBucket,
        isPending: bond.dealStatus === 'Pending Syndication',
      };
    });

    // Ghost dots for pre-shock baseline positions
    const ghosts: ScatterDatum[] = isStressActive
      ? points
          .filter((p) => p.moved)
          .map((p) => ({
            ...p,
            x: p.baseX,
            y: p.baseY,
            isGhost: true,
          }))
      : [];

    // Subtle displacement connector lines for selected bond + top 18 largest movers
    const movedSorted = points
      .filter((p) => p.moved)
      .sort((a, b) => {
        if (a.bond.id === selectedBondId) return -1;
        if (b.bond.id === selectedBondId) return 1;
        return Math.abs(b.y - b.baseY) - Math.abs(a.y - a.baseY);
      })
      .slice(0, 18);

    // Sensible left-to-right keyboard Tab order (x ascending, then larger bubbles first so smaller bubbles stay on top)
    points.sort((a, b) => {
      if (a.x !== b.x) return a.x - b.x;
      if (a.radius !== b.radius) return b.radius - a.radius;
      return a.y - b.y;
    });

    const allYs = [...points.map((p) => p.y), ...ghosts.map((g) => g.y)];

    if (axisPreset === 'yield_maturity') {
      const minY = allYs.length ? Math.max(0, Math.floor(Math.min(...allYs) - 0.5)) : 3;
      const maxY = allYs.length ? Math.ceil(Math.max(...allYs) + 1) : 14;
      return {
        data: points,
        ghostData: ghosts,
        connectors: movedSorted,
        xDomain: [2027, 2068] as [number, number],
        yDomain: [minY, maxY] as [number, number],
        xTicks: [2028, 2032, 2036, 2042, 2048, 2056, 2066],
      };
    }

    if (axisPreset === 'spread_duration') {
      const xs = points.map((p) => p.x);
      const maxX = xs.length ? Math.ceil(Math.max(...xs) + 1) : 16;
      const maxY = allYs.length ? Math.ceil((Math.max(...allYs) + 80) / 100) * 100 : 1200;
      return {
        data: points,
        ghostData: ghosts,
        connectors: movedSorted,
        xDomain: [0, maxX] as [number, number],
        yDomain: [0, maxY] as [number, number],
        xTicks: undefined,
      };
    }

    // size_spread (log X)
    const maxY = allYs.length ? Math.ceil((Math.max(...allYs) + 80) / 100) * 100 : 1200;
    return {
      data: points,
      ghostData: ghosts,
      connectors: movedSorted,
      xDomain: [150, 35000] as [number, number],
      yDomain: [0, maxY] as [number, number],
      xTicks: [250, 500, 1000, 2500, 5000, 10000, 25000],
    };
  }, [
    bonds,
    axisPreset,
    colorBy,
    theme,
    isStressActive,
    baselineOasById,
    baselineYtwById,
    selectedBondId,
  ]);

  const xLabel =
    axisPreset === 'yield_maturity'
      ? 'Maturity Year'
      : axisPreset === 'spread_duration'
      ? 'Effective Duration (yrs)'
      : parViewMode === 'ai_capex'
      ? 'AI-Capex Share Par ($M, log scale)'
      : 'Issue Size ($M, log scale)';

  const yLabel = axisPreset === 'yield_maturity' ? 'Yield-to-Worst (%)' : 'Spread · OAS (bps)';

  const renderGhostDot = (props: unknown) => {
    const p = props as { cx?: number; cy?: number; payload?: ScatterDatum };
    if (typeof p.cx !== 'number' || typeof p.cy !== 'number' || !p.payload) {
      return <g />;
    }
    const { bond, radius } = p.payload;
    const isFocused = hoveredBondId === bond.id || selectedBondId === bond.id;
    return (
      <g transform={`translate(${p.cx}, ${p.cy})`} style={{ pointerEvents: 'none' }}>
        <circle
          r={Math.max(4, radius * 0.85)}
          fill={chartColors.ghostFill}
          fillOpacity={isFocused ? 0.35 : 0.16}
          stroke={isFocused ? chartColors.connector : chartColors.ghostStroke}
          strokeWidth={isFocused ? 1.5 : 1}
          strokeDasharray="2.5 2.5"
          strokeOpacity={isFocused ? 0.9 : 0.55}
        />
      </g>
    );
  };

  const renderDot = (props: unknown) => {
    const p = props as { cx?: number; cy?: number; payload?: ScatterDatum };
    if (typeof p.cx !== 'number' || typeof p.cy !== 'number' || !p.payload) {
      return <g />;
    }
    const { bond, radius, color, isPending } = p.payload;
    const isHovered = hoveredBondId === bond.id;
    const isSelected = selectedBondId === bond.id;
    const isKeyboardFocused = focusedBondId === bond.id;
    const isCompared = compareIdSet.has(bond.id);
    const hasHoverFocus = hoveredBondId !== null;
    const dimmed = hasHoverFocus && !isHovered && !isKeyboardFocused;

    const activeRadius =
      isHovered || isKeyboardFocused
        ? Math.min(24, radius + 3.5)
        : isSelected
        ? radius + 2
        : radius;
    const hitRadius = Math.max(14, activeRadius + 6);
    const fillOpacity = dimmed
      ? 0.25
      : isHovered || isSelected || isKeyboardFocused
      ? 0.96
      : isPending
      ? 0.45
      : 0.82;
    const strokeOpacity = dimmed ? 0.3 : 1;
    const ringContrast = theme === 'dark' ? '#ffffff' : '#0f172a';

    return (
      <g
        transform={`translate(${p.cx}, ${p.cy})`}
        onClick={(e) => {
          e.stopPropagation();
          onSelectBond(bond);
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            e.stopPropagation();
            onSelectBond(bond);
          }
        }}
        onPointerEnter={(e) => {
          if (e.pointerType !== 'touch') {
            onHoverBond(bond.id);
          }
        }}
        onPointerLeave={(e) => {
          if (e.pointerType !== 'touch') {
            onHoverBond(null);
          }
        }}
        onFocus={(e) => {
          if (e.currentTarget.matches?.(':focus-visible')) {
            setFocusedBondId(bond.id);
            onHoverBond(bond.id);
          }
        }}
        onBlur={() => {
          setFocusedBondId((prev) => (prev === bond.id ? null : prev));
          onHoverBond(null);
        }}
        style={{
          cursor: 'pointer',
          transition: 'opacity 150ms cubic-bezier(0.16, 1, 0.3, 1)',
        }}
        role="button"
        tabIndex={0}
        data-bond-dot="true"
        data-bond-id={bond.id}
        aria-label={`${bond.issuer}, ${formatBondCoupon(bond)}, due ${bond.maturityLabel ?? bond.maturityYear}, ${bond.ytw.toFixed(2)}% YTW, ${bond.oas} bps OAS. Press Enter to inspect details.`}
      >
        {(isHovered || isSelected || isKeyboardFocused) && (
          <g key="active-rings" style={{ pointerEvents: 'none' }}>
            <circle
              r={activeRadius + 5}
              fill="none"
              stroke={chartColors.accent}
              strokeWidth={2}
              strokeOpacity={0.95}
            />
            <circle
              r={activeRadius + 2}
              fill="none"
              stroke={ringContrast}
              strokeWidth={1.5}
              strokeOpacity={0.95}
            />
          </g>
        )}

        {isCompared && !isHovered && !isSelected && !isKeyboardFocused && (
          <circle
            key="compare-ring"
            r={activeRadius + 3.5}
            fill="none"
            stroke={chartColors.accent}
            strokeWidth={1.75}
            strokeOpacity={dimmed ? 0.3 : 0.95}
            style={{ pointerEvents: 'none' }}
          />
        )}

        {isPending && (
          <circle
            key="pending-ring"
            r={activeRadius + 4}
            fill="none"
            stroke="#f59e0b"
            strokeWidth={1.8}
            strokeDasharray="4 3"
            strokeOpacity={strokeOpacity}
            style={{ pointerEvents: 'none' }}
          />
        )}

        <circle
          key="visual-dot"
          r={activeRadius}
          fill={color}
          fillOpacity={fillOpacity}
          stroke={
            isHovered || isSelected || isKeyboardFocused
              ? ringContrast
              : isPending
              ? '#f59e0b'
              : color
          }
          strokeWidth={isHovered || isSelected || isKeyboardFocused ? 2 : isPending ? 1.75 : 1}
          strokeDasharray={isPending ? '3 2' : undefined}
          strokeOpacity={strokeOpacity}
          style={{ pointerEvents: 'none' }}
        />

        {/* Topmost stable transparent hit target (radius >= 14px / 28px+ diameter) so mousedown & mouseup always land on the same node on first click */}
        <circle
          key="hit-target"
          r={hitRadius}
          fill="transparent"
          stroke="none"
          style={{ pointerEvents: 'all', cursor: 'pointer' }}
        />
      </g>
    );
  };

  const renderTooltip = ({
    active,
    payload,
  }: {
    active?: boolean;
    payload?: ReadonlyArray<{ payload?: ScatterDatum }>;
  }) => {
    const datum =
      payload?.find((entry) => entry.payload && !entry.payload.isGhost)?.payload ??
      payload?.[0]?.payload;
    if (!active || !datum) return null;
    const { bond, color, tierBucket, isPending, moved } = datum;
    const layerSpec = LAYER_PALETTE[bond.cakeLayer];
    const baseOas = baselineOasById[bond.id] ?? bond.oas;
    const baseYtw = baselineYtwById[bond.id] ?? bond.ytw;
    const oasDelta = Math.round(bond.oas - baseOas);
    const ytwDelta = Number((bond.ytw - baseYtw).toFixed(2));

    return (
      <div className="bg-white/95 dark:bg-[#111216]/95 border border-slate-200 dark:border-zinc-800 rounded-xl px-3.5 py-2.5 shadow-lg max-w-[300px] text-xs pointer-events-none">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <span
              className="w-2 h-2 rounded-full shrink-0"
              style={{ backgroundColor: color }}
              aria-hidden="true"
            />
            <span className="font-mono text-[11px] font-semibold text-slate-900 dark:text-zinc-100 truncate">
              {bond.ticker}
            </span>
            <span className="text-slate-400 dark:text-zinc-600">·</span>
            <span className="font-mono text-[10.5px] text-slate-500 dark:text-zinc-400">
              {layerSpec.code} {layerSpec.shortLabel}
            </span>
          </div>
          <span className="font-mono text-[10.5px] text-slate-600 dark:text-zinc-300 shrink-0">
            {tierBucket}
          </span>
        </div>

        <div className="font-semibold text-slate-900 dark:text-zinc-100 mt-1 leading-snug">
          {bond.issuer}
        </div>

        {isPending && (
          <div className="mt-1 font-mono text-[10.5px] font-medium text-amber-700 dark:text-amber-300">
            Pending Syndication · Excluded from Closed Par
          </div>
        )}

        <div className="mt-2 pt-2 border-t border-slate-200 dark:border-zinc-800 grid grid-cols-2 gap-x-4 gap-y-1 font-mono tabular-nums text-[11px]">
          <div className="col-span-2 flex justify-between gap-2">
            <span className="text-slate-500 dark:text-zinc-400">Coupon</span>
            <span className="text-slate-900 dark:text-zinc-100 font-medium truncate">
              {formatBondCoupon(bond)}
            </span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-slate-500 dark:text-zinc-400">Maturity</span>
            <span className="text-slate-900 dark:text-zinc-100">
              {bond.maturityLabel ?? bond.maturityDate}
            </span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-slate-500 dark:text-zinc-400">Par Size</span>
            <span className="text-slate-900 dark:text-zinc-100 font-semibold">
              ${bond.effectiveParM.toLocaleString()}M
            </span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-slate-500 dark:text-zinc-400">YTW</span>
            <span className="text-slate-900 dark:text-zinc-100 font-semibold">
              {bond.ytw.toFixed(2)}%
              {moved && ytwDelta !== 0 && (
                <span className="text-amber-600 dark:text-amber-300 ml-1">
                  ({ytwDelta > 0 ? '+' : ''}
                  {ytwDelta.toFixed(2)}%)
                </span>
              )}
            </span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-slate-500 dark:text-zinc-400">OAS</span>
            <span className="text-slate-900 dark:text-zinc-100 font-semibold">
              {bond.oas} bp
              {moved && oasDelta !== 0 && (
                <span className="text-amber-600 dark:text-amber-300 ml-1">
                  ({oasDelta > 0 ? '+' : ''}
                  {oasDelta})
                </span>
              )}
            </span>
          </div>
        </div>
        <div className="mt-1.5 text-[10.5px] text-sky-600 dark:text-sky-400">
          Click or press Enter to open credit details
        </div>
      </div>
    );
  };

  return (
    <section
      aria-label="AI Capital Stack Yield and Spread Distribution"
      className="bg-white dark:bg-[#111216] border border-slate-200 dark:border-zinc-800 rounded-xl overflow-hidden flex flex-col lg:h-full"
    >
      {/* Compact Chart Header Controls */}
      <div className="px-3.5 sm:px-4 py-2 border-b border-slate-200 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-2">
        {/* Left: Axis Picker */}
        <div
          role="group"
          aria-label="Choose scatter chart axes"
          className="inline-flex items-center p-0.5 bg-slate-100 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-lg overflow-x-auto max-w-full"
        >
          {AXIS_PRESETS.map((preset) => {
            const active = axisPreset === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => setAxisPreset(preset.id)}
                aria-pressed={active}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-white dark:bg-zinc-800 text-sky-700 dark:text-sky-400 shadow-xs'
                    : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-100'
                }`}
              >
                <span className="hidden sm:inline">{preset.label}</span>
                <span className="sm:hidden">{preset.shortLabel}</span>
              </button>
            );
          })}
        </div>

        {/* Right: Color-By Toggle */}
        <div className="flex items-center gap-2">
          <span className="text-[11px] text-slate-500 dark:text-zinc-400 whitespace-nowrap hidden sm:inline">
            Color by
          </span>
          <div
            role="group"
            aria-label="Color chart dots by layer or credit tier"
            className="inline-flex items-center p-0.5 bg-slate-100 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-lg"
          >
            <button
              type="button"
              onClick={() => setColorBy('layer')}
              aria-pressed={colorBy === 'layer'}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                colorBy === 'layer'
                  ? 'bg-white dark:bg-zinc-800 text-sky-700 dark:text-sky-400 shadow-xs'
                  : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-100'
              }`}
            >
              Layer
            </button>
            <button
              type="button"
              onClick={() => setColorBy('credit_tier')}
              aria-pressed={colorBy === 'credit_tier'}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                colorBy === 'credit_tier'
                  ? 'bg-white dark:bg-zinc-800 text-sky-700 dark:text-sky-400 shadow-xs'
                  : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-100'
              }`}
            >
              Credit Tier
            </button>
          </div>
        </div>
      </div>

      {/* Interactive Legend Bar */}
      <div className="px-3.5 sm:px-4 py-1.5 border-b border-slate-100 dark:border-zinc-800/80 bg-slate-50/70 dark:bg-[#0d0e12] flex flex-wrap items-center justify-between gap-1.5 text-xs">
        <div className="flex flex-wrap items-center gap-0.5">
          {colorBy === 'layer' ? (
            <>
              <button
                type="button"
                onClick={() => onSelectLayer(null)}
                aria-pressed={selectedLayer === null}
                className={`px-2 py-0.5 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap ${
                  selectedLayer === null
                    ? 'bg-slate-200/80 dark:bg-zinc-800 text-slate-900 dark:text-zinc-100'
                    : 'text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-100'
                }`}
              >
                All ({allBondsCount})
              </button>
              {LAYER_LIST.map((spec) => {
                const active = selectedLayer === spec.layer;
                const dotColor = getLayerColor(spec.layer, theme);
                return (
                  <button
                    key={spec.layer}
                    type="button"
                    onClick={() => onSelectLayer(active ? null : spec.layer)}
                    aria-pressed={active}
                    className={`inline-flex items-center gap-1 px-1.5 py-0.5 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-sky-50 dark:bg-sky-400/15 text-sky-800 dark:text-sky-300'
                        : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-100'
                    }`}
                  >
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: dotColor }}
                      aria-hidden="true"
                    />
                    <span className="font-mono">{spec.code}</span>
                    <span className="hidden xl:inline">{spec.shortLabel}</span>
                  </button>
                );
              })}
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => onSelectCreditTier('All')}
                aria-pressed={selectedCreditTier === 'All'}
                className={`px-2 py-0.5 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap ${
                  selectedCreditTier === 'All'
                    ? 'bg-slate-200/80 dark:bg-zinc-800 text-slate-900 dark:text-zinc-100'
                    : 'text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-100'
                }`}
              >
                All Tiers
              </button>
              {CREDIT_TIER_LIST.map((tier) => {
                const active = selectedCreditTier === tier.id;
                const dotColor = getCreditTierColor(tier.id, theme);
                return (
                  <button
                    key={tier.id}
                    type="button"
                    onClick={() => onSelectCreditTier(active ? 'All' : tier.id)}
                    aria-pressed={active}
                    className={`inline-flex items-center gap-1.5 px-2 py-0.5 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-sky-50 dark:bg-sky-400/15 text-sky-800 dark:text-sky-300'
                        : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-100'
                    }`}
                  >
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: dotColor }}
                      aria-hidden="true"
                    />
                    <span>{tier.shortLabel}</span>
                  </button>
                );
              })}
            </>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5 text-[10.5px] text-slate-500 dark:text-zinc-400">
          <span>Size = {parViewMode === 'ai_capex' ? 'AI Par' : 'Par'}</span>
          <span aria-hidden="true">·</span>
          <span className="inline-flex items-center gap-1 whitespace-nowrap">
            <span
              className="w-2 h-2 rounded-full border border-dashed border-amber-500 inline-block"
              aria-hidden="true"
            />
            <span>Pending</span>
          </span>
          {isStressActive && ghostData.length > 0 && (
            <>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-300 whitespace-nowrap">
                <span
                  className="w-2 h-2 rounded-full border border-dashed border-slate-400 dark:border-zinc-400 inline-block"
                  aria-hidden="true"
                />
                <span>Ghosted = pre-shock</span>
              </span>
            </>
          )}
        </div>
      </div>

      {/* Main Plot Area (fixed height on phones so flex column never collapses it; 46vh on desktop) */}
      <div className="px-2 sm:px-3 pt-2 pb-1.5 flex-none lg:flex-1 lg:flex lg:flex-col">
        <div
          ref={chartWrapperRef}
          className="h-[300px] min-h-[260px] flex-none sm:h-[340px] lg:h-[46vh] lg:min-h-[380px] lg:max-h-[500px] lg:flex-1 w-full"
        >
          {isHydrating && bonds.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center gap-3 px-4 animate-pulse">
              <div className="w-full max-w-2xl h-48 rounded-xl bg-slate-100 dark:bg-zinc-900" />
              <p className="text-xs text-slate-500 dark:text-zinc-400">
                Loading curated credit sample…
              </p>
            </div>
          ) : data.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center px-4">
              <p className="text-sm font-medium text-slate-700 dark:text-zinc-200">
                No bonds match your current filters.
              </p>
              <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1">
                Adjust the issuer, layer, credit tier, or status filters to see issues on the chart.
              </p>
              <button
                type="button"
                onClick={onResetFilters}
                className="mt-3 px-3.5 py-2 text-xs font-medium text-sky-700 dark:text-sky-300 bg-sky-50 dark:bg-sky-400/10 border border-sky-200 dark:border-sky-400/40 rounded-lg hover:bg-sky-100 dark:hover:bg-sky-400/20 transition-colors"
              >
                Reset all filters
              </button>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%" minHeight={260}>
              <ScatterChart margin={{ top: 12, right: 16, bottom: 26, left: 6 }}>
                <CartesianGrid
                  stroke={chartColors.grid}
                  strokeDasharray="2 4"
                  strokeOpacity={0.85}
                />
                <XAxis
                  type="number"
                  dataKey="x"
                  scale={axisPreset === 'size_spread' ? 'log' : 'auto'}
                  domain={xDomain}
                  ticks={xTicks}
                  allowDataOverflow={false}
                  tickFormatter={(v: number) => {
                    if (axisPreset === 'size_spread') return formatSizeTick(v);
                    if (axisPreset === 'spread_duration') return `${v}y`;
                    return String(v);
                  }}
                  tick={{
                    fill: chartColors.tick,
                    fontSize: 11,
                    fontFamily: 'IBM Plex Mono, monospace',
                  }}
                  axisLine={{ stroke: chartColors.axis }}
                  tickLine={{ stroke: chartColors.axis }}
                  label={{
                    value: xLabel,
                    position: 'insideBottom',
                    offset: -15,
                    fill: chartColors.label,
                    fontSize: 11,
                  }}
                />
                <YAxis
                  type="number"
                  dataKey="y"
                  domain={yDomain}
                  tickFormatter={(v: number) =>
                    axisPreset === 'yield_maturity' ? `${v}%` : `${v}`
                  }
                  tick={{
                    fill: chartColors.tick,
                    fontSize: 11,
                    fontFamily: 'IBM Plex Mono, monospace',
                  }}
                  axisLine={{ stroke: chartColors.axis }}
                  tickLine={{ stroke: chartColors.axis }}
                  width={46}
                  label={{
                    value: yLabel,
                    angle: -90,
                    position: 'insideLeft',
                    offset: 4,
                    style: { textAnchor: 'middle', fill: chartColors.label, fontSize: 11 },
                  }}
                />
                <Tooltip
                  cursor={{
                    stroke: chartColors.accent,
                    strokeDasharray: '3 3',
                    strokeOpacity: 0.45,
                  }}
                  wrapperStyle={{ pointerEvents: 'none', zIndex: 20 }}
                  content={renderTooltip}
                  isAnimationActive={false}
                />

                {/* Before -> After connector lines during active stress test */}
                {isStressActive &&
                  connectors.map((c) => (
                    <ReferenceLine
                      key={`move-${c.bond.id}`}
                      segment={[
                        { x: c.baseX, y: c.baseY },
                        { x: c.x, y: c.y },
                      ]}
                      stroke={
                        c.bond.id === selectedBondId || c.bond.id === hoveredBondId
                          ? chartColors.connector
                          : chartColors.ghostStroke
                      }
                      strokeWidth={
                        c.bond.id === selectedBondId || c.bond.id === hoveredBondId ? 1.8 : 1
                      }
                      strokeDasharray="3 3"
                      strokeOpacity={
                        c.bond.id === selectedBondId || c.bond.id === hoveredBondId ? 0.9 : 0.45
                      }
                    />
                  ))}

                {/* Ghosted pre-shock baseline dots */}
                {isStressActive && ghostData.length > 0 && (
                  <Scatter
                    data={ghostData}
                    shape={renderGhostDot}
                    isAnimationActive={false}
                  />
                )}

                {/* Primary (current / shocked) dots */}
                <Scatter
                  data={data}
                  shape={renderDot}
                  isAnimationActive={false}
                />
              </ScatterChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>
    </section>
  );
}
