import type { QueueItem } from "./types.ts";

export interface StaleGroup {
  ticker: string;
  count: number;
  oldest: string;
}

export interface RateLine {
  name: string;
  before: string;
  after: string;
  detail: string;
}

export interface WatchedLine {
  ticker: string;
  cik: string;
  role: string;
  secName: string;
  result: string;
}

export interface SweepLine {
  id: string;
  note: string;
  url: string;
  total: number | null;
  queued: number;
  error?: string;
}

export interface ReportModel {
  laDate: string;
  generatedAt: string;
  windowStart: string;
  windowEnd: string;
  validationOk: boolean;
  validationErrors: string[];
  filingsChecked: boolean;
  consecutiveEmptyRuns: number;
  consecutiveFailedRuns: number;
  failedThisRun: boolean;
  rates: RateLine[];
  added: QueueItem[];
  unchangedQueue: number;
  watched: WatchedLine[];
  manual: { ticker: string; reason: string }[];
  sweeps: SweepLine[];
  sources: SourceNote[];
  warnings: string[];
  stale: StaleGroup[];
  staleCount: number;
  bondCount: number;
  totalParM: number | null;
}

export interface SourceNote {
  source: string;
  ok: boolean;
  detail: string;
  url?: string;
}

export function renderReport(model: ReportModel): string {
  const lines: string[] = [];
  lines.push(`# Data review ${model.laDate}`);
  lines.push("");
  lines.push(
    "This check refreshes public rates and lists SEC filings for a person to read. It does not edit `bonds.json` or `pending_deals.json`. Merging publishes the macro file and the status chip only.",
  );
  lines.push("");
  if (!model.validationOk) {
    lines.push(
      "> **Validation failed.** The workflow is marked failed. Do not treat the book as clean. Bond files were not modified.",
    );
    lines.push("");
  }
  if (model.failedThisRun) {
    lines.push(
      `> **This check failed** (${model.consecutiveFailedRuns} in a row). Do not assume the filing list is current.`,
    );
    lines.push("");
  }
  if (model.filingsChecked && model.consecutiveEmptyRuns >= 3) {
    lines.push(
      `> **No new filings for ${model.consecutiveEmptyRuns} checks in a row.** The issuers may be quiet, or the date window may be wrong.`,
    );
    lines.push("");
  }
  lines.push(`Window: filings dated ${model.windowStart} through ${model.windowEnd} (America/Los_Angeles). Generated ${model.generatedAt}.`);
  lines.push("");
  lines.push("## Rates");
  lines.push("");
  for (const rate of model.rates) {
    lines.push(`- **${rate.name}:** ${rate.before} → ${rate.after}. ${rate.detail}`);
  }
  lines.push("");
  lines.push("## Sources");
  lines.push("");
  for (const source of model.sources) {
    const mark = source.ok ? "ok" : "failed";
    const url = source.url ? ` ${source.url}` : "";
    lines.push(`- **${source.source}** (${mark}): ${source.detail}${url}`);
  }
  lines.push("");
  lines.push(`## Filings to review (${model.added.length} new)`);
  lines.push("");
  if (model.added.length === 0) {
    lines.push("No new filings in this window. Items already in the queue were left as they were.");
  } else {
    lines.push("| Filed | Form | Issuer | Hint | Filing |");
    lines.push("| --- | --- | --- | --- | --- |");
    for (const item of model.added) {
      const who = `${cell(item.issuer)} (${cell(item.ticker || item.cik)})`;
      lines.push(
        `| ${item.filingDate} | ${cell(item.form)} | ${who} | ${cell(item.hint)} | [open](${item.sourceUrl}) |`,
      );
    }
    lines.push("");
    lines.push("Details:");
    lines.push("");
    for (const item of model.added) {
      lines.push(`- **${item.filingDate} ${item.form} ${item.ticker || item.cik}** (${item.accession}): ${item.detail}`);
      lines.push(`  ${item.sourceUrl}`);
    }
  }
  lines.push("");
  lines.push(`${model.unchangedQueue} queue item(s) were already on file and were not changed.`);
  lines.push("");
  lines.push("## Issuers watched");
  lines.push("");
  if (model.watched.length === 0) {
    lines.push("No CIK was crawled.");
  } else {
    lines.push("| Ticker | CIK | Role | SEC name | Result |");
    lines.push("| --- | --- | --- | --- | --- |");
    for (const row of model.watched) {
      lines.push(
        `| ${cell(row.ticker)} | ${row.cik} | ${cell(row.role)} | ${cell(row.secName)} | ${cell(row.result)} |`,
      );
    }
  }
  lines.push("");
  lines.push("## Not crawled");
  lines.push("");
  if (model.manual.length === 0) {
    lines.push("Every ticker on the book had a CIK that was checked.");
  } else {
    for (const row of model.manual) {
      lines.push(`- **${row.ticker}:** ${row.reason}`);
    }
  }
  lines.push("");
  lines.push("## Full-text sweep");
  lines.push("");
  lines.push(
    "Known issuers are covered by the CIK crawl above. These searches look for debt language at other filers. Each search keeps at most 25 new accessions. The total is the live hit count.",
  );
  lines.push("");
  for (const sweep of model.sweeps) {
    const total = sweep.total === null ? "an unknown number of" : String(sweep.total);
    const problem = sweep.error ? ` Error: ${sweep.error}.` : "";
    lines.push(
      `- **${sweep.id}** — ${sweep.queued} hit(s) from this search, out of ${total}. The filing list above keeps one row per accession.${problem} ${sweep.note}`,
    );
    lines.push(`  ${sweep.url}`);
  }
  lines.push("");
  lines.push("## Validation");
  lines.push("");
  lines.push(
    model.totalParM === null
      ? `Bond rows read: ${model.bondCount}. Total par was not computed.`
      : `Bond rows read: ${model.bondCount}. Total par: ${model.totalParM.toLocaleString("en-US")}M.`,
  );
  if (model.validationOk) {
    lines.push("Validation passed. Stale rows are listed and do not fail the check.");
  } else {
    lines.push("Validation errors:");
    for (const error of model.validationErrors) lines.push(`- ${error}`);
  }
  lines.push("");
  lines.push(`## Stale rows (${model.staleCount} closed rows older than 90 days)`);
  lines.push("");
  lines.push("The dashboard already flags these. This job does not rewrite them.");
  lines.push("");
  if (model.stale.length === 0) {
    lines.push("None.");
  } else {
    lines.push("| Ticker | Stale rows | Oldest source date |");
    lines.push("| --- | --- | --- |");
    for (const row of model.stale) {
      lines.push(`| ${cell(row.ticker)} | ${row.count} | ${row.oldest} |`);
    }
  }
  lines.push("");
  if (model.warnings.length > 0) {
    lines.push("## Warnings");
    lines.push("");
    for (const warning of model.warnings) lines.push(`- ${warning}`);
    lines.push("");
  }
  lines.push("## Checklist");
  lines.push("");
  lines.push("- [ ] Open every filing link and decide whether the book should change");
  lines.push("- [ ] Rates match the source, or the skip reason is acceptable");
  lines.push("- [ ] The diff does not touch `bonds.json` or `pending_deals.json`");
  lines.push("- [ ] Optional: set a queue item's `status` to `accepted`, `rejected`, or `deferred` (the next run keeps it; it does not edit a bond)");
  lines.push("- [ ] Merge only if you want the macro file and the status chip to update");
  lines.push("");
  lines.push("Adding or changing a bond stays a separate edit. Update `scripts/data-update/expected-totals.json` in that edit so the next check still knows the closed total.");
  lines.push("");
  const text = lines.join("\n");
  if (text.length <= 60000) return text;
  return `${text.slice(0, 59000)}\n\n(Report truncated to fit a pull request description.)\n`;
}

export function staleGroups(rows: { ticker: string; asOf: string }[]): StaleGroup[] {
  const groups = new Map<string, StaleGroup>();
  for (const row of rows) {
    const current = groups.get(row.ticker);
    if (!current) {
      groups.set(row.ticker, { ticker: row.ticker, count: 1, oldest: row.asOf });
      continue;
    }
    current.count += 1;
    if (row.asOf < current.oldest) current.oldest = row.asOf;
  }
  return [...groups.values()].sort((a, b) => b.count - a.count || a.ticker.localeCompare(b.ticker));
}

function cell(value: string): string {
  return value.replace(/\|/g, "\\|").replace(/\n/g, " ");
}

export function rateBefore(value: unknown, asOf: unknown): string {
  const rate = typeof value === "number" && Number.isFinite(value) ? value.toFixed(2) : "missing";
  const date = typeof asOf === "string" && asOf.trim() ? asOf.trim() : "no date";
  return `${rate} (${date})`;
}

export function rateAfter(value: number | null, asOf: string | null, kept: string): string {
  if (value === null || !asOf) return kept;
  return `${value.toFixed(2)} (${asOf})`;
}
