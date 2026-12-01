/**
 * Shared types for the weekly data check.
 * These modules use Web `fetch` only so a later Cloudflare Worker can call them.
 */

export type QueueRole = "issuer" | "sponsor" | "off-watchlist";
export type FilingOrigin = "submissions" | "efts";

export interface QueueItem {
  accession: string;
  issuer: string;
  ticker: string;
  cik: string;
  form: string;
  filingDate: string;
  items: string[];
  hint: string;
  detail: string;
  sourceUrl: string;
  origin: FilingOrigin;
  role: QueueRole;
  status: string;
  firstSeen: string;
}

export interface QueueFile {
  schemaVersion: 1;
  updatedAt: string | null;
  items: QueueItem[];
}

export interface RatePrint {
  rate: number;
  asOf: string;
}

export interface UpdateStatus {
  schemaVersion: 1;
  generatedAt: string | null;
  lastSuccessfulRun: string | null;
  lastRunAt: string | null;
  lastRunOutcome: "success" | "failed" | "validation_failed" | null;
  sofrAsOf: string | null;
  ust10yAsOf: string | null;
  ratesAsOf: string | null;
  ratesUpdatedAt: string | null;
  filingsLastChecked: string | null;
  issuersWatched: number;
  itemsFound: number;
  queueLength: number;
  consecutiveEmptyRuns: number;
  consecutiveFailedRuns: number;
  warnings: string[];
  validationOk: boolean | null;
  note: string;
}

export interface ExpectedCheck {
  id: string;
  ticker: string;
  dealStatus: string;
  issueSizeM: number;
  note?: string;
}

export interface ExpectedTotals {
  totalParM: number;
  checks: ExpectedCheck[];
}

export interface SourceNote {
  source: string;
  ok: boolean;
  detail: string;
  url?: string;
}
