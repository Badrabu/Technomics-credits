import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  ChevronUp,
  Columns2,
  FileText,
  LogIn,
  LogOut,
  Monitor,
  Moon,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Sun,
  X,
} from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { useLiveMarketFeed } from './hooks/useLiveMarketFeed';
import { useUpdateStatus } from './hooks/useUpdateStatus';
import { useSession } from './hooks/useSession';
import { usePlan } from './hooks/usePlan';
import { useWatchlist } from './hooks/useWatchlist';
import { HeroScatterPlot } from './components/HeroScatterPlot';
import { SecondaryChartsPanel } from './components/SecondaryChartsPanel';
import { StressTestPanel } from './components/StressTestPanel';
import { CapitalStackBlotter } from './components/CapitalStackBlotter';
import { BondDetailDrawer } from './components/BondDetailDrawer';
import { BondCompareModal } from './components/BondCompareModal';
import { FilingRadarCollapsible } from './components/FilingRadarCollapsible';
import { OverviewView } from './components/OverviewView';
import { BondScreenerView } from './components/BondScreenerView';
import { HistoricalTrendsView } from './components/HistoricalTrendsView';
import { AlertsView } from './components/AlertsView';
import { ProprietaryInsightsView } from './components/ProprietaryInsightsView';
import { SignInModal } from './components/SignInModal';
import { UpgradePrompt } from './components/UpgradePrompt';
import {
  APP_TABS,
  parseAppViewHash,
  toAppViewHash,
  type AppView,
} from './core/routes';
import type { Feature } from './core/entitlements';
import {
  createAlertRuleApi,
  deleteAlertRuleApi,
  fetchAlertRules,
  type WorkerAlertRule,
} from './lib/api';
import type {
  AlertDirection,
  AlertEventDoc,
  AlertMetric,
  AlertRuleDoc,
  AlertSeverity,
  ConvictionStance,
  DeskFocus,
  InsightNoteDoc,
  UserProfileDoc,
} from './contexts/AuthContext';
import {
  FILING_SOURCE_DATE_DEFINITION,
  formatBondCoupon,
  formatShortAsOfDate,
  getBondSourceType,
  type BenchmarkId,
  type BondStructure,
  type CakeLayer,
  type LiveBond,
  type ParViewMode,
  type SubSector,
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

interface StoredLocalNote {
  id: string;
  ownerUid: string;
  bondId: string;
  bondIssuer: string;
  title: string;
  conviction: ConvictionStance;
  targetSpreadBps: number;
  thesis: string;
  createdAtIso: string;
  updatedAtIso: string;
}

function makeNoteTimestamp(iso: string) {
  const date = new Date(iso);
  return {
    toDate: () => (Number.isNaN(date.getTime()) ? new Date() : date),
  };
}

function readUserDeskFocus(userId: string): DeskFocus {
  try {
    const val = window.localStorage.getItem(`technomics_desk_focus_v1_${userId}`);
    if (
      val === 'All AI Credit' ||
      val === 'GPU Financing SPVs' ||
      val === 'Neocloud Compute' ||
      val === 'AI Data Centers' ||
      val === 'Power & Thermal' ||
      val === 'Servers & Optical'
    ) {
      return val;
    }
  } catch {
    // Ignore storage restriction
  }
  return 'All AI Credit';
}

function readUserInsightNotes(userId: string): InsightNoteDoc[] {
  try {
    const raw = window.localStorage.getItem(`technomics_insights_v1_${userId}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item): item is StoredLocalNote => Boolean(item && typeof item === 'object'))
      .map((item) => ({
        id: item.id,
        ownerUid: item.ownerUid,
        bondId: item.bondId,
        bondIssuer: item.bondIssuer,
        title: item.title,
        conviction: item.conviction,
        targetSpreadBps: item.targetSpreadBps,
        thesis: item.thesis,
        createdAt: makeNoteTimestamp(item.createdAtIso),
        updatedAt: makeNoteTimestamp(item.updatedAtIso),
      }));
  } catch {
    return [];
  }
}

function writeUserInsightNotes(userId: string, notes: InsightNoteDoc[]): void {
  try {
    const serialized: StoredLocalNote[] = notes.map((n) => ({
      id: n.id,
      ownerUid: n.ownerUid,
      bondId: n.bondId,
      bondIssuer: n.bondIssuer,
      title: n.title,
      conviction: n.conviction,
      targetSpreadBps: n.targetSpreadBps,
      thesis: n.thesis,
      createdAtIso: n.createdAt?.toDate().toISOString() ?? new Date().toISOString(),
      updatedAtIso: n.updatedAt?.toDate().toISOString() ?? new Date().toISOString(),
    }));
    window.localStorage.setItem(`technomics_insights_v1_${userId}`, JSON.stringify(serialized));
  } catch {
    // Ignore storage restriction
  }
}

function readSavedTheme(): ThemeMode | null {
  try {
    const saved = window.localStorage.getItem('technomics_theme');
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // Ignore storage restriction
  }
  return null;
}

function getSystemTheme(): ThemeMode {
  if (typeof window !== 'undefined' && window.matchMedia) {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  return 'dark';
}

function DashboardApp() {
  const [hasManualTheme, setHasManualTheme] = useState<boolean>(() => readSavedTheme() !== null);
  const [theme, setTheme] = useState<ThemeMode>(() => readSavedTheme() ?? getSystemTheme());
  const [activeView, setActiveView] = useState<AppView>(() =>
    typeof window !== 'undefined' ? parseAppViewHash(window.location.hash) : 'dashboard'
  );
  const [selectedBenchmark, setSelectedBenchmark] = useState<BenchmarkId>('ICE_HY');
  const [screenerCategoryFilter, setScreenerCategoryFilter] = useState<'All' | SubSector>('All');
  const [screenerStructureFilter, setScreenerStructureFilter] = useState<'All' | BondStructure>('All');
  const [screenerViewMode, setScreenerViewMode] = useState<
    'by_structure' | 'by_category' | 'flat'
  >('by_structure');

  const [parViewMode, setParViewMode] = useState<ParViewMode>('full');
  const [selectedIssuerTicker, setSelectedIssuerTicker] = useState<string>('ALL');
  const [selectedLayer, setSelectedLayer] = useState<CakeLayer | null>(null);
  const [selectedCreditTier, setSelectedCreditTier] = useState<'All' | CreditTierBucket>('All');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('All');
  const [searchQuery, setSearchQuery] = useState('');

  const [hoveredBondId, setHoveredBondId] = useState<string | null>(null);
  const [selectedBondId, setSelectedBondId] = useState<string | null>(null);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [isCompareTrayOpen, setIsCompareTrayOpen] = useState(false);
  const [isCompareModalOpen, setIsCompareModalOpen] = useState(false);
  const [isMethodologyOpen, setIsMethodologyOpen] = useState(false);
  const [isMobileFilterOpen, setIsMobileFilterOpen] = useState(false);
  const [isSignInOpen, setIsSignInOpen] = useState(false);
  const [upgradeModalFeature, setUpgradeModalFeature] = useState<Feature | null>(null);
  const [phoneBannerDismissed, setPhoneBannerDismissed] = useState<boolean>(() => {
    try {
      return window.sessionStorage.getItem('technomics_phone_note_dismissed') === '1';
    } catch {
      return false;
    }
  });

  const { me, loading: sessionLoading, signOut } = useSession();
  const { plan, can: canFeature } = usePlan(me?.plan);
  const {
    watchlistIds,
    toggleWatchlist,
    watchlistError,
    clearWatchlistError,
  } = useWatchlist(me);

  const [rawAlertRules, setRawAlertRules] = useState<WorkerAlertRule[]>([]);
  const [persistedEvents] = useState<AlertEventDoc[]>([]);
  const [deskFocus, setDeskFocus] = useState<DeskFocus>('All AI Credit');
  const [insightNotes, setInsightNotes] = useState<InsightNoteDoc[]>([]);

  const navigateTo = useCallback((nextView: AppView) => {
    setActiveView(nextView);
    if (typeof window !== 'undefined') {
      const nextHash = toAppViewHash(nextView);
      if (window.location.hash !== nextHash) {
        window.location.hash = nextHash;
      }
    }
  }, []);

  useEffect(() => {
    const onHashChange = () => {
      setActiveView(parseAppViewHash(window.location.hash));
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    if (!me) {
      setRawAlertRules([]);
      setDeskFocus('All AI Credit');
      setInsightNotes([]);
      return;
    }
    setDeskFocus(readUserDeskFocus(me.id));
    setInsightNotes(readUserInsightNotes(me.id));

    if (!canFeature('alerts')) {
      setRawAlertRules([]);
      return;
    }
    let alive = true;
    fetchAlertRules()
      .then((rules) => {
        if (alive) setRawAlertRules(rules);
      })
      .catch(() => {
        if (alive) setRawAlertRules([]);
      });
    return () => {
      alive = false;
    };
  }, [me?.id, canFeature]);

  const userProfile: UserProfileDoc | null = useMemo(
    () =>
      me
        ? {
            uid: me.id,
            email: me.email,
            displayName: me.email.split('@')[0] || me.email,
            deskFocus,
            role: 'analyst',
          }
        : null,
    [me, deskFocus]
  );

  const noopPersistAlert = useCallback(async () => {}, []);

  // Apply theme class to <html>; only persist to localStorage after manual user toggle
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', theme === 'dark');
    if (hasManualTheme) {
      try {
        window.localStorage.setItem('technomics_theme', theme);
      } catch {
        // Ignore storage restriction
      }
    }
  }, [theme, hasManualTheme]);

  // Follow device prefers-color-scheme automatically until user manually overrides
  useEffect(() => {
    if (hasManualTheme || typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (e: MediaQueryListEvent) => {
      setTheme(e.matches ? 'dark' : 'light');
    };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [hasManualTheme]);

  useEffect(() => {
    if (!isMethodologyOpen && !isMobileFilterOpen && !isCompareTrayOpen && !upgradeModalFeature) {
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsMethodologyOpen(false);
        setIsMobileFilterOpen(false);
        setIsCompareTrayOpen(false);
        setUpgradeModalFeature(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isMethodologyOpen, isMobileFilterOpen, isCompareTrayOpen, upgradeModalFeature]);

  const feedRules: AlertRuleDoc[] = useMemo(
    () =>
      rawAlertRules.map((r) => ({
        id: r.id,
        ownerUid: me?.id ?? '',
        bondId: r.bondId,
        bondLabel: r.bondId,
        metric: r.metric,
        direction: r.direction,
        threshold: r.threshold,
        severity: r.severity,
        enabled: r.enabled,
      })),
    [rawAlertRules, me?.id]
  );

  const {
    bonds,
    isHydrating,
    ratesReady,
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
    compositeMetrics,
    sessionAlerts,
    updateSessionAlertStatus,
  } = useLiveMarketFeed({
    selectedBenchmark,
    parViewMode,
    selectedBondId,
    userRules: feedRules,
    isAuthenticated: Boolean(me),
    onPersistAlert: noopPersistAlert,
  });

  const displayAlertRules: AlertRuleDoc[] = useMemo(
    () =>
      rawAlertRules.map((r) => {
        const bond = bonds.find((b) => b.id === r.bondId);
        const bondLabel = bond
          ? `${bond.ticker} ${formatBondCoupon(bond)} ${bond.maturityYear} — ${bond.issuer}`
          : r.bondId === 'ALL_BONDS'
          ? 'All Monitored Bonds'
          : r.bondId;
        return {
          id: r.id,
          ownerUid: me?.id ?? '',
          bondId: r.bondId,
          bondLabel,
          metric: r.metric,
          direction: r.direction,
          threshold: r.threshold,
          severity: r.severity,
          enabled: r.enabled,
        };
      }),
    [rawAlertRules, bonds, me?.id]
  );

  const openAlertCount = useMemo(
    () => sessionAlerts.filter((a) => a.status === 'open').length,
    [sessionAlerts]
  );

  const handleCreateRule = useCallback(
    async (input: {
      bondId: string;
      bondLabel: string;
      metric: AlertMetric;
      direction: AlertDirection;
      threshold: number;
      severity: AlertSeverity;
    }) => {
      const res = await createAlertRuleApi({
        bondId: input.bondId,
        metric: input.metric,
        direction: input.direction,
        threshold: input.threshold,
        severity: input.severity,
      });
      if (!res.ok) {
        if (res.status === 402) {
          setUpgradeModalFeature('alerts');
        }
        throw new Error(res.error);
      }
      setRawAlertRules((prev) => [res.rule, ...prev]);
    },
    []
  );

  const handleToggleRule = useCallback(async (ruleId: string, nextEnabled: boolean) => {
    setRawAlertRules((prev) =>
      prev.map((r) => (r.id === ruleId ? { ...r, enabled: nextEnabled } : r))
    );
  }, []);

  const handleDeleteRule = useCallback(async (ruleId: string) => {
    const ok = await deleteAlertRuleApi(ruleId);
    if (ok) {
      setRawAlertRules((prev) => prev.filter((r) => r.id !== ruleId));
    }
  }, []);

  const handleUpdateDeskFocus = useCallback(
    async (focus: DeskFocus) => {
      setDeskFocus(focus);
      if (me) {
        try {
          window.localStorage.setItem(`technomics_desk_focus_v1_${me.id}`, focus);
        } catch {
          // Ignore storage restriction
        }
      }
    },
    [me]
  );

  const handleCreateNote = useCallback(
    async (input: {
      bondId: string;
      bondIssuer: string;
      title: string;
      conviction: ConvictionStance;
      targetSpreadBps: number;
      thesis: string;
    }) => {
      if (!me) return;
      const nowIso = new Date().toISOString();
      const created: InsightNoteDoc = {
        id: `note-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        ownerUid: me.id,
        bondId: input.bondId,
        bondIssuer: input.bondIssuer,
        title: input.title,
        conviction: input.conviction,
        targetSpreadBps: input.targetSpreadBps,
        thesis: input.thesis,
        createdAt: makeNoteTimestamp(nowIso),
        updatedAt: makeNoteTimestamp(nowIso),
      };
      setInsightNotes((prev) => {
        const next = [created, ...prev];
        writeUserInsightNotes(me.id, next);
        return next;
      });
    },
    [me]
  );

  const handleUpdateNote = useCallback(
    async (
      noteId: string,
      input: {
        title: string;
        conviction: ConvictionStance;
        targetSpreadBps: number;
        thesis: string;
      }
    ) => {
      if (!me) return;
      const nowIso = new Date().toISOString();
      setInsightNotes((prev) => {
        const next = prev.map((n) =>
          n.id === noteId
            ? {
                ...n,
                title: input.title,
                conviction: input.conviction,
                targetSpreadBps: input.targetSpreadBps,
                thesis: input.thesis,
                updatedAt: makeNoteTimestamp(nowIso),
              }
            : n
        );
        writeUserInsightNotes(me.id, next);
        return next;
      });
    },
    [me]
  );

  const handleDeleteNote = useCallback(
    async (noteId: string) => {
      if (!me) return;
      setInsightNotes((prev) => {
        const next = prev.filter((n) => n.id !== noteId);
        writeUserInsightNotes(me.id, next);
        return next;
      });
    },
    [me]
  );

  const updateStatus = useUpdateStatus();
  const sofrAsOfLabel = formatShortAsOfDate(macroBenchmarks.sofr_as_of);
  const ust10yAsOfLabel = formatShortAsOfDate(macroBenchmarks.ust10y_as_of);
  const sofrText = ratesReady ? `${sofr.toFixed(2)}%` : '…';
  const ust10yText = ratesReady ? `${ust10y.toFixed(2)}%` : '…';
  const sofrAsOfText = ratesReady ? ` (as of ${sofrAsOfLabel})` : '';
  const ust10yAsOfText = ratesReady ? ` (as of ${ust10yAsOfLabel})` : '';

  // Full-universe totals computed directly from data (never hardcoded in Methodology text)
  const universeTotals = useMemo(() => {
    let closedM = 0;
    let pendingM = 0;
    let closedCount = 0;
    let pendingCount = 0;
    for (const b of bonds) {
      if (b.dealStatus === 'Pending Syndication') {
        pendingM += b.issueSizeM;
        pendingCount += 1;
      } else {
        closedM += b.issueSizeM;
        closedCount += 1;
      }
    }
    return {
      closedParB: closedM / 1000,
      pendingParB: pendingM / 1000,
      closedCount,
      pendingCount,
    };
  }, [bonds]);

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

  const selectedIssuerLabel = useMemo(() => {
    if (selectedIssuerTicker === 'ALL') return null;
    return issuerOptions.find((o) => o.ticker === selectedIssuerTicker)?.name ?? selectedIssuerTicker;
  }, [selectedIssuerTicker, issuerOptions]);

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
        if (next.length === 0) setIsCompareTrayOpen(false);
        return next;
      }
      if (prev.length >= 4) return prev;
      return [...prev, bondId];
    });
  }, []);

  const handleClearCompare = useCallback(() => {
    setCompareIds([]);
    setIsCompareModalOpen(false);
    setIsCompareTrayOpen(false);
  }, []);

  const handleToggleTheme = useCallback(() => {
    setHasManualTheme(true);
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const handleDismissPhoneBanner = useCallback(() => {
    setPhoneBannerDismissed(true);
    try {
      window.sessionStorage.setItem('technomics_phone_note_dismissed', '1');
    } catch {
      // Ignore storage restriction
    }
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-[#09090b] dark:text-zinc-100 flex flex-col overflow-x-hidden">
      <a
        href="#main-dashboard"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:px-3 focus:py-2 focus:bg-sky-600 focus:text-white focus:rounded-lg text-xs font-semibold"
      >
        Skip to dashboard
      </a>

      {/* 1. Compact Top Bar */}
      <header className="sticky top-0 z-30 bg-white/95 dark:bg-[#09090b]/95 backdrop-blur-sm border-b border-slate-200 dark:border-zinc-800">
        <div className="max-w-[1440px] mx-auto px-3 sm:px-6 py-2 flex items-start sm:items-center justify-between gap-2.5">
          <div className="min-w-0 flex-1 flex flex-col sm:flex-row sm:flex-wrap sm:items-baseline sm:gap-x-2.5 sm:gap-y-0.5">
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
              <h1 className="text-sm sm:text-base font-bold tracking-tight text-slate-900 dark:text-zinc-100">
                TECHNOMICS
              </h1>
              <span className="text-xs font-medium text-sky-700 dark:text-sky-400 leading-snug">
                AI Capital Stack Monitor
              </span>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-zinc-400 leading-snug">
              Curated {bonds.length}-issue desk sample, not the full market
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {me ? (
              <div className="inline-flex items-center gap-1.5 min-h-[34px] pl-2.5 pr-1.5 rounded-lg bg-slate-100 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 text-xs">
                <span
                  className="hidden sm:inline max-w-[150px] truncate text-slate-700 dark:text-zinc-200 font-medium"
                  title={me.email}
                >
                  {me.email}
                </span>
                <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-semibold uppercase bg-sky-100 dark:bg-sky-950/70 text-sky-800 dark:text-sky-300 border border-sky-200 dark:border-sky-800">
                  {plan}
                </span>
                <button
                  type="button"
                  onClick={() => void signOut()}
                  aria-label="Sign out"
                  title="Sign out"
                  className="inline-flex items-center justify-center p-1.5 rounded text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white transition-colors"
                >
                  <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            ) : !sessionLoading ? (
              <button
                type="button"
                onClick={() => setIsSignInOpen(true)}
                className="inline-flex items-center gap-1.5 min-h-[34px] px-3 rounded-lg bg-sky-600 dark:bg-sky-400 text-white dark:text-zinc-950 text-xs font-semibold hover:bg-sky-700 dark:hover:bg-sky-300 transition-colors whitespace-nowrap shrink-0"
              >
                <LogIn className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Sign in</span>
              </button>
            ) : null}

            <button
              type="button"
              onClick={handleToggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              className="inline-flex items-center justify-center min-w-[34px] min-h-[34px] px-2 rounded-lg bg-slate-100 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 text-slate-700 dark:text-zinc-300 hover:text-slate-900 dark:hover:text-white transition-colors"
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
              className="inline-flex items-center gap-1.5 min-h-[34px] px-3 text-xs font-medium text-slate-800 dark:text-zinc-100 bg-white dark:bg-[#111216] border border-slate-200 dark:border-zinc-800 hover:border-slate-300 dark:hover:border-zinc-700 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <BookOpen className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" aria-hidden="true" />
              <span className="hidden sm:inline">Methodology &amp; Data Limits</span>
              <span className="sm:hidden">Methodology</span>
            </button>
          </div>
        </div>

        {/* 6-Tab Workspace Navigation */}
        <div className="max-w-[1440px] mx-auto px-3 sm:px-6 border-t border-slate-100 dark:border-zinc-800/80 overflow-x-auto">
          <nav
            role="tablist"
            aria-label="Workspace views"
            className="flex items-center gap-1 sm:gap-2 min-w-max"
          >
            {APP_TABS.map((tab) => {
              const active = activeView === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => navigateTo(tab.id)}
                  className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 text-xs border-b-2 transition-colors whitespace-nowrap ${
                    active
                      ? 'border-sky-600 dark:border-sky-400 text-sky-700 dark:text-sky-400 font-semibold'
                      : 'border-transparent text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-100 font-medium'
                  }`}
                >
                  <span>{tab.label}</span>
                  {tab.id === 'alerts' && openAlertCount > 0 && (
                    <span className="px-1.5 py-0.5 text-[10px] font-mono rounded-full bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                      {openAlertCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main
        id="main-dashboard"
        className="flex-1 max-w-[1440px] w-full mx-auto px-3 sm:px-6 py-3 space-y-3.5 pb-12"
      >
        {activeView === 'dashboard' && (
          <>
            {/* Dismissible Phone-Only Advisory Note */}
        {!phoneBannerDismissed && (
          <div
            role="note"
            className="md:hidden flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-sky-50 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-800/60 text-xs text-sky-900 dark:text-sky-200"
          >
            <div className="flex items-center gap-2 min-w-0">
              <Monitor className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400 shrink-0" aria-hidden="true" />
              <span>Best viewed on desktop for the full chart and stress test.</span>
            </div>
            <button
              type="button"
              onClick={handleDismissPhoneBanner}
              aria-label="Dismiss desktop recommendation"
              className="p-1 rounded-md text-sky-700 dark:text-sky-300 hover:bg-sky-100 dark:hover:bg-sky-900/40 shrink-0"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        )}

        {/* 2. Compact Summary Strip */}
        <section
          aria-label="Portfolio Summary and Macro Snapshots"
          className="bg-white dark:bg-[#111216] border border-slate-200 dark:border-zinc-800 rounded-xl px-3 sm:px-4 py-2 sm:py-2.5 space-y-1.5 sm:space-y-2"
        >
          <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-2">
            {/* 5 Core Figures */}
            <div className="grid grid-cols-3 sm:grid-cols-3 lg:grid-cols-5 gap-x-3 sm:gap-x-5 gap-y-1.5 flex-1">
              <div>
                <div className="text-[10.5px] text-slate-500 dark:text-zinc-400">
                  {parViewMode === 'ai_capex' ? 'Closed AI-Share Par' : 'Closed Par'}
                </div>
                <div
                  className={`text-base font-bold font-mono tabular-nums ${
                    parViewMode === 'ai_capex'
                      ? 'text-sky-700 dark:text-sky-400'
                      : 'text-slate-900 dark:text-zinc-100'
                  }`}
                >
                  ${summaryStats.closedParB.toFixed(1)}B
                </div>
              </div>

              <div>
                <div className="text-[10.5px] text-slate-500 dark:text-zinc-400">
                  Pending Syndication
                </div>
                <div className="text-base font-bold font-mono tabular-nums text-amber-700 dark:text-amber-300">
                  ${summaryStats.pendingParB.toFixed(1)}B
                  <span className="ml-1 text-[10.5px] font-normal text-slate-500 dark:text-zinc-400">
                    ({summaryStats.pendingCount})
                  </span>
                </div>
              </div>

              <div>
                <div className="text-[10.5px] text-slate-500 dark:text-zinc-400">Issues</div>
                <div className="text-base font-bold font-mono tabular-nums text-slate-900 dark:text-zinc-100">
                  {summaryStats.filteredCount}
                  {summaryStats.filteredCount !== bonds.length && (
                    <span className="text-[11px] font-normal text-slate-500 dark:text-zinc-400 ml-1">
                      / {bonds.length}
                    </span>
                  )}
                </div>
              </div>

              <div>
                <div className="text-[10.5px] text-slate-500 dark:text-zinc-400">
                  Avg. Yield (YTW)
                </div>
                <div className="text-base font-bold font-mono tabular-nums text-slate-900 dark:text-zinc-100">
                  {summaryStats.weightedYtw.toFixed(2)}%
                </div>
              </div>

              <div>
                <div className="text-[10.5px] text-slate-500 dark:text-zinc-400">
                  Avg. Spread (OAS)
                </div>
                <div className="text-base font-bold font-mono tabular-nums text-slate-900 dark:text-zinc-100">
                  {summaryStats.weightedOas}{' '}
                  <span className="text-[11px] font-normal text-slate-500 dark:text-zinc-400">
                    bps
                  </span>
                </div>
              </div>
            </div>

            {/* Right: Full Par vs AI-Capex Share Toggle */}
            <div className="flex items-center xl:border-l border-slate-200 dark:border-zinc-800 xl:pl-3.5 pt-1.5 xl:pt-0 border-t xl:border-t-0">
              <div
                role="group"
                aria-label="Par attribution basis"
                className="inline-flex items-center p-0.5 bg-slate-100 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-lg"
              >
                <button
                  type="button"
                  onClick={() => setParViewMode('full')}
                  aria-pressed={parViewMode === 'full'}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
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
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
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
          <div className="pt-1.5 border-t border-slate-100 dark:border-zinc-800/80 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono tabular-nums text-slate-500 dark:text-zinc-400">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <span>
                SOFR <strong className="text-slate-800 dark:text-zinc-200">{sofrText}</strong>
                {sofrAsOfText}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                UST 10Y{' '}
                <strong className="text-slate-800 dark:text-zinc-200">{ust10yText}</strong>
                {ust10yAsOfText}
              </span>
              <span aria-hidden="true" className="hidden sm:inline">
                ·
              </span>
              <span className="hidden sm:inline">
                Pending Syndication kept separate from closed totals
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span>
                {updateStatus ? updateStatus.ratesLabel : `Data as of ${macroBenchmarks.lastDataSync}`}
              </span>
              {updateStatus?.staleWarning && (
                <span
                  role="status"
                  className="inline-flex items-center gap-1 rounded-full bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800/60 px-2 py-0.5 text-[10.5px] font-medium text-amber-800 dark:text-amber-300"
                >
                  <AlertTriangle className="w-3 h-3 shrink-0" aria-hidden="true" />
                  <span>{updateStatus.staleWarning}</span>
                </span>
              )}
            </div>
          </div>
        </section>

        {/* 3. Unified Compact Filter Bar (with inline Compare chip so nothing fixed covers charts or blotter) */}
        <section
          aria-label="Filter bonds across charts and table"
          className="relative bg-white dark:bg-[#111216] border border-slate-200 dark:border-zinc-800 rounded-xl px-3 sm:px-3.5 py-2"
        >
          {/* Mobile Bar: Search + Filter Sheet Trigger + Inline Compare Chip */}
          <div className="flex md:hidden items-center gap-2">
            <div className="relative flex-1 min-w-0">
              <Search
                className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search issuer, ticker…"
                aria-label="Search bonds"
                className="w-full h-9 pl-8 pr-2.5 rounded-lg bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 text-xs text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 focus:border-sky-500"
              />
            </div>
            <button
              type="button"
              onClick={() => setIsMobileFilterOpen(true)}
              className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg bg-slate-100 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 text-xs font-medium text-slate-800 dark:text-zinc-100 whitespace-nowrap shrink-0"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
              <span>Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}</span>
            </button>
            {compareIds.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  if (compareIds.length >= 2) {
                    setIsCompareTrayOpen(false);
                    setIsCompareModalOpen(true);
                  } else {
                    setIsCompareTrayOpen((prev) => !prev);
                  }
                }}
                className="inline-flex items-center gap-1 h-9 px-2.5 rounded-lg bg-sky-600 dark:bg-sky-400 text-white dark:text-zinc-950 text-xs font-semibold whitespace-nowrap shrink-0"
              >
                <Columns2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>({compareIds.length}/4)</span>
              </button>
            )}
          </div>

          {/* Desktop Single-Row Filter Bar */}
          <div className="hidden md:flex flex-wrap items-center gap-2">
            <label className="sr-only" htmlFor="filter-issuer">
              Filter by issuer
            </label>
            <select
              id="filter-issuer"
              value={selectedIssuerTicker}
              onChange={(e) => setSelectedIssuerTicker(e.target.value)}
              className="h-8 px-2.5 rounded-lg bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 text-xs text-slate-800 dark:text-zinc-100 focus:border-sky-500 max-w-[205px]"
            >
              <option value="ALL">All Issuers ({issuerOptions.length})</option>
              {issuerOptions.map((opt) => (
                <option key={opt.ticker} value={opt.ticker}>
                  {opt.name} ({opt.count})
                </option>
              ))}
            </select>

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
              className="h-8 px-2.5 rounded-lg bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 text-xs text-slate-800 dark:text-zinc-100 focus:border-sky-500"
            >
              <option value="ALL">All Layers (L1–L5)</option>
              {LAYER_LIST.map((l) => (
                <option key={l.layer} value={String(l.layer)}>
                  {l.code} · {l.label}
                </option>
              ))}
            </select>

            <label className="sr-only" htmlFor="filter-tier">
              Filter by credit tier
            </label>
            <select
              id="filter-tier"
              value={selectedCreditTier}
              onChange={(e) =>
                setSelectedCreditTier(e.target.value as 'All' | CreditTierBucket)
              }
              className="h-8 px-2.5 rounded-lg bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 text-xs text-slate-800 dark:text-zinc-100 focus:border-sky-500"
            >
              <option value="All">All Credit Tiers</option>
              {CREDIT_TIER_LIST.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.label}
                </option>
              ))}
            </select>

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
                    className={`px-2.5 py-0.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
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

            <div className="relative flex-1 min-w-[180px]">
              <Search
                className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search issuer, ticker, CUSIP…"
                aria-label="Search bonds"
                className="w-full h-8 pl-8 pr-3 rounded-lg bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 text-xs text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 focus:border-sky-500"
              />
            </div>

            {selectedIssuerTicker !== 'ALL' && (
              <button
                type="button"
                onClick={() => setSelectedIssuerTicker('ALL')}
                className="inline-flex items-center gap-1 h-8 px-2.5 text-xs font-medium text-sky-800 dark:text-sky-300 bg-sky-50 dark:bg-sky-400/15 border border-sky-300 dark:border-sky-400/50 rounded-lg hover:bg-sky-100 dark:hover:bg-sky-400/25 transition-colors whitespace-nowrap"
              >
                <span>Issuer: {selectedIssuerLabel}</span>
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}

            {activeFilterCount > 0 && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="inline-flex items-center gap-1 h-8 px-2.5 text-xs font-medium text-slate-700 dark:text-zinc-200 bg-slate-100 dark:bg-zinc-900 hover:bg-slate-200 dark:hover:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg transition-colors whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" aria-hidden="true" />
                <span>Clear filters</span>
              </button>
            )}

            {/* Inline Compare Chip (never covers chart, treemap, or blotter) */}
            {compareIds.length > 0 && (
              <div className="inline-flex items-center h-8 rounded-lg bg-sky-50 dark:bg-sky-400/15 border border-sky-300 dark:border-sky-400/50 overflow-hidden shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    if (compareIds.length >= 2) {
                      setIsCompareTrayOpen(false);
                      setIsCompareModalOpen(true);
                    } else {
                      setIsCompareTrayOpen((prev) => !prev);
                    }
                  }}
                  className="inline-flex items-center gap-1.5 h-full px-2.5 text-xs font-semibold text-sky-800 dark:text-sky-300 hover:bg-sky-100 dark:hover:bg-sky-400/25 transition-colors whitespace-nowrap"
                >
                  <Columns2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Compare ({compareIds.length}/4)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsCompareTrayOpen((prev) => !prev)}
                  aria-expanded={isCompareTrayOpen}
                  aria-label={
                    isCompareTrayOpen ? 'Collapse selected compare list' : 'Manage selected bonds'
                  }
                  className="h-full px-1.5 border-l border-sky-200 dark:border-sky-400/30 text-sky-700 dark:text-sky-300 hover:bg-sky-100 dark:hover:bg-sky-400/25 transition-colors"
                >
                  <ChevronUp
                    className={`w-3.5 h-3.5 transition-transform ${
                      isCompareTrayOpen ? '' : 'rotate-180'
                    }`}
                    aria-hidden="true"
                  />
                </button>
              </div>
            )}
          </div>

          {/* Inline Anchored Compare Tray (only when user opens it) */}
          {compareIds.length > 0 && isCompareTrayOpen && (
            <div
              role="region"
              aria-label="Compare selected bonds"
              className="mt-2 pt-2 border-t border-slate-200 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-2 text-xs"
            >
              <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                <span className="font-medium text-slate-600 dark:text-zinc-300 mr-1">
                  Compare ({compareIds.length}/4):
                </span>
                {comparedBonds.map((b) => (
                  <span
                    key={b.id}
                    className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md bg-slate-100 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 font-mono text-[11px] text-slate-800 dark:text-zinc-200"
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
                      className="text-slate-400 hover:text-slate-900 dark:hover:text-white"
                    >
                      <X className="w-3 h-3" aria-hidden="true" />
                    </button>
                  </span>
                ))}
                {compareIds.length < 2 && (
                  <span className="text-[11px] text-slate-500 dark:text-zinc-400">
                    Select 1–3 more bonds to compare side-by-side
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={handleClearCompare}
                  className="px-2.5 py-1 text-xs font-medium text-slate-600 dark:text-zinc-300 bg-slate-100 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-md hover:text-slate-900 dark:hover:text-white transition-colors"
                >
                  Clear
                </button>
                <button
                  type="button"
                  disabled={compareIds.length < 2}
                  onClick={() => {
                    setIsCompareTrayOpen(false);
                    setIsCompareModalOpen(true);
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-md transition-colors ${
                    compareIds.length >= 2
                      ? 'bg-sky-600 dark:bg-sky-400 text-white dark:text-zinc-950 hover:bg-sky-700 dark:hover:bg-sky-300'
                      : 'bg-slate-200 dark:bg-zinc-800 text-slate-400 dark:text-zinc-500 cursor-not-allowed'
                  }`}
                >
                  <Columns2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Open Side-by-Side</span>
                </button>
              </div>
            </div>
          )}
        </section>

        {/* 4. First-Screen Hero Row: Scatter Plot (~68%) + Stress Test Panel (~32%) on Desktop; Stacked on Phone */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 lg:items-stretch">
          <div className="lg:col-span-8 min-w-0 lg:flex lg:flex-col">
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
              onResetFilters={handleResetFilters}
            />
          </div>

          <div className="lg:col-span-4 flex flex-col">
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

        {/* 5. Secondary Tabbed Analytics (Full Width for clear Treemap & Maturity Wall labels) */}
        <SecondaryChartsPanel
          bonds={filteredBonds}
          parViewMode={parViewMode}
          theme={theme}
          selectedLayer={selectedLayer}
          selectedIssuerTicker={selectedIssuerTicker}
          selectedIssuerLabel={selectedIssuerLabel}
          onSelectLayer={setSelectedLayer}
          onSelectIssuerTicker={setSelectedIssuerTicker}
          onResetFilters={handleResetFilters}
        />

        {/* 6. Sortable, Sticky-Headed Blotter Table (20-card paginated on mobile) */}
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
          </>
        )}

        {activeView === 'overview' && (
          <div className="rounded-xl bg-slate-50 text-slate-900 border border-slate-200 dark:border-zinc-800 p-4 sm:p-5">
            <OverviewView
              bonds={bonds}
              activeBenchmark={activeBenchmark}
              selectedBenchmark={selectedBenchmark}
              onSelectBenchmark={setSelectedBenchmark}
              ust10y={ust10y}
              compositeMetrics={compositeMetrics}
              openAlertCount={openAlertCount}
              onSelectBond={(bond) => setSelectedBondId(bond.id)}
              onNavigate={(tab) => navigateTo(tab)}
              onInspectCategory={(category) => {
                setScreenerCategoryFilter(category);
                setScreenerStructureFilter('All');
                setScreenerViewMode('by_category');
                navigateTo('screener');
              }}
              onInspectStructure={(structure) => {
                setScreenerStructureFilter(structure);
                setScreenerCategoryFilter('All');
                setScreenerViewMode('by_structure');
                navigateTo('screener');
              }}
              onSimulateShock={() => {
                navigateTo('dashboard');
                applyStressScenario('gpu_obsolescence', { scope: 'market' });
              }}
            />
          </div>
        )}

        {activeView === 'screener' && (
          <div className="space-y-3">
            {watchlistError && (
              <div
                role="alert"
                className="flex items-center justify-between gap-2 px-4 py-2.5 rounded-lg bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800/70 text-xs text-amber-900 dark:text-amber-200"
              >
                <span>{watchlistError}</span>
                <button
                  type="button"
                  onClick={clearWatchlistError}
                  aria-label="Dismiss watchlist message"
                  className="p-1 rounded hover:bg-amber-100 dark:hover:bg-amber-900/40"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
            <div className="rounded-xl bg-slate-50 text-slate-900 border border-slate-200 dark:border-zinc-800 p-4 sm:p-5">
              <BondScreenerView
                bonds={bonds}
                activeBenchmark={activeBenchmark}
                initialCategoryFilter={screenerCategoryFilter}
                initialStructureFilter={screenerStructureFilter}
                initialViewMode={screenerViewMode}
                watchlistIds={watchlistIds}
                isAuthenticated={Boolean(me)}
                onToggleWatchlist={(bondId) => void toggleWatchlist(bondId)}
                onRequestSignIn={() => setIsSignInOpen(true)}
                onSelectBond={(bond) => setSelectedBondId(bond.id)}
                canExportCsv={canFeature('csv_export')}
                onUpgradeCsv={() => setUpgradeModalFeature('csv_export')}
              />
            </div>
          </div>
        )}

        {activeView === 'trends' && (
          <div className="rounded-xl bg-slate-50 text-slate-900 border border-slate-200 dark:border-zinc-800 p-4 sm:p-5">
            <HistoricalTrendsView
              bonds={bonds}
              activeBenchmark={activeBenchmark}
              selectedBenchmark={selectedBenchmark}
              onSelectBenchmark={setSelectedBenchmark}
              onSelectBond={(bond) => setSelectedBondId(bond.id)}
            />
          </div>
        )}

        {activeView === 'alerts' && (
          canFeature('alerts') ? (
            <div className="rounded-xl bg-[#090D16] text-slate-100 border border-slate-800 p-4 sm:p-5">
              <AlertsView
                bonds={bonds}
                pendingDeals={pendingDeals}
                preselectedBondId={selectedBondId}
                isAuthenticated={Boolean(me)}
                userRules={displayAlertRules}
                persistedEvents={persistedEvents}
                sessionAlerts={sessionAlerts}
                onRequestSignIn={() => setIsSignInOpen(true)}
                onCreateRule={handleCreateRule}
                onToggleRule={handleToggleRule}
                onDeleteRule={handleDeleteRule}
                onUpdatePersistedEvent={async () => {}}
                onDeletePersistedEvent={async () => {}}
                onUpdateSessionAlert={updateSessionAlertStatus}
                onMarkFilingReviewed={markFilingReviewed}
                onSimulateShock={(bondId) => {
                  if (bondId) setSelectedBondId(bondId);
                  navigateTo('dashboard');
                  applyStressScenario(
                    'gpu_obsolescence',
                    bondId ? { scope: 'selected', targetBondId: bondId } : { scope: 'market' }
                  );
                }}
                onSelectBondById={(bondId) => setSelectedBondId(bondId)}
              />
            </div>
          ) : (
            <UpgradePrompt
              feature="alerts"
              plan={plan}
              isSignedIn={Boolean(me)}
              onRequestSignIn={() => setIsSignInOpen(true)}
            />
          )
        )}

        {activeView === 'insights' && (
          !me ? (
            <div className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#111216] p-6 sm:p-8 max-w-2xl mx-auto shadow-xs space-y-3">
              <div className="flex items-start gap-3.5">
                <div className="w-10 h-10 rounded-lg bg-sky-50 dark:bg-sky-950/60 border border-sky-200 dark:border-sky-800/70 flex items-center justify-center shrink-0">
                  <FileText className="w-5 h-5 text-sky-700 dark:text-sky-400" aria-hidden="true" />
                </div>
                <div className="space-y-2">
                  <h2 className="text-lg font-semibold text-slate-900 dark:text-zinc-100">
                    Proprietary Credit Insights &amp; Memos
                  </h2>
                  <p className="text-sm text-slate-600 dark:text-zinc-300 leading-relaxed">
                    Sign in with your email magic link to log private credit memos, track desk
                    conviction stances, and inspect the issuer recovery matrix.
                  </p>
                  <button
                    type="button"
                    onClick={() => setIsSignInOpen(true)}
                    className="inline-flex items-center gap-1.5 h-9 px-4 rounded-lg bg-sky-600 dark:bg-sky-400 text-white dark:text-zinc-950 text-xs font-semibold hover:bg-sky-700 dark:hover:bg-sky-300 transition-colors"
                  >
                    <LogIn className="w-3.5 h-3.5" aria-hidden="true" />
                    Sign in with Email
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="rounded-xl bg-[#090D16] text-slate-100 border border-slate-800 p-4 sm:p-5 space-y-3">
              <p className="text-[11px] text-slate-400 border-b border-slate-800 pb-2">
                Signed in as <strong className="text-slate-200">{me.email}</strong>. Private
                memos and desk focus are saved locally in this browser.
              </p>
              <ProprietaryInsightsView
                bonds={bonds}
                preselectedBondId={selectedBondId}
                isAuthenticated={Boolean(me)}
                authBusy={sessionLoading}
                profile={userProfile}
                insightNotes={insightNotes}
                onSignIn={async () => setIsSignInOpen(true)}
                onUpdateDeskFocus={handleUpdateDeskFocus}
                onCreateNote={handleCreateNote}
                onUpdateNote={handleUpdateNote}
                onDeleteNote={handleDeleteNote}
                onSelectBond={(bond) => setSelectedBondId(bond.id)}
              />
            </div>
          )
        )}
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#09090b] px-4 sm:px-6 py-3">
        <div className="max-w-[1440px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] font-mono text-slate-500 dark:text-zinc-400">
          <span>
            TECHNOMICS by Badrdeen · Curated {bonds.length}-issue desk sample ·{' '}
            {macroBenchmarks.fedMacro.reportLabel}
          </span>
          <span className="tabular-nums text-center sm:text-right">
            SOFR {sofrText}
            {sofrAsOfText} · UST 10Y {ust10yText}
            {ust10yAsOfText}
          </span>
        </div>
        {updateStatus && (
          <div className="max-w-[1440px] mx-auto flex justify-center pt-1.5">
            <p
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-mono ${
                updateStatus.staleWarning
                  ? 'border-amber-200 dark:border-amber-800/60 bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300'
                  : 'border-slate-200 dark:border-zinc-800 text-slate-500 dark:text-zinc-400'
              }`}
            >
              {updateStatus.staleWarning && (
                <AlertTriangle className="w-3 h-3 shrink-0" aria-hidden="true" />
              )}
              <span>
                {updateStatus.chipText}
                {updateStatus.staleWarning ? ` · ${updateStatus.staleWarning}` : ''}
              </span>
            </p>
          </div>
        )}
      </footer>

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
              {/* 1. Sample Scope vs. Market Total (dynamically computed par) */}
              <section className="bg-slate-50 dark:bg-[#111216] border border-slate-200 dark:border-zinc-800 rounded-xl p-4 space-y-1.5">
                <h3 className="text-xs font-semibold text-sky-700 dark:text-sky-400">
                  1. Sample Scope vs. Market Total
                </h3>
                <p>
                  The{' '}
                  <strong className="text-slate-900 dark:text-zinc-100 font-mono tabular-nums">
                    ${universeTotals.closedParB.toFixed(1)}B
                  </strong>{' '}
                  closed reported debt plus{' '}
                  <strong className="text-amber-700 dark:text-amber-300 font-mono tabular-nums">
                    ${universeTotals.pendingParB.toFixed(1)}B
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

              {/* 2. Source Hierarchy & Filing / Source Date Definition */}
              <section className="bg-slate-50 dark:bg-[#111216] border border-slate-200 dark:border-zinc-800 rounded-xl p-4 space-y-2">
                <h3 className="text-xs font-semibold text-sky-700 dark:text-sky-400">
                  2. Source Hierarchy &amp; Filing / Source Date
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
                    relations disclosures (tagged <span className="font-mono">IR / press source</span>).
                  </li>
                  <li>
                    <strong className="font-mono text-amber-700 dark:text-amber-300">
                      Press-Reported (Syndication — No 8-K Yet) ({sourceTypeCounts.pressCount}):
                    </strong>{' '}
                    In-market syndicated facilities (such as CoreWeave&apos;s $4.3B loan) kept
                    strictly separate from closed reported debt until settlement.
                  </li>
                </ul>
                <p className="text-[11px] text-slate-600 dark:text-zinc-300 pt-1.5 border-t border-slate-200 dark:border-zinc-800">
                  <strong className="text-slate-900 dark:text-zinc-100">
                    Filing / Source Date:
                  </strong>{' '}
                  {FILING_SOURCE_DATE_DEFINITION} Closed rows whose Filing / Source Date is older
                  than 90 days are flagged{' '}
                  <span className="font-mono text-amber-700 dark:text-amber-300">Stale (&gt;90d)</span>.
                </p>
                <p className="text-[11px] text-slate-500 dark:text-zinc-400">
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
                  4. Rates, Modeled Stress &amp; Pricing Limits
                </h3>
                <p>
                  Macro reference rates—<strong className="font-mono">SOFR</strong> ({sofrText}
                  ) from the NY Fed and{' '}
                  <strong className="font-mono">US Treasury 2Y/5Y/10Y/30Y</strong> yields (10Y:{' '}
                  {ust10yText}) from FRED—refresh automatically every weekday as dated snapshots (
                  <span className="font-mono">
                    {ratesReady ? `as of ${sofrAsOfLabel}` : 'loading'}
                  </span>
                  ), not live feeds. Clean bond dollar prices and 1D moves are{' '}
                  <strong className="text-slate-900 dark:text-zinc-100">
                    Rate-Adjusted Desk Marks
                  </strong>{' '}
                  repriced daily from maturity-matched Treasury curve shifts (via
                  duration/convexity) and SOFR resets—not FINRA TRACE execution quotes. Stress test
                  outputs are synthetic modeled scenarios, and reference ICE BofA / Bloomberg OAS
                  index comparisons inside bond tearsheets are Manual Desk Benchmarks.
                </p>
              </section>
            </div>
          </div>
        </div>
      )}

      {upgradeModalFeature && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-label="Upgrade required"
          onClick={() => setUpgradeModalFeature(null)}
        >
          <div className="relative w-full max-w-2xl" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              onClick={() => setUpgradeModalFeature(null)}
              aria-label="Close upgrade prompt"
              className="absolute top-3 right-3 z-10 p-1.5 rounded-lg text-slate-500 dark:text-zinc-400 hover:bg-slate-100 dark:hover:bg-zinc-900"
            >
              <X className="w-4 h-4" />
            </button>
            <UpgradePrompt
              feature={upgradeModalFeature}
              plan={plan}
              isSignedIn={Boolean(me)}
              onRequestSignIn={() => {
                setUpgradeModalFeature(null);
                setIsSignInOpen(true);
              }}
            />
          </div>
        </div>
      )}

      <SignInModal open={isSignInOpen} onClose={() => setIsSignInOpen(false)} />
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
