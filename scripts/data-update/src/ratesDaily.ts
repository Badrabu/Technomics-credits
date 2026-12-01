import { laDateString } from "./dates.ts";
import { fetchJson, redactSecrets, type FetchLike } from "./http.ts";
import { applyMacroRates, SOFR_URL, FRED_DGS10_PUBLIC_URL, fredDgs10Url, parseFredDgs10Body, parseSofrBody, syncedOnLabel } from "./rates.ts";
import type { RatePrint } from "./types.ts";

/** Daily publishes are tighter than the weekly check: 0–15, and no move above 50 basis points. */
export const DAILY_RATE_MIN = 0;
export const DAILY_RATE_MAX = 15;
export const MAX_DAILY_MOVE = 0.5;
export const RATES_HISTORY_LIMIT = 90;

export const DAILY_RATE_FILES = [
  "public/data/macro_benchmarks.json",
  "public/data/update_status.json",
  "public/data/rates_history.json",
] as const;

export interface RatesHistoryEntry {
  date: string;
  sofr: number;
  ust10y: number;
  sofrAsOf: string;
  ust10yAsOf: string;
}

export interface RatesHistory {
  schemaVersion: 1;
  entries: RatesHistoryEntry[];
}

export type DailyRatesResult =
  | { ok: true; changed: false }
  | {
      ok: true;
      changed: true;
      macro: Record<string, unknown>;
      status: Record<string, unknown>;
      history: RatesHistory;
      message: string;
    }
  | { ok: false; reason: string };

export function validateDailyPrint(
  label: string,
  next: RatePrint,
  previousRate: unknown,
  previousAsOf: unknown,
): string | null {
  if (!Number.isFinite(next.rate) || next.rate < DAILY_RATE_MIN || next.rate > DAILY_RATE_MAX) {
    return `${label} ${next.rate} is outside ${DAILY_RATE_MIN}–${DAILY_RATE_MAX}.`;
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(next.asOf)) {
    return `${label} as-of date ${next.asOf} is not YYYY-MM-DD.`;
  }
  if (typeof previousAsOf === "string" && /^\d{4}-\d{2}-\d{2}$/.test(previousAsOf) && next.asOf < previousAsOf) {
    return `${label} as-of ${next.asOf} is older than the published ${previousAsOf}.`;
  }
  if (typeof previousRate === "number" && Number.isFinite(previousRate)) {
    const move = Math.abs(next.rate - previousRate);
    if (move > MAX_DAILY_MOVE + 1e-9) {
      return `${label} moved ${move.toFixed(2)} percentage points from ${previousRate}, which is more than ${MAX_DAILY_MOVE} (50 basis points).`;
    }
  }
  return null;
}

export function parseRatesHistory(raw: unknown): RatesHistory {
  if (!raw || typeof raw !== "object") return { schemaVersion: 1, entries: [] };
  const rows = (raw as { entries?: unknown }).entries;
  if (!Array.isArray(rows)) return { schemaVersion: 1, entries: [] };
  const entries: RatesHistoryEntry[] = [];
  for (const row of rows) {
    if (!row || typeof row !== "object") continue;
    const record = row as Partial<RatesHistoryEntry>;
    if (
      typeof record.date === "string" &&
      /^\d{4}-\d{2}-\d{2}$/.test(record.date) &&
      typeof record.sofr === "number" &&
      Number.isFinite(record.sofr) &&
      typeof record.ust10y === "number" &&
      Number.isFinite(record.ust10y) &&
      typeof record.sofrAsOf === "string" &&
      typeof record.ust10yAsOf === "string"
    ) {
      entries.push({
        date: record.date,
        sofr: record.sofr,
        ust10y: record.ust10y,
        sofrAsOf: record.sofrAsOf,
        ust10yAsOf: record.ust10yAsOf,
      });
    }
  }
  return { schemaVersion: 1, entries };
}

export function appendRatesHistory(history: unknown, entry: RatesHistoryEntry, limit = RATES_HISTORY_LIMIT): RatesHistory {
  const parsed = parseRatesHistory(history);
  const byDate = new Map<string, RatesHistoryEntry>();
  for (const row of parsed.entries) byDate.set(row.date, row);
  byDate.set(entry.date, entry);
  const entries = [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date)).slice(-limit);
  return { schemaVersion: 1, entries };
}

export function dailyCommitMessage(sofr: RatePrint, ust: RatePrint): string {
  const sofrText = sofr.rate.toFixed(2);
  const ustText = ust.rate.toFixed(2);
  if (sofr.asOf === ust.asOf) {
    return `rates: SOFR ${sofrText} / UST10Y ${ustText} as of ${sofr.asOf}`;
  }
  return `rates: SOFR ${sofrText} as of ${sofr.asOf} / UST10Y ${ustText} as of ${ust.asOf}`;
}

export function decideDailyRates(input: {
  macro: Record<string, unknown>;
  status: unknown;
  history: unknown;
  sofr: RatePrint;
  ust10y: RatePrint;
  recordedOn: string;
  ratesUpdatedAt: string;
}): DailyRatesResult {
  const sofrProblem = validateDailyPrint("SOFR", input.sofr, input.macro.sofr, input.macro.sofr_as_of);
  if (sofrProblem) return { ok: false, reason: sofrProblem };
  const ustProblem = validateDailyPrint("UST 10Y", input.ust10y, input.macro.ust10y, input.macro.ust10y_as_of);
  if (ustProblem) return { ok: false, reason: ustProblem };

  const applied = applyMacroRates(input.macro, {
    sofr: input.sofr,
    ust10y: input.ust10y,
    syncedOnLabel: syncedOnLabel(input.recordedOn),
  });
  if (!applied.changed) return { ok: true, changed: false };

  const status: Record<string, unknown> =
    input.status && typeof input.status === "object" && !Array.isArray(input.status)
      ? { ...(input.status as Record<string, unknown>) }
      : { schemaVersion: 1 };
  const ratesAsOf = input.sofr.asOf >= input.ust10y.asOf ? input.sofr.asOf : input.ust10y.asOf;
  status.sofrAsOf = input.sofr.asOf;
  status.ust10yAsOf = input.ust10y.asOf;
  status.ratesAsOf = ratesAsOf;
  status.ratesUpdatedAt = input.ratesUpdatedAt;

  const history = appendRatesHistory(input.history, {
    date: input.recordedOn,
    sofr: input.sofr.rate,
    ust10y: input.ust10y.rate,
    sofrAsOf: input.sofr.asOf,
    ust10yAsOf: input.ust10y.asOf,
  });

  return {
    ok: true,
    changed: true,
    macro: applied.next,
    status,
    history,
    message: dailyCommitMessage(input.sofr, input.ust10y),
  };
}

export async function runDailyRates(input: {
  now: Date;
  macro: unknown;
  status: unknown;
  history: unknown;
  fredApiKey?: string;
  fetchImpl?: FetchLike;
}): Promise<DailyRatesResult> {
  if (!input.macro || typeof input.macro !== "object" || Array.isArray(input.macro)) {
    return { ok: false, reason: "macro_benchmarks.json is not an object. Nothing was written." };
  }
  const fredApiKey = input.fredApiKey?.trim() ?? "";
  if (!fredApiKey) {
    return { ok: false, reason: "FRED_API_KEY is not set. The daily rates job did not publish." };
  }
  const fetchImpl = input.fetchImpl ?? fetch;
  const secrets = [fredApiKey];

  const sofrResponse = await fetchJson(fetchImpl, SOFR_URL, { Accept: "application/json" });
  if (!sofrResponse.ok) {
    return { ok: false, reason: `SOFR request failed: ${redactSecrets(sofrResponse.error ?? "unknown error", secrets)}` };
  }
  const sofr = parseSofrBody(sofrResponse.body);
  if (!sofr.ok) return { ok: false, reason: sofr.reason };

  const fredResponse = await fetchJson(fetchImpl, fredDgs10Url(fredApiKey), { Accept: "application/json" });
  if (!fredResponse.ok) {
    return {
      ok: false,
      reason: `FRED DGS10 request failed: ${redactSecrets(fredResponse.error ?? "unknown error", secrets)}. ${FRED_DGS10_PUBLIC_URL}`,
    };
  }
  const ust = parseFredDgs10Body(fredResponse.body);
  if (!ust.ok) return { ok: false, reason: redactSecrets(ust.reason, secrets) };

  return decideDailyRates({
    macro: input.macro as Record<string, unknown>,
    status: input.status,
    history: input.history,
    sofr: sofr.print,
    ust10y: ust.print,
    recordedOn: laDateString(input.now),
    ratesUpdatedAt: input.now.toISOString(),
  });
}
