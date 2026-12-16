import { laDateString } from "./dates.ts";
import { fetchJson, redactSecrets, type FetchLike } from "./http.ts";
import {
  applyMacroRates,
  FRED_DGS10_PUBLIC_URL,
  fredDgs10Url,
  fredSeriesUrl,
  parseFredDgs10Body,
  parseFredSeriesBody,
  parseSofrBody,
  SOFR_URL,
  syncedOnLabel,
  type FredTreasurySeriesId,
} from "./rates.ts";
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
  ust2y?: number;
  ust2yAsOf?: string;
  ust5y?: number;
  ust5yAsOf?: string;
  ust30y?: number;
  ust30yAsOf?: string;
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

function optionalHistoryTenor(
  rate: unknown,
  asOf: unknown,
): { rate: number; asOf: string } | null {
  if (typeof rate === "number" && Number.isFinite(rate) && typeof asOf === "string" && /^\d{4}-\d{2}-\d{2}$/.test(asOf)) {
    return { rate, asOf };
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
      const ust2y = optionalHistoryTenor(record.ust2y, record.ust2yAsOf);
      const ust5y = optionalHistoryTenor(record.ust5y, record.ust5yAsOf);
      const ust30y = optionalHistoryTenor(record.ust30y, record.ust30yAsOf);
      entries.push({
        date: record.date,
        sofr: record.sofr,
        ust10y: record.ust10y,
        sofrAsOf: record.sofrAsOf,
        ust10yAsOf: record.ust10yAsOf,
        ...(ust2y ? { ust2y: ust2y.rate, ust2yAsOf: ust2y.asOf } : {}),
        ...(ust5y ? { ust5y: ust5y.rate, ust5yAsOf: ust5y.asOf } : {}),
        ...(ust30y ? { ust30y: ust30y.rate, ust30yAsOf: ust30y.asOf } : {}),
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
  ust2y?: RatePrint | null;
  ust5y?: RatePrint | null;
  ust30y?: RatePrint | null;
  recordedOn: string;
  ratesUpdatedAt: string;
}): DailyRatesResult {
  const sofrProblem = validateDailyPrint("SOFR", input.sofr, input.macro.sofr, input.macro.sofr_as_of);
  if (sofrProblem) return { ok: false, reason: sofrProblem };
  const ustProblem = validateDailyPrint("UST 10Y", input.ust10y, input.macro.ust10y, input.macro.ust10y_as_of);
  if (ustProblem) return { ok: false, reason: ustProblem };
  if (input.ust2y) {
    const p2 = validateDailyPrint("UST 2Y", input.ust2y, input.macro.ust2y, input.macro.ust2y_as_of);
    if (p2) return { ok: false, reason: p2 };
  }
  if (input.ust5y) {
    const p5 = validateDailyPrint("UST 5Y", input.ust5y, input.macro.ust5y, input.macro.ust5y_as_of);
    if (p5) return { ok: false, reason: p5 };
  }
  if (input.ust30y) {
    const p30 = validateDailyPrint("UST 30Y", input.ust30y, input.macro.ust30y, input.macro.ust30y_as_of);
    if (p30) return { ok: false, reason: p30 };
  }

  const applied = applyMacroRates(input.macro, {
    sofr: input.sofr,
    ust10y: input.ust10y,
    ust2y: input.ust2y ?? null,
    ust5y: input.ust5y ?? null,
    ust30y: input.ust30y ?? null,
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

  const nextUst2y = optionalHistoryTenor(applied.next.ust2y, applied.next.ust2y_as_of);
  const nextUst5y = optionalHistoryTenor(applied.next.ust5y, applied.next.ust5y_as_of);
  const nextUst30y = optionalHistoryTenor(applied.next.ust30y, applied.next.ust30y_as_of);

  const history = appendRatesHistory(input.history, {
    date: input.recordedOn,
    sofr: input.sofr.rate,
    ust10y: input.ust10y.rate,
    sofrAsOf: input.sofr.asOf,
    ust10yAsOf: input.ust10y.asOf,
    ...(nextUst2y ? { ust2y: nextUst2y.rate, ust2yAsOf: nextUst2y.asOf } : {}),
    ...(nextUst5y ? { ust5y: nextUst5y.rate, ust5yAsOf: nextUst5y.asOf } : {}),
    ...(nextUst30y ? { ust30y: nextUst30y.rate, ust30yAsOf: nextUst30y.asOf } : {}),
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

async function fetchOptionalFredTenor(
  fetchImpl: FetchLike,
  fredApiKey: string,
  seriesId: Extract<FredTreasurySeriesId, "DGS2" | "DGS5" | "DGS30">,
  label: string,
  previousRate: unknown,
  previousAsOf: unknown,
): Promise<RatePrint | null> {
  try {
    const response = await fetchJson(fetchImpl, fredSeriesUrl(seriesId, fredApiKey), {
      Accept: "application/json",
    });
    if (!response.ok) return null;
    const parsed = parseFredSeriesBody(response.body, seriesId);
    if (!parsed.ok) return null;
    const problem = validateDailyPrint(label, parsed.print, previousRate, previousAsOf);
    if (problem) return null;
    return parsed.print;
  } catch {
    return null;
  }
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
  const macroRecord = input.macro as Record<string, unknown>;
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

  const [ust2y, ust5y, ust30y] = await Promise.all([
    fetchOptionalFredTenor(fetchImpl, fredApiKey, "DGS2", "UST 2Y", macroRecord.ust2y, macroRecord.ust2y_as_of),
    fetchOptionalFredTenor(fetchImpl, fredApiKey, "DGS5", "UST 5Y", macroRecord.ust5y, macroRecord.ust5y_as_of),
    fetchOptionalFredTenor(fetchImpl, fredApiKey, "DGS30", "UST 30Y", macroRecord.ust30y, macroRecord.ust30y_as_of),
  ]);

  return decideDailyRates({
    macro: macroRecord,
    status: input.status,
    history: input.history,
    sofr: sofr.print,
    ust10y: ust.print,
    ust2y,
    ust5y,
    ust30y,
    recordedOn: laDateString(input.now),
    ratesUpdatedAt: input.now.toISOString(),
  });
}
