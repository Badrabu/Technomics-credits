import React, { useMemo } from 'react';
import { RotateCcw } from 'lucide-react';
import {
  CAKE_LAYERS,
  type CakeLayer,
  type LiveBenchmark,
  type LiveBond,
  type ParViewMode,
} from '../data/bondUniverse';

interface CapitalStackCakeProps {
  bonds: LiveBond[];
  parViewMode: ParViewMode;
  activeBenchmark: LiveBenchmark;
  selectedLayer: CakeLayer | null;
  onSelectLayer: (layer: CakeLayer | null) => void;
}

export function CapitalStackCake({
  bonds,
  parViewMode,
  activeBenchmark,
  selectedLayer,
  onSelectLayer,
}: CapitalStackCakeProps) {
  const layerStats = useMemo(() => {
    const rows = CAKE_LAYERS.map((meta) => {
      const group = bonds.filter((b) => b.cakeLayer === meta.layer);
      const fullParM = group.reduce((s, b) => s + b.issueSizeM, 0);
      const totalParM = group.reduce((s, b) => s + b.effectiveParM, 0);
      const unsecuredParM = group
        .filter((b) => b.structureBucket === 'Senior Unsecured')
        .reduce((s, b) => s + b.effectiveParM, 0);
      const spvParM = group
        .filter((b) => b.structureBucket === 'SPV / Project-Backed')
        .reduce((s, b) => s + b.effectiveParM, 0);
      const gpuHyParM = group
        .filter((b) => b.structureBucket === 'GPU-Collateralized')
        .reduce((s, b) => s + b.effectiveParM, 0);

      const weightedOas = Math.round(
        group.reduce((s, b) => s + b.oas * b.effectiveParM, 0) / Math.max(1, totalParM)
      );
      const weightedLeveragePct = Math.round(
        group.reduce((s, b) => s + b.debtToAssetPct * b.effectiveParM, 0) / Math.max(1, totalParM)
      );
      const weightedNetLevX = Number(
        (
          group.reduce((s, b) => s + b.netLeverage * b.effectiveParM, 0) / Math.max(1, totalParM)
        ).toFixed(1)
      );

      return {
        ...meta,
        count: group.length,
        fullParB: Number((fullParM / 1000).toFixed(1)),
        totalParM,
        totalParB: Number((totalParM / 1000).toFixed(2)),
        unsecuredParM,
        spvParM,
        gpuHyParM,
        unsecuredPct: totalParM > 0 ? (unsecuredParM / totalParM) * 100 : 0,
        spvPct: totalParM > 0 ? (spvParM / totalParM) * 100 : 0,
        gpuHyPct: totalParM > 0 ? (gpuHyParM / totalParM) * 100 : 0,
        weightedOas,
        vsBench: weightedOas - activeBenchmark.oas,
        weightedLeveragePct,
        weightedNetLevX,
      };
    });

    const maxParM = Math.max(1, ...rows.map((r) => r.totalParM));
    return rows.map((r) => ({
      ...r,
      relativeWidthPct: Math.max(38, (r.totalParM / maxParM) * 100),
    }));
  }, [bonds, activeBenchmark.oas]);

  return (
    <section className="bg-[#111827] border border-[#1F2937] rounded-lg p-4 sm:p-5 flex flex-col h-full">
      {/* Header Row */}
      <div className="flex flex-wrap items-start justify-between gap-3 pb-3.5 border-b border-[#1F2937]">
        <div>
          <div className="flex items-center gap-2.5">
            <h2 className="text-base font-semibold text-slate-100">
              The 5-Layer AI Empire Capital Stack
            </h2>
            {selectedLayer !== null && (
              <button
                type="button"
                onClick={() => onSelectLayer(null)}
                className="inline-flex items-center gap-1 px-2.5 py-0.5 text-xs font-medium text-cyan-300 bg-cyan-950/70 border border-cyan-800/80 hover:bg-cyan-900/60 rounded-full transition-colors whitespace-nowrap"
              >
                <RotateCcw className="w-3 h-3" aria-hidden="true" />
                All Layers
              </button>
            )}
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            Ordered top (highest spread &amp; hardware risk) to bottom (fortress balance sheets).
            Click any tier to filter the blotter.
          </p>
        </div>

        {/* Legend */}
        <div className="flex flex-wrap items-center gap-3.5 text-xs text-slate-300">
          <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
            <span className="w-2.5 h-2.5 rounded-xs bg-[#06B6D4] shrink-0" aria-hidden="true" />
            <span className="text-[#06B6D4] font-medium">Senior Unsecured</span>
          </span>
          <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
            <span className="w-2.5 h-2.5 rounded-xs bg-[#F59E0B] shrink-0" aria-hidden="true" />
            <span className="text-[#F59E0B] font-medium">SPV / Project-Backed</span>
          </span>
          <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
            <span className="w-2.5 h-2.5 rounded-xs bg-[#EF4444] shrink-0" aria-hidden="true" />
            <span className="text-[#EF4444] font-medium">GPU-Collateralized</span>
          </span>
        </div>
      </div>

      {/* 5 Horizontal Cake Tiers */}
      <div className="flex-1 flex flex-col justify-between gap-2.5 pt-4">
        {layerStats.map((tier) => {
          const isSelected = selectedLayer === tier.layer;
          const isDimmed = selectedLayer !== null && !isSelected;

          // Match dominant risk structure color for accent & glowing active border
          const dominantColor =
            tier.gpuHyPct >= tier.spvPct && tier.gpuHyPct >= tier.unsecuredPct
              ? 'crimson'
              : tier.spvPct >= tier.unsecuredPct
              ? 'amber'
              : 'cyan';

          const riskAccent =
            dominantColor === 'crimson'
              ? 'text-[#EF4444]'
              : dominantColor === 'amber'
              ? 'text-[#F59E0B]'
              : 'text-[#06B6D4]';

          const activeGlowClass =
            dominantColor === 'crimson'
              ? 'bg-[#1A1320] border-[#EF4444] ring-1 ring-[#EF4444]/60 shadow-[0_0_18px_-4px_rgba(239,68,68,0.65)]'
              : dominantColor === 'amber'
              ? 'bg-[#1A1713] border-[#F59E0B] ring-1 ring-[#F59E0B]/60 shadow-[0_0_18px_-4px_rgba(245,158,11,0.65)]'
              : 'bg-[#0F1E2B] border-[#06B6D4] ring-1 ring-[#06B6D4]/60 shadow-[0_0_18px_-4px_rgba(6,182,212,0.65)]';

          return (
            <button
              key={tier.layer}
              type="button"
              onClick={() => onSelectLayer(isSelected ? null : tier.layer)}
              aria-pressed={isSelected}
              className={`w-full text-left rounded-md border px-3.5 py-3 transition-all duration-150 ${
                isSelected
                  ? activeGlowClass
                  : 'bg-[#0D1321] border-[#1F2937] hover:border-slate-600 hover:bg-[#131C2E]'
              } ${isDimmed ? 'opacity-50 hover:opacity-90' : ''}`}
            >
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-2.5 lg:gap-3 items-center">
                {/* Layer Identity */}
                <div className="lg:col-span-4 min-w-0">
                  <div className="flex items-baseline gap-2">
                    <span
                      className={`font-mono text-xs font-semibold tabular-nums shrink-0 ${riskAccent}`}
                    >
                      {tier.code}
                    </span>
                    <span className="text-sm font-semibold text-slate-100 truncate">
                      {tier.name}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-400 truncate mt-0.5">
                    {tier.exemplars}
                  </div>
                </div>

                {/* Stacked Bar — Strict Cyan/Emerald Unsecured vs Amber SPV vs Crimson GPU-Collateralized */}
                <div className="lg:col-span-5 space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-slate-400">
                    <span>
                      <strong className={parViewMode === 'ai_capex' ? 'text-cyan-300 font-semibold' : 'text-slate-200 font-medium'}>
                        ${tier.totalParB.toFixed(1)}B
                      </strong>
                      {parViewMode === 'ai_capex' && tier.fullParB > tier.totalParB + 0.05 && (
                        <span className="text-slate-500"> / ${tier.fullParB.toFixed(1)}B</span>
                      )}{' '}
                      · {tier.count} issues
                    </span>
                    <span>
                      <span className="text-[#06B6D4]">{Math.round(tier.unsecuredPct)}%</span>
                      <span className="text-slate-600"> / </span>
                      <span className="text-[#F59E0B]">{Math.round(tier.spvPct)}%</span>
                      <span className="text-slate-600"> / </span>
                      <span className="text-[#EF4444]">{Math.round(tier.gpuHyPct)}%</span>
                    </span>
                  </div>
                  <div className="w-full h-3.5 bg-[#090D16] rounded-xs overflow-hidden border border-[#1F2937]">
                    <div
                      className="h-full flex"
                      style={{ width: `${tier.relativeWidthPct}%` }}
                    >
                      {tier.unsecuredPct > 0 && (
                        <div
                          className="h-full bg-gradient-to-r from-[#10B981] to-[#06B6D4]"
                          style={{ width: `${tier.unsecuredPct}%` }}
                          title={`Senior Unsecured: $${(tier.unsecuredParM / 1000).toFixed(2)}B`}
                        />
                      )}
                      {tier.spvPct > 0 && (
                        <div
                          className="h-full bg-[#F59E0B]"
                          style={{ width: `${tier.spvPct}%` }}
                          title={`SPV / Project-Backed: $${(tier.spvParM / 1000).toFixed(2)}B`}
                        />
                      )}
                      {tier.gpuHyPct > 0 && (
                        <div
                          className="h-full bg-[#EF4444]"
                          style={{ width: `${tier.gpuHyPct}%` }}
                          title={`GPU-Collateralized: $${(tier.gpuHyParM / 1000).toFixed(2)}B`}
                        />
                      )}
                    </div>
                  </div>
                </div>

                {/* Right-Aligned Spread & Leverage */}
                <div className="lg:col-span-3 flex lg:justify-end items-baseline gap-4 font-mono tabular-nums">
                  <div className="lg:text-right">
                    <div className="text-[10px] font-sans text-slate-500">Avg OAS</div>
                    <div className={`text-sm font-semibold ${riskAccent}`}>
                      {tier.weightedOas} <span className="text-[11px] font-normal">bps</span>
                    </div>
                  </div>
                  <div className="lg:text-right">
                    <div className="text-[10px] font-sans text-slate-500">Leverage</div>
                    <div className="text-sm font-semibold text-slate-200">
                      {tier.weightedLeveragePct}%
                      <span className="text-[11px] font-normal text-slate-400 ml-1">
                        ({tier.weightedNetLevX}x)
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Bottom Thesis Footnote */}
      <div className="mt-3.5 pt-3 border-t border-[#1F2937] flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
        <span>
          Width scaled to layer par volume · Risk &amp; off-balance-sheet SPV usage steepen from L1
          to L5
        </span>
        <span className="font-mono tabular-nums text-slate-300">
          Base vs Top Spread Gap:{' '}
          {layerStats[0] && layerStats[4]
            ? `+${layerStats[0].weightedOas - layerStats[4].weightedOas} bps`
            : '—'}
        </span>
      </div>
    </section>
  );
}
