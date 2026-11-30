import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import {
  AI_BOND_UNIVERSE,
  BENCHMARKS,
  UST_10Y_BASE,
  type BenchmarkId,
  type LiveBenchmark,
  type LiveBond,
} from '../data/bondUniverse';
import type { AlertRuleDoc, AlertSeverity } from '../contexts/AuthContext';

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
}

interface UseLiveMarketFeedOptions {
  selectedBenchmark: BenchmarkId;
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

function initBenchmarks(): Record<BenchmarkId, LiveBenchmark> {
  const byId = (id: BenchmarkId) => BENCHMARKS.find((b) => b.id === id) || BENCHMARKS[0];
  const hy = byId('ICE_HY');
  const ig = byId('ICE_IG');
  const tech = byId('BBG_HY_TECH');
  const bbb = byId('ICE_BB_B');

  return {
    ICE_HY: {
      ...hy,
      oas: hy.baseOas,
      ytw: hy.baseYtw,
      oasChange1D: -3,
      totalReturn1Y: 8.42,
    },
    ICE_IG: {
      ...ig,
      oas: ig.baseOas,
      ytw: ig.baseYtw,
      oasChange1D: -1,
      totalReturn1Y: 5.84,
    },
    BBG_HY_TECH: {
      ...tech,
      oas: tech.baseOas,
      ytw: tech.baseYtw,
      oasChange1D: 4,
      totalReturn1Y: 9.18,
    },
    ICE_BB_B: {
      ...bbb,
      oas: bbb.baseOas,
      ytw: bbb.baseYtw,
      oasChange1D: -2,
      totalReturn1Y: 7.85,
    },
  };
}

function initBonds(benchmarkOas: number): LiveBond[] {
  const initialDrifts = [
    -5, 9, 12, 18, 11,
    8, 22, 34, 16, 11, 14, -4,
    -3, 12, 29, 6, -6, 7, 24, 13, 5, 7,
    -5, -7, -3, 19,
    21, 26, 10, 2, 6, 27,
    // New Layer 1-5 bonds (16 issues)
    11, 7, 14, 19,
    13,
    -4, -2,
    -1, -2, 6, -1,
    -1, -1, -2, -1, 4,
  ];
  return AI_BOND_UNIVERSE.map((b, idx) => {
    const oasDelta = initialDrifts[idx] ?? 0;
    const oas = Math.max(40, b.baseOas + oasDelta);
    const ytw = Number((UST_10Y_BASE + oas / 100).toFixed(2));
    const priceChange1D = Number((-(oasDelta / 100) * b.duration).toFixed(2));
    const price = Number(Math.max(55, Math.min(115, b.basePrice + priceChange1D)).toFixed(2));
    const halfSpread =
      b.ratingBucket === 'CCC'
        ? 0.35
        : b.ratingBucket === 'B'
        ? 0.2
        : b.ratingBucket === 'IG'
        ? 0.06
        : 0.12;
    return {
      ...b,
      price,
      bidPrice: Number((price - halfSpread).toFixed(2)),
      askPrice: Number((price + halfSpread).toFixed(2)),
      ytw,
      oas,
      priceChange1D,
      oasChange1D: oasDelta,
      ytwChange1D: Number((oasDelta / 100).toFixed(2)),
      spreadVsBenchmark: oas - benchmarkOas,
      lastTickDirection: oasDelta > 0 ? 'down' : oasDelta < 0 ? 'up' : 'flat',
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
      bondId: 'crwv-unsec-1175-31',
      bondIssuer: 'CoreWeave HoldCo Distressed Unsecured Notes',
      headline: 'Unsecured corporate junk widened +34 bps on priority equipment SPV issuance concerns',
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
      headline: 'Contract-backed SPV widened +29 bps following behind-the-meter power permitting delay notice',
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
      headline: 'Unsecured fiber junk widened +26 bps vs ICE BofA US HY on conduit securitization headlines',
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
  userRules,
  isAuthenticated,
  onPersistAlert,
}: UseLiveMarketFeedOptions) {
  const [benchmarks, setBenchmarks] = useState<Record<BenchmarkId, LiveBenchmark>>(initBenchmarks);
  const [ust10y, setUst10y] = useState<number>(UST_10Y_BASE);
  const [bonds, setBonds] = useState<LiveBond[]>(() => initBonds(BENCHMARKS[0].baseOas));
  const [isLive, setIsLive] = useState<boolean>(false);
  const [lastUpdated, setLastUpdated] = useState<Date>(() => new Date());
  const [sessionAlerts, setSessionAlerts] = useState<SessionAlertItem[]>(buildInitialSessionAlerts);
  const [latestToastAlert, setLatestToastAlert] = useState<SessionAlertItem | null>(null);

  const cooldownRef = useRef<Record<string, number>>({});
  const rulesRef = useRef(userRules);
  rulesRef.current = userRules;
  const authRef = useRef(isAuthenticated);
  authRef.current = isAuthenticated;
  const persistRef = useRef(onPersistAlert);
  persistRef.current = onPersistAlert;

  const evaluateAlerts = useCallback(
    (nextBonds: LiveBond[], forceEmitKey?: string) => {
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

          const headline = `${bond.ticker} ${bond.coupon}% ${bond.maturityYear} breached ${metricLabel} ${rule.direction} ${rule.threshold} (live: ${observed})`;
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
          break; // at most one trigger per rule per tick
        }
      }

      // 2. Built-in automated significant market-shift detector (single-tick or cumulative wide shock)
      for (const bond of nextBonds) {
        if (Math.abs(bond.oasChange1D) >= 28 || forceEmitKey === bond.id) {
          const cdKey = `auto:${bond.id}`;
          const lastFired = cooldownRef.current[cdKey] ?? 0;
          if (nowMs - lastFired < 60000 && forceEmitKey !== bond.id) continue;
          cooldownRef.current[cdKey] = nowMs;

          const widening = bond.oasChange1D >= 0;
          const severity: AlertSeverity = Math.abs(bond.oasChange1D) >= 35 ? 'critical' : 'warning';
          const headline = widening
            ? `${bond.ticker} ${bond.coupon}% ${bond.maturityYear} OAS widened +${bond.oasChange1D} bps (${bond.oas} bps live)`
            : `${bond.ticker} ${bond.coupon}% ${bond.maturityYear} OAS tightened ${bond.oasChange1D} bps (${bond.oas} bps live)`;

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
    },
    []
  );

  // Periodic real-time tick stream (every 2.5s when live)
  useEffect(() => {
    if (!isLive) return;

    const timer = window.setInterval(() => {
      const rateTick = (Math.random() - 0.5) * 0.015;
      const nextUst = Number(Math.max(3.6, Math.min(4.85, ust10y + rateTick)).toFixed(2));
      setUst10y(nextUst);

      let activeBenchOas = benchmarks[selectedBenchmark].oas;
      setBenchmarks((prev) => {
        const next = { ...prev };
        (Object.keys(prev) as BenchmarkId[]).forEach((key) => {
          const b = prev[key];
          const pull = (b.baseOas - b.oas) * 0.04;
          const step = Math.round((Math.random() - 0.49) * 3 + pull);
          const bMinOas = key === 'ICE_IG' ? 60 : 160;
          const oas = Math.max(bMinOas, Math.min(620, b.oas + step));
          const oasChange1D = Math.max(-40, Math.min(60, b.oasChange1D + step));
          const ytw = Number((nextUst + oas / 100).toFixed(2));
          next[key] = { ...b, oas, ytw, oasChange1D };
          if (key === selectedBenchmark) activeBenchOas = oas;
        });
        return next;
      });

      setBonds((prev) => {
        const updated = prev.map((bond) => {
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
          const nextYtw = Number((nextUst + nextOas / 100).toFixed(2));
          const nextPriceChg1D = Number((-(nextOasChg1D / 100) * bond.duration).toFixed(2));
          const nextPrice = Number(
            Math.max(52, Math.min(114, bond.basePrice + nextPriceChg1D)).toFixed(2)
          );
          const halfSpread =
            bond.ratingBucket === 'CCC'
              ? 0.35
              : bond.ratingBucket === 'B'
              ? 0.2
              : bond.ratingBucket === 'IG'
              ? 0.06
              : 0.12;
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
              nextOas < bond.oas ? ('up' as const) : nextOas > bond.oas ? ('down' as const) : ('flat' as const),
          };
        });
        evaluateAlerts(updated);
        return updated;
      });

      setLastUpdated(new Date());
    }, 2500);

    return () => window.clearInterval(timer);
  }, [isLive, selectedBenchmark, ust10y, benchmarks, evaluateAlerts]);

  // Keep spreadVsBenchmark instantly aligned when user switches benchmark
  const bondsAligned = useMemo(() => {
    const activeBenchOas = benchmarks[selectedBenchmark].oas;
    return bonds.map((b) => ({
      ...b,
      spreadVsBenchmark: b.oas - activeBenchOas,
    }));
  }, [bonds, benchmarks, selectedBenchmark]);

  // Manual shock simulator for testing automated market-shift alerts on demand
  const simulateMarketShock = useCallback(
    (targetBondId?: string) => {
      const activeBenchOas = benchmarks[selectedBenchmark].oas;
      const chosenId = targetBondId || 'spcx-gpu-mezz-9625-31';
      setBonds((prev) => {
        const targetObj = prev.find((b) => b.id === chosenId);
        const targetSector = targetObj?.subSector || 'GPU Financing SPVs';
        const updated = prev.map((bond) => {
          const isTarget = bond.id === chosenId;
          const isPeer = bond.subSector === targetSector && !isTarget;
          const shockBps = isTarget ? 34 : isPeer ? 12 : 0;
          if (shockBps === 0) return bond;

          const nextOas = bond.oas + shockBps;
          const nextOasChg1D = bond.oasChange1D + shockBps;
          const nextYtw = Number((ust10y + nextOas / 100).toFixed(2));
          const nextPriceChg1D = Number((-(nextOasChg1D / 100) * bond.duration).toFixed(2));
          const nextPrice = Number(Math.max(50, bond.basePrice + nextPriceChg1D).toFixed(2));
          const halfSpread =
            bond.ratingBucket === 'CCC' ? 0.35 : bond.ratingBucket === 'B' ? 0.2 : 0.12;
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
            lastTickDirection: 'down' as const,
          };
        });
        evaluateAlerts(updated, chosenId);
        return updated;
      });
      setLastUpdated(new Date());
    },
    [benchmarks, selectedBenchmark, ust10y, evaluateAlerts]
  );

  const updateSessionAlertStatus = useCallback(
    (id: string, status: 'acknowledged' | 'resolved') => {
      setSessionAlerts((prev) =>
        prev.map((a) => (a.id === id && a.status !== 'resolved' ? { ...a, status } : a))
      );
    },
    []
  );

  const dismissToast = useCallback(() => {
    setLatestToastAlert(null);
  }, []);

  // Issue-size-weighted AI Infrastructure Capital Stack Composite metrics
  const compositeMetrics = useMemo(() => {
    const totalParM = bondsAligned.reduce((sum, b) => sum + b.issueSizeM, 0);
    const weightedOas = Math.round(
      bondsAligned.reduce((sum, b) => sum + b.oas * b.issueSizeM, 0) / Math.max(1, totalParM)
    );
    const weightedYtw = Number(
      (bondsAligned.reduce((sum, b) => sum + b.ytw * b.issueSizeM, 0) / Math.max(1, totalParM)).toFixed(2)
    );
    const weightedPrice = Number(
      (bondsAligned.reduce((sum, b) => sum + b.price * b.issueSizeM, 0) / Math.max(1, totalParM)).toFixed(2)
    );
    const weightedOasChg1D = Math.round(
      bondsAligned.reduce((sum, b) => sum + b.oasChange1D * b.issueSizeM, 0) / Math.max(1, totalParM)
    );
    const activeBench = benchmarks[selectedBenchmark];
    const spreadVsBench = weightedOas - activeBench.oas;
    const wideningCount = bondsAligned.filter((b) => b.oasChange1D >= 10).length;

    const spvAssetBackedParM = bondsAligned
      .filter((b) => b.structureBucket !== 'Senior Unsecured')
      .reduce((sum, b) => sum + b.issueSizeM, 0);
    const seniorUnsecuredParM = totalParM - spvAssetBackedParM;
    const spvAssetBackedSharePct = Number(
      ((spvAssetBackedParM / Math.max(1, totalParM)) * 100).toFixed(1)
    );
    const seniorUnsecuredSharePct = Number((100 - spvAssetBackedSharePct).toFixed(1));

    // Par-weighted years to maturity from reference date (2026-11-30) vs 4.0yr GPU economic life
    const refMs = new Date('2026-11-30T00:00:00Z').getTime();
    const weightedAvgMaturityYrs = Number(
      (
        bondsAligned.reduce((sum, b) => {
          const matMs = new Date(`${b.maturityDate}T00:00:00Z`).getTime();
          const yrs = Math.max(1.0, (matMs - refMs) / (365.25 * 86400000));
          return sum + yrs * b.issueSizeM;
        }, 0) / Math.max(1, totalParM)
      ).toFixed(1)
    );
    const gpuLifeBenchmarkYrs = 4.0;
    const gpuLifeGapYrs = Number((weightedAvgMaturityYrs - gpuLifeBenchmarkYrs).toFixed(1));

    return {
      totalParB: Number((totalParM / 1000).toFixed(2)),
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

  return {
    bonds: bondsAligned,
    benchmarks,
    activeBenchmark: benchmarks[selectedBenchmark],
    ust10y,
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
