import { parseItemList, WATCHED_FORMS } from "./classify.ts";

const ACCESSION = /^\d{10}-\d{2}-\d{6}$/;

export interface SubmissionFiling {
  accession: string;
  form: string;
  filingDate: string;
  items: string[];
  primaryDocument: string;
}

export interface SubmissionSnapshot {
  cik: string;
  name: string;
  tickers: string[];
  filings: SubmissionFiling[];
  oldestRecentDate: string | null;
}

export function padCik(cik: string): string {
  const digits = cik.replace(/\D/g, "");
  return digits.padStart(10, "0");
}

export function submissionsUrl(cik: string): string {
  return `https://data.sec.gov/submissions/CIK${padCik(cik)}.json`;
}

export function archiveUrl(cik: string, accession: string, primaryDocument?: string): string {
  const bare = String(Number(padCik(cik)));
  const compact = accession.replace(/-/g, "");
  const file = primaryDocument && primaryDocument.trim() ? primaryDocument.trim() : `${accession}-index.html`;
  return `https://www.sec.gov/Archives/edgar/data/${bare}/${compact}/${file}`;
}

export function isAccession(value: string): boolean {
  return ACCESSION.test(value.trim());
}

export function parseSubmissions(body: unknown): SubmissionSnapshot | null {
  if (!body || typeof body !== "object") return null;
  const record = body as {
    cik?: unknown;
    name?: unknown;
    tickers?: unknown;
    filings?: { recent?: Record<string, unknown> };
  };
  const recent = record.filings?.recent;
  if (!recent || typeof recent !== "object") return null;
  const forms = arrayOfStrings(recent.form);
  const dates = arrayOfStrings(recent.filingDate);
  const accessions = arrayOfStrings(recent.accessionNumber);
  const documents = arrayOfStrings(recent.primaryDocument);
  const itemsColumn = Array.isArray(recent.items) ? recent.items : [];
  const filings: SubmissionFiling[] = [];
  const length = Math.min(forms.length, dates.length, accessions.length);
  for (let index = 0; index < length; index += 1) {
    const accession = accessions[index]?.trim() ?? "";
    const form = forms[index]?.trim() ?? "";
    const filingDate = dates[index]?.trim() ?? "";
    if (!isAccession(accession) || !form || !/^\d{4}-\d{2}-\d{2}$/.test(filingDate)) continue;
    filings.push({
      accession,
      form,
      filingDate,
      items: parseItemList(itemsColumn[index]),
      primaryDocument: documents[index]?.trim() ?? "",
    });
  }
  const tickers = Array.isArray(record.tickers)
    ? record.tickers.filter((ticker): ticker is string => typeof ticker === "string").map((ticker) => ticker.toUpperCase())
    : [];
  const oldest = dates.filter((date) => /^\d{4}-\d{2}-\d{2}$/.test(date)).sort()[0] ?? null;
  return {
    cik: padCik(typeof record.cik === "string" || typeof record.cik === "number" ? String(record.cik) : ""),
    name: typeof record.name === "string" ? record.name.trim() : "",
    tickers,
    filings,
    oldestRecentDate: oldest,
  };
}

export function filingsInWindow(filings: readonly SubmissionFiling[], start: string, end: string): SubmissionFiling[] {
  return filings.filter((filing) => {
    if (!WATCHED_FORMS.has(filing.form.toUpperCase())) return false;
    return filing.filingDate >= start && filing.filingDate <= end;
  });
}

export interface EftsHit {
  accession: string;
  form: string;
  filingDate: string;
  items: string[];
  ciks: string[];
  displayNames: string[];
}

export interface EftsPage {
  total: number | null;
  hits: EftsHit[];
}

export function parseEfts(body: unknown): EftsPage {
  if (!body || typeof body !== "object") return { total: null, hits: [] };
  const hitsWrap = (body as { hits?: { total?: { value?: unknown }; hits?: unknown } }).hits;
  const total = typeof hitsWrap?.total?.value === "number" ? hitsWrap.total.value : null;
  const rows = Array.isArray(hitsWrap?.hits) ? hitsWrap.hits : [];
  const hits: EftsHit[] = [];
  for (const row of rows) {
    if (!row || typeof row !== "object") continue;
    const source = (row as { _source?: unknown })._source;
    if (!source || typeof source !== "object") continue;
    const record = source as {
      adsh?: unknown;
      form?: unknown;
      file_date?: unknown;
      ciks?: unknown;
      display_names?: unknown;
      items?: unknown;
    };
    const accession = typeof record.adsh === "string" ? record.adsh.trim() : "";
    const form = typeof record.form === "string" ? record.form.trim() : "";
    const filingDate = typeof record.file_date === "string" ? record.file_date.trim() : "";
    if (!isAccession(accession) || !form || !/^\d{4}-\d{2}-\d{2}$/.test(filingDate)) continue;
    hits.push({
      accession,
      form,
      filingDate,
      items: parseItemList(record.items),
      ciks: Array.isArray(record.ciks) ? record.ciks.map((cik) => padCik(String(cik))) : [],
      displayNames: Array.isArray(record.display_names)
        ? record.display_names.filter((name): name is string => typeof name === "string")
        : [],
    });
  }
  return { total, hits };
}

export function eftsSearchUrl(query: string, forms: string, start: string, end: string): string {
  const url = new URL("https://efts.sec.gov/LATEST/search-index");
  url.searchParams.set("q", query);
  url.searchParams.set("forms", forms);
  url.searchParams.set("startdt", start);
  url.searchParams.set("enddt", end);
  return url.toString();
}

export interface EftsSweep {
  id: string;
  q: string;
  forms: string;
  note: string;
}

/**
 * Sweeps that were checked against the live EFTS index on 2026-12-01.
 * Space-separated terms behave like AND. The word AND returned zero hits.
 * An unfiltered "senior notes" search is mostly bank structured notes, so the
 * senior-notes sweeps also require GPU or "data center".
 * Delayed-draw searches omit 10-Q/10-K because that slice was BDC portfolio holdings.
 */
export const EFTS_SWEEPS: readonly EftsSweep[] = [
  {
    id: "gpu",
    q: "GPU",
    forms: "424B2,424B3,424B4,424B5,FWP,8-K,8-K/A",
    note: "The word GPU on prospectus supplements, free writing prospectuses, and 8-Ks.",
  },
  {
    id: "ddtl",
    q: '"delayed draw term loan"',
    forms: "8-K,8-K/A,424B2,424B5,FWP",
    note: "Delayed-draw term loan on 8-Ks and prospectus supplements. 10-Q and 10-K are left out: on 2026-12-01 a one-month search that included them was mostly business-development-company holdings (415 hits).",
  },
  {
    id: "senior-notes-gpu",
    q: '"senior notes" GPU',
    forms: "424B2,424B5,FWP,8-K,8-K/A",
    note: 'Both "senior notes" and GPU. A senior-notes search with no second term returned 476 hits from 2026-11-24 to 2026-12-01, mostly bank notes.',
  },
  {
    id: "senior-notes-data-center",
    q: '"senior notes" "data center"',
    forms: "424B2,424B5,FWP,8-K,8-K/A",
    note: 'Both "senior notes" and "data center", to surface data-center issuers that are not on the watchlist.',
  },
];

export const MAX_EFTS_HITS_PER_SWEEP = 25;

function arrayOfStrings(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.map((item) => (typeof item === "string" ? item : ""));
}
