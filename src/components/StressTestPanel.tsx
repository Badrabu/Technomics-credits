import React, { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, Globe, RotateCcw, Target, Zap } from 'lucide-react';
import type { LiveBond } from '../data/bondUniverse';
import {
  STRESS_SCENARIO_MAP,
  STRESS_SCENARIOS,
  type ShockScope,
  type StressScenarioId,
} from '../hooks/useLiveMarketFeed';
import { LAYER_PALETTE } from '../lib/themeAndPalette';

interface StressTestPanelProps {
  bonds: LiveBond[];
  activeScenario: StressScenarioId;
  shockScope: ShockScope;
  selectedBond: LiveBond | null;
  baselineOasById: Record<string, number>;
  baselinePriceById: Record<string, number>;
  onApplyStressScenario: (
    scenario: StressScenarioId,
    options?: { scope?: ShockScope; targetBondId?: string | null }
  ) => void;
  onChangeShockScope: (scope: ShockScope) => void;
  onResetStressScenario: () => void;
  onSelectBond: (bond: LiveBond) => void;
}

const BUTTON_SHORT_SUBTITLES: Record<StressScenarioId, string> = {
  base: 'Baseline curves',
  gpu_obsolescence: '-35% silicon value',
  capex_pause: 'Lease pullback',
  rates_100bps: 'UST & SOFR +100bp',
};

export function StressTestPanel({
  bonds,
  activeScenario,
  shockScope,
  selectedBond,
  baselineOasById,
  baselinePriceById,
  onApplyStressScenario,
  onChangeShockScope,
  onResetStressScenario,
  onSelectBond,
}: StressTestPanelProps) {
  const [mobileExpanded, setMobileExpanded] = useState(false);
  const isStressActive = activeScenario !== 'base';
  const scenarioSpec = STRESS_SCENARIO_MAP[activeScenario];

  // Baseline + After portfolio metrics across current filtered bonds
  const analysis = useMemo(() => {
    const totalParM = bonds.reduce((s, b) => s + b.effectiveParM, 0);

    const beforeOas =
      totalParM > 0
        ? Math.round(
            bonds.reduce(
              (s, b) => s + (baselineOasById[b.id] ?? b.oas) * b.effectiveParM,
              0
            ) / totalParM
          )
        : 0;
    const afterOas =
      totalParM > 0
        ? Math.round(bonds.reduce((s, b) => s + b.oas * b.effectiveParM, 0) / totalParM)
        : 0;

    const beforePrice =
      totalParM > 0
        ? bonds.reduce(
            (s, b) => s + (baselinePriceById[b.id] ?? b.price) * b.effectiveParM,
            0
          ) / totalParM
        : 0;
    const afterPrice =
      totalParM > 0
        ? bonds.reduce((s, b) => s + b.price * b.effectiveParM, 0) / totalParM
        : 0;

    const impacted = isStressActive
      ? bonds
          .map((b) => {
            const baseOas = baselineOasById[b.id] ?? b.oas;
            const basePrice = baselinePriceById[b.id] ?? b.price;
            const oasDelta = Math.round(b.oas - baseOas);
            const priceDeltaPts = Number((b.price - basePrice).toFixed(2));
            const dollarImpactM = Number(((priceDeltaPts / 100) * b.effectiveParM).toFixed(1));
            return {
              bond: b,
              baseOas,
              basePrice,
              oasDelta,
              priceDeltaPts,
              dollarImpactM,
            };
          })
          .filter((x) => x.oasDelta !== 0 || x.priceDeltaPts !== 0)
      : [];

    const totalDollarImpactM = impacted.reduce((s, x) => s + x.dollarImpactM, 0);

    const topFive = [...impacted]
      .sort((a, b) => {
        if (activeScenario === 'rates_100bps') {
          return a.priceDeltaPts - b.priceDeltaPts;
        }
        if (b.oasDelta !== a.oasDelta) return b.oasDelta - a.oasDelta;
        return a.priceDeltaPts - b.priceDeltaPts;
      })
      .slice(0, 5);

    return {
      totalCount: bonds.length,
      beforeOas,
      afterOas,
      oasDelta: afterOas - beforeOas,
      beforePrice,
      afterPrice,
      priceDelta: afterPrice - beforePrice,
      affectedCount: impacted.length,
      totalDollarImpactM: Number(totalDollarImpactM.toFixed(1)),
      totalDollarImpactB: Number((totalDollarImpactM / 1000).toFixed(2)),
      topFive,
    };
  }, [bonds, isStressActive, activeScenario, baselineOasById, baselinePriceById]);

  const handleScenarioClick = (scenarioId: StressScenarioId) => {
    if (scenarioId === 'base') {
      onResetStressScenario();
      return;
    }
    const nextScope: ShockScope = selectedBond ? shockScope : 'market';
    onApplyStressScenario(scenarioId, {
      scope: nextScope,
      targetBondId: nextScope === 'selected' && selectedBond ? selectedBond.id : null,
    });
  };

  const formattedMtm =
    Math.abs(analysis.totalDollarImpactM) >= 1000
      ? `${analysis.totalDollarImpactB >= 0 ? '+' : '-'}$${Math.abs(
          analysis.totalDollarImpactB
        ).toFixed(2)}B`
      : `${analysis.totalDollarImpactM >= 0 ? '+' : '-'}$${Math.abs(
          analysis.totalDollarImpactM
        ).toLocaleString(undefined, { maximumFractionDigits: 1 })}M`;

  return (
    <section
      aria-label="Credit Stress Test Panel"
      className="bg-white dark:bg-[#111216] border border-slate-200 dark:border-zinc-800 rounded-xl flex flex-col overflow-hidden h-full"
    >
      {/* Header (Accordion toggle on < lg phones/tablets; static header on lg+ desktop) */}
      <div className="px-3.5 sm:px-4 py-2 border-b border-slate-200 dark:border-zinc-800 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setMobileExpanded((prev) => !prev)}
          aria-expanded={mobileExpanded}
          aria-controls="stress-panel-body"
          className="lg:hidden flex items-center justify-between gap-2 flex-1 text-left py-0.5"
        >
          <span className="flex items-center gap-1.5 min-w-0">
            <Zap className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400 shrink-0" aria-hidden="true" />
            <span className="text-xs font-semibold text-slate-900 dark:text-zinc-100">
              Stress Test
            </span>
            <span className="text-[11px] font-mono text-slate-500 dark:text-zinc-400 truncate">
              · {isStressActive ? scenarioSpec.shortLabel : 'Pick a scenario'}
            </span>
          </span>
          {mobileExpanded ? (
            <ChevronUp className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
          ) : (
            <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
          )}
        </button>

        {/* Desktop static heading */}
        <div className="hidden lg:flex items-center gap-1.5 min-w-0">
          <Zap className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400 shrink-0" aria-hidden="true" />
          <h2 className="text-xs font-semibold text-slate-900 dark:text-zinc-100 whitespace-nowrap">
            Stress Test
          </h2>
          <span className="text-[11px] text-slate-500 dark:text-zinc-400 truncate">
            · Modeled
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {selectedBond && (
            <div
              role="group"
              aria-label="Stress test scope"
              className="inline-flex items-center p-0.5 bg-slate-100 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-lg"
            >
              <button
                type="button"
                onClick={() => onChangeShockScope('selected')}
                aria-pressed={shockScope === 'selected'}
                className={`inline-flex items-center gap-1 px-1.5 py-0.5 text-[10.5px] font-medium rounded-md transition-colors whitespace-nowrap ${
                  shockScope === 'selected'
                    ? 'bg-white dark:bg-zinc-800 text-sky-700 dark:text-sky-400 shadow-xs'
                    : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-100'
                }`}
              >
                <Target className="w-3 h-3" aria-hidden="true" />
                <span>{selectedBond.ticker}</span>
              </button>
              <button
                type="button"
                onClick={() => onChangeShockScope('market')}
                aria-pressed={shockScope === 'market'}
                className={`inline-flex items-center gap-1 px-1.5 py-0.5 text-[10.5px] font-medium rounded-md transition-colors whitespace-nowrap ${
                  shockScope === 'market'
                    ? 'bg-white dark:bg-zinc-800 text-sky-700 dark:text-sky-400 shadow-xs'
                    : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-100'
                }`}
              >
                <Globe className="w-3 h-3" aria-hidden="true" />
                <span>All</span>
              </button>
            </div>
          )}

          {isStressActive && (
            <button
              type="button"
              onClick={onResetStressScenario}
              className="inline-flex items-center gap-1 px-2 py-0.5 text-[10.5px] font-medium text-slate-700 dark:text-zinc-200 bg-slate-100 dark:bg-zinc-900 hover:bg-slate-200 dark:hover:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-md transition-colors whitespace-nowrap"
            >
              <RotateCcw className="w-3 h-3 text-sky-600 dark:text-sky-400" aria-hidden="true" />
              <span>Reset</span>
            </button>
          )}
        </div>
      </div>

      {/* Body (Always visible on lg+; collapsible accordion on < lg) */}
      <div
        id="stress-panel-body"
        className={`${
          mobileExpanded ? 'flex' : 'hidden'
        } lg:flex p-3.5 space-y-3 flex-1 flex-col justify-between overflow-y-auto`}
      >
        <div className="space-y-2.5">
          {/* Prompt + Short Non-Truncated Scenario Buttons */}
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-medium text-slate-600 dark:text-zinc-300">
              {isStressActive ? scenarioSpec.bannerTitle : 'Pick a scenario'}
            </span>
            {!isStressActive && (
              <span className="text-[10.5px] font-mono text-slate-400 dark:text-zinc-500">
                Synthetic shock
              </span>
            )}
          </div>

          <div
            role="group"
            aria-label="Choose modeled credit stress scenario"
            className="grid grid-cols-2 gap-1.5"
          >
            {STRESS_SCENARIOS.map((sc) => {
              const active = activeScenario === sc.id;
              return (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => handleScenarioClick(sc.id)}
                  aria-pressed={active}
                  className={`px-2.5 py-2 text-xs font-medium rounded-lg border text-left transition-colors ${
                    active
                      ? sc.id === 'base'
                        ? 'bg-slate-900 dark:bg-zinc-100 text-white dark:text-zinc-950 border-slate-900 dark:border-zinc-100'
                        : 'bg-sky-50 dark:bg-sky-400/15 text-sky-800 dark:text-sky-300 border-sky-400 dark:border-sky-400/60'
                      : 'bg-slate-50 dark:bg-zinc-900/70 text-slate-700 dark:text-zinc-300 border-slate-200 dark:border-zinc-800 hover:border-slate-300 dark:hover:border-zinc-700'
                  }`}
                >
                  <div className="font-semibold leading-tight whitespace-nowrap">
                    {sc.shortLabel}
                  </div>
                  <div
                    className={`text-[10px] mt-0.5 leading-tight ${
                      active && sc.id === 'base'
                        ? 'text-slate-300 dark:text-zinc-600'
                        : 'text-slate-500 dark:text-zinc-400'
                    }`}
                  >
                    {BUTTON_SHORT_SUBTITLES[sc.id]}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Before | After Modeled Impact Table */}
          <div
            role="status"
            aria-live="polite"
            className="border border-slate-200 dark:border-zinc-800 rounded-lg overflow-hidden text-[11px]"
          >
            <table className="w-full border-collapse font-mono tabular-nums">
              <thead className="bg-slate-50 dark:bg-[#0d0e12] border-b border-slate-200 dark:border-zinc-800 text-[10px] text-slate-500 dark:text-zinc-400 font-sans">
                <tr>
                  <th className="py-1.5 px-2.5 text-left font-medium">Metric</th>
                  <th className="py-1.5 px-2 text-right font-medium">Before</th>
                  <th className="py-1.5 px-2.5 text-right font-medium">
                    {isStressActive ? 'After (Modeled)' : 'After'}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/70">
                <tr>
                  <td className="py-1.5 px-2.5 font-sans text-slate-600 dark:text-zinc-400">
                    Par-Wtd OAS
                  </td>
                  <td className="py-1.5 px-2 text-right text-slate-700 dark:text-zinc-300">
                    {analysis.beforeOas} bp
                  </td>
                  <td className="py-1.5 px-2.5 text-right font-semibold text-slate-900 dark:text-zinc-100">
                    {isStressActive ? (
                      <span className="text-amber-700 dark:text-amber-300">
                        {analysis.afterOas} bp ({analysis.oasDelta >= 0 ? '+' : ''}
                        {analysis.oasDelta})
                      </span>
                    ) : (
                      <span className="text-slate-400 dark:text-zinc-500">—</span>
                    )}
                  </td>
                </tr>
                <tr>
                  <td className="py-1.5 px-2.5 font-sans text-slate-600 dark:text-zinc-400">
                    Avg Price
                  </td>
                  <td className="py-1.5 px-2 text-right text-slate-700 dark:text-zinc-300">
                    {analysis.beforePrice.toFixed(2)}
                  </td>
                  <td className="py-1.5 px-2.5 text-right font-semibold">
                    {isStressActive ? (
                      <span
                        className={
                          analysis.priceDelta < 0
                            ? 'text-rose-600 dark:text-rose-400'
                            : 'text-emerald-600 dark:text-emerald-400'
                        }
                      >
                        {analysis.afterPrice.toFixed(2)} ({analysis.priceDelta >= 0 ? '+' : ''}
                        {analysis.priceDelta.toFixed(2)})
                      </span>
                    ) : (
                      <span className="text-slate-400 dark:text-zinc-500">—</span>
                    )}
                  </td>
                </tr>
                <tr>
                  <td className="py-1.5 px-2.5 font-sans text-slate-600 dark:text-zinc-400">
                    Est. MTM
                  </td>
                  <td className="py-1.5 px-2 text-right text-slate-700 dark:text-zinc-300">$0</td>
                  <td className="py-1.5 px-2.5 text-right font-semibold">
                    {isStressActive ? (
                      <span
                        className={
                          analysis.totalDollarImpactM < 0
                            ? 'text-rose-600 dark:text-rose-400'
                            : 'text-emerald-600 dark:text-emerald-400'
                        }
                      >
                        {formattedMtm}
                      </span>
                    ) : (
                      <span className="text-slate-400 dark:text-zinc-500">—</span>
                    )}
                  </td>
                </tr>
                <tr>
                  <td className="py-1.5 px-2.5 font-sans text-slate-600 dark:text-zinc-400">
                    Issues Impacted
                  </td>
                  <td className="py-1.5 px-2 text-right text-slate-700 dark:text-zinc-300">0</td>
                  <td className="py-1.5 px-2.5 text-right font-semibold text-slate-900 dark:text-zinc-100">
                    {isStressActive ? (
                      `${analysis.affectedCount} / ${analysis.totalCount}`
                    ) : (
                      <span className="text-slate-400 dark:text-zinc-500">—</span>
                    )}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* Five Most Affected Bonds OR Compact Modeled Prompt */}
        {isStressActive && analysis.topFive.length > 0 ? (
          <div className="flex-1 flex flex-col justify-end">
            <div className="flex items-center justify-between text-[10.5px] text-slate-500 dark:text-zinc-400 mb-1">
              <span className="font-medium">
                {analysis.affectedCount === 1
                  ? 'Modeled Bond Result'
                  : 'Five Most Affected Bonds'}
              </span>
              <span className="font-mono">
                {activeScenario === 'rates_100bps' ? 'Modeled Price' : 'Modeled OAS'}
              </span>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-zinc-800/80 border border-slate-200 dark:border-zinc-800 rounded-lg overflow-hidden">
              {analysis.topFive.map((item) => {
                const layerSpec = LAYER_PALETTE[item.bond.cakeLayer];
                return (
                  <button
                    key={item.bond.id}
                    type="button"
                    onClick={() => onSelectBond(item.bond)}
                    className="w-full px-2.5 py-1.5 text-left flex items-center justify-between gap-2 hover:bg-slate-50 dark:hover:bg-zinc-900/80 transition-colors"
                  >
                    <div className="min-w-0 flex items-center gap-1.5 text-[11px]">
                      <span className="font-mono font-semibold text-slate-900 dark:text-zinc-100 shrink-0">
                        {item.bond.ticker}
                      </span>
                      <span className="font-mono text-[10px] text-slate-500 dark:text-zinc-400 shrink-0">
                        {layerSpec.code}
                      </span>
                      <span className="text-slate-600 dark:text-zinc-300 truncate">
                        {item.bond.issuer}
                      </span>
                    </div>
                    <div className="text-right font-mono tabular-nums text-[10.5px] shrink-0 whitespace-nowrap">
                      {activeScenario === 'rates_100bps' ? (
                        <span className="font-semibold text-rose-600 dark:text-rose-400">
                          {item.priceDeltaPts.toFixed(1)} pts
                        </span>
                      ) : (
                        <span className="font-semibold text-amber-700 dark:text-amber-300">
                          +{item.oasDelta} bp
                        </span>
                      )}
                      <span className="ml-1 text-slate-500 dark:text-zinc-400">
                        ({item.priceDeltaPts.toFixed(1)}p)
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="rounded-lg bg-slate-50 dark:bg-zinc-900/50 border border-slate-200/80 dark:border-zinc-800 px-3 py-2.5 text-[11px] text-slate-500 dark:text-zinc-400 leading-relaxed">
            Pick a scenario above to apply modeled spread widening and rate shifts with ghosted
            pre-shock dots on the chart.
            {selectedBond
              ? ` Scope: ${shockScope === 'selected' ? `${selectedBond.ticker} only` : 'all filtered issues'}.`
              : ''}
          </div>
        )}
      </div>
    </section>
  );
}
