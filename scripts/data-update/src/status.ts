import type { UpdateStatus } from "./types.ts";

export function blankStatus(): UpdateStatus {
  return {
    schemaVersion: 1,
    generatedAt: null,
    lastSuccessfulRun: null,
    lastRunAt: null,
    lastRunOutcome: null,
    sofrAsOf: null,
    ust10yAsOf: null,
    ratesAsOf: null,
    ratesUpdatedAt: null,
    filingsLastChecked: null,
    issuersWatched: 0,
    itemsFound: 0,
    queueLength: 0,
    consecutiveEmptyRuns: 0,
    consecutiveFailedRuns: 0,
    warnings: [],
    validationOk: null,
    note: "No scheduled check has run yet. This file does not mean rates or filings were verified.",
  };
}

export function parseStatus(raw: unknown): UpdateStatus {
  const base = blankStatus();
  if (!raw || typeof raw !== "object") return base;
  const record = raw as Partial<UpdateStatus>;
  return {
    ...base,
    generatedAt: asString(record.generatedAt),
    lastSuccessfulRun: asString(record.lastSuccessfulRun),
    lastRunAt: asString(record.lastRunAt),
    lastRunOutcome:
      record.lastRunOutcome === "success" ||
      record.lastRunOutcome === "failed" ||
      record.lastRunOutcome === "validation_failed"
        ? record.lastRunOutcome
        : null,
    sofrAsOf: asDate(record.sofrAsOf),
    ust10yAsOf: asDate(record.ust10yAsOf),
    ratesAsOf: asDate(record.ratesAsOf),
    ratesUpdatedAt: asString(record.ratesUpdatedAt),
    filingsLastChecked: asDate(record.filingsLastChecked),
    issuersWatched: asCount(record.issuersWatched),
    itemsFound: asCount(record.itemsFound),
    queueLength: asCount(record.queueLength),
    consecutiveEmptyRuns: asCount(record.consecutiveEmptyRuns),
    consecutiveFailedRuns: asCount(record.consecutiveFailedRuns),
    warnings: Array.isArray(record.warnings)
      ? record.warnings.filter((warning): warning is string => typeof warning === "string").slice(0, 50)
      : [],
    validationOk: typeof record.validationOk === "boolean" ? record.validationOk : null,
    note: typeof record.note === "string" && record.note.trim() ? record.note.trim() : base.note,
  };
}

export function buildStatus(input: {
  previous: UpdateStatus;
  generatedAt: string;
  laDate: string;
  outcome: "success" | "failed" | "validation_failed";
  filingsChecked: boolean;
  newItems: number;
  queueLength: number;
  issuersWatched: number;
  sofrAsOf: string | null;
  ust10yAsOf: string | null;
  warnings: string[];
  validationOk: boolean;
  note: string;
}): UpdateStatus {
  const success = input.outcome === "success";
  const emptyRuns = !input.filingsChecked
    ? input.previous.consecutiveEmptyRuns
    : input.newItems === 0
      ? input.previous.consecutiveEmptyRuns + 1
      : 0;
  const ratesAsOf = input.sofrAsOf ?? input.ust10yAsOf;
  return {
    schemaVersion: 1,
    generatedAt: input.generatedAt,
    lastSuccessfulRun: success ? input.generatedAt : input.previous.lastSuccessfulRun,
    lastRunAt: input.generatedAt,
    lastRunOutcome: input.outcome,
    sofrAsOf: input.sofrAsOf,
    ust10yAsOf: input.ust10yAsOf,
    ratesAsOf,
    ratesUpdatedAt: input.previous.ratesUpdatedAt,
    filingsLastChecked: input.filingsChecked ? input.laDate : input.previous.filingsLastChecked,
    issuersWatched: input.issuersWatched,
    itemsFound: input.newItems,
    queueLength: input.queueLength,
    consecutiveEmptyRuns: emptyRuns,
    consecutiveFailedRuns: success ? 0 : input.previous.consecutiveFailedRuns + 1,
    warnings: input.warnings.slice(0, 50),
    validationOk: input.validationOk,
    note: input.note,
  };
}

function asString(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function asDate(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const match = /^(\d{4}-\d{2}-\d{2})/.exec(value.trim());
  return match?.[1] ?? null;
}

function asCount(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 ? Math.floor(value) : 0;
}
