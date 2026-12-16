import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import {
  AI_BOND_UNIVERSE,
  BENCHMARKS,
  DEFAULT_MACRO_BENCHMARKS,
  formatBondCoupon,
  parseBondsJson,
  parseMacroBenchmarksJson,
  type BenchmarkId,
  type BenchmarkSpec,
  type BondStatic,
  type CakeLayer,
  type LiveBenchmark,
  type LiveBond,
  type MacroBenchmarksPayload,
  type ParViewMode,
} from '../data/bondUniverse';
import {
  markBondDaily,
  parseRatesHistoryJson,
  pickPriorRateCurve,
  type RateCurveSnapshot,
  type RatesHistoryRow,
} from '../core/dailyMarking';
import type { AlertRuleDoc, AlertSeverity } from '../contexts/AuthContext';

export interface PendingDealFiling {
  id: string;
  issuer: string;
  filingType: string;
  filedDate: string;
  headline: string;
  sourceUrl: string;
  suggestedLayer: CakeLayer;
  status: 'new' | 'reviewed';
}

const REVIEWED_FILINGS_STORAGE_KEY = 'technomics_reviewed_filings_v1';

function isSafeExternalUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function readReviewedFilingIds(): Set<string> {
  try {
    const raw = window.localStorage.getItem(REVIEWED_FILINGS_STORAGE_KEY);
    if (!raw) return new Set();
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return new Set();
    return new Set(parsed.filter((v): v is string => typeof v === 'string'));
  } catch {
    return new Set();
  }
}

function persistReviewedFilingId(id: string): void {
  try {
    const existing = readReviewedFilingIds();
    existing.add(id);
    window.localStorage.setItem(REVIEWED_FILINGS_STORAGE_KEY, JSON.stringify([...existing]));
  } catch {
    // Ignore storage quota or private-mode restrictions
  }
}

function parsePendingDealsJson(raw: unknown): PendingDealFiling[] {
  if (!Array.isArray(raw)) return [];
  const valid: PendingDealFiling[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const f = item as Partial<PendingDealFiling>;
    const layer = Number(f.suggestedLayer);
    const validLayer: CakeLayer =
      layer === 1 || layer === 2 || layer === 3 || layer === 4 || layer === 5 ? layer : 4;
    if (
      typeof f.id === 'string' &&
      f.id.trim() &&
      typeof f.issuer === 'string' &&
      f.issuer.trim() &&
      typeof f.filingType === 'string' &&
      f.filingType.trim() &&
      typeof f.filedDate === 'string' &&
      f.filedDate.trim() &&
      typeof f.headline === 'string' &&
      f.headline.trim() &&
      typeof f.sourceUrl === 'string' &&
      isSafeExternalUrl(f.sourceUrl)
    ) {
      valid.push({
        ...(item as Record<string, unknown>),
        id: f.id.trim(),
        issuer: f.issuer.trim(),
        filingType: f.filingType.trim(),
        filedDate: f.filedDate.trim(),
        headline: f.headline.trim(),
        sourceUrl: f.sourceUrl.trim(),
        suggestedLayer: validLayer,
        status: f.status === 'reviewed' ? 'reviewed' : 'new',
      });
    }
  }
  return valid;
}

function filingToSessionAlert(filing: PendingDealFiling): SessionAlertItem {
  return {
    id: `radar-${filing.id}`,
    ruleId: 'filing_radar',
    bondId: 'NEW_FILING',
    bondIssuer: filing.issuer,
    headline: filing.headline,
    metricLabel: filing.filingType,
    observedValue: filing.suggestedLayer,
    severity: 'warning',
    status: filing.status === 'reviewed' ? 'resolved' : 'open',
    triggeredAt: filing.filedDate,
    persisted: false,
    isNewFilingRadar: true,
    filingId: filing.id,
    filingType: filing.filingType,
    filedDate: filing.filedDate,
    sourceUrl: filing.sourceUrl,
    suggestedLayer: filing.suggestedLayer,
  };
}

export type StressScenarioId =
  | 'base'
  | 'gpu_obsolescence'
  | 'capex_pause'
  | 'rates_100bps';

export type ShockScope = 'market' | 'selected';

export interface StressScenarioSpec {
  id: StressScenarioId;
  label: string;
  shortLabel: string;
  bannerTitle: string;
  bannerDetail: string;
}

export const STRESS_SCENARIOS: StressScenarioSpec[] = [
  {
    id: 'base',
    label: 'Base (Reset)',
    shortLabel: 'Base',
    bannerTitle: 'Base Benchmark Snapshot',
    bannerDetail: 'Unshocked institutional starting curves across all 5 AI infrastructure layers.',
  },
  {
    id: 'gpu_obsolescence',
    label: 'GPU Obsolescence',
    shortLabel: 'GPU Shock',
    bannerTitle: 'GPU Obsolescence (-35% Silicon Value)',
    bannerDetail:
      'SPV / Project-Backed & GPU-Collateralized spreads blow out +180–320 bps, L5 Model Labs +140 bps, while L1–2 Senior Unsecured widens only +8–18 bps.',
  },
  {
    id: 'capex_pause',
    label: 'Capex Pause',
    shortLabel: 'Capex Pause',
    bannerTitle: 'Capex / Lease Pullback',
    bannerDetail:
      'L3 Data Center SPVs & L5 Model Labs widen +220–280 bps, L4 Neoclouds +160 bps, and L2 Chipmakers +75 bps.',
  },
  {
    id: 'rates_100bps',
    label: '+100bps Rates',
    shortLabel: '+100bp Rates',
    bannerTitle: '+100 bps Rates Shock (UST 10Y +1.00%)',
    bannerDetail:
      'Long-duration L1 IG bonds (15–40 yr curve) reprice -10% to -16% in dollar price while credit spreads hold tight (+15–25 bps).',
  },
];

export const STRESS_SCENARIO_MAP: Record<StressScenarioId, StressScenarioSpec> =
  STRESS_SCENARIOS.reduce(
    (acc, item) => {
      acc[item.id] = item;
      return acc;
    },
    {} as Record<StressScenarioId, StressScenarioSpec>
  );

export interface SessionAlertItem {
  id: string;
  ruleId: string;
  bondId: string;
  bondIssuer: string;
  headline: string;
  metricLabel: string;
  observedValue: number;
  severity: AlertSeverity;
  status: 'open' | 'acknowledged' | 'resolved';
  triggeredAt: string;
  persisted: boolean;
  isNewFilingRadar?: boolean;
  filingId?: string;
  filingType?: string;
  filedDate?: string;
  sourceUrl?: string;
  suggestedLayer?: CakeLayer;
}

export interface SelectedBondStressImpact {
  scenarioId: Exclude<StressScenarioId, 'base'>;
  scenarioTitle: string;
  shockScope: ShockScope;
  bondId: string;
  ticker: string;
  issuer: string;
  basePrice: number;
  shockedPrice: number;
  priceDeltaPts: number;
  priceDeltaPct: number;
  estDollarLossM: number;
  parBasisM: number;
  issueSizeM: number;
  baseOas: number;
  shockedOas: number;
  oasDeltaBps: number;
  baseYtw: number;
  shockedYtw: number;
  ytwDeltaPct: number;
  baseRecoveryPct: number;
  shockedRecoveryPct: number;
  recoveryDeltaPts: number;
  baseTakeOrPayPct: number;
  effectiveCollateralCoveragePct: number;
  collateralCoverageNote: string;
  marketAvgOasDeltaBps: number;
  marketAvgPriceDeltaPts: number;
}

interface UseLiveMarketFeedOptions {
  selectedBenchmark: BenchmarkId;
  parViewMode: ParViewMode;
  selectedBondId?: string | null;
  userRules: AlertRuleDoc[];
  isAuthenticated: boolean;
  onPersistAlert: (input: {
    ruleId: string;
    bondId: string;
    bondIssuer: string;
    headline: string;
    metricLabel: string;
    observedValue: number;
    severity: AlertSeverity;
  }) => Promise<void>;
}

function computeBondYtw(
  bond: Pick<BondStatic, 'isFloatingRate' | 'oidAmortizationPct'>,
  ust10y: number,
  sofr: number,
  oas: number
): number {
  if (bond.isFloatingRate) {
    return Number((sofr + oas / 100 + (bond.oidAmortizationPct ?? 0)).toFixed(2));
  }
  return Number((ust10y + oas / 100).toFixed(2));
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function unitHash(id: string): number {
  let hash = 2166136261;
  for (let i = 0; i < id.length; i += 1) {
    hash ^= id.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return ((hash >>> 0) % 1000) / 1000;
}

function getHalfBidAskSpread(ratingBucket: BondStatic['ratingBucket']): number {
  if (ratingBucket === 'CCC') return 0.35;
  if (ratingBucket === 'B') return 0.2;
  if (ratingBucket === 'IG') return 0.06;
  return 0.12;
}

function createBaselineBenchmarks(
  specs: readonly BenchmarkSpec[] = BENCHMARKS
): Record<BenchmarkId, LiveBenchmark> {
  const byId = (id: BenchmarkId) =>
    specs.find((b) => b.id === id) ||
    BENCHMARKS.find((b) => b.id === id) ||
    BENCHMARKS[0];
  const hy = byId('ICE_HY');
  const ig = byId('ICE_IG');
  const tech = byId('BBG_HY_TECH');
  const bbb = byId('ICE_BB_B');

  return {
    ICE_HY: {
      ...hy,
      oas: hy.baseOas,
      ytw: hy.baseYtw,
      oasChange1D: 0,
      totalReturn1Y: 8.42,
    },
    ICE_IG: {
      ...ig,
      oas: ig.baseOas,
      ytw: ig.baseYtw,
      oasChange1D: 0,
      totalReturn1Y: 5.84,
    },
    BBG_HY_TECH: {
      ...tech,
      oas: tech.baseOas,
      ytw: tech.baseYtw,
      oasChange1D: 0,
      totalReturn1Y: 9.18,
    },
    ICE_BB_B: {
      ...bbb,
      oas: bbb.baseOas,
      ytw: bbb.baseYtw,
      oasChange1D: 0,
      totalReturn1Y: 7.85,
    },
  };
}

function curveFromMacro(macro: MacroBenchmarksPayload): RateCurveSnapshot {
  return {
    sofr: macro.sofr,
    ust10y: macro.ust10y,
    ...(typeof macro.ust2y === 'number' && Number.isFinite(macro.ust2y) ? { ust2y: macro.ust2y } : {}),
    ...(typeof macro.ust5y === 'number' && Number.isFinite(macro.ust5y) ? { ust5y: macro.ust5y } : {}),
    ...(typeof macro.ust30y === 'number' && Number.isFinite(macro.ust30y) ? { ust30y: macro.ust30y } : {}),
  };
}

function createBaselineBonds(
  universe: readonly BondStatic[],
  macro: MacroBenchmarksPayload,
  benchmarkOas: number,
  ratesHistory: readonly RatesHistoryRow[] = []
): LiveBond[] {
  const todayCurve = curveFromMacro(macro);
  const effectiveAsOf = [macro.ust10y_as_of, macro.sofr_as_of]
    .filter((d): d is string => Boolean(d && d.trim()))
    .sort()
    .at(-1);
  const priorCurve = pickPriorRateCurve(ratesHistory, effectiveAsOf);

  return universe.map((b) => {
    const oas = b.baseOas;
    const mark = markBondDaily(b, todayCurve, priorCurve, effectiveAsOf);
    const halfSpread = getHalfBidAskSpread(b.ratingBucket);
    return {
      ...b,
      effectiveParM: b.issueSizeM,
      price: mark.price,
      bidPrice: Number((mark.price - halfSpread).toFixed(2)),
      askPrice: Number((mark.price + halfSpread).toFixed(2)),
      ytw: mark.ytw,
      oas,
      priceChange1D: mark.priceChange1D,
      oasChange1D: 0,
      ytwChange1D: mark.ytwChange1D,
      spreadVsBenchmark: oas - benchmarkOas,
      lastTickDirection: mark.lastTickDirection,
    };
  });
}

function cloneBenchmarks(
  source: Record<BenchmarkId, LiveBenchmark>
): Record<BenchmarkId, LiveBenchmark> {
  return {
    ICE_HY: { ...source.ICE_HY },
    ICE_IG: { ...source.ICE_IG },
    BBG_HY_TECH: { ...source.BBG_HY_TECH },
    ICE_BB_B: { ...source.ICE_BB_B },
  };
}

function cloneBonds(source: readonly LiveBond[]): LiveBond[] {
  return source.map((b) => ({ ...b }));
}

function computeScenarioBenchmarks(
  baseline: Record<BenchmarkId, LiveBenchmark>,
  scenario: StressScenarioId,
  ust10yBase: number,
  sofrBase: number
): { benchmarks: Record<BenchmarkId, LiveBenchmark>; ust10y: number; sofr: number } {
  if (scenario === 'base') {
    return { benchmarks: cloneBenchmarks(baseline), ust10y: ust10yBase, sofr: sofrBase };
  }

  const rateDeltaPct = scenario === 'rates_100bps' ? 1.0 : 0;
  const nextUst = Number((ust10yBase + rateDeltaPct).toFixed(2));
  const nextSofr = Number((sofrBase + rateDeltaPct).toFixed(2));

  const oasShifts: Record<Exclude<StressScenarioId, 'base'>, Record<BenchmarkId, number>> = {
    gpu_obsolescence: {
      ICE_HY: 46,
      ICE_IG: 8,
      BBG_HY_TECH: 78,
      ICE_BB_B: 34,
    },
    capex_pause: {
      ICE_HY: 62,
      ICE_IG: 14,
      BBG_HY_TECH: 96,
      ICE_BB_B: 48,
    },
    rates_100bps: {
      ICE_HY: 22,
      ICE_IG: 16,
      BBG_HY_TECH: 24,
      ICE_BB_B: 20,
    },
  };

  const shifts = oasShifts[scenario];
  const next = cloneBenchmarks(baseline);
  (Object.keys(next) as BenchmarkId[]).forEach((key) => {
    const base = baseline[key];
    const delta = shifts[key];
    const oas = base.oas + delta;
    const ytw = Number((nextUst + oas / 100).toFixed(2));
    next[key] = {
      ...base,
      oas,
      ytw,
      oasChange1D: delta,
    };
  });

  return { benchmarks: next, ust10y: nextUst, sofr: nextSofr };
}

function computeScenarioBonds(
  baselineBonds: readonly LiveBond[],
  scenario: StressScenarioId,
  nextUst10y: number,
  nextSofr: number,
  activeBenchOas: number,
  scope: ShockScope = 'market',
  targetBondId: string | null = null
): LiveBond[] {
  if (scenario === 'base') {
    return baselineBonds.map((b) => ({
      ...b,
      spreadVsBenchmark: b.oas - activeBenchOas,
    }));
  }

  return baselineBonds.map((base) => {
    if (scope === 'selected' && targetBondId && base.id !== targetBondId) {
      return {
        ...base,
        spreadVsBenchmark: base.oas - activeBenchOas,
      };
    }

    const h = unitHash(base.id);
    const halfSpread = getHalfBidAskSpread(base.ratingBucket);

    let oasShockBps = 0;
    let priceChange1D = 0;
    let ytwChange1D = 0;

    if (scenario === 'gpu_obsolescence') {
      // GPU Obsolescence (-35% Silicon Value):
      // - GPU-Collateralized & SPV / Project-Backed: +180 to +320 bps (sharp price drops)
      // - Layer 5 Model Labs (unsecured): +140 bps
      // - Layer 1-2 Senior Unsecured: +8 to +18 bps
      if (base.structureBucket === 'GPU-Collateralized') {
        const riskFactor = clamp(
          (base.gpuExposurePct / 100) * 0.55 +
            clamp((base.debtToAssetPct - 74) / 20, 0, 1) * 0.35 +
            h * 0.1,
          0,
          1
        );
        oasShockBps = Math.round(235 + riskFactor * 85); // +235 to +320 bps
      } else if (base.structureBucket === 'SPV / Project-Backed') {
        const riskFactor = clamp(
          clamp((base.debtToAssetPct - 70) / 22, 0, 1) * 0.6 +
            (base.gpuExposurePct / 100) * 0.25 +
            h * 0.15,
          0,
          1
        );
        oasShockBps = Math.round(180 + riskFactor * 95); // +180 to +275 bps
      } else if (base.cakeLayer === 5) {
        oasShockBps = 140; // Layer 5 Model Labs: +140 bps
      } else if (base.cakeLayer === 1 || base.cakeLayer === 2) {
        const levFactor = clamp((base.debtToAssetPct - 12) / 64, 0, 1);
        oasShockBps = Math.round(8 + levFactor * 10); // +8 to +18 bps
      } else if (base.cakeLayer === 4) {
        oasShockBps = Math.round(145 + h * 35);
      } else {
        oasShockBps = 28;
      }

      const distressMult =
        base.structureBucket === 'GPU-Collateralized'
          ? 1.25
          : base.structureBucket === 'SPV / Project-Backed'
          ? 1.15
          : 1.0;
      priceChange1D = Number((-(oasShockBps / 100) * base.duration * distressMult).toFixed(2));
      ytwChange1D = Number((oasShockBps / 100).toFixed(2));
    } else if (scenario === 'capex_pause') {
      // Capex / Lease Pullback:
      // - Layer 3 Data Center SPVs & Layer 5 Model Labs: +220 to +280 bps
      // - Layer 4 Neoclouds: +160 bps
      // - Layer 2 Chipmakers: +75 bps
      if (
        base.cakeLayer === 5 ||
        (base.cakeLayer === 3 && base.structureBucket === 'SPV / Project-Backed')
      ) {
        const riskFactor = clamp(
          clamp((base.debtToAssetPct - 58) / 34, 0, 1) * 0.7 + h * 0.3,
          0,
          1
        );
        oasShockBps = Math.round(220 + riskFactor * 60); // +220 to +280 bps
      } else if (base.cakeLayer === 4) {
        oasShockBps = Math.round(154 + h * 14); // centered at +160 bps
      } else if (base.cakeLayer === 2) {
        oasShockBps = Math.round(70 + h * 12); // centered at +75 bps
      } else if (base.cakeLayer === 3) {
        oasShockBps = 62;
      } else {
        oasShockBps =
          base.structureBucket === 'SPV / Project-Backed'
            ? Math.round(105 + h * 25)
            : Math.round(12 + clamp((base.debtToAssetPct - 12) / 45, 0, 1) * 14);
      }

      priceChange1D = Number((-(oasShockBps / 100) * base.duration * 1.05).toFixed(2));
      ytwChange1D = Number((oasShockBps / 100).toFixed(2));
    } else if (scenario === 'rates_100bps') {
      // +100 bps Rates Shock:
      // - UST 10Y +1.00%
      // - Credit spreads stay relatively tight (+15 to +25 bps)
      // - Long-duration Layer 1 IG bonds (15-40 yr hyperscaler curve) drop -10% to -16% in dollar price
      const levFactor = clamp((base.debtToAssetPct - 12) / 80, 0, 1);
      oasShockBps = Math.round(15 + levFactor * 10); // +15 to +25 bps
      const totalYieldDeltaPct = 1.0 + oasShockBps / 100;
      ytwChange1D = Number(totalYieldDeltaPct.toFixed(2));

      if (base.isFloatingRate) {
        // Floating-rate SOFR loans reset coupon higher with minimal rate-duration price loss
        priceChange1D = Number((-(oasShockBps / 100) * base.duration - 0.25).toFixed(2));
      } else if (base.cakeLayer === 1 && base.ratingBucket === 'IG') {
        const durFactor = clamp((base.duration - 6.1) / 6.0, 0, 1);
        const dropPct = 0.105 + durFactor * 0.052;
        priceChange1D = Number((-base.price * dropPct).toFixed(2));
      } else {
        priceChange1D = Number((-totalYieldDeltaPct * base.duration).toFixed(2));
      }
    }

    const nextOas = Math.max(40, base.oas + oasShockBps);
    const nextYtw = computeBondYtw(base, nextUst10y, nextSofr, nextOas);
    const nextPrice = Number(clamp(base.price + priceChange1D, 42, 115).toFixed(2));
    const actualPriceDelta = Number((nextPrice - base.price).toFixed(2));

    return {
      ...base,
      oas: nextOas,
      ytw: nextYtw,
      price: nextPrice,
      bidPrice: Number((nextPrice - halfSpread).toFixed(2)),
      askPrice: Number((nextPrice + halfSpread).toFixed(2)),
      oasChange1D: oasShockBps,
      ytwChange1D,
      priceChange1D: actualPriceDelta,
      spreadVsBenchmark: nextOas - activeBenchOas,
      lastTickDirection: actualPriceDelta < 0 ? 'down' : actualPriceDelta > 0 ? 'up' : 'flat',
    };
  });
}

function buildInitialSessionAlerts(): SessionAlertItem[] {
  const now = new Date();
  const fmt = (minsAgo: number) =>
    new Date(now.getTime() - minsAgo * 60000).toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });

  return [
    {
      id: 'sys-init-1',
      ruleId: 'system_auto',
      bondId: 'crwv-conv-2875-33',
      bondIssuer: 'CoreWeave 2.875% Convertible Senior Notes due 2033',
      headline:
        'HoldCo convertible notes widened +34 bps on priority equipment SPV issuance concerns',
      metricLabel: '1D OAS Shift (bps)',
      observedValue: 34,
      severity: 'critical',
      status: 'open',
      triggeredAt: fmt(6),
      persisted: false,
    },
    {
      id: 'sys-init-2',
      ruleId: 'system_auto',
      bondId: 'jptr-nm-10625-31',
      bondIssuer: 'Project Jupiter New Mexico AI Campus SPV',
      headline:
        'Contract-backed SPV widened +29 bps following behind-the-meter power permitting delay notice',
      metricLabel: '1D OAS Shift (bps)',
      observedValue: 29,
      severity: 'critical',
      status: 'open',
      triggeredAt: fmt(19),
      persisted: false,
    },
    {
      id: 'sys-init-3',
      ruleId: 'system_auto',
      bondId: 'zayo-metro-950-30',
      bondIssuer: 'Zayo AI Metro Dark Fiber Unsecured Notes',
      headline:
        'High-yield unsecured fiber notes widened +26 bps vs ICE BofA US HY on conduit securitization headlines',
      metricLabel: '1D OAS Shift (bps)',
      observedValue: 26,
      severity: 'warning',
      status: 'acknowledged',
      triggeredAt: fmt(42),
      persisted: false,
    },
  ];
}

export function useLiveMarketFeed({
  selectedBenchmark,
  parViewMode,
  selectedBondId,
  userRules,
  isAuthenticated,
  onPersistAlert,
}: UseLiveMarketFeedOptions) {
  // Immutable baseline snapshots (initialized instantly from fallback, then hydrated from /data/*.json)
  const baselineBenchmarksRef = useRef<Record<BenchmarkId, LiveBenchmark>>(
    createBaselineBenchmarks(DEFAULT_MACRO_BENCHMARKS.benchmarks)
  );
  const baselineUst10yRef = useRef<number>(DEFAULT_MACRO_BENCHMARKS.ust10y);
  const baselineSofrRef = useRef<number>(DEFAULT_MACRO_BENCHMARKS.sofr);
  const baselineBondsRef = useRef<readonly LiveBond[]>(
    createBaselineBonds(
      AI_BOND_UNIVERSE,
      DEFAULT_MACRO_BENCHMARKS,
      baselineBenchmarksRef.current.ICE_HY.oas
    )
  );
  const universeRef = useRef<readonly BondStatic[]>(AI_BOND_UNIVERSE);

  const [macroBenchmarks, setMacroBenchmarks] =
    useState<MacroBenchmarksPayload>(DEFAULT_MACRO_BENCHMARKS);
  const [isHydrating, setIsHydrating] = useState<boolean>(true);
  const [ratesReady, setRatesReady] = useState<boolean>(false);
  const [baselineVersion, setBaselineVersion] = useState<number>(0);
  const [benchmarks, setBenchmarks] = useState<Record<BenchmarkId, LiveBenchmark>>(() =>
    cloneBenchmarks(baselineBenchmarksRef.current)
  );
  const [ust10y, setUst10y] = useState<number>(baselineUst10yRef.current);
  const [sofr, setSofr] = useState<number>(baselineSofrRef.current);
  const [bonds, setBonds] = useState<LiveBond[]>(() => cloneBonds(baselineBondsRef.current));
  const [activeScenario, setActiveScenario] = useState<StressScenarioId>('base');
  const [shockScope, setShockScope] = useState<ShockScope>('market');
  const [shockedTargetBondId, setShockedTargetBondId] = useState<string | null>(null);
  const [isLive, setIsLive] = useState<boolean>(false);
  const [lastUpdated, setLastUpdated] = useState<Date>(() => new Date());
  const [pendingDeals, setPendingDeals] = useState<PendingDealFiling[]>([]);
  const [sessionAlerts, setSessionAlerts] = useState<SessionAlertItem[]>(buildInitialSessionAlerts);
  const [latestToastAlert, setLatestToastAlert] = useState<SessionAlertItem | null>(null);

  const cooldownRef = useRef<Record<string, number>>({});
  const rulesRef = useRef(userRules);
  rulesRef.current = userRules;
  const authRef = useRef(isAuthenticated);
  authRef.current = isAuthenticated;
  const persistRef = useRef(onPersistAlert);
  persistRef.current = onPersistAlert;
  const selectedBenchmarkRef = useRef<BenchmarkId>(selectedBenchmark);
  selectedBenchmarkRef.current = selectedBenchmark;
  const selectedBondIdRef = useRef<string | null>(selectedBondId ?? null);
  selectedBondIdRef.current = selectedBondId ?? null;
  const activeScenarioRef = useRef<StressScenarioId>(activeScenario);
  activeScenarioRef.current = activeScenario;
  const shockScopeRef = useRef<ShockScope>(shockScope);
  shockScopeRef.current = shockScope;
  const shockedTargetBondIdRef = useRef<string | null>(shockedTargetBondId);
  shockedTargetBondIdRef.current = shockedTargetBondId;
  const bondsRef = useRef<LiveBond[]>(bonds);
  bondsRef.current = bonds;
  const benchmarksRef = useRef<Record<BenchmarkId, LiveBenchmark>>(benchmarks);
  benchmarksRef.current = benchmarks;
  const ust10yRef = useRef<number>(ust10y);
  ust10yRef.current = ust10y;
  const sofrRef = useRef<number>(sofr);
  sofrRef.current = sofr;

  // Dynamically load bond tape, macro benchmarks, and pending SEC/neocloud filings from /data/*.json
  // with instant fallback to hardcoded arrays if fetch fails.
  useEffect(() => {
    const controller = new AbortController();
    const rawBase = import.meta.env.BASE_URL || '/';
    const basePrefix = rawBase.endsWith('/') ? rawBase : `${rawBase}/`;
    const bondsUrl = `${basePrefix}data/bonds.json`;
    const macroUrl = `${basePrefix}data/macro_benchmarks.json`;
    const ratesHistoryUrl = `${basePrefix}data/rates_history.json`;
    const pendingDealsUrl = `${basePrefix}data/pending_deals.json`;

    let macroSettled = false;
    let loadedMacro: MacroBenchmarksPayload | null = null;
    let loadedRatesHistory: RatesHistoryRow[] = [];
    let loadedBonds: BondStatic[] | null = null;

    function publishSnapshot() {
      if (controller.signal.aborted || !macroSettled) return;
      const resolvedMacro = loadedMacro ?? DEFAULT_MACRO_BENCHMARKS;
      const resolvedBonds = loadedBonds ?? universeRef.current;
      const nextBaseBenchmarks = createBaselineBenchmarks(resolvedMacro.benchmarks);
      const activeBenchKey = selectedBenchmarkRef.current;
      const nextBaseBonds = createBaselineBonds(
        resolvedBonds,
        resolvedMacro,
        nextBaseBenchmarks[activeBenchKey].oas,
        loadedRatesHistory
      );

      baselineBenchmarksRef.current = nextBaseBenchmarks;
      baselineUst10yRef.current = resolvedMacro.ust10y;
      baselineSofrRef.current = resolvedMacro.sofr;
      baselineBondsRef.current = nextBaseBonds;
      universeRef.current = resolvedBonds;

      const currentScenario = activeScenarioRef.current;
      const currentScope = shockScopeRef.current;
      const currentTargetId =
        currentScope === 'selected'
          ? shockedTargetBondIdRef.current ?? selectedBondIdRef.current
          : null;
      const {
        benchmarks: scenarioBenchmarks,
        ust10y: scenarioUst,
        sofr: scenarioSofr,
      } =
        currentScope === 'selected' && currentTargetId
          ? {
              benchmarks: cloneBenchmarks(nextBaseBenchmarks),
              ust10y:
                currentScenario === 'rates_100bps'
                  ? Number((resolvedMacro.ust10y + 1.0).toFixed(2))
                  : resolvedMacro.ust10y,
              sofr:
                currentScenario === 'rates_100bps'
                  ? Number((resolvedMacro.sofr + 1.0).toFixed(2))
                  : resolvedMacro.sofr,
            }
          : computeScenarioBenchmarks(
              nextBaseBenchmarks,
              currentScenario,
              resolvedMacro.ust10y,
              resolvedMacro.sofr
            );
      const scenarioBonds = computeScenarioBonds(
        nextBaseBonds,
        currentScenario,
        scenarioUst,
        scenarioSofr,
        scenarioBenchmarks[activeBenchKey].oas,
        currentScope,
        currentTargetId
      );

      setMacroBenchmarks(resolvedMacro);
      setBenchmarks(scenarioBenchmarks);
      setUst10y(scenarioUst);
      setSofr(scenarioSofr);
      setBonds(scenarioBonds);
      setBaselineVersion((v) => v + 1);
      setRatesReady(true);
    }

    async function hydrateFromPublicData() {
      const bondsTask = (async () => {
        try {
          const response = await fetch(bondsUrl, { cache: 'no-cache', signal: controller.signal });
          if (!response.ok) return;
          const json: unknown = await response.json();
          const parsed = parseBondsJson(json);
          if (parsed && !controller.signal.aborted) {
            loadedBonds = parsed;
            publishSnapshot();
          }
        } catch {
          loadedBonds = null;
        }
      })();

      const macroTask = (async () => {
        const fetchMacro = async () => {
          try {
            const response = await fetch(macroUrl, { cache: 'no-cache', signal: controller.signal });
            if (response.ok) {
              const json: unknown = await response.json();
              loadedMacro = parseMacroBenchmarksJson(json);
            }
          } catch {
            loadedMacro = null;
          }
        };
        const fetchHistory = async () => {
          try {
            const response = await fetch(ratesHistoryUrl, {
              cache: 'no-cache',
              signal: controller.signal,
            });
            if (response.ok) {
              const json: unknown = await response.json();
              loadedRatesHistory = parseRatesHistoryJson(json);
            }
          } catch {
            loadedRatesHistory = [];
          }
        };

        await Promise.all([fetchMacro(), fetchHistory()]);
        if (!controller.signal.aborted) {
          macroSettled = true;
          publishSnapshot();
        }
      })();

      const pendingTask = (async () => {
        let loadedFilings: PendingDealFiling[] = [];
        try {
          const response = await fetch(pendingDealsUrl, { cache: 'no-cache', signal: controller.signal });
          if (response.ok) {
            const json: unknown = await response.json();
            const reviewedIds = readReviewedFilingIds();
            loadedFilings = parsePendingDealsJson(json).map((f) =>
              reviewedIds.has(f.id) ? { ...f, status: 'reviewed' as const } : f
            );
          }
        } catch {
          loadedFilings = [];
        }
        if (controller.signal.aborted || loadedFilings.length === 0) return;
        setPendingDeals(loadedFilings);
        const newFilingAlerts = loadedFilings
          .filter((f) => f.status === 'new')
          .map(filingToSessionAlert);
        if (newFilingAlerts.length === 0) return;
        setSessionAlerts((prev) => {
          const incomingIds = new Set(newFilingAlerts.map((a) => a.id));
          const filtered = prev.filter((a) => !incomingIds.has(a.id));
          return [...newFilingAlerts, ...filtered].slice(0, 40);
        });
        setLatestToastAlert((prev) => prev ?? newFilingAlerts[0]);
      })();

      await Promise.allSettled([bondsTask, macroTask, pendingTask]);
    }

    void hydrateFromPublicData().finally(() => {
      if (!controller.signal.aborted) {
        setIsHydrating(false);
      }
    });
    return () => controller.abort();
  }, []);

  const baselineOasById = useMemo(() => {
    const map: Record<string, number> = {};
    for (const b of baselineBondsRef.current) {
      map[b.id] = b.oas;
    }
    return map;
  }, [baselineVersion]);

  const baselinePriceById = useMemo(() => {
    const map: Record<string, number> = {};
    for (const b of baselineBondsRef.current) {
      map[b.id] = b.price;
    }
    return map;
  }, [baselineVersion]);

  const baselineYtwById = useMemo(() => {
    const map: Record<string, number> = {};
    for (const b of baselineBondsRef.current) {
      map[b.id] = b.ytw;
    }
    return map;
  }, [baselineVersion]);

  const evaluateAlerts = useCallback((nextBonds: LiveBond[], forceEmitKey?: string) => {
    const nowMs = Date.now();
    const timeStr = new Date(nowMs).toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });

    const triggered: SessionAlertItem[] = [];

    // 1. Evaluate custom user alert rules
    for (const rule of rulesRef.current) {
      if (!rule.enabled) continue;
      const targets =
        rule.bondId === 'ALL_BONDS'
          ? nextBonds
          : nextBonds.filter((b) => b.id === rule.bondId);

      for (const bond of targets) {
        let observed = 0;
        let metricLabel = 'OAS (bps)';
        if (rule.metric === 'oas_bps') {
          observed = bond.oas;
          metricLabel = 'OAS (bps)';
        } else if (rule.metric === 'ytw_pct') {
          observed = bond.ytw;
          metricLabel = 'YTW (%)';
        } else if (rule.metric === 'price_pts') {
          observed = bond.price;
          metricLabel = 'Price (pts)';
        } else {
          observed = bond.oasChange1D;
          metricLabel = '1D OAS Shift (bps)';
        }

        const breached =
          rule.direction === 'above' ? observed >= rule.threshold : observed <= rule.threshold;
        if (!breached) continue;

        const cdKey = `rule:${rule.id}:${bond.id}`;
        const lastFired = cooldownRef.current[cdKey] ?? 0;
        if (nowMs - lastFired < 45000 && forceEmitKey !== bond.id) continue;
        cooldownRef.current[cdKey] = nowMs;

        const headline = `${bond.ticker} ${formatBondCoupon(bond)} ${bond.maturityYear} breached ${metricLabel} ${rule.direction} ${rule.threshold} (modeled: ${observed})`;
        const item: SessionAlertItem = {
          id: `evt-${nowMs}-${bond.id}-${rule.id.slice(0, 6)}`,
          ruleId: rule.id,
          bondId: bond.id,
          bondIssuer: bond.issuer,
          headline,
          metricLabel,
          observedValue: observed,
          severity: rule.severity,
          status: 'open',
          triggeredAt: timeStr,
          persisted: authRef.current,
        };
        triggered.push(item);

        if (authRef.current) {
          void persistRef.current({
            ruleId: rule.id,
            bondId: bond.id,
            bondIssuer: bond.issuer,
            headline,
            metricLabel,
            observedValue: observed,
            severity: rule.severity,
          });
        }
        break;
      }
    }

    // 2. Built-in automated significant market-shift detector
    for (const bond of nextBonds) {
      if (Math.abs(bond.oasChange1D) >= 28 || forceEmitKey === bond.id) {
        const cdKey = `auto:${bond.id}`;
        const lastFired = cooldownRef.current[cdKey] ?? 0;
        if (nowMs - lastFired < 60000 && forceEmitKey !== bond.id) continue;
        cooldownRef.current[cdKey] = nowMs;

        const widening = bond.oasChange1D >= 0;
        const severity: AlertSeverity = Math.abs(bond.oasChange1D) >= 35 ? 'critical' : 'warning';
        const headline = widening
          ? `${bond.ticker} ${formatBondCoupon(bond)} ${bond.maturityYear} OAS widened +${bond.oasChange1D} bps (${bond.oas} bps modeled)`
          : `${bond.ticker} ${formatBondCoupon(bond)} ${bond.maturityYear} OAS tightened ${bond.oasChange1D} bps (${bond.oas} bps modeled)`;

        const item: SessionAlertItem = {
          id: `auto-${nowMs}-${bond.id}`,
          ruleId: 'system_auto',
          bondId: bond.id,
          bondIssuer: bond.issuer,
          headline,
          metricLabel: '1D OAS Shift (bps)',
          observedValue: bond.oasChange1D,
          severity,
          status: 'open',
          triggeredAt: timeStr,
          persisted: authRef.current,
        };
        triggered.push(item);

        if (authRef.current) {
          void persistRef.current({
            ruleId: 'system_auto',
            bondId: bond.id,
            bondIssuer: bond.issuer,
            headline,
            metricLabel: '1D OAS Shift (bps)',
            observedValue: bond.oasChange1D,
            severity,
          });
        }
      }
    }

    if (triggered.length > 0) {
      setSessionAlerts((prev) => [...triggered, ...prev].slice(0, 30));
      setLatestToastAlert(triggered[0]);
    }
  }, []);

  // Periodic real-time tick stream (every 2.5s when live)
  useEffect(() => {
    if (!isLive) return;

    const timer = window.setInterval(() => {
      const rateTick = (Math.random() - 0.5) * 0.015;
      const nextUst = Number(clamp(ust10yRef.current + rateTick, 3.6, 5.85).toFixed(2));
      const nextSofr = Number(clamp(sofrRef.current + rateTick * 0.5, 3.25, 5.75).toFixed(2));

      const prevBenchmarks = benchmarksRef.current;
      const nextBenchmarks = { ...prevBenchmarks };
      (Object.keys(prevBenchmarks) as BenchmarkId[]).forEach((key) => {
        const b = prevBenchmarks[key];
        const pull = (b.baseOas - b.oas) * 0.04;
        const step = Math.round((Math.random() - 0.49) * 3 + pull);
        const bMinOas = key === 'ICE_IG' ? 60 : 160;
        const oas = Math.max(bMinOas, Math.min(620, b.oas + step));
        const oasChange1D = Math.max(-40, Math.min(120, b.oasChange1D + step));
        const ytw = Number((nextUst + oas / 100).toFixed(2));
        nextBenchmarks[key] = { ...b, oas, ytw, oasChange1D };
      });
      const activeBenchOas = nextBenchmarks[selectedBenchmarkRef.current].oas;

      const updatedBonds = bondsRef.current.map((bond) => {
        const pull = (bond.baseOas - bond.oas) * 0.03;
        const rawDelta = (Math.random() - 0.49) * 4.2 * bond.volatility + pull;
        const deltaBps = Math.round(rawDelta);
        if (deltaBps === 0) {
          return {
            ...bond,
            spreadVsBenchmark: bond.oas - activeBenchOas,
            lastTickDirection: 'flat' as const,
          };
        }
        const nextOas = Math.max(40, Math.min(1850, bond.oas + deltaBps));
        const nextOasChg1D = bond.oasChange1D + (nextOas - bond.oas);
        const nextYtw = computeBondYtw(bond, nextUst, nextSofr, nextOas);
        const nextPriceChg1D = Number((-(nextOasChg1D / 100) * bond.duration).toFixed(2));
        const nextPrice = Number(clamp(bond.basePrice + nextPriceChg1D, 42, 115).toFixed(2));
        const halfSpread = getHalfBidAskSpread(bond.ratingBucket);
        return {
          ...bond,
          oas: nextOas,
          ytw: nextYtw,
          price: nextPrice,
          bidPrice: Number((nextPrice - halfSpread).toFixed(2)),
          askPrice: Number((nextPrice + halfSpread).toFixed(2)),
          oasChange1D: nextOasChg1D,
          ytwChange1D: Number((nextOasChg1D / 100).toFixed(2)),
          priceChange1D: nextPriceChg1D,
          spreadVsBenchmark: nextOas - activeBenchOas,
          lastTickDirection:
            nextOas < bond.oas
              ? ('up' as const)
              : nextOas > bond.oas
              ? ('down' as const)
              : ('flat' as const),
        };
      });

      ust10yRef.current = nextUst;
      sofrRef.current = nextSofr;
      benchmarksRef.current = nextBenchmarks;
      bondsRef.current = updatedBonds;

      setUst10y(nextUst);
      setSofr(nextSofr);
      setBenchmarks(nextBenchmarks);
      setBonds(updatedBonds);
      setLastUpdated(new Date());
      evaluateAlerts(updatedBonds);
    }, 2500);

    return () => window.clearInterval(timer);
  }, [isLive, evaluateAlerts]);

  // Keep spreadVsBenchmark and effectiveParM instantly aligned with benchmark & parViewMode
  const bondsAligned = useMemo(() => {
    const activeBenchOas = benchmarks[selectedBenchmark].oas;
    return bonds.map((b) => ({
      ...b,
      effectiveParM:
        parViewMode === 'ai_capex' ? Math.round(b.issueSizeM * (b.aiSharePct / 100)) : b.issueSizeM,
      spreadVsBenchmark: b.oas - activeBenchOas,
    }));
  }, [bonds, benchmarks, selectedBenchmark, parViewMode]);

  // Apply one of the 3 Wall Street stress-test scenarios OR instant exact reset to Base
  const applyStressScenario = useCallback(
    (
      scenario: StressScenarioId,
      options?: { scope?: ShockScope; targetBondId?: string | null; silent?: boolean }
    ) => {
      setIsLive(false);

      if (scenario === 'base') {
        const baseBenchmarks = cloneBenchmarks(baselineBenchmarksRef.current);
        const baseUst = baselineUst10yRef.current;
        const baseSofr = baselineSofrRef.current;
        const activeBenchOas = baseBenchmarks[selectedBenchmark].oas;
        const nextBonds = computeScenarioBonds(
          baselineBondsRef.current,
          'base',
          baseUst,
          baseSofr,
          activeBenchOas,
          'market',
          null
        );

        setActiveScenario('base');
        setShockScope('market');
        setShockedTargetBondId(null);
        setUst10y(baseUst);
        setSofr(baseSofr);
        setBenchmarks(baseBenchmarks);
        setBonds(nextBonds);
        setLastUpdated(new Date());
        setLatestToastAlert(null);
        return;
      }

      const explicitTarget =
        options?.targetBondId !== undefined ? options.targetBondId : selectedBondIdRef.current;
      const requestedScope: ShockScope = options?.scope ?? (explicitTarget ? 'selected' : 'market');
      const resolvedScope: ShockScope =
        requestedScope === 'selected' && explicitTarget ? 'selected' : 'market';
      const resolvedTargetId = resolvedScope === 'selected' ? explicitTarget : null;

      const {
        benchmarks: nextBenchmarks,
        ust10y: nextUst,
        sofr: nextSofr,
      } =
        resolvedScope === 'selected'
          ? {
              benchmarks: cloneBenchmarks(baselineBenchmarksRef.current),
              ust10y:
                scenario === 'rates_100bps'
                  ? Number((baselineUst10yRef.current + 1.0).toFixed(2))
                  : baselineUst10yRef.current,
              sofr:
                scenario === 'rates_100bps'
                  ? Number((baselineSofrRef.current + 1.0).toFixed(2))
                  : baselineSofrRef.current,
            }
          : computeScenarioBenchmarks(
              baselineBenchmarksRef.current,
              scenario,
              baselineUst10yRef.current,
              baselineSofrRef.current
            );

      const activeBenchOas = nextBenchmarks[selectedBenchmark].oas;
      const nextBonds = computeScenarioBonds(
        baselineBondsRef.current,
        scenario,
        nextUst,
        nextSofr,
        activeBenchOas,
        resolvedScope,
        resolvedTargetId
      );

      setActiveScenario(scenario);
      setShockScope(resolvedScope);
      setShockedTargetBondId(resolvedTargetId);
      setUst10y(nextUst);
      setSofr(nextSofr);
      setBenchmarks(nextBenchmarks);
      setBonds(nextBonds);
      setLastUpdated(new Date());

      if (options?.silent) {
        return;
      }

      const spec = STRESS_SCENARIO_MAP[scenario];
      const targetedBond = resolvedTargetId
        ? nextBonds.find((b) => b.id === resolvedTargetId)
        : selectedBondIdRef.current
        ? nextBonds.find((b) => b.id === selectedBondIdRef.current)
        : undefined;
      const worstByOas = [...nextBonds].sort((a, b) => b.oasChange1D - a.oasChange1D)[0];
      const worstByPrice = [...nextBonds].sort((a, b) => a.priceChange1D - b.priceChange1D)[0];
      const focalBond =
        targetedBond ?? (scenario === 'rates_100bps' ? worstByPrice : worstByOas);
      if (!focalBond) return;

      const nowStr = new Date().toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      });

      const prefix =
        resolvedScope === 'selected' && targetedBond
          ? `Selected Bond Shock · ${spec.bannerTitle}`
          : `Full Market Shock · ${spec.bannerTitle}`;
      const headline =
        scenario === 'rates_100bps'
          ? `${prefix} — ${focalBond.ticker} ${formatBondCoupon(focalBond)} ${focalBond.maturityYear} repriced ${focalBond.priceChange1D.toFixed(2)} pts (${focalBond.price.toFixed(2)} modeled, +${focalBond.oasChange1D} bps OAS)`
          : `${prefix} — ${focalBond.ticker} ${formatBondCoupon(focalBond)} ${focalBond.maturityYear} widened +${focalBond.oasChange1D} bps (${focalBond.oas} bps modeled, ${focalBond.priceChange1D.toFixed(2)} pts)`;

      const alertItem: SessionAlertItem = {
        id: `stress-${Date.now()}-${scenario}-${resolvedScope}`,
        ruleId: 'system_auto',
        bondId: focalBond.id,
        bondIssuer: focalBond.issuer,
        headline,
        metricLabel: scenario === 'rates_100bps' ? 'Price Shift (pts)' : '1D OAS Shift (bps)',
        observedValue:
          scenario === 'rates_100bps' ? focalBond.priceChange1D : focalBond.oasChange1D,
        severity: 'critical',
        status: 'open',
        triggeredAt: nowStr,
        persisted: false,
      };

      setSessionAlerts((prev) => [alertItem, ...prev].slice(0, 30));
      setLatestToastAlert(alertItem);
    },
    [selectedBenchmark]
  );

  // If user switches to a different bond while in targeted 'selected' shock mode, retarget automatically
  useEffect(() => {
    if (
      activeScenarioRef.current !== 'base' &&
      shockScopeRef.current === 'selected' &&
      selectedBondId &&
      selectedBondId !== shockedTargetBondIdRef.current
    ) {
      applyStressScenario(activeScenarioRef.current, {
        scope: 'selected',
        targetBondId: selectedBondId,
        silent: true,
      });
    }
  }, [selectedBondId, applyStressScenario]);

  const changeShockScope = useCallback(
    (nextScope: ShockScope) => {
      if (activeScenarioRef.current === 'base') {
        setShockScope(nextScope);
        return;
      }
      const targetId =
        nextScope === 'selected'
          ? selectedBondIdRef.current ?? shockedTargetBondIdRef.current
          : null;
      applyStressScenario(activeScenarioRef.current, {
        scope: nextScope,
        targetBondId: targetId,
      });
    },
    [applyStressScenario]
  );

  const resetToBaseline = useCallback(() => {
    applyStressScenario('base');
  }, [applyStressScenario]);

  const simulateMarketShock = useCallback(
    (targetBondId?: string) => {
      const effectiveTarget = targetBondId ?? selectedBondIdRef.current;
      applyStressScenario('gpu_obsolescence', {
        scope: effectiveTarget ? 'selected' : 'market',
        targetBondId: effectiveTarget,
      });
    },
    [applyStressScenario]
  );

  const markFilingReviewed = useCallback((filingId: string) => {
    persistReviewedFilingId(filingId);
    setPendingDeals((prev) =>
      prev.map((f) => (f.id === filingId ? { ...f, status: 'reviewed' as const } : f))
    );
    const alertId = `radar-${filingId}`;
    setSessionAlerts((prev) =>
      prev.map((a) => (a.id === alertId ? { ...a, status: 'resolved' as const } : a))
    );
    setLatestToastAlert((prev) => (prev && prev.id === alertId ? null : prev));
  }, []);

  const updateSessionAlertStatus = useCallback(
    (id: string, status: 'acknowledged' | 'resolved') => {
      if (status === 'resolved' && id.startsWith('radar-')) {
        const filingId = id.slice('radar-'.length);
        markFilingReviewed(filingId);
        return;
      }
      setSessionAlerts((prev) =>
        prev.map((a) => (a.id === id && a.status !== 'resolved' ? { ...a, status } : a))
      );
    },
    [markFilingReviewed]
  );

  const dismissToast = useCallback(() => {
    setLatestToastAlert(null);
  }, []);

  // Effective-par-weighted AI Infrastructure Capital Stack Composite metrics
  const compositeMetrics = useMemo(() => {
    const fullParM = bondsAligned.reduce((sum, b) => sum + b.issueSizeM, 0);
    const aiCapexParM = bondsAligned.reduce(
      (sum, b) => sum + Math.round(b.issueSizeM * (b.aiSharePct / 100)),
      0
    );
    const totalParM = bondsAligned.reduce((sum, b) => sum + b.effectiveParM, 0);
    const pendingBonds = bondsAligned.filter((b) => b.dealStatus === 'Pending Syndication');
    const pendingParM = pendingBonds.reduce((sum, b) => sum + b.effectiveParM, 0);
    const closedParM = totalParM - pendingParM;
    const pendingFullParM = pendingBonds.reduce((sum, b) => sum + b.issueSizeM, 0);
    const closedFullParM = fullParM - pendingFullParM;

    const weightedOas = Math.round(
      bondsAligned.reduce((sum, b) => sum + b.oas * b.effectiveParM, 0) / Math.max(1, totalParM)
    );
    const weightedYtw = Number(
      (
        bondsAligned.reduce((sum, b) => sum + b.ytw * b.effectiveParM, 0) / Math.max(1, totalParM)
      ).toFixed(2)
    );
    const weightedPrice = Number(
      (
        bondsAligned.reduce((sum, b) => sum + b.price * b.effectiveParM, 0) / Math.max(1, totalParM)
      ).toFixed(2)
    );
    const weightedOasChg1D = Math.round(
      bondsAligned.reduce((sum, b) => sum + b.oasChange1D * b.effectiveParM, 0) /
        Math.max(1, totalParM)
    );
    const activeBench = benchmarks[selectedBenchmark];
    const spreadVsBench = weightedOas - activeBench.oas;
    const wideningCount = bondsAligned.filter((b) => b.oasChange1D >= 10).length;

    const spvAssetBackedParM = bondsAligned
      .filter((b) => b.structureBucket !== 'Senior Unsecured')
      .reduce((sum, b) => sum + b.effectiveParM, 0);
    const seniorUnsecuredParM = totalParM - spvAssetBackedParM;
    const spvAssetBackedSharePct = Number(
      ((spvAssetBackedParM / Math.max(1, totalParM)) * 100).toFixed(1)
    );
    const seniorUnsecuredSharePct = Number((100 - spvAssetBackedSharePct).toFixed(1));

    const refMs = new Date('2026-11-30T00:00:00Z').getTime();
    const weightedAvgMaturityYrs = Number(
      (
        bondsAligned.reduce((sum, b) => {
          const matMs = new Date(`${b.maturityDate}T00:00:00Z`).getTime();
          const yrs = Math.max(1.0, (matMs - refMs) / (365.25 * 86400000));
          return sum + yrs * b.effectiveParM;
        }, 0) / Math.max(1, totalParM)
      ).toFixed(1)
    );
    const gpuLifeBenchmarkYrs = 4.0;
    const gpuLifeGapYrs = Number((weightedAvgMaturityYrs - gpuLifeBenchmarkYrs).toFixed(1));

    return {
      totalParB: Number((totalParM / 1000).toFixed(2)),
      closedParB: Number((closedParM / 1000).toFixed(2)),
      pendingParB: Number((pendingParM / 1000).toFixed(2)),
      closedFullParB: Number((closedFullParM / 1000).toFixed(2)),
      pendingFullParB: Number((pendingFullParM / 1000).toFixed(2)),
      pendingCount: pendingBonds.length,
      fullParB: Number((fullParM / 1000).toFixed(2)),
      aiCapexParB: Number((aiCapexParM / 1000).toFixed(2)),
      aiShareOfFullPct: Number(((aiCapexParM / Math.max(1, fullParM)) * 100).toFixed(1)),
      weightedOas,
      weightedYtw,
      weightedPrice,
      weightedOasChg1D,
      spreadVsBench,
      wideningCount,
      spvAssetBackedParB: Number((spvAssetBackedParM / 1000).toFixed(2)),
      seniorUnsecuredParB: Number((seniorUnsecuredParM / 1000).toFixed(2)),
      spvAssetBackedSharePct,
      seniorUnsecuredSharePct,
      weightedAvgMaturityYrs,
      gpuLifeBenchmarkYrs,
      gpuLifeGapYrs,
    };
  }, [bondsAligned, benchmarks, selectedBenchmark]);

  const selectedBondStressImpact = useMemo<SelectedBondStressImpact | null>(() => {
    if (activeScenario === 'base' || !selectedBondId) return null;
    const shocked = bondsAligned.find((b) => b.id === selectedBondId);
    const baseline = baselineBondsRef.current.find((b) => b.id === selectedBondId);
    if (!shocked || !baseline) return null;

    const totalParM = bondsAligned.reduce((sum, b) => sum + b.effectiveParM, 0);
    const marketAvgOasDeltaBps = Math.round(
      bondsAligned.reduce((sum, b) => sum + b.oasChange1D * b.effectiveParM, 0) /
        Math.max(1, totalParM)
    );
    const marketAvgPriceDeltaPts = Number(
      (
        bondsAligned.reduce((sum, b) => sum + b.priceChange1D * b.effectiveParM, 0) /
        Math.max(1, totalParM)
      ).toFixed(2)
    );

    const priceDeltaPts = Number((shocked.price - baseline.price).toFixed(2));
    const priceDeltaPct = Number(((priceDeltaPts / Math.max(1, baseline.price)) * 100).toFixed(2));
    const oasDeltaBps = Math.round(shocked.oas - baseline.oas);
    const ytwDeltaPct = Number((shocked.ytw - baseline.ytw).toFixed(2));

    const baseRecoveryPct = shocked.haircutRecoveryBasePct;
    let shockedRecoveryPct = shocked.haircutRecoveryStressPct;
    let effectiveCollateralCoveragePct = shocked.takeOrPayCoveragePct;
    let collateralCoverageNote = '';

    if (activeScenario === 'gpu_obsolescence') {
      if (shocked.structureBucket === 'GPU-Collateralized') {
        shockedRecoveryPct = shocked.haircutRecoveryStressPct;
        effectiveCollateralCoveragePct = Math.max(
          42,
          Math.round(shocked.takeOrPayCoveragePct * 0.72)
        );
        collateralCoverageNote =
          '-35% silicon residual value compresses hard GPU LTV cushion; repayment relies on contracted compute lease lockboxes.';
      } else if (shocked.structureBucket === 'SPV / Project-Backed') {
        shockedRecoveryPct = Math.round(
          (shocked.haircutRecoveryBasePct + shocked.haircutRecoveryStressPct) / 2
        );
        effectiveCollateralCoveragePct = Math.max(
          65,
          Math.round(shocked.takeOrPayCoveragePct * 0.88)
        );
        collateralCoverageNote =
          'Real-estate shell & power interconnect retain base value, though tenant GPU refresh cadence pressures renewal spreads.';
      } else {
        shockedRecoveryPct = Math.round(
          shocked.haircutRecoveryBasePct -
            (shocked.haircutRecoveryBasePct - shocked.haircutRecoveryStressPct) *
              (shocked.cakeLayer <= 2 ? 0.25 : 0.7)
        );
        effectiveCollateralCoveragePct =
          shocked.cakeLayer <= 2
            ? shocked.takeOrPayCoveragePct
            : Math.max(48, Math.round(shocked.takeOrPayCoveragePct * 0.76));
        collateralCoverageNote =
          shocked.cakeLayer <= 2
            ? 'Parent balance-sheet cash flows insulate corporate unsecured recovery from secondary silicon depreciation.'
            : 'Structurally subordinated HoldCo claim absorbs residual collateral haircut behind priority GPU facilities.';
      }
    } else if (activeScenario === 'capex_pause') {
      if (shocked.structureBucket === 'SPV / Project-Backed' || shocked.cakeLayer === 5) {
        shockedRecoveryPct = shocked.haircutRecoveryStressPct;
        effectiveCollateralCoveragePct = Math.max(
          50,
          Math.round(shocked.takeOrPayCoveragePct * 0.74)
        );
        collateralCoverageNote =
          'Hyperscaler lease deferral or buildout pause tests take-or-pay ramp milestones and debt-service reserve liquidity.';
      } else if (shocked.cakeLayer === 4) {
        shockedRecoveryPct = Math.round(
          shocked.haircutRecoveryStressPct +
            (shocked.haircutRecoveryBasePct - shocked.haircutRecoveryStressPct) * 0.2
        );
        effectiveCollateralCoveragePct = Math.max(
          55,
          Math.round(shocked.takeOrPayCoveragePct * 0.78)
        );
        collateralCoverageNote =
          'Neocloud utilization slowdown lowers re-leasing coverage at contract roll-off; amortization sweep triggers tighten.';
      } else {
        shockedRecoveryPct = Math.round(
          shocked.haircutRecoveryBasePct -
            (shocked.haircutRecoveryBasePct - shocked.haircutRecoveryStressPct) * 0.35
        );
        effectiveCollateralCoveragePct = Math.max(
          75,
          Math.round(shocked.takeOrPayCoveragePct * 0.92)
        );
        collateralCoverageNote =
          'Diversified parent operating cash flows maintain strong interest coverage even under a 12-month AI capex pause.';
      }
    } else {
      // rates_100bps
      shockedRecoveryPct = Math.max(
        shocked.haircutRecoveryStressPct,
        baseRecoveryPct - (shocked.isFloatingRate ? 4 : 2)
      );
      effectiveCollateralCoveragePct = shocked.isFloatingRate
        ? Math.max(60, Math.round(shocked.takeOrPayCoveragePct * 0.89))
        : Math.max(75, Math.round(shocked.takeOrPayCoveragePct * 0.96));
      collateralCoverageNote = shocked.isFloatingRate
        ? '+100 bps SOFR reset raises cash interest expense immediately while insulating clean dollar price from rate duration.'
        : 'Long-dated fixed-rate duration drives mark-to-market price drawdown while underlying collateral coverage stays intact.';
    }

    const estDollarLossM = Number(((priceDeltaPts / 100) * shocked.effectiveParM).toFixed(1));

    return {
      scenarioId: activeScenario,
      scenarioTitle: STRESS_SCENARIO_MAP[activeScenario].bannerTitle,
      shockScope,
      bondId: shocked.id,
      ticker: shocked.ticker,
      issuer: shocked.issuer,
      basePrice: baseline.price,
      shockedPrice: shocked.price,
      priceDeltaPts,
      priceDeltaPct,
      estDollarLossM,
      parBasisM: shocked.effectiveParM,
      issueSizeM: shocked.issueSizeM,
      baseOas: baseline.oas,
      shockedOas: shocked.oas,
      oasDeltaBps,
      baseYtw: baseline.ytw,
      shockedYtw: shocked.ytw,
      ytwDeltaPct,
      baseRecoveryPct,
      shockedRecoveryPct,
      recoveryDeltaPts: shockedRecoveryPct - baseRecoveryPct,
      baseTakeOrPayPct: shocked.takeOrPayCoveragePct,
      effectiveCollateralCoveragePct,
      collateralCoverageNote,
      marketAvgOasDeltaBps,
      marketAvgPriceDeltaPts,
    };
  }, [activeScenario, shockScope, selectedBondId, bondsAligned, baselineVersion]);

  return {
    bonds: bondsAligned,
    isHydrating,
    ratesReady,
    macroBenchmarks,
    pendingDeals,
    markFilingReviewed,
    baselineOasById,
    baselinePriceById,
    baselineYtwById,
    baselineUst10y: macroBenchmarks.ust10y,
    activeScenario,
    shockScope,
    shockedTargetBondId,
    changeShockScope,
    selectedBondStressImpact,
    applyStressScenario,
    resetToBaseline,
    benchmarks,
    activeBenchmark: benchmarks[selectedBenchmark],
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
  };
}
