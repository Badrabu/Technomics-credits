import React, { useMemo } from 'react';
import {
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from 'recharts';
import type { LiveBond, ParViewMode, TerminalStructureBucket } from '../data/bondUniverse';
import type { StressScenarioId } from '../hooks/useLiveMarketFeed';

interface RiskMatrixPanelProps {
  bonds: LiveBond[];
  parViewMode: ParViewMode;
  baselineOasById: Record<string, number>;
  activeScenario: StressScenarioId;
  selectedStructure: 'All' | TerminalStructureBucket;
  onSelectStructure: (structure: 'All' | TerminalStructureBucket) => void;
  onSelectBond: (bond: LiveBond) => void;
}

interface ScatterPoint {
  bond: LiveBond;
  x: number;
  y: number;
  baseY: number;
  deltaOas: number;
  z: number;
  label: string;
  isGhost?: boolean;
}

interface ScatterTooltipProps {
  active?: boolean;
  payload?: Array<{ payload?: ScatterPoint }>;
}

function CustomScatterTooltip({ active, payload }: ScatterTooltipProps) {
  if (!active || !payload || payload.length === 0 || !payload[0].payload) return null;
  const pt = payload[0].payload;
  const b = pt.bond;
  const accent =
    b.structureBucket === 'Senior Unsecured'
      ? 'text-[#06B6D4]'
      : b.structureBucket === 'SPV / Project-Backed'
      ? 'text-[#F59E0B]'
      : 'text-[#EF4444]';

  const hasShock = pt.deltaOas !== 0 || b.priceChange1D !== 0;

  return (
    <div className="bg-[#0B111E] border border-slate-700 rounded-md px-3 py-2.5 text-xs shadow-lg max-w-[270px]">
      <div className="font-semibold text-slate-100 leading-snug">{b.issuer}</div>
      <div className={`font-mono text-[11px] mt-0.5 flex flex-wrap items-center gap-1 ${accent}`}>
        <span>
          L{b.cakeLayer} · {b.structureBucket} ·
        </span>
        {b.rating === 'Expected IG' ? (
          <span className="text-[10px] font-semibold px-1 py-0 rounded bg-amber-950/90 text-amber-300 border border-amber-500/70">
            Expected IG
          </span>
        ) : (
          <span>
            {b.rating} ({b.creditTier})
          </span>
        )}
      </div>
      <div className="mt-2 pt-2 border-t border-slate-800 grid grid-cols-2 gap-x-3 gap-y-1 font-mono tabular-nums text-[11px]">
        {hasShock ? (
          <>
            <span className="text-slate-400">Base OAS:</span>
            <span className="text-right text-slate-400">{pt.baseY} bps</span>
            <span className="text-slate-400">Shocked OAS:</span>
            <span className="text-right font-semibold text-slate-100">
              {b.oas} bps{' '}
              <span className={pt.deltaOas > 0 ? 'text-[#EF4444]' : 'text-[#10B981]'}>
                ({pt.deltaOas > 0 ? '+' : ''}
                {pt.deltaOas})
              </span>
            </span>
            <span className="text-slate-400">Dollar Price:</span>
            <span className="text-right font-semibold text-slate-100">
              {b.price.toFixed(2)}{' '}
              <span className={b.priceChange1D < 0 ? 'text-[#EF4444]' : 'text-[#10B981]'}>
                ({b.priceChange1D > 0 ? '+' : ''}
                {b.priceChange1D.toFixed(2)})
              </span>
            </span>
          </>
        ) : (
          <>
            <span className="text-slate-400">Live OAS:</span>
            <span className="text-right font-semibold text-slate-100">{b.oas} bps</span>
            <span className="text-slate-400">Dollar Price:</span>
            <span className="text-right text-slate-200">{b.price.toFixed(2)}</span>
          </>
        )}
        <span className="text-slate-400">Leverage (D/A):</span>
        <span className="text-right font-semibold text-slate-100">{b.debtToAssetPct}%</span>
        <span className="text-slate-400">AI-Capex Share:</span>
        <span className="text-right text-cyan-300">
          {b.aiSharePct}% (${Math.round(b.issueSizeM * (b.aiSharePct / 100)).toLocaleString()}M)
        </span>
        <span className="text-slate-400">Full Face Size:</span>
        <span className="text-right text-slate-200">${b.issueSizeM.toLocaleString()}M</span>
        <span className="text-slate-400">Maturity:</span>
        <span className="text-right text-slate-200">{b.maturityYear}</span>
      </div>
    </div>
  );
}

export function RiskMatrixPanel({
  bonds,
  parViewMode,
  baselineOasById,
  activeScenario,
  selectedStructure,
  onSelectStructure,
  onSelectBond,
}: RiskMatrixPanelProps) {
  const isShockActive = activeScenario !== 'base';

  const comparison = useMemo(() => {
    const calc = (bucket: TerminalStructureBucket) => {
      const list = bonds.filter((b) => b.structureBucket === bucket);
      const parM = list.reduce((s, b) => s + b.effectiveParM, 0);
      const avgOas = Math.round(
        list.reduce((s, b) => s + b.oas * b.effectiveParM, 0) / Math.max(1, parM)
      );
      const avgBaseOas = Math.round(
        list.reduce((s, b) => s + (baselineOasById[b.id] ?? b.baseOas) * b.effectiveParM, 0) /
          Math.max(1, parM)
      );
      const avgLev = Math.round(
        list.reduce((s, b) => s + b.debtToAssetPct * b.effectiveParM, 0) / Math.max(1, parM)
      );
      return {
        count: list.length,
        parM,
        parB: Number((parM / 1000).toFixed(1)),
        avgOas,
        avgOasDelta: avgOas - avgBaseOas,
        avgLev,
      };
    };

    const unsecured = calc('Senior Unsecured');
    const spv = calc('SPV / Project-Backed');
    const gpuHy = calc('GPU-Collateralized');
    const totalParM = Math.max(1, unsecured.parM + spv.parM + gpuHy.parM);

    return {
      unsecured: {
        ...unsecured,
        sharePct: Number(((unsecured.parM / totalParM) * 100).toFixed(1)),
      },
      spv: {
        ...spv,
        sharePct: Number(((spv.parM / totalParM) * 100).toFixed(1)),
      },
      gpuHy: {
        ...gpuHy,
        sharePct: Number(((gpuHy.parM / totalParM) * 100).toFixed(1)),
      },
    };
  }, [bonds, baselineOasById]);

  const { scatterSeries, ghostSeries, connectorLines, yDomainMax } = useMemo(() => {
    let maxOas = 900;

    const toShockedPoint = (b: LiveBond): ScatterPoint => {
      const baseY = baselineOasById[b.id] ?? b.baseOas;
      if (b.oas > maxOas) maxOas = b.oas;
      if (baseY > maxOas) maxOas = baseY;
      return {
        bond: b,
        x: b.debtToAssetPct,
        y: b.oas,
        baseY,
        deltaOas: b.oas - baseY,
        z: Math.max(40, Math.min(240, Math.round(Math.sqrt(b.effectiveParM) * 1.4))),
        label: b.ticker,
      };
    };

    const toGhostPoint = (pt: ScatterPoint): ScatterPoint => ({
      ...pt,
      y: pt.baseY,
      z: Math.max(32, Math.round(pt.z * 0.65)),
      isGhost: true,
    });

    const unsecured = bonds
      .filter((b) => b.structureBucket === 'Senior Unsecured')
      .map(toShockedPoint);
    const spv = bonds
      .filter((b) => b.structureBucket === 'SPV / Project-Backed')
      .map(toShockedPoint);
    const gpuHy = bonds
      .filter((b) => b.structureBucket === 'GPU-Collateralized')
      .map(toShockedPoint);

    const allPoints = [...unsecured, ...spv, ...gpuHy];
    const connectors = isShockActive
      ? allPoints.filter((pt) => Math.abs(pt.y - pt.baseY) >= 4)
      : [];

    const roundedMax = Math.ceil((maxOas + 100) / 200) * 200;

    return {
      scatterSeries: { unsecured, spv, gpuHy },
      ghostSeries: {
        unsecured: unsecured.map(toGhostPoint),
        spv: spv.map(toGhostPoint),
        gpuHy: gpuHy.map(toGhostPoint),
      },
      connectorLines: connectors,
      yDomainMax: roundedMax,
    };
  }, [bonds, baselineOasById, isShockActive]);

  const isUnsecActive = selectedStructure === 'Senior Unsecured';
  const isSpvActive = selectedStructure === 'SPV / Project-Backed';
  const isGpuActive = selectedStructure === 'GPU-Collateralized';

  const getBucketColor = (bucket: TerminalStructureBucket) => {
    if (bucket === 'Senior Unsecured') return '#06B6D4';
    if (bucket === 'SPV / Project-Backed') return '#F59E0B';
    return '#EF4444';
  };

  const isBucketHighlighted = (bucket: TerminalStructureBucket) =>
    selectedStructure === 'All' || selectedStructure === bucket;

  return (
    <section className="bg-[#111827] border border-[#1F2937] rounded-lg p-4 sm:p-5 flex flex-col h-full">
      {/* Header */}
      <div className="pb-3 border-b border-[#1F2937] flex items-start justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-slate-100">
            Unsecured vs. SPV / Project-Backed Risk Matrix
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            {parViewMode === 'ai_capex'
              ? 'Weighted by Direct AI-Capex Share (100% SPVs/Neoclouds, 50–65% Big Tech).'
              : 'On-balance-sheet corporate recourse vs. off-balance-sheet SPVs & GPU-collateralized debt.'}{' '}
            Click a bucket to filter.
          </p>
        </div>
        {isShockActive && (
          <span className="font-mono text-[10px] font-semibold px-2 py-0.5 rounded bg-red-950/80 text-red-300 border border-red-700/70 whitespace-nowrap shrink-0">
            STRESS DELTA
          </span>
        )}
      </div>

      {/* Part 1: 3-Segment Structure Split Bar & Interactive Comparison Cards */}
      <div className="pt-3.5 space-y-3">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono tabular-nums">
            <span className="text-[#06B6D4] font-medium">
              Unsecured {comparison.unsecured.sharePct}%
            </span>
            <span className="text-[#F59E0B] font-medium">
              SPV / Project {comparison.spv.sharePct}%
            </span>
            <span className="text-[#EF4444] font-medium">
              GPU-Collateralized {comparison.gpuHy.sharePct}%
            </span>
          </div>
          <div className="w-full h-2.5 bg-[#090D16] rounded-xs overflow-hidden flex border border-[#1F2937]">
            <div
              className="h-full bg-gradient-to-r from-[#10B981] to-[#06B6D4]"
              style={{ width: `${comparison.unsecured.sharePct}%` }}
              title={`Senior Unsecured: $${comparison.unsecured.parB}B`}
            />
            <div
              className="h-full bg-[#F59E0B]"
              style={{ width: `${comparison.spv.sharePct}%` }}
              title={`SPV / Project-Backed: $${comparison.spv.parB}B`}
            />
            <div
              className="h-full bg-[#EF4444]"
              style={{ width: `${comparison.gpuHy.sharePct}%` }}
              title={`GPU-Collateralized: $${comparison.gpuHy.parB}B`}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {/* Senior Unsecured — Cyan/Emerald */}
          <button
            type="button"
            onClick={() => onSelectStructure(isUnsecActive ? 'All' : 'Senior Unsecured')}
            aria-pressed={isUnsecActive}
            className={`text-left p-2.5 rounded-md border transition-all duration-150 ${
              isUnsecActive
                ? 'bg-[#0F1E2B] border-[#06B6D4] ring-1 ring-[#06B6D4]/60 shadow-[0_0_16px_-3px_rgba(6,182,212,0.65)]'
                : 'bg-[#0D1321] border-[#1F2937] hover:border-[#06B6D4]/50'
            }`}
          >
            <div className="flex items-center justify-between gap-1">
              <span className="text-[11px] font-semibold text-[#06B6D4] truncate">
                Senior Unsecured
              </span>
              {isShockActive && comparison.unsecured.avgOasDelta !== 0 && (
                <span className="font-mono tabular-nums text-[10px] font-semibold text-[#06B6D4] whitespace-nowrap">
                  +{comparison.unsecured.avgOasDelta}
                </span>
              )}
            </div>
            <div className="mt-1 flex items-baseline justify-between font-mono tabular-nums">
              <span className="text-sm font-semibold text-slate-100">
                {comparison.unsecured.avgOas} bps
              </span>
              <span className="text-[11px] text-[#10B981]">{comparison.unsecured.avgLev}% D/A</span>
            </div>
            <p className="mt-1 text-[10px] text-slate-400 leading-snug">
              Parent B/S recourse · ${comparison.unsecured.parB}B
            </p>
          </button>

          {/* SPV / Project-Backed — Amber */}
          <button
            type="button"
            onClick={() => onSelectStructure(isSpvActive ? 'All' : 'SPV / Project-Backed')}
            aria-pressed={isSpvActive}
            className={`text-left p-2.5 rounded-md border transition-all duration-150 ${
              isSpvActive
                ? 'bg-[#1A1713] border-[#F59E0B] ring-1 ring-[#F59E0B]/60 shadow-[0_0_16px_-3px_rgba(245,158,11,0.65)]'
                : 'bg-[#0D1321] border-[#1F2937] hover:border-[#F59E0B]/50'
            }`}
          >
            <div className="flex items-center justify-between gap-1">
              <span className="text-[11px] font-semibold text-[#F59E0B] truncate">
                SPV / Project-Backed
              </span>
              {isShockActive && comparison.spv.avgOasDelta !== 0 && (
                <span className="font-mono tabular-nums text-[10px] font-semibold text-[#F59E0B] whitespace-nowrap">
                  +{comparison.spv.avgOasDelta}
                </span>
              )}
            </div>
            <div className="mt-1 flex items-baseline justify-between font-mono tabular-nums">
              <span className="text-sm font-semibold text-slate-100">
                {comparison.spv.avgOas} bps
              </span>
              <span className="text-[11px] text-[#F59E0B]">{comparison.spv.avgLev}% D/A</span>
            </div>
            <p className="mt-1 text-[10px] text-slate-400 leading-snug">
              Ring-fenced RVG/PPA · ${comparison.spv.parB}B
            </p>
          </button>

          {/* GPU-Collateralized — Crimson */}
          <button
            type="button"
            onClick={() => onSelectStructure(isGpuActive ? 'All' : 'GPU-Collateralized')}
            aria-pressed={isGpuActive}
            className={`text-left p-2.5 rounded-md border transition-all duration-150 ${
              isGpuActive
                ? 'bg-[#1A1320] border-[#EF4444] ring-1 ring-[#EF4444]/60 shadow-[0_0_16px_-3px_rgba(239,68,68,0.65)]'
                : 'bg-[#0D1321] border-[#1F2937] hover:border-[#EF4444]/50'
            }`}
          >
            <div className="flex items-center justify-between gap-1">
              <span className="text-[11px] font-semibold text-[#EF4444] truncate">
                GPU-Collateralized
              </span>
              {isShockActive && comparison.gpuHy.avgOasDelta !== 0 && (
                <span className="font-mono tabular-nums text-[10px] font-semibold text-[#EF4444] whitespace-nowrap">
                  +{comparison.gpuHy.avgOasDelta}
                </span>
              )}
            </div>
            <div className="mt-1 flex items-baseline justify-between font-mono tabular-nums">
              <span className="text-sm font-semibold text-slate-100">
                {comparison.gpuHy.avgOas} bps
              </span>
              <span className="text-[11px] text-[#EF4444]">{comparison.gpuHy.avgLev}% D/A</span>
            </div>
            <p className="mt-1 text-[10px] text-slate-400 leading-snug">
              Silicon trust / 4yr cliff · ${comparison.gpuHy.parB}B
            </p>
          </button>
        </div>
      </div>

      {/* Part 2: Spread vs. Leverage Scatter Plot */}
      <div className="mt-4 pt-3 border-t border-[#1F2937] flex-1 flex flex-col min-h-[245px]">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
          <span className="text-xs font-medium text-slate-300">
            Live OAS (bps) vs. Debt-to-Asset (%)
          </span>
          <div className="flex items-center gap-3 text-[10px] font-mono">
            {isShockActive && (
              <span className="inline-flex items-center gap-1 text-slate-400">
                <span
                  className="w-2 h-2 rounded-full border border-slate-400 bg-[#090D16]"
                  aria-hidden="true"
                />
                Base
              </span>
            )}
            <span className="inline-flex items-center gap-1 text-[#06B6D4]">
              <span className="w-2 h-2 rounded-full bg-[#06B6D4]" aria-hidden="true" />
              Unsec
            </span>
            <span className="inline-flex items-center gap-1 text-[#F59E0B]">
              <span className="w-2 h-2 rounded-full bg-[#F59E0B]" aria-hidden="true" />
              SPV
            </span>
            <span className="inline-flex items-center gap-1 text-[#EF4444]">
              <span className="w-2 h-2 rounded-full bg-[#EF4444]" aria-hidden="true" />
              GPU Coll.
            </span>
          </div>
        </div>

        <div className="flex-1 min-h-[215px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <ScatterChart margin={{ top: 8, right: 12, bottom: 16, left: -4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1F2937" />
              <XAxis
                type="number"
                dataKey="x"
                name="Leverage"
                unit="%"
                domain={[0, 100]}
                tick={{ fontSize: 10, fill: '#94A3B8', fontFamily: 'IBM Plex Mono, monospace' }}
                axisLine={{ stroke: '#334155' }}
                tickLine={false}
                label={{
                  value: 'Debt-to-Asset / LTV (%)',
                  position: 'insideBottom',
                  offset: -10,
                  fill: '#64748B',
                  fontSize: 10,
                }}
              />
              <YAxis
                type="number"
                dataKey="y"
                name="Live OAS"
                unit=" bps"
                domain={[0, yDomainMax]}
                tick={{ fontSize: 10, fill: '#94A3B8', fontFamily: 'IBM Plex Mono, monospace' }}
                axisLine={false}
                tickLine={false}
                width={52}
              />
              <ZAxis type="number" dataKey="z" range={[36, 160]} />
              <Tooltip
                cursor={{ strokeDasharray: '3 3', stroke: '#475569' }}
                content={<CustomScatterTooltip />}
              />

              {/* Subtle vertical dashed blowout connectors from Base OAS -> Shocked OAS */}
              {isShockActive &&
                connectorLines.map((pt) => {
                  const color = getBucketColor(pt.bond.structureBucket);
                  const active = isBucketHighlighted(pt.bond.structureBucket);
                  return (
                    <ReferenceLine
                      key={`shock-line-${pt.bond.id}`}
                      segment={[
                        { x: pt.x, y: pt.baseY },
                        { x: pt.x, y: pt.y },
                      ]}
                      stroke={color}
                      strokeDasharray="3 3"
                      strokeWidth={1.25}
                      strokeOpacity={active ? 0.55 : 0.12}
                      ifOverflow="extendDomain"
                    />
                  );
                })}

              {/* Faint hollow "Base" ghost dots at each bond's unshocked OAS */}
              {isShockActive && (
                <>
                  <Scatter
                    name="Base Unsecured"
                    data={ghostSeries.unsecured}
                    fill="#090D16"
                    fillOpacity={0.85}
                    stroke="#06B6D4"
                    strokeOpacity={selectedStructure === 'All' || isUnsecActive ? 0.48 : 0.12}
                    strokeWidth={1.25}
                    isAnimationActive={false}
                  />
                  <Scatter
                    name="Base SPV"
                    data={ghostSeries.spv}
                    fill="#090D16"
                    fillOpacity={0.85}
                    stroke="#F59E0B"
                    strokeOpacity={selectedStructure === 'All' || isSpvActive ? 0.5 : 0.12}
                    strokeWidth={1.25}
                    isAnimationActive={false}
                  />
                  <Scatter
                    name="Base GPU-Collateralized"
                    data={ghostSeries.gpuHy}
                    fill="#090D16"
                    fillOpacity={0.85}
                    stroke="#EF4444"
                    strokeOpacity={selectedStructure === 'All' || isGpuActive ? 0.5 : 0.12}
                    strokeWidth={1.25}
                    isAnimationActive={false}
                  />
                </>
              )}

              {/* Solid live / shocked dots rendered on top */}
              <Scatter
                name="Senior Unsecured"
                data={scatterSeries.unsecured}
                fill="#06B6D4"
                fillOpacity={selectedStructure === 'All' || isUnsecActive ? 0.92 : 0.2}
                stroke="#10B981"
                strokeWidth={1}
                isAnimationActive={false}
                onClick={(entry) => {
                  const pt = entry as unknown as ScatterPoint;
                  if (pt?.bond) onSelectBond(pt.bond);
                }}
                className="cursor-pointer"
              />
              <Scatter
                name="SPV / Project-Backed"
                data={scatterSeries.spv}
                fill="#F59E0B"
                fillOpacity={selectedStructure === 'All' || isSpvActive ? 0.92 : 0.2}
                stroke="#FBBF24"
                strokeWidth={1}
                isAnimationActive={false}
                onClick={(entry) => {
                  const pt = entry as unknown as ScatterPoint;
                  if (pt?.bond) onSelectBond(pt.bond);
                }}
                className="cursor-pointer"
              />
              <Scatter
                name="GPU-Collateralized"
                data={scatterSeries.gpuHy}
                fill="#EF4444"
                fillOpacity={selectedStructure === 'All' || isGpuActive ? 0.92 : 0.2}
                stroke="#F87171"
                strokeWidth={1}
                isAnimationActive={false}
                onClick={(entry) => {
                  const pt = entry as unknown as ScatterPoint;
                  if (pt?.bond) onSelectBond(pt.bond);
                }}
                className="cursor-pointer"
              />
            </ScatterChart>
          </ResponsiveContainer>
        </div>
      </div>
    </section>
  );
}
