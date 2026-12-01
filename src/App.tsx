import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  BookOpen,
  ExternalLink,
  FileLock2,
  Globe,
  Pause,
  Play,
  Radar,
  RotateCcw,
  Target,
  X,
} from 'lucide-react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import {
  STRESS_SCENARIO_MAP,
  STRESS_SCENARIOS,
  useLiveMarketFeed,
  type StressScenarioId,
} from './hooks/useLiveMarketFeed';
import { CapitalStackCake } from './components/CapitalStackCake';
import { RiskMatrixPanel } from './components/RiskMatrixPanel';
import { CapitalStackBlotter } from './components/CapitalStackBlotter';
import { BondDetailDrawer } from './components/BondDetailDrawer';
import { AlertsView } from './components/AlertsView';
import { ProprietaryInsightsView } from './components/ProprietaryInsightsView';
import {
  formatShortAsOfDate,
  getBondSourceType,
  type BenchmarkId,
  type CakeLayer,
  type LiveBond,
  type ParViewMode,
  type TerminalStructureBucket,
} from './data/bondUniverse';

function DashboardTerminal() {
  const {
    user,
    profile,
    authBusy,
    signIn,
    updateDeskFocus,
    alertRules,
    alertEvents,
    insightNotes,
    watchlistIds,
    createAlertRule,
    toggleAlertRule,
    deleteAlertRule,
    recordAlertEvent,
    updateAlertEventStatus,
    deleteAlertEvent,
    createInsightNote,
    updateInsightNote,
    deleteInsightNote,
    toggleWatchlist,
  } = useAuth();

  const [selectedBenchmark, setSelectedBenchmark] = useState<BenchmarkId>('ICE_HY');
  const [parViewMode, setParViewMode] = useState<ParViewMode>('full');
  const [selectedLayer, setSelectedLayer] = useState<CakeLayer | null>(null);
  const [selectedStructure, setSelectedStructure] = useState<'All' | TerminalStructureBucket>(
    'All'
  );
  const [selectedBondId, setSelectedBondId] = useState<string | null>(null);
  const [activeDrawer, setActiveDrawer] = useState<'alerts' | 'insights' | 'methodology' | null>(
    null
  );
  const [alertPreselectBondId, setAlertPreselectBondId] = useState<string | null>(null);
  const [insightPreselectBondId, setInsightPreselectBondId] = useState<string | null>(null);

  const {
    bonds,
    macroBenchmarks,
    pendingDeals,
    markFilingReviewed,
    baselineOasById,
    baselineUst10y,
    activeScenario,
    shockScope,
    shockedTargetBondId,
    changeShockScope,
    selectedBondStressImpact,
    applyStressScenario,
    resetToBaseline,
    benchmarks,
    activeBenchmark,
    ust10y,
    sofr,
    compositeMetrics,
    isLive,
    setIsLive,
    lastUpdated,
    sessionAlerts,
    latestToastAlert,
    dismissToast,
    simulateMarketShock,
    updateSessionAlertStatus,
  } = useLiveMarketFeed({
    selectedBenchmark,
    parViewMode,
    selectedBondId,
    userRules: alertRules,
    isAuthenticated: Boolean(user),
    onPersistAlert: recordAlertEvent,
  });

  const activeScenarioMeta = STRESS_SCENARIO_MAP[activeScenario];
  const isShockActive = activeScenario !== 'base';
  const ustDeltaBps = Math.round((ust10y - baselineUst10y) * 100);
  const sofrAsOfLabel = formatShortAsOfDate(macroBenchmarks.sofr_as_of);
  const ust10yAsOfLabel = formatShortAsOfDate(macroBenchmarks.ust10y_as_of);
  const benchmarkCardList = useMemo(
    () => [benchmarks.ICE_HY, benchmarks.ICE_IG, benchmarks.BBG_HY_TECH, benchmarks.ICE_BB_B],
    [benchmarks]
  );
  const sourceTypeCounts = useMemo(() => {
    let secCount = 0;
    let irCount = 0;
    let pressCount = 0;
    for (const b of bonds) {
      const st = getBondSourceType(b);
      if (st === 'SEC Filing') {
        secCount += 1;
      } else if (st === 'Issuer / IR Disclosure') {
        irCount += 1;
      } else {
        pressCount += 1;
      }
    }
    return { secCount, irCount, pressCount };
  }, [bonds]);

  const getScenarioButtonClasses = (id: StressScenarioId) => {
    const isActive = activeScenario === id;
    if (!isActive) {
      return 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/70';
    }
    if (id === 'gpu_obsolescence') {
      return 'bg-[#EF4444] text-white font-semibold shadow-[0_0_12px_-2px_rgba(239,68,68,0.75)]';
    }
    if (id === 'capex_pause') {
      return 'bg-[#F59E0B] text-slate-950 font-semibold shadow-[0_0_12px_-2px_rgba(245,158,11,0.75)]';
    }
    if (id === 'rates_100bps') {
      return 'bg-[#06B6D4] text-slate-950 font-semibold shadow-[0_0_12px_-2px_rgba(6,182,212,0.75)]';
    }
    return 'bg-slate-800 text-slate-100 font-medium';
  };

  useEffect(() => {
    if (!activeDrawer) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveDrawer(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeDrawer]);

  const selectedBond: LiveBond | null = useMemo(() => {
    if (!selectedBondId) return null;
    return bonds.find((b) => b.id === selectedBondId) || null;
  }, [selectedBondId, bonds]);

  const openAlertCount = useMemo(() => {
    if (user) {
      const persistedOpen = alertEvents.filter((e) => e.status === 'open').length;
      const localOpen = sessionAlerts.filter((e) => !e.persisted && e.status === 'open').length;
      return persistedOpen + localOpen;
    }
    return sessionAlerts.filter((e) => e.status === 'open').length;
  }, [user, alertEvents, sessionAlerts]);

  const handleCreateAlertFromDrawer = (bond: LiveBond) => {
    setSelectedBondId(null);
    setAlertPreselectBondId(bond.id);
    setActiveDrawer('alerts');
  };

  const handleOpenInsightsFromDrawer = (bond: LiveBond) => {
    setSelectedBondId(null);
    setInsightPreselectBondId(bond.id);
    setActiveDrawer('insights');
  };

  const handleSelectBondFromSideDrawer = (bondId: string) => {
    setActiveDrawer(null);
    setSelectedBondId(bondId);
  };

  const formattedClock = lastUpdated.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

  return (
    <div className="min-h-screen bg-[#090D16] text-slate-100 flex flex-col">
      {/* Skip to workspace link */}
      <a
        href="#main-terminal"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:px-3 focus:py-2 focus:bg-cyan-400 focus:text-slate-950 focus:rounded-md text-xs font-semibold"
      >
        Skip to terminal workspace
      </a>

      {/* Top Command Header (48px) */}
      <header className="sticky top-0 z-30 h-12 bg-[#0B111E] border-b border-[#1F2937] px-3 sm:px-5 flex items-center justify-between gap-3">
        {/* Left: Brand Lockup + Live UST 10Y + Benchmark OAS Toggle */}
        <div className="flex items-center gap-3 sm:gap-4 min-w-0">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-xs sm:text-sm font-bold tracking-wider text-slate-100 whitespace-nowrap shrink-0">
              TECHNOMICS
            </span>
            <span
              className="hidden md:inline text-xs font-mono text-slate-600 shrink-0"
              aria-hidden="true"
            >
              //
            </span>
            <span className="hidden md:inline text-xs font-mono tracking-wide text-cyan-400 truncate">
              AI CAPITAL STACK
            </span>
          </div>

          <span className="hidden lg:inline-block h-4 w-px bg-[#1F2937] shrink-0" aria-hidden="true" />

          {/* Live UST 10Y */}
          <div className="hidden sm:flex items-center gap-1.5 text-xs font-mono tabular-nums whitespace-nowrap shrink-0">
            <span className="text-slate-500">UST 10Y</span>
            <span
              className={`font-semibold ${
                ustDeltaBps >= 50 ? 'text-[#EF4444]' : 'text-slate-200'
              }`}
            >
              {ust10y.toFixed(2)}%
            </span>
            {ustDeltaBps !== 0 && (
              <span className="text-[10px] font-semibold text-[#F59E0B]">
                ({ustDeltaBps > 0 ? '+' : ''}
                {ustDeltaBps}bp)
              </span>
            )}
          </div>

          {/* Active Benchmark OAS + ICE_HY / IG Toggle */}
          <div className="hidden 2xl:flex items-center gap-2 shrink-0">
            <div
              role="group"
              aria-label="Toggle active credit benchmark"
              className="inline-flex items-center p-0.5 bg-[#090D16] border border-[#1F2937] rounded"
            >
              <button
                type="button"
                onClick={() => setSelectedBenchmark('ICE_HY')}
                aria-pressed={selectedBenchmark === 'ICE_HY'}
                className={`px-2 py-0.5 text-[11px] font-mono font-medium rounded-xs transition-colors whitespace-nowrap ${
                  selectedBenchmark === 'ICE_HY'
                    ? 'bg-slate-800 text-amber-300'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                ICE_HY
              </button>
              <button
                type="button"
                onClick={() => setSelectedBenchmark('ICE_IG')}
                aria-pressed={selectedBenchmark === 'ICE_IG'}
                className={`px-2 py-0.5 text-[11px] font-mono font-medium rounded-xs transition-colors whitespace-nowrap ${
                  selectedBenchmark === 'ICE_IG'
                    ? 'bg-slate-800 text-cyan-300'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                IG
              </button>
            </div>
            <span className="text-xs font-mono tabular-nums text-slate-300 whitespace-nowrap">
              {activeBenchmark.code}:{' '}
              <strong className="text-slate-100">{activeBenchmark.oas} bps</strong>
            </span>
          </div>
        </div>

        {/* Right: 3-Scenario Stress-Test Switcher + Reset + Stream Control + Alerts + Notes + Auth */}
        <div className="flex items-center gap-2 shrink-0">
          {/* Segmented 3-Scenario Stress-Test Bar (Desktop lg+) */}
          <div
            role="group"
            aria-label="Wall Street credit stress-test scenarios"
            className="hidden lg:inline-flex items-center p-0.5 bg-[#090D16] border border-[#1F2937] rounded shrink-0"
          >
            {STRESS_SCENARIOS.map((sc) => (
              <button
                key={sc.id}
                type="button"
                onClick={() => applyStressScenario(sc.id)}
                aria-pressed={activeScenario === sc.id}
                title={sc.bannerDetail}
                className={`px-2 py-1 text-[11px] font-mono rounded-xs transition-all whitespace-nowrap ${getScenarioButtonClasses(
                  sc.id
                )}`}
              >
                {sc.label}
              </button>
            ))}
          </div>

          {/* Dedicated One-Click Reset Button whenever a non-base scenario is active */}
          {isShockActive && (
            <button
              type="button"
              onClick={resetToBaseline}
              aria-label="Reset stress-test scenario to base snapshot"
              className="hidden lg:inline-flex items-center gap-1 h-8 px-2.5 text-[11px] font-mono font-semibold text-slate-100 bg-slate-800 hover:bg-slate-700 border border-slate-600 rounded transition-colors whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3 h-3 text-cyan-400" aria-hidden="true" />
              <span>Reset</span>
            </button>
          )}

          {/* Live / Paused Stream Toggle */}
          <button
            type="button"
            onClick={() => setIsLive((prev) => !prev)}
            aria-pressed={isLive}
            className="inline-flex items-center gap-1.5 h-8 px-2.5 text-xs font-medium text-slate-200 bg-[#111827] border border-[#1F2937] hover:border-slate-600 rounded transition-colors whitespace-nowrap shrink-0"
          >
            {isLive ? (
              <Pause className="w-3 h-3 text-emerald-400" aria-hidden="true" />
            ) : (
              <Play className="w-3 h-3 text-slate-400" aria-hidden="true" />
            )}
            <span className="hidden sm:inline text-[11px]">
              {isLive ? 'Live' : 'Paused'}
            </span>
            <span className="hidden xl:inline font-mono tabular-nums text-[11px] text-slate-400">
              {formattedClock}
            </span>
          </button>

          {/* Alerts Drawer Trigger */}
          <button
            type="button"
            onClick={() => setActiveDrawer(activeDrawer === 'alerts' ? null : 'alerts')}
            aria-label={`Open market alerts (${openAlertCount} open)`}
            className={`inline-flex items-center gap-1.5 h-8 px-2.5 text-xs font-medium rounded border transition-colors whitespace-nowrap shrink-0 ${
              activeDrawer === 'alerts'
                ? 'bg-slate-800 border-amber-500/70 text-amber-200'
                : 'bg-[#111827] border-[#1F2937] text-slate-200 hover:border-slate-600'
            }`}
          >
            <Bell className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
            <span className="hidden md:inline">Alerts</span>
            {openAlertCount > 0 && (
              <span className="font-mono tabular-nums text-[11px] font-semibold px-1.5 py-0.2 rounded bg-red-950/90 text-red-300 border border-red-800/80">
                {openAlertCount}
              </span>
            )}
          </button>

          {/* Proprietary Notes Drawer Trigger */}
          <button
            type="button"
            onClick={() => setActiveDrawer(activeDrawer === 'insights' ? null : 'insights')}
            aria-label="Open proprietary desk notes"
            className={`inline-flex items-center gap-1.5 h-8 px-2.5 text-xs font-medium rounded border transition-colors whitespace-nowrap shrink-0 ${
              activeDrawer === 'insights'
                ? 'bg-slate-800 border-cyan-500/70 text-cyan-200'
                : 'bg-[#111827] border-[#1F2937] text-slate-200 hover:border-slate-600'
            }`}
          >
            <FileLock2 className="w-3.5 h-3.5 text-cyan-400" aria-hidden="true" />
            <span className="hidden lg:inline">Notes</span>
          </button>

          {/* Subtle Methodology & Limits Panel Trigger */}
          <button
            type="button"
            onClick={() =>
              setActiveDrawer(activeDrawer === 'methodology' ? null : 'methodology')
            }
            aria-label="Open methodology and data limits"
            className={`inline-flex items-center gap-1.5 h-8 px-2.5 text-xs font-medium rounded border transition-colors whitespace-nowrap shrink-0 ${
              activeDrawer === 'methodology'
                ? 'bg-slate-800 border-slate-500 text-slate-100'
                : 'bg-[#0D1321] border-[#1F2937] text-slate-400 hover:text-slate-100 hover:border-slate-600'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
            <span className="hidden xl:inline">Methodology &amp; Limits</span>
          </button>
        </div>
      </header>

      {/* 32px Editorial Desk Thesis Strip */}
      <div
        role="note"
        aria-label="Desk Thesis"
        className="bg-[#0D1321] border-b border-[#1F2937] px-3 sm:px-5 min-h-8 py-1.5 flex items-center"
      >
        <div className="max-w-[1600px] w-full mx-auto flex items-baseline gap-2 text-xs leading-snug">
          <span className="font-mono font-semibold tracking-wider text-[#F59E0B] whitespace-nowrap shrink-0">
            DESK THESIS (FED FSR NOV 2026):
          </span>
          <p className="text-slate-300">{macroBenchmarks.fedMacro.deskThesisText}</p>
        </div>
      </div>

      {/* Compact Stress-Test Switcher Sub-bar for Tablet & Mobile (< lg) */}
      <div className="lg:hidden bg-[#0B111E] border-b border-[#1F2937] px-3 sm:px-5 py-1.5 flex flex-wrap items-center justify-between gap-2">
        <div
          role="group"
          aria-label="Wall Street credit stress-test scenarios"
          className="inline-flex flex-wrap items-center gap-1 p-0.5 bg-[#090D16] border border-[#1F2937] rounded"
        >
          {STRESS_SCENARIOS.map((sc) => (
            <button
              key={sc.id}
              type="button"
              onClick={() => applyStressScenario(sc.id)}
              aria-pressed={activeScenario === sc.id}
              className={`px-2 py-1 text-[11px] font-mono rounded-xs transition-all whitespace-nowrap ${getScenarioButtonClasses(
                sc.id
              )}`}
            >
              {sc.label}
            </button>
          ))}
        </div>
        {isShockActive && (
          <button
            type="button"
            onClick={resetToBaseline}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-mono font-semibold text-slate-100 bg-slate-800 hover:bg-slate-700 border border-slate-600 rounded transition-colors whitespace-nowrap"
          >
            <RotateCcw className="w-3 h-3 text-cyan-400" aria-hidden="true" />
            <span>Reset</span>
          </button>
        )}
      </div>

      {/* Active Stress-Test Scenario Strip */}
      {isShockActive && (
        <div
          role="status"
          aria-live="polite"
          className={`border-b px-3 sm:px-5 py-1.5 flex items-center ${
            activeScenario === 'gpu_obsolescence'
              ? 'bg-red-950/45 border-red-800/70'
              : activeScenario === 'capex_pause'
              ? 'bg-amber-950/45 border-amber-700/70'
              : 'bg-cyan-950/45 border-cyan-700/70'
          }`}
        >
          <div className="max-w-[1600px] w-full mx-auto flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap items-baseline gap-2 min-w-0">
              <span
                className={`font-mono text-[11px] font-semibold tracking-wider uppercase whitespace-nowrap ${
                  activeScenario === 'gpu_obsolescence'
                    ? 'text-[#EF4444]'
                    : activeScenario === 'capex_pause'
                    ? 'text-[#F59E0B]'
                    : 'text-[#06B6D4]'
                }`}
              >
                {shockScope === 'selected' ? 'SELECTED BOND SHOCK' : 'FULL MARKET SHOCK'} ·{' '}
                {activeScenarioMeta.bannerTitle}:
              </span>
              <span className="text-slate-200">
                {shockScope === 'selected' && shockedTargetBondId
                  ? `Targeted on ${
                      bonds.find((b) => b.id === shockedTargetBondId)?.issuer ?? shockedTargetBondId
                    } (all other issues at base).`
                  : activeScenarioMeta.bannerDetail}
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {(shockScope === 'selected' || selectedBondId) && (
                <button
                  type="button"
                  onClick={() =>
                    changeShockScope(shockScope === 'selected' ? 'market' : 'selected')
                  }
                  className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-mono font-semibold text-amber-200 bg-amber-950/80 hover:bg-amber-900/80 border border-amber-600/70 rounded transition-colors whitespace-nowrap"
                >
                  {shockScope === 'selected' ? (
                    <>
                      <Globe className="w-3 h-3" aria-hidden="true" />
                      <span>Expand to Full Market Shock</span>
                    </>
                  ) : (
                    <>
                      <Target className="w-3 h-3" aria-hidden="true" />
                      <span>Target Selected Bond Only</span>
                    </>
                  )}
                </button>
              )}
              <button
                type="button"
                onClick={resetToBaseline}
                className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-mono font-semibold text-slate-100 bg-[#0B111E] hover:bg-slate-800 border border-slate-600 rounded transition-colors whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-3 h-3 text-cyan-400" aria-hidden="true" />
                <span>Reset to Base</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Benchmark Toggle Sub-strip (visible below 2xl so benchmark switcher stays reachable) */}
      <div className="2xl:hidden bg-[#0D1321] border-b border-[#1F2937] px-3 sm:px-5 py-1.5 flex items-center justify-between gap-2 text-xs font-mono tabular-nums">
        <div className="flex items-center gap-2">
          <span className="text-slate-400">Benchmark:</span>
          <button
            type="button"
            onClick={() => setSelectedBenchmark('ICE_HY')}
            className={`px-2 py-0.5 rounded text-[11px] ${
              selectedBenchmark === 'ICE_HY'
                ? 'bg-slate-800 text-amber-300'
                : 'text-slate-400'
            }`}
          >
            ICE_HY
          </button>
          <button
            type="button"
            onClick={() => setSelectedBenchmark('ICE_IG')}
            className={`px-2 py-0.5 rounded text-[11px] ${
              selectedBenchmark === 'ICE_IG'
                ? 'bg-slate-800 text-cyan-300'
                : 'text-slate-400'
            }`}
          >
            IG
          </button>
        </div>
        <span className="text-slate-200">
          {activeBenchmark.code} {activeBenchmark.oas} bps · UST {ust10y.toFixed(2)}%
        </span>
      </div>

      {/* Live Automated Market Shift / New Filing Radar Alert Toast */}
      {latestToastAlert && (
        <div
          role="status"
          aria-live="polite"
          className={`border-b px-4 sm:px-6 py-2 flex items-center justify-between gap-4 text-xs ${
            latestToastAlert.isNewFilingRadar
              ? 'bg-cyan-950/65 border-cyan-700/80'
              : 'bg-amber-950/70 border-amber-700/80'
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            {latestToastAlert.isNewFilingRadar ? (
              <>
                <Radar className="w-4 h-4 text-cyan-400 shrink-0" aria-hidden="true" />
                <span className="font-mono text-[10px] font-semibold px-1.5 py-0.5 rounded bg-cyan-900/80 text-cyan-200 border border-cyan-500/60 whitespace-nowrap shrink-0">
                  NEW FILING RADAR
                </span>
                <span className="font-semibold text-slate-100 whitespace-nowrap shrink-0">
                  {latestToastAlert.bondIssuer}:
                </span>
                <span className="text-cyan-100 truncate">{latestToastAlert.headline}</span>
              </>
            ) : (
              <>
                <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
                <span className="font-semibold text-amber-300 whitespace-nowrap">
                  Market Shift Alert:
                </span>
                <span className="text-amber-100 truncate">{latestToastAlert.headline}</span>
              </>
            )}
          </div>
          <div className="flex items-center gap-3 shrink-0">
            {latestToastAlert.isNewFilingRadar && latestToastAlert.sourceUrl && (
              <a
                href={latestToastAlert.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-medium text-cyan-300 hover:underline whitespace-nowrap"
              >
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                <span>View Filing</span>
              </a>
            )}
            <button
              type="button"
              onClick={() => {
                dismissToast();
                setActiveDrawer('alerts');
              }}
              className="font-medium text-amber-300 hover:underline whitespace-nowrap"
            >
              Open Alerts
            </button>
            <button
              type="button"
              onClick={dismissToast}
              aria-label="Dismiss market shift alert"
              className="text-slate-300 hover:text-white p-1"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Single-Screen Command Workspace */}
      <main
        id="main-terminal"
        className="flex-1 max-w-[1600px] w-full mx-auto px-3 sm:px-5 py-4 space-y-4"
      >
        {/* Top Filter Strip: Full Issuance Par vs Direct AI-Capex Share Toggle */}
        <section
          aria-label="Par attribution basis selector"
          className="bg-[#0D1321] border border-[#1F2937] rounded-lg px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-3"
        >
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-mono text-[11px] uppercase tracking-wider text-slate-400">
              Par Attribution Basis
            </span>
            <div
              role="group"
              aria-label="Toggle between Full Issuance Par and Direct AI-Capex Share"
              className="inline-flex items-center p-0.5 bg-[#090D16] border border-[#1F2937] rounded-md"
            >
              <button
                type="button"
                onClick={() => setParViewMode('full')}
                aria-pressed={parViewMode === 'full'}
                className={`px-3 py-1.5 text-xs font-mono rounded transition-all whitespace-nowrap ${
                  parViewMode === 'full'
                    ? 'bg-slate-800 text-slate-100 font-semibold border border-slate-600/80 shadow-xs'
                    : 'text-slate-400 hover:text-slate-200 border border-transparent'
                }`}
              >
                Full Issuance Par (${Math.round(compositeMetrics.fullParB)}B)
              </button>
              <button
                type="button"
                onClick={() => setParViewMode('ai_capex')}
                aria-pressed={parViewMode === 'ai_capex'}
                className={`px-3 py-1.5 text-xs font-mono rounded transition-all whitespace-nowrap ${
                  parViewMode === 'ai_capex'
                    ? 'bg-cyan-950/90 text-cyan-200 font-semibold border border-cyan-500/70 shadow-[0_0_12px_-3px_rgba(6,182,212,0.65)]'
                    : 'text-slate-400 hover:text-slate-200 border border-transparent'
                }`}
              >
                Direct AI-Capex Share (${compositeMetrics.aiCapexParB.toFixed(1)}B)
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-mono tabular-nums text-slate-400">
            <span>
              {parViewMode === 'ai_capex' ? (
                <>
                  <strong className="text-cyan-300 font-semibold">
                    {compositeMetrics.aiShareOfFullPct.toFixed(1)}%
                  </strong>{' '}
                  AI-attributed (${compositeMetrics.aiCapexParB.toFixed(1)}B of $
                  {compositeMetrics.fullParB.toFixed(1)}B face · per-issue desk estimates)
                </>
              ) : (
                <>
                  Showing full face par · Direct AI-Capex Share:{' '}
                  <strong className="text-cyan-300 font-semibold">
                    ${compositeMetrics.aiCapexParB.toFixed(1)}B (
                    {compositeMetrics.aiShareOfFullPct.toFixed(1)}%)
                  </strong>
                </>
              )}
            </span>
            <span className="hidden md:inline text-slate-700" aria-hidden="true">
              |
            </span>
            <span className="text-slate-400">
              Desk Snapshot:{' '}
              <strong className="text-slate-200">{macroBenchmarks.lastDataSync}</strong> · SOFR{' '}
              <strong className="text-slate-200">{sofr.toFixed(2)}%</strong> (as of {sofrAsOfLabel}
              ) · UST 10Y <strong className="text-slate-200">{ust10y.toFixed(2)}%</strong> (as of{' '}
              {ust10yAsOfLabel})
            </span>
          </div>
        </section>

        {/* ROW 1: 4 Macro Pulse KPI Cards (The Thesis in 3 Seconds) */}
        <section
          aria-label="Macro AI Credit Pulse"
          className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5"
        >
          {/* KPI 1: Closed Reported Debt + Pending Syndication (Pro-Forma) */}
          <div className="bg-[#111827] border border-[#1F2937] rounded-lg p-4 flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-300">
                {parViewMode === 'ai_capex'
                  ? 'Closed Reported Debt (AI Share)'
                  : 'Closed Reported Debt'}
              </span>
              <span className="font-mono tabular-nums text-[11px] text-slate-400 whitespace-nowrap shrink-0">
                {bonds.length} Issues
              </span>
            </div>
            <div className="mt-2 space-y-1">
              <div className="flex items-baseline justify-between gap-2">
                <div className="flex items-baseline gap-2">
                  <span
                    className={`text-2xl font-bold font-mono tabular-nums ${
                      parViewMode === 'ai_capex' ? 'text-cyan-300' : 'text-slate-100'
                    }`}
                  >
                    ${compositeMetrics.closedParB.toFixed(1)}B
                  </span>
                  {parViewMode === 'ai_capex' && (
                    <span className="text-[11px] font-mono tabular-nums text-slate-400">
                      / ${compositeMetrics.closedFullParB.toFixed(1)}B closed
                    </span>
                  )}
                </div>
                <span className="text-[11px] font-mono tabular-nums text-slate-400">
                  Pro-Forma ${compositeMetrics.totalParB.toFixed(1)}B
                </span>
              </div>
              {compositeMetrics.pendingParB > 0 && (
                <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] font-mono tabular-nums">
                  <span className="text-amber-300 font-semibold">
                    +${compositeMetrics.pendingParB.toFixed(1)}B Pending Syndication (Pro-Forma)
                  </span>
                  <span className="text-slate-400">
                    Unsec ${compositeMetrics.seniorUnsecuredParB.toFixed(1)}B · SPV/GPU $
                    {compositeMetrics.spvAssetBackedParB.toFixed(1)}B
                  </span>
                </div>
              )}
            </div>
            <div className="mt-2 pt-2 border-t border-[#1F2937] text-[10.5px] font-mono tabular-nums leading-snug text-slate-400">
              {parViewMode === 'ai_capex'
                ? `${compositeMetrics.aiShareOfFullPct.toFixed(1)}% AI Attribution · Fed Nov 2026 Market:`
                : 'Curated Multi-Layer Sample · Fed Nov 2026 Market Total:'}{' '}
              <span className="text-emerald-300">
                {macroBenchmarks.fedMacro.aiDebtIssuance2026} Issued /{' '}
                {macroBenchmarks.fedMacro.aiDebtOutstanding} Public
              </span>
            </div>
          </div>

          {/* KPI 2: Weighted Avg Spread (OAS) */}
          <div className="bg-[#111827] border border-[#1F2937] rounded-lg p-4 flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-400">
                Weighted Avg Spread (OAS)
              </span>
              <span
                className={`font-mono tabular-nums text-xs font-semibold ${
                  compositeMetrics.weightedOasChg1D > 0
                    ? 'text-red-400'
                    : compositeMetrics.weightedOasChg1D < 0
                    ? 'text-emerald-400'
                    : 'text-slate-400'
                }`}
              >
                {compositeMetrics.weightedOasChg1D > 0 ? '+' : ''}
                {compositeMetrics.weightedOasChg1D} bps 1D
              </span>
            </div>
            <div className="mt-2 flex items-baseline gap-2.5">
              <span className="text-2xl font-bold font-mono tabular-nums text-slate-100">
                {compositeMetrics.weightedOas}{' '}
                <span className="text-sm font-medium text-slate-400">bps</span>
              </span>
              <span className="text-xs font-mono tabular-nums text-slate-400">
                YTW {compositeMetrics.weightedYtw.toFixed(2)}%
              </span>
            </div>
            <div className="mt-2 pt-2 border-t border-[#1F2937] text-[11px] font-mono tabular-nums flex items-center justify-between">
              <span className="text-slate-400">vs {activeBenchmark.shortName}</span>
              <span
                className={
                  compositeMetrics.spreadVsBench >= 0
                    ? 'text-amber-300 font-semibold'
                    : 'text-emerald-400 font-semibold'
                }
              >
                {compositeMetrics.spreadVsBench >= 0 ? '+' : ''}
                {compositeMetrics.spreadVsBench} bps
              </span>
            </div>
          </div>

          {/* KPI 3: SPV / Asset-Backed Share (%) */}
          <div className="bg-[#111827] border border-[#1F2937] rounded-lg p-4 flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-400">
                SPV / Asset-Backed Share
              </span>
              <span className="text-[11px] font-mono text-amber-400">Off-B/S &amp; GPU Trusts</span>
            </div>
            <div className="mt-2 flex items-baseline gap-2.5">
              <span className="text-2xl font-bold font-mono tabular-nums text-amber-400">
                {compositeMetrics.spvAssetBackedSharePct.toFixed(1)}%
              </span>
              <span className="text-xs font-mono tabular-nums text-cyan-400">
                vs {compositeMetrics.seniorUnsecuredSharePct.toFixed(1)}% Unsecured
              </span>
            </div>
            <div className="mt-2 pt-2 border-t border-[#1F2937] space-y-1.5">
              <div className="w-full h-1.5 bg-[#090D16] rounded-xs overflow-hidden flex">
                <div
                  className="h-full bg-gradient-to-r from-amber-500 to-red-500"
                  style={{ width: `${compositeMetrics.spvAssetBackedSharePct}%` }}
                />
                <div
                  className="h-full bg-cyan-500"
                  style={{ width: `${compositeMetrics.seniorUnsecuredSharePct}%` }}
                />
              </div>
              <p className="text-[10.5px] font-mono tabular-nums text-slate-400 leading-snug">
                <span className="text-amber-300">Big 7 Off-B/S Commitments:</span>{' '}
                {macroBenchmarks.fedMacro.big7OffBsLeases} +{' '}
                {macroBenchmarks.fedMacro.big7TakeOrPayGuarantees}
              </p>
            </div>
          </div>

          {/* KPI 4: Duration vs. GPU Life Gap */}
          <div className="bg-[#111827] border border-[#1F2937] rounded-lg p-4 flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-400">
                Duration vs. GPU Life Gap
              </span>
              <span className="font-mono tabular-nums text-[11px] font-semibold text-red-400">
                +{compositeMetrics.gpuLifeGapYrs.toFixed(1)} yr mismatch
              </span>
            </div>
            <div className="mt-2 flex items-baseline gap-2.5">
              <span className="text-2xl font-bold font-mono tabular-nums text-slate-100">
                {compositeMetrics.weightedAvgMaturityYrs.toFixed(1)}{' '}
                <span className="text-sm font-medium text-slate-400">yrs</span>
              </span>
              <span className="text-xs font-mono tabular-nums text-slate-400">
                vs {compositeMetrics.gpuLifeBenchmarkYrs.toFixed(1)} yr GPU life
              </span>
            </div>
            <div className="mt-2 pt-2 border-t border-[#1F2937] text-[11px] text-slate-400 flex items-center justify-between">
              <span>Debt outlives silicon depreciation cycle</span>
              <span className="font-mono text-amber-300">Refi Risk</span>
            </div>
          </div>
        </section>

        {/* Vendor Index Reference OAS Strip (4 ICE / Bloomberg Manual Desk Benchmarks) */}
        <section
          aria-label="Manual Desk Benchmarks"
          className="bg-[#0D1321] border border-[#1F2937] rounded-lg p-3 space-y-2"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 px-0.5">
            <div className="flex items-center gap-2">
              <span className="font-mono text-[10.5px] font-semibold uppercase tracking-wider text-slate-300">
                Credit Index Benchmarks (ICE BofA / Bloomberg OAS)
              </span>
              <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-slate-800/90 text-slate-300 border border-slate-700/80 whitespace-nowrap">
                Manual Desk Benchmarks
              </span>
            </div>
            <span className="font-mono text-[10.5px] text-slate-500">
              Desk index snapshots · Click any index to set active spread basis
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {benchmarkCardList.map((bench) => {
              const isActive = selectedBenchmark === bench.id;
              return (
                <button
                  key={bench.id}
                  type="button"
                  onClick={() => setSelectedBenchmark(bench.id)}
                  aria-pressed={isActive}
                  className={`text-left rounded-md border px-3 py-2 transition-all ${
                    isActive
                      ? 'bg-[#111D30] border-cyan-500/70 ring-1 ring-cyan-500/30'
                      : 'bg-[#111827] border-[#1F2937] hover:border-slate-600'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-slate-200 truncate">
                      {bench.shortName}
                    </span>
                    <span className="font-mono text-[10px] text-slate-400 shrink-0">
                      {bench.code}
                    </span>
                  </div>
                  <div className="mt-1 flex items-baseline justify-between gap-2 font-mono tabular-nums">
                    <span
                      className={`text-sm font-semibold ${
                        isActive ? 'text-cyan-300' : 'text-slate-100'
                      }`}
                    >
                      {bench.oas} bps
                    </span>
                    <span className="text-[11px] text-slate-400">
                      YTW {bench.ytw.toFixed(2)}% · {bench.duration.toFixed(2)}y
                    </span>
                  </div>
                  <div className="mt-1 flex items-center justify-between gap-2 text-[10px] font-mono text-slate-500">
                    <span>Manual Desk Benchmarks</span>
                    {bench.oasChange1D !== 0 && (
                      <span
                        className={
                          bench.oasChange1D > 0 ? 'text-red-400' : 'text-emerald-400'
                        }
                      >
                        {bench.oasChange1D > 0 ? '+' : ''}
                        {bench.oasChange1D} bp
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* ROW 2: Two Side-by-Side Story Visualizations (60% / 40% Split) */}
        <div className="grid grid-cols-1 xl:grid-cols-[60fr_40fr] gap-4 items-stretch">
          <CapitalStackCake
            bonds={bonds}
            parViewMode={parViewMode}
            activeBenchmark={activeBenchmark}
            selectedLayer={selectedLayer}
            onSelectLayer={setSelectedLayer}
          />
          <RiskMatrixPanel
            bonds={bonds}
            parViewMode={parViewMode}
            baselineOasById={baselineOasById}
            activeScenario={activeScenario}
            selectedStructure={selectedStructure}
            onSelectStructure={setSelectedStructure}
            onSelectBond={(bond) => setSelectedBondId(bond.id)}
          />
        </div>

        {/* ROW 3: Live AI Capital Stack Blotter (Full-Width Table) */}
        <CapitalStackBlotter
          bonds={bonds}
          parViewMode={parViewMode}
          selectedLayer={selectedLayer}
          selectedStructure={selectedStructure}
          watchlistIds={watchlistIds}
          isAuthenticated={Boolean(user)}
          onSelectLayer={setSelectedLayer}
          onSelectStructure={setSelectedStructure}
          onToggleWatchlist={(id) => void toggleWatchlist(id)}
          onRequestSignIn={() => void signIn()}
          onSelectBond={(bond) => setSelectedBondId(bond.id)}
        />
      </main>

      {/* Institutional Attribution Footer */}
      <footer className="border-t border-[#1F2937] bg-[#0B111E] px-3 sm:px-5 py-3">
        <div className="max-w-[1600px] mx-auto flex flex-col md:flex-row items-center justify-between gap-2 text-[11px] font-mono text-slate-400">
          <span>
            TECHNOMICS by Badrdeen · Data: {macroBenchmarks.fedMacro.reportLabel} &amp; Curated{' '}
            {bonds.length}-Issue Desk Sample
          </span>
          <span className="text-slate-400 tabular-nums text-center md:text-right">
            SOFR {sofr.toFixed(2)}% (as of {sofrAsOfLabel}) · UST 10Y {ust10y.toFixed(2)}% (as of{' '}
            {ust10yAsOfLabel}) · Desk Snapshot:{' '}
            <strong className="text-slate-200 font-semibold">
              {macroBenchmarks.lastDataSync}
            </strong>
          </span>
        </div>
      </footer>

      {/* Slide-Over Tearsheet Drawer (Bond Detail) */}
      <BondDetailDrawer
        bond={selectedBond}
        sofr={sofr}
        activeBenchmark={activeBenchmark}
        activeScenario={activeScenario}
        shockScope={shockScope}
        stressImpact={selectedBondStressImpact}
        onApplyStressScenario={applyStressScenario}
        onChangeShockScope={changeShockScope}
        onSimulateGpuShock={(bondId) =>
          applyStressScenario('gpu_obsolescence', { scope: 'selected', targetBondId: bondId })
        }
        onResetStressScenario={resetToBaseline}
        isPinned={selectedBond ? watchlistIds.has(selectedBond.id) : false}
        isAuthenticated={Boolean(user)}
        bondNotes={
          selectedBond ? insightNotes.filter((n) => n.bondId === selectedBond.id) : []
        }
        onClose={() => setSelectedBondId(null)}
        onToggleWatchlist={(id) => void toggleWatchlist(id)}
        onCreateAlertForBond={handleCreateAlertFromDrawer}
        onOpenInsightsForBond={handleOpenInsightsFromDrawer}
        onRequestSignIn={() => void signIn()}
      />

      {/* Slide-Over Alerts Drawer */}
      {activeDrawer === 'alerts' && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="alerts-drawer-title"
          onClick={() => setActiveDrawer(null)}
        >
          <div
            className="w-full max-w-2xl bg-[#0B111E] h-full overflow-y-auto border-l border-[#1F2937] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 z-10 bg-[#0B111E] border-b border-[#1F2937] px-5 py-3.5 flex items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <Bell className="w-4 h-4 text-amber-400" aria-hidden="true" />
                <h2 id="alerts-drawer-title" className="text-base font-semibold text-slate-100">
                  Market Shift Alerts &amp; Spread Rules
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setActiveDrawer(null)}
                aria-label="Close alerts drawer"
                className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-md text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5">
              <AlertsView
                bonds={bonds}
                pendingDeals={pendingDeals}
                preselectedBondId={alertPreselectBondId}
                isAuthenticated={Boolean(user)}
                userRules={alertRules}
                persistedEvents={alertEvents}
                sessionAlerts={sessionAlerts}
                onRequestSignIn={() => void signIn()}
                onCreateRule={createAlertRule}
                onToggleRule={toggleAlertRule}
                onDeleteRule={deleteAlertRule}
                onUpdatePersistedEvent={updateAlertEventStatus}
                onDeletePersistedEvent={deleteAlertEvent}
                onUpdateSessionAlert={updateSessionAlertStatus}
                onMarkFilingReviewed={markFilingReviewed}
                onSimulateShock={simulateMarketShock}
                onSelectBondById={handleSelectBondFromSideDrawer}
              />
            </div>
          </div>
        </div>
      )}

      {/* Slide-Over Proprietary Desk Notes Drawer */}
      {activeDrawer === 'insights' && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="insights-drawer-title"
          onClick={() => setActiveDrawer(null)}
        >
          <div
            className="w-full max-w-2xl bg-[#0B111E] h-full overflow-y-auto border-l border-[#1F2937] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 z-10 bg-[#0B111E] border-b border-[#1F2937] px-5 py-3.5 flex items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <FileLock2 className="w-4 h-4 text-cyan-400" aria-hidden="true" />
                <h2 id="insights-drawer-title" className="text-base font-semibold text-slate-100">
                  Proprietary Desk Notes &amp; Research Vault
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setActiveDrawer(null)}
                aria-label="Close desk notes drawer"
                className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-md text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5">
              <ProprietaryInsightsView
                bonds={bonds}
                preselectedBondId={insightPreselectBondId}
                isAuthenticated={Boolean(user)}
                authBusy={authBusy}
                profile={profile}
                insightNotes={insightNotes}
                onSignIn={signIn}
                onUpdateDeskFocus={updateDeskFocus}
                onCreateNote={createInsightNote}
                onUpdateNote={updateInsightNote}
                onDeleteNote={deleteInsightNote}
                onSelectBond={(bond) => handleSelectBondFromSideDrawer(bond.id)}
              />
            </div>
          </div>
        </div>
      )}
      {/* Slide-Over Methodology & Limits Panel */}
      {activeDrawer === 'methodology' && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="methodology-drawer-title"
          onClick={() => setActiveDrawer(null)}
        >
          <div
            className="w-full max-w-xl bg-[#0B111E] h-full overflow-y-auto border-l border-[#1F2937] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 z-10 bg-[#0B111E] border-b border-[#1F2937] px-5 py-3.5 flex items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-cyan-400" aria-hidden="true" />
                <h2
                  id="methodology-drawer-title"
                  className="text-base font-semibold text-slate-100"
                >
                  Methodology &amp; Data Limits
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setActiveDrawer(null)}
                aria-label="Close methodology and limits panel"
                className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-md text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs text-slate-300 leading-relaxed">
              {/* Block 1: Sample Scope vs. Market Total */}
              <section className="bg-[#111827] border border-[#1F2937] rounded-lg p-4 space-y-1.5">
                <h3 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-cyan-300">
                  1. Sample Scope vs. Market Total
                </h3>
                <p>
                  The <strong className="text-slate-100 font-mono tabular-nums">$352.1B</strong>{' '}
                  closed reported debt plus{' '}
                  <strong className="text-amber-300 font-mono tabular-nums">$4.3B</strong> pending
                  syndication (
                  <strong className="text-slate-100 font-mono tabular-nums">{bonds.length}</strong>{' '}
                  itemized issues) represents a mostly filing-linked curated credit sample (
                  <span className="font-mono text-emerald-300 tabular-nums">
                    {sourceTypeCounts.secCount}
                  </span>{' '}
                  SEC filing-linked,{' '}
                  <span className="font-mono text-slate-200 tabular-nums">
                    {sourceTypeCounts.irCount}
                  </span>{' '}
                  issuer/IR disclosures,{' '}
                  <span className="font-mono text-amber-300 tabular-nums">
                    {sourceTypeCounts.pressCount}
                  </span>{' '}
                  press-reported syndication)—not the full global AI debt market. It is benchmarked
                  against the{' '}
                  <strong className="text-slate-100">
                    Federal Reserve Nov 13, 2026 Financial Stability Report
                  </strong>{' '}
                  (<span className="font-mono text-emerald-300">$680B+</span> 2026 issuance,{' '}
                  <span className="font-mono text-emerald-300">$1.1T+</span> public debt
                  outstanding, <span className="font-mono text-amber-300">&gt;$1T</span>{' '}
                  off-balance-sheet leases, and{' '}
                  <span className="font-mono text-amber-300">&gt;$2T</span> take-or-pay and residual
                  value guarantees).
                </p>
              </section>

              {/* Block 2: Source Hierarchy */}
              <section className="bg-[#111827] border border-[#1F2937] rounded-lg p-4 space-y-2">
                <h3 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-cyan-300">
                  2. Source Hierarchy
                </h3>
                <ul className="space-y-1.5">
                  <li className="flex items-start gap-2">
                    <span className="font-mono text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-emerald-950/85 text-emerald-300 border border-emerald-600/70 whitespace-nowrap mt-0.5">
                      SEC Filing ({sourceTypeCounts.secCount})
                    </span>
                    <span>
                      Direct EDGAR prospectus supplements, pricing term sheets, and quarterly
                      schedules (<span className="font-mono text-slate-200">424B2</span>,{' '}
                      <span className="font-mono text-slate-200">424B5</span>,{' '}
                      <span className="font-mono text-slate-200">8-K</span>,{' '}
                      <span className="font-mono text-slate-200">10-Q</span>).
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="font-mono text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-slate-800/90 text-slate-200 border border-slate-600/80 whitespace-nowrap mt-0.5">
                      Issuer / IR Disclosure ({sourceTypeCounts.irCount})
                    </span>
                    <span>
                      Private SPV, joint-venture, and non-SEC issuer press releases or investor
                      relations disclosures.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="font-mono text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-amber-950/90 text-amber-300 border border-amber-500/80 whitespace-nowrap mt-0.5">
                      Press-Reported (Syndication — No 8-K Yet) ({sourceTypeCounts.pressCount})
                    </span>
                    <span>
                      In-market syndicated facilities (such as CoreWeave&apos;s $4.3B loan) kept
                      strictly separate from closed reported debt until settlement.
                    </span>
                  </li>
                </ul>
                <p className="text-[11px] text-slate-400 pt-1 border-t border-[#1F2937]">
                  Note: Legacy CoreWeave delayed-draw term loan coupons (DDTL 1.0–3.0) reflect Q3
                  2026 Form 10-Q reported effective interest rates rather than unverified nominal
                  spread estimates.
                </p>
              </section>

              {/* Block 3: AI-Capex Share Methodology */}
              <section className="bg-[#111827] border border-[#1F2937] rounded-lg p-4 space-y-1.5">
                <h3 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-cyan-300">
                  3. AI-Capex Share Methodology
                </h3>
                <p>
                  All <span className="font-mono text-slate-100">aiSharePct</span> weightings are
                  analyst desk estimates informed by each issuer&apos;s business mix, capex
                  disclosures, and financing structure (specific filing ratios cited where directly
                  disclosed, such as NVIDIA Data Center revenue)—not audited accounting allocations.
                  Use the top-bar toggle to switch cleanly between{' '}
                  <strong className="text-slate-100">Full Issuance Par</strong> and{' '}
                  <strong className="text-cyan-300">Direct AI-Capex Share</strong>.
                </p>
              </section>

              {/* Block 4: Rates & Pricing Limits */}
              <section className="bg-[#111827] border border-[#1F2937] rounded-lg p-4 space-y-1.5">
                <h3 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-cyan-300">
                  4. Rates &amp; Pricing Limits
                </h3>
                <p>
                  Macro reference rates—<strong className="text-slate-100 font-mono">SOFR</strong>{' '}
                  ({sofr.toFixed(2)}%) and{' '}
                  <strong className="text-slate-100 font-mono">UST 10Y</strong> ({ust10y.toFixed(2)}
                  %)—are point-in-time desk snapshots (<span className="font-mono text-slate-200">as of Nov 27, 2026</span>). The
                  four <strong className="text-slate-100">ICE BofA / Bloomberg</strong> OAS cards (
                  <span className="font-mono text-slate-200">H0A0</span>,{' '}
                  <span className="font-mono text-slate-200">C0A0</span>,{' '}
                  <span className="font-mono text-slate-200">LF98-T</span>,{' '}
                  <span className="font-mono text-slate-200">H0A4</span>) are{' '}
                  <strong className="text-slate-100">Manual Desk Benchmarks</strong> rather than
                  live licensed vendor index feeds.
                </p>
              </section>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <DashboardTerminal />
      </AuthProvider>
    </ErrorBoundary>
  );
}
