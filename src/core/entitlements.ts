/**
 * Single source of truth for what each plan can do. The UI and the API must both
 * call these helpers; never compare plan names inline.
 * Pure TypeScript, no DOM or Node imports, so it runs in the browser, a Worker, and tests.
 */

export type Plan = "free" | "pro" | "team" | "data";

export type Feature =
  | "weekly_digest"
  | "alerts"
  | "watchlist_sync"
  | "custom_scenarios"
  | "portfolio_upload"
  | "csv_export"
  | "api_access"
  | "slack_alerts"
  | "price_history"
  | "ai_summaries";

export interface PlanLimits {
  watchlistItems: number;
  alertRules: number;
  savedScenarios: number;
  portfolioPositions: number;
  apiRequestsPerDay: number;
}

const FEATURES: Record<Plan, readonly Feature[]> = {
  free: ["weekly_digest"],
  pro: ["weekly_digest", "alerts", "watchlist_sync", "custom_scenarios", "csv_export", "price_history"],
  team: [
    "weekly_digest",
    "alerts",
    "watchlist_sync",
    "custom_scenarios",
    "portfolio_upload",
    "csv_export",
    "api_access",
    "slack_alerts",
    "price_history",
    "ai_summaries",
  ],
  data: [
    "weekly_digest",
    "alerts",
    "watchlist_sync",
    "custom_scenarios",
    "portfolio_upload",
    "csv_export",
    "api_access",
    "slack_alerts",
    "price_history",
    "ai_summaries",
  ],
};

const LIMITS: Record<Plan, PlanLimits> = {
  free: { watchlistItems: 10, alertRules: 0, savedScenarios: 0, portfolioPositions: 0, apiRequestsPerDay: 0 },
  pro: { watchlistItems: 100, alertRules: 25, savedScenarios: 20, portfolioPositions: 0, apiRequestsPerDay: 0 },
  team: { watchlistItems: 500, alertRules: 200, savedScenarios: 200, portfolioPositions: 500, apiRequestsPerDay: 5000 },
  data: { watchlistItems: 2000, alertRules: 1000, savedScenarios: 1000, portfolioPositions: 2000, apiRequestsPerDay: 100000 },
};

export function isPlan(value: unknown): value is Plan {
  return value === "free" || value === "pro" || value === "team" || value === "data";
}

/** Unknown or missing plan values are treated as free. */
export function normalizePlan(value: unknown): Plan {
  return isPlan(value) ? value : "free";
}

export function can(plan: unknown, feature: Feature): boolean {
  return FEATURES[normalizePlan(plan)].includes(feature);
}

export function limitFor(plan: unknown, key: keyof PlanLimits): number {
  return LIMITS[normalizePlan(plan)][key];
}

/** True when `current` is still below the plan limit, so one more item may be added. */
export function hasRoom(plan: unknown, key: keyof PlanLimits, current: number): boolean {
  return current < limitFor(plan, key);
}
