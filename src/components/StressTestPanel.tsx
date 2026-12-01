import React, { useMemo } from 'react';
import { Globe, RotateCcw, Target, Zap } from 'lucide-react';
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
  const isStressActive = activeScenario !== 'base';
  const scenarioSpec = STRESS_SCENARIO_MAP[activeScenario];

  const impactAnalysis = useMemo(() => {
    if (!isStressActive) return null;

    const impacted = bonds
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
      .filter((x) => x.oasDelta !== 0 || x.priceDeltaPts !== 0);

    const affectedParM = impacted.reduce((s, x) => s + x.bond.effectiveParM, 0);
    const totalDollarImpactM = impacted.reduce((s, x) => s + x.dollarImpactM, 0);
    const avgOasDelta =
      affectedParM > 0
        ? Math.round(
            impacted.reduce((s, x) => s + x.oasDelta * x.bond.effectiveParM, 0) / affectedParM
          )
        : 0;
    const avgPriceDelta =
      affectedParM > 0
        ? Number(
            (
              impacted.reduce((s, x) => s + x.priceDeltaPts * x.bond.effectiveParM, 0) /
              affectedParM
            ).toFixed(2)
          )
        : 0;

    // Sort top 5 most affected bonds
    const topFive = [...impacted]
      .sort((a, b) => {
        if (activeScenario === 'rates_100bps') {
          return a.priceDeltaPts - b.priceDeltaPts; // largest negative price drop first
        }
        if (b.oasDelta !== a.oasDelta) return b.oasDelta - a.oasDelta;
        return a.priceDeltaPts - b.priceDeltaPts;
      })
      .slice(0, 5);

    return {
      affectedCount: impacted.length,
      avgOasDelta,
      avgPriceDelta,
      totalDollarImpactB: Number((totalDollarImpactM / 1000).toFixed(2)),
      totalDollarImpactM: Number(totalDollarImpactM.toFixed(1)),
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

  return (
    <section
      aria-label="Credit Stress Test Panel"
      className="bg-white dark:bg-[#111216] border border-slate-200 dark:border-zinc-800 rounded-xl flex flex-col overflow-hidden"
    >
      {/* Header */}
      <div className="px-4 sm:px-5 py-3 border-b border-slate-200 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Zap className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" aria-hidden="true" />
          <h2 className="text-sm font-semibold text-slate-900 dark:text-zinc-100">
            Stress Test Scenarios
          </h2>
        </div>

        <div className="flex items-center gap-1.5">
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
                className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap ${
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
                className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap ${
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
              className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-slate-700 dark:text-zinc-200 bg-slate-100 dark:bg-zinc-900 hover:bg-slate-200 dark:hover:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg transition-colors whitespace-nowrap"
            >
              <RotateCcw className="w-3 h-3 text-sky-600 dark:text-sky-400" aria-hidden="true" />
              <span>Reset</span>
            </button>
          )}
        </div>
      </div>

      {/* Scenario Selector Buttons */}
      <div className="p-4 sm:p-5 space-y-4 flex-1 flex flex-col">
        <div
          role="group"
          aria-label="Choose credit stress scenario"
          className="grid grid-cols-2 gap-2"
        >
          {STRESS_SCENARIOS.map((sc) => {
            const active = activeScenario === sc.id;
            return (
              <button
                key={sc.id}
                type="button"
                onClick={() => handleScenarioClick(sc.id)}
                aria-pressed={active}
                className={`px-3 py-2 text-xs font-medium rounded-lg border text-left transition-colors ${
                  active
                    ? sc.id === 'base'
                      ? 'bg-slate-900 dark:bg-zinc-100 text-white dark:text-zinc-950 border-slate-900 dark:border-zinc-100'
                      : 'bg-sky-50 dark:bg-sky-400/15 text-sky-800 dark:text-sky-300 border-sky-400 dark:border-sky-400/60'
                    : 'bg-slate-50 dark:bg-zinc-900/70 text-slate-700 dark:text-zinc-300 border-slate-200 dark:border-zinc-800 hover:border-slate-300 dark:hover:border-zinc-700'
                }`}
              >
                <div className="font-semibold leading-snug">{sc.label}</div>
                <div
                  className={`text-[10.5px] mt-0.5 truncate ${
                    active && sc.id === 'base'
                      ? 'text-slate-300 dark:text-zinc-600'
                      : 'text-slate-500 dark:text-zinc-400'
                  }`}
                >
                  {sc.id === 'base'
                    ? 'Unshocked baseline curves'
                    : sc.id === 'gpu_obsolescence'
                    ? '-35% silicon residual value'
                    : sc.id === 'capex_pause'
                    ? 'Hyperscaler lease pullback'
                    : 'UST 10Y & SOFR +100 bps'}
                </div>
              </button>
            );
          })}
        </div>

        {/* One-line summary & Top 5 Most Affected Bonds */}
        {isStressActive && impactAnalysis ? (
          <div className="space-y-3 flex-1 flex flex-col">
            <div
              role="status"
              aria-live="polite"
              className="rounded-lg px-3.5 py-2.5 bg-amber-50/80 dark:bg-amber-950/25 border border-amber-200 dark:border-amber-800/50 text-xs"
            >
              <div className="font-medium text-slate-900 dark:text-zinc-100">
                {scenarioSpec.bannerTitle}
              </div>
              <p className="mt-0.5 font-mono tabular-nums text-[11px] text-amber-900 dark:text-amber-200">
                {impactAnalysis.affectedCount === 1
                  ? `${impactAnalysis.topFive[0]?.bond.ticker ?? 'Selected'}: ${
                      impactAnalysis.avgOasDelta >= 0 ? '+' : ''
                    }${impactAnalysis.avgOasDelta} bps OAS · ${impactAnalysis.avgPriceDelta.toFixed(
                      2
                    )} pts (${impactAnalysis.totalDollarImpactM >= 0 ? '+' : '-'}$${Math.abs(
                      impactAnalysis.totalDollarImpactM
                    ).toLocaleString()}M MTM)`
                  : `${impactAnalysis.affectedCount} issues impacted · Avg ${
                      impactAnalysis.avgOasDelta >= 0 ? '+' : ''
                    }${impactAnalysis.avgOasDelta} bps OAS · ${impactAnalysis.avgPriceDelta.toFixed(
                      2
                    )} pts · Est. MTM ${
                      impactAnalysis.totalDollarImpactB >= 0 ? '+' : '-'
                    }$${Math.abs(impactAnalysis.totalDollarImpactB).toFixed(1)}B`}
              </p>
            </div>

            <div className="flex-1">
              <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-zinc-400 mb-1.5">
                <span className="font-medium">
                  {impactAnalysis.affectedCount === 1
                    ? 'Shocked Bond Result'
                    : 'Five Most Affected Bonds'}
                </span>
                <span className="font-mono">
                  {activeScenario === 'rates_100bps' ? 'Price Move' : 'OAS Shift'}
                </span>
              </div>

              <div className="divide-y divide-slate-100 dark:divide-zinc-800/80 border border-slate-200 dark:border-zinc-800 rounded-lg overflow-hidden">
                {impactAnalysis.topFive.map((item) => {
                  const layerSpec = LAYER_PALETTE[item.bond.cakeLayer];
                  return (
                    <button
                      key={item.bond.id}
                      type="button"
                      onClick={() => onSelectBond(item.bond)}
                      className="w-full px-3 py-2 text-left flex items-center justify-between gap-2 hover:bg-slate-50 dark:hover:bg-zinc-900/80 transition-colors"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 text-xs">
                          <span className="font-mono font-semibold text-slate-900 dark:text-zinc-100">
                            {item.bond.ticker}
                          </span>
                          <span className="font-mono text-[10.5px] text-slate-500 dark:text-zinc-400">
                            {layerSpec.code}
                          </span>
                          <span className="text-slate-600 dark:text-zinc-300 truncate">
                            {item.bond.issuer}
                          </span>
                        </div>
                      </div>
                      <div className="text-right font-mono tabular-nums text-[11px] shrink-0">
                        {activeScenario === 'rates_100bps' ? (
                          <span className="font-semibold text-rose-600 dark:text-rose-400">
                            {item.priceDeltaPts.toFixed(2)} pts
                          </span>
                        ) : (
                          <span className="font-semibold text-amber-700 dark:text-amber-300">
                            +{item.oasDelta} bp
                          </span>
                        )}
                        <span className="ml-1.5 text-slate-500 dark:text-zinc-400">
                          ({item.priceDeltaPts.toFixed(1)}p)
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        ) : (
          <div className="flex-1 rounded-lg bg-slate-50 dark:bg-zinc-900/50 border border-slate-200/80 dark:border-zinc-800 p-4 flex flex-col justify-center">
            <p className="text-xs font-medium text-slate-800 dark:text-zinc-200">
              Baseline pricing active
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-zinc-400 leading-relaxed">
              Select a scenario above to shock the scatter chart with ghosted pre-shock baseline
              dots, live spread widening, and the five most affected bonds.
              {selectedBond
                ? ` Currently targeting ${selectedBond.ticker} (${shockScope === 'selected' ? 'selected bond only' : 'full market'}).`
                : ' Click any bond on the chart or table to stress-test an individual issue.'}
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
