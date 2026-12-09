const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export const MAX_RATES_STALE_BUSINESS_DAYS = 2;

export interface UpdateStatusDetails {
  chipText: string;
  ratesLabel: string;
  ratesAsOf: string;
  isStale: boolean;
  staleBusinessDays: number;
  staleWarning: string | null;
  hasRunFailure: boolean;
}

function isoDate(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const match = /^(\d{4}-\d{2}-\d{2})/.exec(value.trim());
  return match?.[1] ?? null;
}

function displayDate(iso: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) return iso;
  const month = MONTHS[Number(match[2]) - 1];
  const day = Number(match[3]);
  if (!month || !Number.isFinite(day)) return iso;
  return `${month} ${day}, ${match[1]}`;
}

function laDateString(now: Date): string {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Los_Angeles",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const year = parts.find((part) => part.type === "year")?.value;
  const month = parts.find((part) => part.type === "month")?.value;
  const day = parts.find((part) => part.type === "day")?.value;
  if (!year || !month || !day) {
    return now.toISOString().slice(0, 10);
  }
  return `${year}-${month}-${day}`;
}

export function businessDaysBetween(start: string, end: string): number {
  const a = /^(\d{4})-(\d{2})-(\d{2})$/.exec(start.trim());
  const b = /^(\d{4})-(\d{2})-(\d{2})$/.exec(end.trim());
  if (!a || !b) return 0;
  const startMs = Date.UTC(Number(a[1]), Number(a[2]) - 1, Number(a[3]));
  const endMs = Date.UTC(Number(b[1]), Number(b[2]) - 1, Number(b[3]));
  if (endMs <= startMs) return 0;
  let count = 0;
  for (let ms = startMs + 86400000; ms <= endMs; ms += 86400000) {
    const day = new Date(ms).getUTCDay();
    if (day >= 1 && day <= 5) count += 1;
  }
  return count;
}

export function getUpdateStatusDetails(
  raw: unknown,
  now: Date = new Date(),
): UpdateStatusDetails | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const record = raw as Record<string, unknown>;
  const filings = isoDate(record.filingsLastChecked);
  const sofr = isoDate(record.sofrAsOf);
  const ust = isoDate(record.ust10yAsOf);
  const rates = isoDate(record.ratesAsOf);

  let ratesLabel: string | null = null;
  if (sofr && ust && sofr !== ust) {
    ratesLabel = `Rates as of ${displayDate(sofr)} (SOFR) / ${displayDate(ust)} (UST 10Y)`;
  } else if (sofr && ust) {
    ratesLabel = `Rates as of ${displayDate(sofr)}`;
  } else if (sofr) {
    ratesLabel = `Rates as of ${displayDate(sofr)} (SOFR)`;
  } else if (ust) {
    ratesLabel = `Rates as of ${displayDate(ust)} (UST 10Y)`;
  } else if (rates) {
    ratesLabel = `Rates as of ${displayDate(rates)}`;
  }

  const effectiveRatesAsOf =
    rates ?? (sofr && ust ? (sofr >= ust ? sofr : ust) : (sofr ?? ust));
  if (!ratesLabel || !effectiveRatesAsOf) return null;

  const chipText = filings
    ? `${ratesLabel} · Filings last checked ${displayDate(filings)}`
    : ratesLabel;

  const todayIso = laDateString(now);
  const staleBusinessDays = businessDaysBetween(effectiveRatesAsOf, todayIso);
  const isStale = staleBusinessDays > MAX_RATES_STALE_BUSINESS_DAYS;

  const hasRunFailure =
    (typeof record.consecutiveFailedRuns === "number" &&
      Number.isFinite(record.consecutiveFailedRuns) &&
      record.consecutiveFailedRuns > 0) ||
    record.validationOk === false;

  let staleWarning: string | null = null;
  if (isStale) {
    staleWarning = `Rates stale (${staleBusinessDays} business days old)`;
  } else if (hasRunFailure) {
    staleWarning = "Last scheduled data check reported an error";
  }

  return {
    chipText,
    ratesLabel,
    ratesAsOf: effectiveRatesAsOf,
    isStale,
    staleBusinessDays,
    staleWarning,
    hasRunFailure,
  };
}

/**
 * Footer text. A rates date shows "Rates as of <date>". A filing check adds
 * "Filings last checked <date>". Nothing here says the rates are live.
 */
export function formatUpdateStatusChip(raw: unknown): string | null {
  return getUpdateStatusDetails(raw)?.chipText ?? null;
}
