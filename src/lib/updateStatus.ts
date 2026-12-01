const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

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

/**
 * Footer text for a completed check. Returns null when the file is missing,
 * still the empty placeholder, or does not have both a rate date and a filing check.
 * It does not claim a live feed.
 */
export function formatUpdateStatusChip(raw: unknown): string | null {
  if (!raw || typeof raw !== "object") return null;
  const record = raw as Record<string, unknown>;
  const filings = isoDate(record.filingsLastChecked);
  if (!filings) return null;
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
  if (!ratesLabel) return null;
  return `${ratesLabel} · Filings last checked ${displayDate(filings)}`;
}
