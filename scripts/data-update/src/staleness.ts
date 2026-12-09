import { businessDaysBetween } from "./dates.ts";
import { parseStatus } from "./status.ts";

export const MAX_RATES_STALE_BUSINESS_DAYS = 2;

export interface StalenessReport {
  ok: boolean;
  today: string;
  ratesAsOf: string | null;
  ratesBusinessDaysElapsed: number | null;
  consecutiveFailedRuns: number;
  validationOk: boolean | null;
  reasons: string[];
  markdown: string;
}

export function evaluateStaleness(
  rawStatus: unknown,
  todayIso: string,
  maxBusinessDays = MAX_RATES_STALE_BUSINESS_DAYS,
): StalenessReport {
  const status = parseStatus(rawStatus);
  const ratesAsOf = status.ratesAsOf ?? status.sofrAsOf ?? status.ust10yAsOf;
  const reasons: string[] = [];

  let ratesBusinessDaysElapsed: number | null = null;
  if (!ratesAsOf) {
    reasons.push("ratesAsOf is missing in public/data/update_status.json.");
  } else {
    ratesBusinessDaysElapsed = businessDaysBetween(ratesAsOf, todayIso);
    if (ratesBusinessDaysElapsed > maxBusinessDays) {
      reasons.push(
        `ratesAsOf is ${ratesAsOf} (${ratesBusinessDaysElapsed} business days behind ${todayIso}; threshold is ${maxBusinessDays} business days).`,
      );
    }
  }

  if (status.consecutiveFailedRuns > 0) {
    reasons.push(
      `consecutiveFailedRuns is ${status.consecutiveFailedRuns} (lastRunOutcome: ${status.lastRunOutcome ?? "unknown"}).`,
    );
  }

  if (status.validationOk === false) {
    reasons.push("validationOk is false in public/data/update_status.json.");
  }

  const ok = reasons.length === 0;
  const lines: string[] = [
    "## Data Staleness Check",
    "",
    `- **Status:** ${ok ? "OK" : "ALERT"}`,
    `- **Checked date (LA):** ${todayIso}`,
    `- **ratesAsOf:** ${ratesAsOf ?? "missing"}`,
    `- **Business days elapsed:** ${ratesBusinessDaysElapsed === null ? "unknown" : ratesBusinessDaysElapsed}`,
    `- **consecutiveFailedRuns:** ${status.consecutiveFailedRuns}`,
    `- **validationOk:** ${status.validationOk === null ? "null" : String(status.validationOk)}`,
    `- **lastRunOutcome:** ${status.lastRunOutcome ?? "null"}`,
    `- **ratesUpdatedAt:** ${status.ratesUpdatedAt ?? "null"}`,
    `- **filingsLastChecked:** ${status.filingsLastChecked ?? "null"}`,
  ];

  if (reasons.length > 0) {
    lines.push("", "### Issues found", "");
    for (const reason of reasons) {
      lines.push(`- ${reason}`);
    }
  }

  if (status.warnings.length > 0) {
    lines.push("", "### Status warnings", "");
    for (const warning of status.warnings) {
      lines.push(`- ${warning}`);
    }
  }

  return {
    ok,
    today: todayIso,
    ratesAsOf,
    ratesBusinessDaysElapsed,
    consecutiveFailedRuns: status.consecutiveFailedRuns,
    validationOk: status.validationOk,
    reasons,
    markdown: `${lines.join("\n")}\n`,
  };
}
