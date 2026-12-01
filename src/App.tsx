import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Columns2,
  Moon,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Sun,
  X,
} from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { useLiveMarketFeed } from './hooks/useLiveMarketFeed';
import { HeroScatterPlot } from './components/HeroScatterPlot';
import { SecondaryChartsPanel } from './components/SecondaryChartsPanel';
import { StressTestPanel } from './components/StressTestPanel';
import { CapitalStackBlotter } from './components/CapitalStackBlotter';
import { BondDetailDrawer } from './components/BondDetailDrawer';
import { BondCompareModal } from './components/BondCompareModal';
import { FilingRadarCollapsible } from './components/FilingRadarCollapsible';
import {
  formatShortAsOfDate,
  getBondSourceType,
  type CakeLayer,
  type LiveBond,
  type ParViewMode,
} from './data/bondUniverse';
import {
  CREDIT_TIER_LIST,
  getBondCreditTierBucket,
  getIssuerFamilyName,
  getLayerColor,
  LAYER_LIST,
  type CreditTierBucket,
  type ThemeMode,
} from './lib/themeAndPalette';

type StatusFilter = 'All' | 'Closed' | 'Pending';

const EMPTY_RULES: never[] = [];

function getInitialTheme(): ThemeMode {
  try {
    const saved = window.localStorage.getItem('technomics_theme');
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // Ignore storage restriction
  }
  return 'dark';
}

function DashboardApp() {
  const [theme, setTheme] = useState<ThemeMode>(getInitialTheme);
  const [parViewMode, setParViewMode] = useState<ParViewMode>('full');
  const [selectedIssuerTicker, setSelectedIssuerTicker] = useState<string>('ALL');
  const [selectedLayer, setSelectedLayer] = useState<CakeLayer | null>(null);
  const [selectedCreditTier, setSelectedCreditTier] = useState<'All' | CreditTierBucket>('All');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('All');
  const [searchQuery, setSearchQuery] = useState('');

  const [hoveredBondId, setHoveredBondId] = useState<string | null>(null);
  const [selectedBondId, setSelectedBondId] = useState<string | null>(null);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [isCompareModalOpen, setIsCompareModalOpen] = useState(false);
  const [isMethodologyOpen, setIsMethodologyOpen] = useState(false);
  const [isMobileFilterOpen, setIsMobileFilterOpen] = useState(false);

  const noopPersistAlert = useCallback(async () => {}, []);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      window.localStorage.setItem('technomics_theme', theme);
    } catch {
      // Ignore storage restriction
    }
  }, [theme]);

  useEffect(() => {
    if (!isMethodologyOpen && !isMobileFilterOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsMethodologyOpen(false);
        setIsMobileFilterOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isMethodologyOpen, isMobileFilterOpen]);

  const {
    bonds,
    isHydrating,
    macroBenchmarks,
    pendingDeals,
    markFilingReviewed,
    baselineOasById,
    baselinePriceById,
    baselineYtwById,
    activeScenario,
    shockScope,
    changeShockScope,
    selectedBondStressImpact,
    applyStressScenario,
    resetToBaseline,
    activeBenchmark,
    ust10y,
    sofr,
  } = useLiveMarketFeed({
    selectedBenchmark: 'ICE_HY',
    parViewMode,
    selectedBondId,
    userRules: EMPTY_RULES,
    isAuthenticated: false,
    onPersistAlert: noopPersistAlert,
  });

  const sofrAsOfLabel = formatShortAsOfDate(macroBenchmarks.sofr_as_of);
  const ust10yAsOfLabel = formatShortAsOfDate(macroBenchmarks.ust10y_as_of);

  // Build issuer dropdown list grouped cleanly by ticker family
  const issuerOptions = useMemo(() => {
    const map = new Map<string, { ticker: string; name: string; count: number; parM: number }>();
    for (const b of bonds) {
      const existing = map.get(b.ticker);
      if (existing) {
        existing.count += 1;
        existing.parM += b.issueSizeM;
      } else {
        map.set(b.ticker, {
          ticker: b.ticker,
          name: getIssuerFamilyName(b),
          count: 1,
          parM: b.issueSizeM,
        });
      }
    }
    return [...map.values()].sort((a, b) => b.parM - a.parM);
  }, [bonds]);

  // Unified filtered universe shared by Summary Strip, Hero Chart, Secondary Charts, Stress Panel, and Blotter
  const filteredBonds = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return bonds.filter((b) => {
      if (selectedIssuerTicker !== 'ALL' && b.ticker !== selectedIssuerTicker) return false;
      if (selectedLayer !== null && b.cakeLayer !== selectedLayer) return false;
      if (selectedCreditTier !== 'All' && getBondCreditTierBucket(b) !== selectedCreditTier) {
        return false;
      }
      if (statusFilter === 'Closed' && b.dealStatus === 'Pending Syndication') return false;
      if (statusFilter === 'Pending' && b.dealStatus !== 'Pending Syndication') return false;
      if (q) {
        const hay =
          `${b.issuer} ${getIssuerFamilyName(b)} ${b.ticker} ${b.cusip} ${b.structureBucket} ${
            b.instrumentType ?? ''
          } ${b.rating} ${b.creditTier} L${b.cakeLayer}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [
    bonds,
    selectedIssuerTicker,
    selectedLayer,
    selectedCreditTier,
    statusFilter,
    searchQuery,
  ]);

  // Summary strip figures: Pending Syndication stays strictly outside Closed Par totals
  const summaryStats = useMemo(() => {
    const closedBonds = filteredBonds.filter((b) => b.dealStatus !== 'Pending Syndication');
    const pendingBonds = filteredBonds.filter((b) => b.dealStatus === 'Pending Syndication');

    const closedParM = closedBonds.reduce((s, b) => s + b.effectiveParM, 0);
    const pendingParM = pendingBonds.reduce((s, b) => s + b.effectiveParM, 0);
    const totalEffectiveParM = closedParM + pendingParM;

    const weightedYtw =
      totalEffectiveParM > 0
        ? filteredBonds.reduce((s, b) => s + b.ytw * b.effectiveParM, 0) / totalEffectiveParM
        : 0;
    const weightedOas =
      totalEffectiveParM > 0
        ? Math.round(
            filteredBonds.reduce((s, b) => s + b.oas * b.effectiveParM, 0) / totalEffectiveParM
          )
        : 0;

    return {
      closedParB: closedParM / 1000,
      pendingParB: pendingParM / 1000,
      closedCount: closedBonds.length,
      pendingCount: pendingBonds.length,
      filteredCount: filteredBonds.length,
      weightedYtw,
      weightedOas,
    };
  }, [filteredBonds]);

  const sourceTypeCounts = useMemo(() => {
    let secCount = 0;
    let irCount = 0;
    let pressCount = 0;
    for (const b of bonds) {
      const st = getBondSourceType(b);
      if (st === 'SEC Filing') secCount += 1;
      else if (st === 'Issuer / IR Disclosure') irCount += 1;
      else pressCount += 1;
    }
    return { secCount, irCount, pressCount };
  }, [bonds]);

  const activeFilterCount =
    (selectedIssuerTicker !== 'ALL' ? 1 : 0) +
    (selectedLayer !== null ? 1 : 0) +
    (selectedCreditTier !== 'All' ? 1 : 0) +
    (statusFilter !== 'All' ? 1 : 0) +
    (searchQuery.trim() ? 1 : 0);

  const handleResetFilters = useCallback(() => {
    setSelectedIssuerTicker('ALL');
    setSelectedLayer(null);
    setSelectedCreditTier('All');
    setStatusFilter('All');
    setSearchQuery('');
  }, []);

  const selectedBond: LiveBond | null = useMemo(() => {
    if (!selectedBondId) return null;
    return bonds.find((b) => b.id === selectedBondId) || null;
  }, [selectedBondId, bonds]);

  const comparedBonds: LiveBond[] = useMemo(() => {
    const byId = new Map(bonds.map((b) => [b.id, b]));
    return compareIds.map((id) => byId.get(id)).filter((b): b is LiveBond => Boolean(b));
  }, [bonds, compareIds]);

  const handleToggleCompare = useCallback((bondId: string) => {
    setCompareIds((prev) => {
      if (prev.includes(bondId)) {
        const next = prev.filter((id) => id !== bondId);
        if (next.length < 2) setIsCompareModalOpen(false);
        return next;
      }
      if (prev.length >= 4) return prev;
      return [...prev, bondId];
    });
  }, []);

  const handleClearCompare = useCallback(() => {
    setCompareIds([]);
    setIsCompareModalOpen(false);
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-[#09090b] dark:text-zinc-100 flex flex-col overflow-x-hidden">
      <a
        href="#main-dashboard"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:px-3 focus:py-2 focus:bg-sky-600 focus:text-white focus:rounded-lg text-xs font-semibold"
      >
        Skip to dashboard
      </a>

      {/* 1. Top Bar */}
      <header className="sticky top-0 z-30 bg-white/95 dark:bg-[#09090b]/95 backdrop-blur-sm border-b border-slate-200 dark:border-zinc-800">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
          <div className="min-w-0">
            <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
              <h1 className="text-base font-bold tracking-tight text-slate-900 dark:text-zinc-100 whitespace-nowrap">
                TECHNOMICS
              </h1>
              <span className="text-xs font-medium text-sky-700 dark:text-sky-400 whitespace-nowrap">
                AI Capital Stack Monitor
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
              Curated {bonds.length}-issue desk sample, not the full market
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              className="inline-flex items-center justify-center min-w-[38px] min-h-[38px] px-2.5 rounded-lg bg-slate-100 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 text-slate-700 dark:text-zinc-300 hover:text-slate-900 dark:hover:text-white transition-colors"
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Moon className="w-4 h-4" aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setIsMethodologyOpen(true)}
              aria-label="Open Methodology and Data Limits"
              className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 text-xs font-medium text-slate-800 dark:text-zinc-100 bg-white dark:bg-[#111216] border border-slate-200 dark:border-zinc-800 hover:border-slate-300 dark:hover:border-zinc-700 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <BookOpen className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" aria-hidden="true" />
              <span>Methodology &amp; Data Limits</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main
        id="main-dashboard"
        className={`flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-5 space-y-5 ${
          compareIds.length > 0 ? 'pb-24' : 'pb-10'
        }`}
      >
        {/* 2. Summary Strip */}
        <section
          aria-label="Portfolio Summary and Macro Snapshots"
          className="bg-white dark:bg-[#111216] border border-slate-200 dark:border-zinc-800 rounded-xl px-4 sm:px-5 py-3.5 space-y-3"
        >
          <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4">
            {/* 5 Core Figures */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-x-6 gap-y-3 flex-1">
              <div>
                <div className="text-[11px] text-slate-500 dark:text-zinc-400">
                  {parViewMode === 'ai_capex' ? 'Closed AI-Share Par' : 'Closed Par'}
                </div>
                <div
                  className={`mt-0.5 text-lg font-bold font-mono tabular-nums ${
                    parViewMode === 'ai_capex'
                      ? 'text-sky-700 dark:text-sky-400'
                      : 'text-slate-900 dark:text-zinc-100'
                  }`}
                >
                  ${summaryStats.closedParB.toFixed(1)}B
                </div>
              </div>

              <div>
                <div className="text-[11px] text-slate-500 dark:text-zinc-400">
                  Pending Syndication
                </div>
                <div className="mt-0.5 text-lg font-bold font-mono tabular-nums text-amber-700 dark:text-amber-300">
                  ${summaryStats.pendingParB.toFixed(1)}B
                  <span className="ml-1.5 text-[11px] font-normal text-slate-500 dark:text-zinc-400">
                    ({summaryStats.pendingCount})
                  </span>
                </div>
              </div>

              <div>
                <div className="text-[11px] text-slate-500 dark:text-zinc-400">Issues</div>
                <div className="mt-0.5 text-lg font-bold font-mono tabular-nums text-slate-900 dark:text-zinc-100">
                  {summaryStats.filteredCount}
                  {summaryStats.filteredCount !== bonds.length && (
                    <span className="text-xs font-normal text-slate-500 dark:text-zinc-400 ml-1">
                      / {bonds.length}
                    </span>
                  )}
                </div>
              </div>

              <div>
                <div className="text-[11px] text-slate-500 dark:text-zinc-400">Avg. Yield (YTW)</div>
                <div className="mt-0.5 text-lg font-bold font-mono tabular-nums text-slate-900 dark:text-zinc-100">
                  {summaryStats.weightedYtw.toFixed(2)}%
                </div>
              </div>

              <div>
                <div className="text-[11px] text-slate-500 dark:text-zinc-400">
                  Avg. Spread (OAS)
                </div>
                <div className="mt-0.5 text-lg font-bold font-mono tabular-nums text-slate-900 dark:text-zinc-100">
                  {summaryStats.weightedOas}{' '}
                  <span className="text-xs font-normal text-slate-500 dark:text-zinc-400">bps</span>
                </div>
              </div>
            </div>

            {/* Right: Full Par vs AI-Capex Share Toggle */}
            <div className="flex items-center xl:border-l border-slate-200 dark:border-zinc-800 xl:pl-4 pt-2 xl:pt-0 border-t xl:border-t-0">
              <div
                role="group"
                aria-label="Par attribution basis"
                className="inline-flex items-center p-0.5 bg-slate-100 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-lg"
              >
                <button
                  type="button"
                  onClick={() => setParViewMode('full')}
                  aria-pressed={parViewMode === 'full'}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    parViewMode === 'full'
                      ? 'bg-white dark:bg-zinc-800 text-sky-700 dark:text-sky-400 shadow-xs'
                      : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-100'
                  }`}
                >
                  Full Par
                </button>
                <button
                  type="button"
                  onClick={() => setParViewMode('ai_capex')}
                  aria-pressed={parViewMode === 'ai_capex'}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    parViewMode === 'ai_capex'
                      ? 'bg-white dark:bg-zinc-800 text-sky-700 dark:text-sky-400 shadow-xs'
                      : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-100'
                  }`}
                >
                  AI-Capex Share (Desk Est.)
                </button>
              </div>
            </div>
          </div>

          {/* Dated Macro Snapshot Footnote */}
          <div className="pt-2.5 border-t border-slate-100 dark:border-zinc-800/80 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono tabular-nums text-slate-500 dark:text-zinc-400">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
              <span>
                SOFR <strong className="text-slate-800 dark:text-zinc-200">{sofr.toFixed(2)}%</strong>{' '}
                (as of {sofrAsOfLabel})
              </span>
              <span aria-hidden="true">·</span>
              <span>
                UST 10Y{' '}
                <strong className="text-slate-800 dark:text-zinc-200">{ust10y.toFixed(2)}%</strong>{' '}
                (as of {ust10yAsOfLabel})
              </span>
              <span aria-hidden="true">·</span>
              <span>Pending Syndication kept separate from closed totals</span>
            </div>
            <span>Desk Snapshot: {macroBenchmarks.lastDataSync}</span>
          </div>
        </section>

        {/* 3a. Unified Filter Bar Above Hero Chart (Desktop inline / Mobile collapses into sheet) */}
        <section
          aria-label="Filter bonds across charts and table"
          className="bg-white dark:bg-[#111216] border border-slate-200 dark:border-zinc-800 rounded-xl px-4 py-3"
        >
          {/* Mobile Bar: Search + Filter Sheet Trigger */}
          <div className="flex md:hidden items-center gap-2">
            <div className="relative flex-1">
              <Search
                className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search issuer, ticker, CUSIP…"
                aria-label="Search bonds"
                className="w-full h-10 pl-8 pr-3 rounded-lg bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 text-xs text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 focus:border-sky-500 focus:outline-none"
              />
            </div>
            <button
              type="button"
              onClick={() => setIsMobileFilterOpen(true)}
              className="inline-flex items-center gap-1.5 h-10 px-3.5 rounded-lg bg-slate-100 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 text-xs font-medium text-slate-800 dark:text-zinc-100 whitespace-nowrap shrink-0"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
              <span>Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}</span>
            </button>
          </div>

          {/* Desktop Single-Row Filter Bar */}
          <div className="hidden md:flex flex-wrap items-center gap-2.5">
            {/* Issuer Select */}
            <label className="sr-only" htmlFor="filter-issuer">
              Filter by issuer
            </label>
            <select
              id="filter-issuer"
              value={selectedIssuerTicker}
              onChange={(e) => setSelectedIssuerTicker(e.target.value)}
              className="h-9 px-2.5 rounded-lg bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 text-xs text-slate-800 dark:text-zinc-100 focus:border-sky-500 focus:outline-none max-w-[205px]"
            >
              <option value="ALL">All Issuers ({issuerOptions.length})</option>
              {issuerOptions.map((opt) => (
                <option key={opt.ticker} value={opt.ticker}>
                  {opt.name} ({opt.count})
                </option>
              ))}
            </select>

            {/* Layer Select */}
            <label className="sr-only" htmlFor="filter-layer">
              Filter by capital stack layer
            </label>
            <select
              id="filter-layer"
              value={selectedLayer === null ? 'ALL' : String(selectedLayer)}
              onChange={(e) =>
                setSelectedLayer(
                  e.target.value === 'ALL' ? null : (Number(e.target.value) as CakeLayer)
                )
              }
              className="h-9 px-2.5 rounded-lg bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 text-xs text-slate-800 dark:text-zinc-100 focus:border-sky-500 focus:outline-none"
            >
              <option value="ALL">All Layers (L1–L5)</option>
              {LAYER_LIST.map((l) => (
                <option key={l.layer} value={String(l.layer)}>
                  {l.code} · {l.label}
                </option>
              ))}
            </select>

            {/* Credit Tier Select */}
            <label className="sr-only" htmlFor="filter-tier">
              Filter by credit tier
            </label>
            <select
              id="filter-tier"
              value={selectedCreditTier}
              onChange={(e) =>
                setSelectedCreditTier(e.target.value as 'All' | CreditTierBucket)
              }
              className="h-9 px-2.5 rounded-lg bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 text-xs text-slate-800 dark:text-zinc-100 focus:border-sky-500 focus:outline-none"
            >
              <option value="All">All Credit Tiers</option>
              {CREDIT_TIER_LIST.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.label}
                </option>
              ))}
            </select>

            {/* Closed vs Pending Segmented */}
            <div
              role="group"
              aria-label="Filter by deal status"
              className="inline-flex items-center p-0.5 bg-slate-100 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-lg"
            >
              {(['All', 'Closed', 'Pending'] as StatusFilter[]).map((st) => {
                const active = statusFilter === st;
                return (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStatusFilter(st)}
                    aria-pressed={active}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-white dark:bg-zinc-800 text-sky-700 dark:text-sky-400 shadow-xs'
                        : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-100'
                    }`}
                  >
                    {st}
                  </button>
                );
              })}
            </div>

            {/* Search Input */}
            <div className="relative flex-1 min-w-[190px]">
              <Search
                className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search issuer, ticker, CUSIP…"
                aria-label="Search bonds"
                className="w-full h-9 pl-8 pr-3 rounded-lg bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 text-xs text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 focus:border-sky-500 focus:outline-none"
              />
            </div>

            {activeFilterCount > 0 && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="inline-flex items-center gap-1 h-9 px-3 text-xs font-medium text-slate-700 dark:text-zinc-200 bg-slate-100 dark:bg-zinc-900 hover:bg-slate-200 dark:hover:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg transition-colors whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" aria-hidden="true" />
                <span>Reset</span>
              </button>
            )}
          </div>
        </section>

        {/* 3b. Hero Chart (~60vh desktop, full width) */}
        <HeroScatterPlot
          bonds={filteredBonds}
          allBondsCount={bonds.length}
          parViewMode={parViewMode}
          theme={theme}
          activeScenario={activeScenario}
          baselineOasById={baselineOasById}
          baselineYtwById={baselineYtwById}
          selectedLayer={selectedLayer}
          selectedCreditTier={selectedCreditTier}
          hoveredBondId={hoveredBondId}
          selectedBondId={selectedBondId}
          compareIds={compareIds}
          isHydrating={isHydrating}
          onSelectLayer={setSelectedLayer}
          onSelectCreditTier={setSelectedCreditTier}
          onHoverBond={setHoveredBondId}
          onSelectBond={(bond) => setSelectedBondId(bond.id)}
          onOpenCompare={() => setIsCompareModalOpen(true)}
          onResetFilters={handleResetFilters}
        />

        {/* 4 & 5. Secondary Charts (Tabbed) + Always-Visible Stress Test Panel */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
          <div className="xl:col-span-7 flex flex-col">
            <SecondaryChartsPanel
              bonds={filteredBonds}
              parViewMode={parViewMode}
              theme={theme}
              selectedLayer={selectedLayer}
              selectedIssuerTicker={selectedIssuerTicker}
              onSelectLayer={setSelectedLayer}
              onSelectIssuerTicker={setSelectedIssuerTicker}
              onResetFilters={handleResetFilters}
            />
          </div>
          <div className="xl:col-span-5 flex flex-col">
            <StressTestPanel
              bonds={filteredBonds}
              activeScenario={activeScenario}
              shockScope={shockScope}
              selectedBond={selectedBond}
              baselineOasById={baselineOasById}
              baselinePriceById={baselinePriceById}
              onApplyStressScenario={applyStressScenario}
              onChangeShockScope={changeShockScope}
              onResetStressScenario={resetToBaseline}
              onSelectBond={(bond) => setSelectedBondId(bond.id)}
            />
          </div>
        </div>

        {/* 6. Sortable, Sticky-Headed Blotter Table */}
        <CapitalStackBlotter
          bonds={filteredBonds}
          totalBondsCount={bonds.length}
          parViewMode={parViewMode}
          theme={theme}
          activeScenario={activeScenario}
          baselineOasById={baselineOasById}
          hoveredBondId={hoveredBondId}
          selectedBondId={selectedBondId}
          compareIds={compareIds}
          isHydrating={isHydrating}
          onHoverBond={setHoveredBondId}
          onSelectBond={(bond) => setSelectedBondId(bond.id)}
          onToggleCompare={handleToggleCompare}
          onResetFilters={handleResetFilters}
        />

        {/* 7. Compact Collapsible Filing Radar */}
        <FilingRadarCollapsible
          pendingDeals={pendingDeals}
          theme={theme}
          onMarkFilingReviewed={markFilingReviewed}
        />
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#09090b] px-4 sm:px-6 py-3.5">
        <div className="max-w-[1440px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] font-mono text-slate-500 dark:text-zinc-400">
          <span>
            TECHNOMICS by Badrdeen · Curated {bonds.length}-issue desk sample ·{' '}
            {macroBenchmarks.fedMacro.reportLabel}
          </span>
          <span className="tabular-nums text-center sm:text-right">
            SOFR {sofr.toFixed(2)}% (as of {sofrAsOfLabel}) · UST 10Y {ust10y.toFixed(2)}% (as of{' '}
            {ust10yAsOfLabel})
          </span>
        </div>
      </footer>

      {/* Sticky Compare Bar (appears when 1–4 bonds ticked) */}
      {compareIds.length > 0 && (
        <div
          role="region"
          aria-label="Compare selected bonds"
          className="fixed bottom-0 inset-x-0 z-40 bg-white/95 dark:bg-[#111216]/95 backdrop-blur-md border-t border-slate-200 dark:border-zinc-800 shadow-xl"
        >
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-1.5 min-w-0">
              <span className="text-xs font-medium text-slate-500 dark:text-zinc-400 mr-1 whitespace-nowrap">
                Compare ({compareIds.length}/4):
              </span>
              {comparedBonds.map((b) => (
                <span
                  key={b.id}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 text-[11px] font-mono text-slate-800 dark:text-zinc-200"
                >
                  <span
                    className="w-1.5 h-1.5 rounded-full shrink-0"
                    style={{ backgroundColor: getLayerColor(b.cakeLayer, theme) }}
                    aria-hidden="true"
                  />
                  <span>
                    {b.ticker} {b.maturityYear}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleToggleCompare(b.id)}
                    aria-label={`Remove ${b.issuer} from comparison`}
                    className="text-slate-400 hover:text-slate-900 dark:hover:text-white ml-0.5"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
              {compareIds.length === 1 && (
                <span className="hidden sm:inline text-xs text-slate-500 dark:text-zinc-400 ml-1">
                  Select 1–3 more bonds to compare side-by-side
                </span>
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleClearCompare}
                className="px-3 py-1.5 text-xs font-medium text-slate-600 dark:text-zinc-300 bg-slate-100 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-lg hover:text-slate-900 dark:hover:text-white transition-colors"
              >
                Clear
              </button>
              <button
                type="button"
                disabled={compareIds.length < 2}
                onClick={() => setIsCompareModalOpen(true)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                  compareIds.length >= 2
                    ? 'bg-sky-600 dark:bg-sky-400 text-white dark:text-zinc-950 hover:bg-sky-700 dark:hover:bg-sky-300'
                    : 'bg-slate-200 dark:bg-zinc-800 text-slate-400 dark:text-zinc-500 cursor-not-allowed'
                }`}
              >
                <Columns2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Compare Selected ({compareIds.length}/4)</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Mobile Filter Bottom Sheet (< 768px) */}
      {isMobileFilterOpen && (
        <div
          className="fixed inset-0 z-50 md:hidden flex items-end bg-black/55 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="mobile-filter-title"
          onClick={() => setIsMobileFilterOpen(false)}
        >
          <div
            className="w-full bg-white dark:bg-[#111216] rounded-t-2xl border-t border-slate-200 dark:border-zinc-800 p-5 space-y-4 max-h-[82vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 id="mobile-filter-title" className="text-base font-semibold">
                Filter Bonds
              </h2>
              <button
                type="button"
                onClick={() => setIsMobileFilterOpen(false)}
                aria-label="Close filters"
                className="min-w-[44px] min-h-[44px] -mr-2 flex items-center justify-center rounded-lg text-slate-500 dark:text-zinc-400"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3.5 text-xs">
              <div>
                <label
                  htmlFor="mobile-filter-issuer"
                  className="block font-medium text-slate-600 dark:text-zinc-400 mb-1"
                >
                  Issuer
                </label>
                <select
                  id="mobile-filter-issuer"
                  value={selectedIssuerTicker}
                  onChange={(e) => setSelectedIssuerTicker(e.target.value)}
                  className="w-full h-11 px-3 rounded-lg bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 text-sm text-slate-900 dark:text-zinc-100"
                >
                  <option value="ALL">All Issuers ({issuerOptions.length})</option>
                  {issuerOptions.map((opt) => (
                    <option key={opt.ticker} value={opt.ticker}>
                      {opt.name} ({opt.count})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="mobile-filter-layer"
                  className="block font-medium text-slate-600 dark:text-zinc-400 mb-1"
                >
                  Capital Stack Layer
                </label>
                <select
                  id="mobile-filter-layer"
                  value={selectedLayer === null ? 'ALL' : String(selectedLayer)}
                  onChange={(e) =>
                    setSelectedLayer(
                      e.target.value === 'ALL' ? null : (Number(e.target.value) as CakeLayer)
                    )
                  }
                  className="w-full h-11 px-3 rounded-lg bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 text-sm text-slate-900 dark:text-zinc-100"
                >
                  <option value="ALL">All Layers (L1–L5)</option>
                  {LAYER_LIST.map((l) => (
                    <option key={l.layer} value={String(l.layer)}>
                      {l.code} · {l.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="mobile-filter-tier"
                  className="block font-medium text-slate-600 dark:text-zinc-400 mb-1"
                >
                  Credit Tier
                </label>
                <select
                  id="mobile-filter-tier"
                  value={selectedCreditTier}
                  onChange={(e) =>
                    setSelectedCreditTier(e.target.value as 'All' | CreditTierBucket)
                  }
                  className="w-full h-11 px-3 rounded-lg bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 text-sm text-slate-900 dark:text-zinc-100"
                >
                  <option value="All">All Credit Tiers</option>
                  {CREDIT_TIER_LIST.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <span className="block font-medium text-slate-600 dark:text-zinc-400 mb-1.5">
                  Deal Status
                </span>
                <div className="grid grid-cols-3 gap-1.5">
                  {(['All', 'Closed', 'Pending'] as StatusFilter[]).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setStatusFilter(st)}
                      aria-pressed={statusFilter === st}
                      className={`h-11 rounded-lg text-xs font-medium border transition-colors ${
                        statusFilter === st
                          ? 'bg-sky-50 dark:bg-sky-400/15 text-sky-700 dark:text-sky-300 border-sky-400'
                          : 'bg-slate-50 dark:bg-zinc-900 text-slate-600 dark:text-zinc-400 border-slate-200 dark:border-zinc-800'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="pt-2 flex items-center gap-2">
              <button
                type="button"
                onClick={handleResetFilters}
                className="flex-1 h-11 rounded-lg border border-slate-200 dark:border-zinc-800 text-xs font-medium text-slate-700 dark:text-zinc-200"
              >
                Reset all
              </button>
              <button
                type="button"
                onClick={() => setIsMobileFilterOpen(false)}
                className="flex-1 h-11 rounded-lg bg-sky-600 dark:bg-sky-400 text-white dark:text-zinc-950 text-xs font-semibold"
              >
                Show {filteredBonds.length} bonds
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bond Detail Side Panel (Desktop) / Bottom Sheet (Mobile) */}
      <BondDetailDrawer
        bond={selectedBond}
        sofr={sofr}
        theme={theme}
        activeBenchmark={activeBenchmark}
        activeScenario={activeScenario}
        shockScope={shockScope}
        stressImpact={selectedBondStressImpact}
        isCompared={selectedBond ? compareIds.includes(selectedBond.id) : false}
        compareCount={compareIds.length}
        onToggleCompare={handleToggleCompare}
        onApplyStressScenario={applyStressScenario}
        onChangeShockScope={changeShockScope}
        onSimulateGpuShock={(bondId) =>
          applyStressScenario('gpu_obsolescence', { scope: 'selected', targetBondId: bondId })
        }
        onResetStressScenario={resetToBaseline}
        onClose={() => setSelectedBondId(null)}
      />

      {/* Side-by-Side Comparison Modal (Radar + Terms Table) */}
      {isCompareModalOpen && comparedBonds.length >= 2 && (
        <BondCompareModal
          bonds={comparedBonds}
          parViewMode={parViewMode}
          theme={theme}
          onClose={() => setIsCompareModalOpen(false)}
          onRemoveBond={handleToggleCompare}
          onOpenBondDetail={(bond) => setSelectedBondId(bond.id)}
        />
      )}

      {/* Preserved Methodology & Data Limits Drawer */}
      {isMethodologyOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end md:items-stretch md:justify-end bg-black/55 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="methodology-drawer-title"
          onClick={() => setIsMethodologyOpen(false)}
        >
          <div
            className="w-full md:max-w-xl bg-white dark:bg-[#09090b] max-h-[88vh] md:max-h-full md:h-full rounded-t-2xl md:rounded-none overflow-y-auto border-t md:border-t-0 md:border-l border-slate-200 dark:border-zinc-800 flex flex-col text-slate-900 dark:text-zinc-100 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 z-10 bg-white/95 dark:bg-[#09090b]/95 backdrop-blur-sm border-b border-slate-200 dark:border-zinc-800 px-5 py-4 flex items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-sky-600 dark:text-sky-400" aria-hidden="true" />
                <h2 id="methodology-drawer-title" className="text-base font-semibold">
                  Methodology &amp; Data Limits
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setIsMethodologyOpen(false)}
                aria-label="Close methodology and data limits drawer"
                className="min-w-[44px] min-h-[44px] -mr-2 flex items-center justify-center rounded-lg text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-zinc-900 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs text-slate-600 dark:text-zinc-300 leading-relaxed">
              {/* 1. Sample Scope vs. Market Total */}
              <section className="bg-slate-50 dark:bg-[#111216] border border-slate-200 dark:border-zinc-800 rounded-xl p-4 space-y-1.5">
                <h3 className="text-xs font-semibold text-sky-700 dark:text-sky-400">
                  1. Sample Scope vs. Market Total
                </h3>
                <p>
                  The{' '}
                  <strong className="text-slate-900 dark:text-zinc-100 font-mono tabular-nums">
                    $352.1B
                  </strong>{' '}
                  closed reported debt plus{' '}
                  <strong className="text-amber-700 dark:text-amber-300 font-mono tabular-nums">
                    $4.3B
                  </strong>{' '}
                  pending syndication (
                  <strong className="text-slate-900 dark:text-zinc-100 font-mono tabular-nums">
                    {bonds.length}
                  </strong>{' '}
                  itemized issues) represents a curated static desk sample (
                  <span className="font-mono text-emerald-700 dark:text-emerald-300 tabular-nums">
                    {sourceTypeCounts.secCount}
                  </span>{' '}
                  SEC filing-linked,{' '}
                  <span className="font-mono text-slate-800 dark:text-zinc-200 tabular-nums">
                    {sourceTypeCounts.irCount}
                  </span>{' '}
                  issuer/IR disclosures,{' '}
                  <span className="font-mono text-amber-700 dark:text-amber-300 tabular-nums">
                    {sourceTypeCounts.pressCount}
                  </span>{' '}
                  press-reported syndication)—not the full global AI debt market. It is benchmarked
                  against the{' '}
                  <strong className="text-slate-900 dark:text-zinc-100">
                    Federal Reserve Nov 13, 2026 Financial Stability Report
                  </strong>{' '}
                  (<span className="font-mono">$680B+</span> 2026 issuance,{' '}
                  <span className="font-mono">$1.1T+</span> public debt outstanding,{' '}
                  <span className="font-mono">&gt;$1T</span> off-balance-sheet leases, and{' '}
                  <span className="font-mono">&gt;$2T</span> take-or-pay and residual value
                  guarantees).
                </p>
              </section>

              {/* 2. Source Hierarchy */}
              <section className="bg-slate-50 dark:bg-[#111216] border border-slate-200 dark:border-zinc-800 rounded-xl p-4 space-y-2">
                <h3 className="text-xs font-semibold text-sky-700 dark:text-sky-400">
                  2. Source Hierarchy
                </h3>
                <ul className="space-y-1.5">
                  <li>
                    <strong className="font-mono text-emerald-700 dark:text-emerald-300">
                      SEC Filing ({sourceTypeCounts.secCount}):
                    </strong>{' '}
                    Direct EDGAR prospectus supplements, pricing term sheets, and quarterly
                    schedules (424B2, 424B5, 8-K, 10-Q).
                  </li>
                  <li>
                    <strong className="font-mono text-slate-800 dark:text-zinc-200">
                      Issuer / IR Disclosure ({sourceTypeCounts.irCount}):
                    </strong>{' '}
                    Private SPV, joint-venture, and non-SEC issuer press releases or investor
                    relations disclosures.
                  </li>
                  <li>
                    <strong className="font-mono text-amber-700 dark:text-amber-300">
                      Press-Reported (Syndication — No 8-K Yet) ({sourceTypeCounts.pressCount}):
                    </strong>{' '}
                    In-market syndicated facilities (such as CoreWeave&apos;s $4.3B loan) kept
                    strictly separate from closed reported debt until settlement.
                  </li>
                </ul>
                <p className="text-[11px] text-slate-500 dark:text-zinc-400 pt-1.5 border-t border-slate-200 dark:border-zinc-800">
                  Note: Legacy CoreWeave delayed-draw term loan coupons (DDTL 1.0–3.0) reflect Q3
                  2026 Form 10-Q reported effective interest rates rather than unverified nominal
                  spread estimates.
                </p>
              </section>

              {/* 3. AI-Capex Share Methodology */}
              <section className="bg-slate-50 dark:bg-[#111216] border border-slate-200 dark:border-zinc-800 rounded-xl p-4 space-y-1.5">
                <h3 className="text-xs font-semibold text-sky-700 dark:text-sky-400">
                  3. AI-Capex Share Methodology (Desk Estimates)
                </h3>
                <p>
                  All <span className="font-mono text-slate-800 dark:text-zinc-100">aiSharePct</span>{' '}
                  weightings are analyst Desk Estimates informed by each issuer&apos;s business mix,
                  capex disclosures, and financing structure (specific filing ratios cited where
                  directly disclosed, such as NVIDIA Data Center revenue)—not audited accounting
                  allocations. Use the summary-strip toggle to switch between{' '}
                  <strong className="text-slate-900 dark:text-zinc-100">Full Par</strong> and{' '}
                  <strong className="text-sky-700 dark:text-sky-400">AI-Capex Share</strong>.
                </p>
              </section>

              {/* 4. Rates & Pricing Limits */}
              <section className="bg-slate-50 dark:bg-[#111216] border border-slate-200 dark:border-zinc-800 rounded-xl p-4 space-y-1.5">
                <h3 className="text-xs font-semibold text-sky-700 dark:text-sky-400">
                  4. Rates &amp; Pricing Limits
                </h3>
                <p>
                  Macro reference rates—<strong className="font-mono">SOFR</strong> ({sofr.toFixed(2)}
                  %) and <strong className="font-mono">UST 10Y</strong> ({ust10y.toFixed(2)}%)—are
                  point-in-time dated desk snapshots (
                  <span className="font-mono">as of {sofrAsOfLabel}</span>), not live feeds.
                  Reference ICE BofA / Bloomberg OAS index comparisons inside bond tearsheets are
                  Manual Desk Benchmarks rather than live licensed vendor index feeds.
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
      <DashboardApp />
    </ErrorBoundary>
  );
}
