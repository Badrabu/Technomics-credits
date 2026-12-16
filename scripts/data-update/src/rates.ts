import { displayDateLong } from "./dates.ts";
import type { RatePrint } from "./types.ts";

export type ParseResult = { ok: true; print: RatePrint } | { ok: false; reason: string };

export function parseSofrBody(body: unknown): ParseResult {
  if (!body || typeof body !== "object") {
    return { ok: false, reason: "NY Fed SOFR response was not a JSON object." };
  }
  const refRates = (body as { refRates?: unknown }).refRates;
  if (!Array.isArray(refRates) || refRates.length === 0) {
    return {
      ok: false,
      reason: "NY Fed SOFR response had no refRates row. That can happen on a weekend or holiday print.",
    };
  }
  const row = refRates[0];
  if (!row || typeof row !== "object") {
    return { ok: false, reason: "NY Fed SOFR row was empty." };
  }
  const record = row as { percentRate?: unknown; effectiveDate?: unknown };
  const rate = typeof record.percentRate === "number" ? record.percentRate : Number(record.percentRate);
  const asOf = typeof record.effectiveDate === "string" ? record.effectiveDate.trim() : "";
  if (!Number.isFinite(rate) || !/^\d{4}-\d{2}-\d{2}$/.test(asOf)) {
    return { ok: false, reason: "NY Fed SOFR row had no numeric percentRate and effectiveDate." };
  }
  if (rate < 0 || rate > 25) {
    return { ok: false, reason: `NY Fed SOFR print ${rate} is outside 0–25 and was not applied.` };
  }
  return { ok: true, print: { rate, asOf } };
}

export type FredTreasurySeriesId = "DGS2" | "DGS5" | "DGS10" | "DGS30";

export function parseFredSeriesBody(body: unknown, seriesId: FredTreasurySeriesId = "DGS10"): ParseResult {
  if (!body || typeof body !== "object") {
    return { ok: false, reason: `FRED ${seriesId} response was not a JSON object.` };
  }
  const record = body as { error_message?: unknown; observations?: unknown };
  if (typeof record.error_message === "string" && record.error_message.trim()) {
    return { ok: false, reason: `FRED ${seriesId} error: ${record.error_message.trim()}` };
  }
  if (!Array.isArray(record.observations)) {
    return { ok: false, reason: `FRED ${seriesId} response had no observations array.` };
  }
  let best: RatePrint | null = null;
  for (const row of record.observations) {
    if (!row || typeof row !== "object") continue;
    const observation = row as { date?: unknown; value?: unknown };
    const date = typeof observation.date === "string" ? observation.date.trim() : "";
    const raw = typeof observation.value === "string" ? observation.value.trim() : "";
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || raw === "" || raw === ".") continue;
    const rate = Number(raw);
    if (!Number.isFinite(rate) || rate < 0 || rate > 25) continue;
    if (!best || date > best.asOf) best = { rate, asOf: date };
  }
  if (!best) {
    return { ok: false, reason: `FRED ${seriesId} had no numeric observation (weekend and holiday values are ".").` };
  }
  return { ok: true, print: best };
}

export function parseFredDgs10Body(body: unknown): ParseResult {
  return parseFredSeriesBody(body, "DGS10");
}

export function fredSeriesUrl(seriesId: FredTreasurySeriesId, apiKey: string): string {
  const url = new URL("https://api.stlouisfed.org/fred/series/observations");
  url.searchParams.set("series_id", seriesId);
  url.searchParams.set("api_key", apiKey);
  url.searchParams.set("file_type", "json");
  url.searchParams.set("sort_order", "desc");
  url.searchParams.set("limit", "8");
  return url.toString();
}

export function fredSeriesPublicUrl(seriesId: FredTreasurySeriesId): string {
  return `https://api.stlouisfed.org/fred/series/observations?series_id=${seriesId}&file_type=json&sort_order=desc&limit=8`;
}

export function fredDgs10Url(apiKey: string): string {
  return fredSeriesUrl("DGS10", apiKey);
}

export const FRED_DGS10_PUBLIC_URL = fredSeriesPublicUrl("DGS10");

export const SOFR_URL = "https://markets.newyorkfed.org/api/rates/secured/sofr/last/1.json";

function sameRate(current: unknown, next: number): boolean {
  return typeof current === "number" && Number.isFinite(current) && Math.abs(current - next) < 1e-9;
}

export function applyMacroRates(
  macro: Record<string, unknown>,
  update: {
    sofr?: RatePrint | null;
    ust10y?: RatePrint | null;
    ust2y?: RatePrint | null;
    ust5y?: RatePrint | null;
    ust30y?: RatePrint | null;
    syncedOnLabel: string;
  },
): { next: Record<string, unknown>; changed: boolean } {
  const next: Record<string, unknown> = { ...macro };
  let changed = false;
  const fields: readonly [string, string, RatePrint | null | undefined][] = [
    ["sofr", "sofr_as_of", update.sofr],
    ["ust10y", "ust10y_as_of", update.ust10y],
    ["ust2y", "ust2y_as_of", update.ust2y],
    ["ust5y", "ust5y_as_of", update.ust5y],
    ["ust30y", "ust30y_as_of", update.ust30y],
  ];
  for (const [rateKey, asOfKey, print] of fields) {
    if (print && (!sameRate(next[rateKey], print.rate) || next[asOfKey] !== print.asOf)) {
      next[rateKey] = print.rate;
      next[asOfKey] = print.asOf;
      changed = true;
    }
  }
  if (changed) {
    next.lastDataSync = update.syncedOnLabel;
  }
  return { next, changed };
}

export function syncedOnLabel(laDate: string): string {
  return displayDateLong(laDate);
}
