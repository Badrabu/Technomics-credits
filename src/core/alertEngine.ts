/**
 * Pure alert evaluation. A runner (browser, Worker cron, or GitHub Action) loads rules and
 * snapshots, calls evaluateAlertRules, then stores the returned events and sends notifications.
 * Metric names match AlertMetric in src/contexts/AuthContext.tsx.
 */

export type AlertMetric = "oas_bps" | "ytw_pct" | "price_pts" | "spread_delta_bps";
export type AlertDirection = "above" | "below";
export type AlertSeverity = "info" | "warning" | "critical";

export interface AlertRule {
  id: string;
  ownerId: string;
  bondId: string;
  metric: AlertMetric;
  direction: AlertDirection;
  threshold: number;
  severity: AlertSeverity;
  enabled: boolean;
}

export interface BondSnapshot {
  bondId: string;
  issuer: string;
  oas: number;
  ytw: number;
  price: number;
  /** One-day change in OAS, in bps. */
  oasChange1D: number;
}

export interface AlertEventDraft {
  /** Stable key: one event per rule per calendar day. Store it with a UNIQUE constraint. */
  dedupeKey: string;
  ruleId: string;
  ownerId: string;
  bondId: string;
  headline: string;
  metric: AlertMetric;
  observedValue: number;
  threshold: number;
  severity: AlertSeverity;
  triggeredOn: string;
}

export function metricValue(snapshot: BondSnapshot, metric: AlertMetric): number {
  switch (metric) {
    case "oas_bps":
      return snapshot.oas;
    case "ytw_pct":
      return snapshot.ytw;
    case "price_pts":
      return snapshot.price;
    case "spread_delta_bps":
      return snapshot.oasChange1D;
  }
}

const METRIC_LABEL: Record<AlertMetric, string> = {
  oas_bps: "OAS (bps)",
  ytw_pct: "YTW (%)",
  price_pts: "Price (pts)",
  spread_delta_bps: "1D OAS change (bps)",
};

export function ruleTriggers(rule: AlertRule, value: number): boolean {
  if (!Number.isFinite(value) || !Number.isFinite(rule.threshold)) return false;
  return rule.direction === "above" ? value >= rule.threshold : value <= rule.threshold;
}

export function evaluateAlertRules(input: {
  rules: readonly AlertRule[];
  snapshots: readonly BondSnapshot[];
  /** ISO date (YYYY-MM-DD) in the desk's time zone. */
  today: string;
  /** Keys already stored, so a rerun does not duplicate events. */
  existingKeys: ReadonlySet<string>;
}): AlertEventDraft[] {
  const byBond = new Map(input.snapshots.map((snapshot) => [snapshot.bondId, snapshot]));
  const events: AlertEventDraft[] = [];
  for (const rule of input.rules) {
    if (!rule.enabled) continue;
    const snapshot = byBond.get(rule.bondId);
    if (!snapshot) continue;
    const value = metricValue(snapshot, rule.metric);
    if (!ruleTriggers(rule, value)) continue;
    const dedupeKey = `${rule.id}:${input.today}`;
    if (input.existingKeys.has(dedupeKey)) continue;
    events.push({
      dedupeKey,
      ruleId: rule.id,
      ownerId: rule.ownerId,
      bondId: rule.bondId,
      headline: `${snapshot.issuer}: ${METRIC_LABEL[rule.metric]} ${value} is ${rule.direction} ${rule.threshold}`,
      metric: rule.metric,
      observedValue: value,
      threshold: rule.threshold,
      severity: rule.severity,
      triggeredOn: input.today,
    });
  }
  return events;
}
