import type { ExpectedTotals } from "./types.ts";

export const REQUIRED_SOURCED_FIELDS = ["coupon", "maturityDate", "issueSizeM"] as const;
export const ALLOWED_SOURCED_FIELDS = [
  "coupon",
  "maturityDate",
  "issueSizeM",
  "seniority",
  "nextCallDate",
] as const;

export interface FieldSourceEntry {
  url: string;
  locator: string;
  verifiedAt: string;
}

export interface BondRow {
  id: string;
  ticker: string;
  cusip: string;
  coupon: number;
  maturityYear: number;
  maturityDate: string;
  issueSizeM: number;
  dealStatus: string;
  sourceUrl: string;
  asOf?: string;
  pricingDate?: string;
  isFloatingRate?: boolean;
  couponDisplay?: string;
  sources?: unknown;
}

export interface ValidateBookOptions {
  provenanceAllowlist?: ReadonlySet<string>;
}

export interface StaleRow {
  id: string;
  ticker: string;
  asOf: string;
  ageDays: number;
}

export interface ValidationResult {
  ok: boolean;
  errors: string[];
  stale: StaleRow[];
  totalParM: number | null;
  bondCount: number;
}

const EDGAR_SPECIFIC = /^https:\/\/www\.sec\.gov\/Archives\/edgar\/data\/\d+\/\S+/i;
const STALE_DAYS = 90;
const ALLOWED_SOURCED_SET = new Set<string>(ALLOWED_SOURCED_FIELDS);

export function validateBook(
  bonds: unknown,
  expected: ExpectedTotals,
  referenceDate: string,
  options?: ValidateBookOptions,
): ValidationResult {
  const errors: string[] = [];
  if (!Array.isArray(bonds)) {
    return { ok: false, errors: ["bonds.json is not an array."], stale: [], totalParM: null, bondCount: 0 };
  }
  const rows: BondRow[] = [];
  bonds.forEach((row, index) => {
    const parsed = parseBond(row);
    if (!parsed.ok) {
      errors.push(`Row ${index}: ${parsed.reason}`);
      return;
    }
    rows.push(parsed.row);
  });

  const ids = new Map<string, number>();
  const cusips = new Map<string, string[]>();
  let total = 0;
  for (const row of rows) {
    ids.set(row.id, (ids.get(row.id) ?? 0) + 1);
    const cusip = row.cusip.trim().toUpperCase();
    const owners = cusips.get(cusip) ?? [];
    owners.push(row.id);
    cusips.set(cusip, owners);
    total += row.issueSizeM;
    if (!sourceUrlOk(row.sourceUrl)) {
      errors.push(
        `${row.id} sourceUrl is not a specific https://www.sec.gov/Archives/edgar/data/ filing or a company https URL.`,
      );
    }
    if (row.coupon < 0 || row.coupon > 20) {
      errors.push(`${row.id} coupon ${row.coupon} is outside 0–20.`);
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(row.maturityDate)) {
      errors.push(`${row.id} maturityDate ${row.maturityDate} is not YYYY-MM-DD.`);
    } else if (Number(row.maturityDate.slice(0, 4)) !== row.maturityYear) {
      errors.push(`${row.id} maturityYear ${row.maturityYear} does not match ${row.maturityDate}.`);
    } else {
      const year = row.maturityYear;
      if (year < 2024 || year > 2120) errors.push(`${row.id} maturityYear ${year} is not plausible.`);
    }
    if (!(row.issueSizeM > 0)) errors.push(`${row.id} issueSizeM must be positive.`);
    if (row.dealStatus !== "Closed" && row.dealStatus !== "Pending Syndication") {
      errors.push(`${row.id} dealStatus ${row.dealStatus} is not Closed or Pending Syndication.`);
    }
    if (row.isFloatingRate && !(row.couponDisplay && row.couponDisplay.trim())) {
      errors.push(`${row.id} is floating-rate and has no couponDisplay.`);
    }

    const validSourceFields = validateRowSources(row.id, row.sources, errors);
    if (options?.provenanceAllowlist && !options.provenanceAllowlist.has(row.id)) {
      const missing = REQUIRED_SOURCED_FIELDS.filter((field) => !validSourceFields.has(field));
      if (missing.length > 0) {
        errors.push(
          `${row.id} is not grandfathered in provenance-allowlist.json and requires valid field-level sources for: ${missing.join(", ")}.`,
        );
      }
    }
  }
  for (const [id, count] of ids) {
    if (count > 1) errors.push(`Duplicate id ${id} (${count}).`);
  }
  for (const [cusip, owners] of cusips) {
    if (owners.length > 1) errors.push(`Duplicate CUSIP ${cusip} on ${owners.join(", ")}.`);
  }
  if (options?.provenanceAllowlist && rows.length === bonds.length) {
    for (const allowlistedId of options.provenanceAllowlist) {
      if (!ids.has(allowlistedId)) {
        errors.push(
          `provenance-allowlist.json contains retired id ${allowlistedId}; remove it so the allowlist only shrinks.`,
        );
      }
    }
  }

  if (rows.length === bonds.length && total !== expected.totalParM) {
    errors.push(`Total par is ${total}M. Expected ${expected.totalParM}M. This job must not change the book.`);
  } else if (rows.length !== bonds.length) {
    errors.push("Total par was not checked because some rows could not be read.");
  }

  for (const check of expected.checks) {
    const sum = rows
      .filter((row) => row.ticker.toUpperCase() === check.ticker.toUpperCase() && row.dealStatus === check.dealStatus)
      .reduce((acc, row) => acc + row.issueSizeM, 0);
    if (sum !== check.issueSizeM) {
      errors.push(
        `${check.id}: ${check.ticker} ${check.dealStatus} sums to ${sum}M, expected ${check.issueSizeM}M. ${check.note ?? ""}`.trim(),
      );
    }
  }

  const stale = rows
    .filter((row) => row.dealStatus === "Closed")
    .map((row) => {
      const sourceDate = (row.asOf || row.pricingDate || "").trim();
      if (!/^\d{4}-\d{2}-\d{2}$/.test(sourceDate)) return null;
      const ageDays = daysBetween(sourceDate, referenceDate);
      if (ageDays <= STALE_DAYS) return null;
      return { id: row.id, ticker: row.ticker, asOf: sourceDate, ageDays };
    })
    .filter((row): row is StaleRow => row !== null)
    .sort((a, b) => b.ageDays - a.ageDays || a.id.localeCompare(b.id));

  return {
    ok: errors.length === 0,
    errors,
    stale,
    totalParM: rows.length === bonds.length ? total : null,
    bondCount: rows.length,
  };
}

export function parseProvenanceAllowlist(raw: unknown): Set<string> {
  const entries = Array.isArray(raw)
    ? raw
    : raw && typeof raw === "object" && Array.isArray((raw as { grandfatheredIds?: unknown }).grandfatheredIds)
      ? (raw as { grandfatheredIds: unknown[] }).grandfatheredIds
      : [];
  return new Set(
    entries
      .filter((value): value is string => typeof value === "string" && value.trim().length > 0)
      .map((value) => value.trim()),
  );
}

function validateRowSources(bondId: string, rawSources: unknown, errors: string[]): Set<string> {
  const validFields = new Set<string>();
  if (rawSources === undefined) return validFields;
  if (!rawSources || typeof rawSources !== "object" || Array.isArray(rawSources)) {
    errors.push(`${bondId} sources must be an object keyed by field name.`);
    return validFields;
  }
  for (const [field, entry] of Object.entries(rawSources as Record<string, unknown>)) {
    if (!ALLOWED_SOURCED_SET.has(field)) {
      errors.push(`${bondId} sources.${field} is not a supported field (${ALLOWED_SOURCED_FIELDS.join(", ")}).`);
      continue;
    }
    if (!entry || typeof entry !== "object" || Array.isArray(entry)) {
      errors.push(`${bondId} sources.${field} must be an object with url, locator, and verifiedAt.`);
      continue;
    }
    const rec = entry as Record<string, unknown>;
    let fieldOk = true;
    if (typeof rec.url !== "string" || !sourceUrlOk(rec.url.trim())) {
      errors.push(`${bondId} sources.${field}.url is not a specific EDGAR or company https URL.`);
      fieldOk = false;
    }
    if (typeof rec.locator !== "string" || !rec.locator.trim()) {
      errors.push(`${bondId} sources.${field}.locator must be a non-empty string.`);
      fieldOk = false;
    }
    if (typeof rec.verifiedAt !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(rec.verifiedAt.trim())) {
      errors.push(`${bondId} sources.${field}.verifiedAt must be YYYY-MM-DD.`);
      fieldOk = false;
    }
    if (fieldOk) validFields.add(field);
  }
  return validFields;
}

export function parseExpectedTotals(raw: unknown): ExpectedTotals {
  const fallback: ExpectedTotals = { totalParM: 356385, checks: [] };
  if (!raw || typeof raw !== "object") return fallback;
  const record = raw as { totalParM?: unknown; checks?: unknown };
  const totalParM = typeof record.totalParM === "number" ? record.totalParM : fallback.totalParM;
  const checks = Array.isArray(record.checks)
    ? record.checks.flatMap((row) => {
        if (!row || typeof row !== "object") return [];
        const check = row as {
          id?: unknown;
          ticker?: unknown;
          dealStatus?: unknown;
          issueSizeM?: unknown;
          note?: unknown;
        };
        if (
          typeof check.id !== "string" ||
          typeof check.ticker !== "string" ||
          typeof check.dealStatus !== "string" ||
          typeof check.issueSizeM !== "number"
        ) {
          return [];
        }
        return [
          {
            id: check.id,
            ticker: check.ticker,
            dealStatus: check.dealStatus,
            issueSizeM: check.issueSizeM,
            ...(typeof check.note === "string" ? { note: check.note } : {}),
          },
        ];
      })
    : [];
  return { totalParM, checks };
}

function sourceUrlOk(url: string): boolean {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return false;
  }
  if (parsed.protocol !== "https:") return false;
  if (parsed.hostname === "www.sec.gov" || parsed.hostname === "sec.gov") {
    return EDGAR_SPECIFIC.test(url);
  }
  return parsed.hostname.includes(".");
}

function daysBetween(start: string, end: string): number {
  const a = Date.parse(`${start}T00:00:00Z`);
  const b = Date.parse(`${end}T00:00:00Z`);
  if (Number.isNaN(a) || Number.isNaN(b)) return 0;
  return Math.floor((b - a) / 86400000);
}

function parseBond(row: unknown): { ok: true; row: BondRow } | { ok: false; reason: string } {
  if (!row || typeof row !== "object") return { ok: false, reason: "not an object." };
  const record = row as Record<string, unknown>;
  const id = typeof record.id === "string" ? record.id.trim() : "";
  const ticker = typeof record.ticker === "string" ? record.ticker.trim() : "";
  const cusip = typeof record.cusip === "string" ? record.cusip.trim() : "";
  const maturityDate = typeof record.maturityDate === "string" ? record.maturityDate.trim() : "";
  const sourceUrl = typeof record.sourceUrl === "string" ? record.sourceUrl.trim() : "";
  const dealStatus = typeof record.dealStatus === "string" ? record.dealStatus.trim() : "";
  if (!id || !ticker || !cusip || !maturityDate || !sourceUrl || !dealStatus) {
    return { ok: false, reason: "missing id, ticker, cusip, maturityDate, sourceUrl, or dealStatus." };
  }
  if (typeof record.coupon !== "number" || typeof record.maturityYear !== "number" || typeof record.issueSizeM !== "number") {
    return { ok: false, reason: "coupon, maturityYear, and issueSizeM must be numbers." };
  }
  return {
    ok: true,
    row: {
      id,
      ticker,
      cusip,
      coupon: record.coupon,
      maturityYear: record.maturityYear,
      maturityDate,
      issueSizeM: record.issueSizeM,
      dealStatus,
      sourceUrl,
      ...(typeof record.asOf === "string" ? { asOf: record.asOf } : {}),
      ...(typeof record.pricingDate === "string" ? { pricingDate: record.pricingDate } : {}),
      ...(typeof record.isFloatingRate === "boolean" ? { isFloatingRate: record.isFloatingRate } : {}),
      ...(typeof record.couponDisplay === "string" ? { couponDisplay: record.couponDisplay } : {}),
      ...(record.sources !== undefined ? { sources: record.sources } : {}),
    },
  };
}
