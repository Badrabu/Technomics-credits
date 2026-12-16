import { WATCHED_FORMS, classifyFiling, sponsorShouldQueue, withRole } from "./classify.ts";
import { addIsoDays, isoDaysBetween, laDateString } from "./dates.ts";
import {
  EFTS_SWEEPS,
  MAX_EFTS_HITS_PER_SWEEP,
  archiveUrl,
  eftsSearchUrl,
  filingsInWindow,
  parseEfts,
  parseSubmissions,
  submissionsUrl,
} from "./edgar.ts";
import {
  createSecGet,
  fetchJson,
  redactSecrets,
  sanitizeSecUserAgent,
  secUserAgentMissingEmailMessage,
  userAgentLooksDeclared,
  type FetchLike,
} from "./http.ts";
import { mergeQueue, parseQueue } from "./queue.ts";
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
import { rateAfter, rateBefore, renderReport, staleGroups, type ReportModel } from "./report.ts";
import { buildStatus, parseStatus } from "./status.ts";
import type { QueueFile, QueueItem, SourceNote, UpdateStatus } from "./types.ts";
import { parseExpectedTotals, parseProvenanceAllowlist, validateBook } from "./validate.ts";
import { blockedIdentityNote, deriveWatchlist, verifyIdentity, type WatchEntry } from "./watchlist.ts";

export interface RunInput {
  now: Date;
  bonds: unknown;
  macro: unknown;
  queue: unknown;
  status: unknown;
  expectedTotals: unknown;
  provenanceAllowlist?: unknown;
  env: { fredApiKey?: string; secUserAgent?: string; lookbackDays?: number };
  fetchImpl?: FetchLike;
  sleep?: (ms: number) => Promise<void>;
  nowMs?: () => number;
  minIntervalMs?: number;
}

export interface RunResult {
  exitCode: 0 | 2;
  macro: Record<string, unknown> | null;
  macroChanged: boolean;
  queue: QueueFile;
  report: string;
  status: UpdateStatus;
  title: string;
  warnings: string[];
}

export async function runUpdate(input: RunInput): Promise<RunResult> {
  const warnings: string[] = [];
  const sources: SourceNote[] = [];
  const nowIso = input.now.toISOString();
  const laDate = laDateString(input.now);
  const previousStatus = parseStatus(input.status);
  const expected = parseExpectedTotals(input.expectedTotals);
  const provenanceAllowlist =
    input.provenanceAllowlist !== undefined
      ? parseProvenanceAllowlist(input.provenanceAllowlist)
      : undefined;
  const validation = validateBook(
    input.bonds,
    expected,
    laDate,
    provenanceAllowlist ? { provenanceAllowlist } : undefined,
  );
  const watch = deriveWatchlist(input.bonds);
  warnings.push(...watch.warnings);

  const macroRecord =
    input.macro && typeof input.macro === "object" && !Array.isArray(input.macro)
      ? { ...(input.macro as Record<string, unknown>) }
      : null;
  if (!macroRecord) warnings.push("macro_benchmarks.json was not an object. Rates were not written.");

  const window = resolveWindow(laDate, previousStatus.filingsLastChecked, input.env.lookbackDays);
  if (window.capped) {
    warnings.push("The lookback was capped at 90 days so a long gap does not replay the whole submissions history.");
  }

  const fetchImpl = input.fetchImpl ?? fetch;
  const fredKey = input.env.fredApiKey?.trim() ?? "";
  const secrets = fredKey ? [fredKey] : [];

  let sofrPrint: { rate: number; asOf: string } | null = null;
  const sofrResult = await fetchJson(fetchImpl, SOFR_URL, { Accept: "application/json" });
  if (!sofrResult.ok) {
    const detail = redactSecrets(sofrResult.error ?? "request failed", secrets);
    warnings.push(`SOFR was not refreshed: ${detail}. The previous value was kept.`);
    sources.push({ source: "NY Fed SOFR", ok: false, detail, url: SOFR_URL });
  } else {
    const parsed = parseSofrBody(sofrResult.body);
    if (!parsed.ok) {
      warnings.push(`${parsed.reason} The previous SOFR value was kept.`);
      sources.push({ source: "NY Fed SOFR", ok: false, detail: parsed.reason, url: SOFR_URL });
    } else {
      sofrPrint = parsed.print;
      sources.push({
        source: "NY Fed SOFR",
        ok: true,
        detail: `${parsed.print.rate.toFixed(2)} as of ${parsed.print.asOf}.`,
        url: SOFR_URL,
      });
    }
  }

  let ustPrint: { rate: number; asOf: string } | null = null;
  let ust2yPrint: { rate: number; asOf: string } | null = null;
  let ust5yPrint: { rate: number; asOf: string } | null = null;
  let ust30yPrint: { rate: number; asOf: string } | null = null;
  if (!fredKey) {
    const detail =
      "FRED_API_KEY is not set, so the 10-year Treasury (DGS10) was not refreshed. The previous value was kept.";
    warnings.push(detail);
    sources.push({ source: "FRED DGS10", ok: false, detail, url: FRED_DGS10_PUBLIC_URL });
  } else {
    const fredResult = await fetchJson(fetchImpl, fredDgs10Url(fredKey), { Accept: "application/json" });
    if (!fredResult.ok) {
      const detail = redactSecrets(fredResult.error ?? "request failed", secrets);
      warnings.push(`UST 10Y was not refreshed: ${detail}. The previous value was kept.`);
      sources.push({ source: "FRED DGS10", ok: false, detail, url: FRED_DGS10_PUBLIC_URL });
    } else {
      const parsed = parseFredDgs10Body(fredResult.body);
      if (!parsed.ok) {
        const detail = redactSecrets(parsed.reason, secrets);
        warnings.push(`${detail} The previous UST 10Y value was kept.`);
        sources.push({ source: "FRED DGS10", ok: false, detail, url: FRED_DGS10_PUBLIC_URL });
      } else {
        ustPrint = parsed.print;
        sources.push({
          source: "FRED DGS10",
          ok: true,
          detail: `${parsed.print.rate.toFixed(2)} as of ${parsed.print.asOf}.`,
          url: FRED_DGS10_PUBLIC_URL,
        });
        const fetchAuxTenor = async (
          seriesId: Extract<FredTreasurySeriesId, "DGS2" | "DGS5" | "DGS30">,
        ): Promise<{ rate: number; asOf: string } | null> => {
          try {
            const auxRes = await fetchJson(fetchImpl, fredSeriesUrl(seriesId, fredKey), {
              Accept: "application/json",
            });
            if (!auxRes.ok) return null;
            const auxParsed = parseFredSeriesBody(auxRes.body, seriesId);
            return auxParsed.ok ? auxParsed.print : null;
          } catch {
            return null;
          }
        };
        [ust2yPrint, ust5yPrint, ust30yPrint] = await Promise.all([
          fetchAuxTenor("DGS2"),
          fetchAuxTenor("DGS5"),
          fetchAuxTenor("DGS30"),
        ]);
      }
    }
  }

  const applied = macroRecord
    ? applyMacroRates(macroRecord, {
        sofr: sofrPrint,
        ust10y: ustPrint,
        ust2y: ust2yPrint,
        ust5y: ust5yPrint,
        ust30y: ust30yPrint,
        syncedOnLabel: syncedOnLabel(laDate),
      })
    : { next: null, changed: false };

  const userAgent = sanitizeSecUserAgent(input.env.secUserAgent);
  const discovered: QueueItem[] = [];
  const watchedLines: ReportModel["watched"] = [];
  let filingsChecked = false;
  let submissionFailures = 0;
  let submissionAttempts = 0;

  if (!userAgent.includes("@")) {
    const detail = secUserAgentMissingEmailMessage();
    warnings.push(detail);
    sources.push({ source: "SEC EDGAR", ok: false, detail });
  } else if (!userAgentLooksDeclared(userAgent)) {
    const detail =
      "SEC_USER_AGENT is missing or has no contact email. EDGAR was not called. Set a repo variable or secret such as: Technomics AI Capital Stack Monitor (you@example.com).";
    warnings.push(detail);
    sources.push({ source: "SEC EDGAR", ok: false, detail });
  } else {
    const secGet = createSecGet({
      userAgent,
      fetchImpl,
      minIntervalMs: input.minIntervalMs,
      sleep: input.sleep,
      now: input.nowMs,
    });
    const crawledCiks = new Set<string>();
    for (const entry of watch.entries) {
      submissionAttempts += 1;
      const url = submissionsUrl(entry.cik);
      const response = await secGet(url);
      if (!response.ok) {
        submissionFailures += 1;
        const detail = response.error ?? `HTTP ${response.status}`;
        warnings.push(`${entry.ticker} ${entry.cik}: ${detail}`);
        watchedLines.push({
          ticker: entry.ticker,
          cik: entry.cik,
          role: entry.role,
          secName: "",
          result: detail,
        });
        sources.push({ source: `EDGAR ${entry.ticker}`, ok: false, detail, url });
        continue;
      }
      let body: unknown;
      try {
        body = JSON.parse(response.body) as unknown;
      } catch {
        submissionFailures += 1;
        warnings.push(`${entry.ticker} ${entry.cik}: submissions response was not JSON.`);
        watchedLines.push({
          ticker: entry.ticker,
          cik: entry.cik,
          role: entry.role,
          secName: "",
          result: "submissions response was not JSON",
        });
        continue;
      }
      const snapshot = parseSubmissions(body);
      if (!snapshot) {
        submissionFailures += 1;
        warnings.push(`${entry.ticker} ${entry.cik}: submissions JSON had no filings.recent.`);
        watchedLines.push({
          ticker: entry.ticker,
          cik: entry.cik,
          role: entry.role,
          secName: "",
          result: "no filings.recent",
        });
        continue;
      }
      const identity = verifyIdentity(entry, snapshot);
      if (!identity.ok) {
        warnings.push(identity.reason);
        watchedLines.push({
          ticker: entry.ticker,
          cik: entry.cik,
          role: entry.role,
          secName: snapshot.name,
          result: identity.reason,
        });
        continue;
      }
      crawledCiks.add(entry.cik);
      if (snapshot.oldestRecentDate && snapshot.oldestRecentDate > window.start) {
        warnings.push(
          `${entry.ticker}: the submissions recent list starts at ${snapshot.oldestRecentDate}, which is after the window start ${window.start}. Older filings in the window were not listed.`,
        );
      }
      const filings = filingsInWindow(snapshot.filings, window.start, window.end);
      let kept = 0;
      for (const filing of filings) {
        if (entry.role === "sponsor" && !sponsorShouldQueue(filing.form, filing.items)) continue;
        discovered.push(toQueueItem(entry, snapshot.name, filing, nowIso));
        kept += 1;
      }
      watchedLines.push({
        ticker: entry.ticker,
        cik: entry.cik,
        role: entry.role,
        secName: snapshot.name,
        result: `${identity.reason} ${kept} filing(s) in the window.`,
      });
    }

    filingsChecked = submissionAttempts === 0 || submissionFailures < submissionAttempts;
    if (submissionAttempts > 0 && submissionFailures === submissionAttempts) {
      warnings.push("Every EDGAR submissions request failed. The filing check is incomplete.");
      filingsChecked = false;
    }
    sources.push({
      source: "SEC submissions",
      ok: filingsChecked,
      detail: `${submissionAttempts - submissionFailures} of ${submissionAttempts} CIK requests succeeded.`,
      url: "https://data.sec.gov/submissions/CIK##########.json",
    });

    const sweeps: ReportModel["sweeps"] = [];
    for (const sweep of EFTS_SWEEPS) {
      const url = eftsSearchUrl(sweep.q, sweep.forms, window.start, window.end);
      const response = await secGet(url);
      if (!response.ok) {
        const detail = response.error ?? `HTTP ${response.status}`;
        warnings.push(`EFTS ${sweep.id}: ${detail}`);
        sweeps.push({ id: sweep.id, note: sweep.note, url, total: null, queued: 0, error: detail });
        continue;
      }
      let parsedBody: unknown;
      try {
        parsedBody = JSON.parse(response.body) as unknown;
      } catch {
        warnings.push(`EFTS ${sweep.id}: response was not JSON.`);
        sweeps.push({ id: sweep.id, note: sweep.note, url, total: null, queued: 0, error: "not JSON" });
        continue;
      }
      const page = parseEfts(parsedBody);
      let queued = 0;
      for (const hit of page.hits) {
        if (queued >= MAX_EFTS_HITS_PER_SWEEP) break;
        if (!WATCHED_FORMS.has(hit.form.toUpperCase())) continue;
        const primaryCik = hit.ciks[0] ?? "";
        if (!primaryCik || crawledCiks.has(primaryCik)) continue;
        const display = hit.displayNames[0] ?? "";
        const named = parseDisplayName(display);
        const blocked = blockedIdentityNote(primaryCik, named.issuer);
        const tickerOnBook = watch.entries.find((entry) => entry.ticker === named.ticker);
        const collision =
          tickerOnBook && tickerOnBook.cik !== primaryCik
            ? ` Ticker ${named.ticker} is already watched as CIK ${tickerOnBook.cik}, not ${primaryCik}.`
            : "";
        const classification = withRole(classifyFiling(hit.form, hit.items), "off-watchlist");
        discovered.push({
          accession: hit.accession,
          issuer: named.issuer || display || primaryCik,
          ticker: blocked ? "" : named.ticker,
          cik: primaryCik,
          form: hit.form,
          filingDate: hit.filingDate,
          items: hit.items,
          hint: classification.hint,
          detail: `${blocked ? `${blocked} ` : ""}${classification.detail}${collision} Sweep: ${sweep.id}.`,
          sourceUrl: archiveUrl(primaryCik, hit.accession),
          origin: "efts",
          role: "off-watchlist",
          status: "new",
          firstSeen: nowIso,
        });
        queued += 1;
      }
      if (page.total !== null && page.total > queued) {
        warnings.push(
          `EFTS ${sweep.id} reported ${page.total} hits. ${queued} new off-watchlist accessions were queued. Open the search URL for the rest.`,
        );
      }
      sweeps.push({ id: sweep.id, note: sweep.note, url, total: page.total, queued });
    }

    const existing = parseQueue(input.queue);
    const merged = mergeQueue(existing.items, discovered, nowIso);
    const queue: QueueFile = { schemaVersion: 1, updatedAt: nowIso, items: merged.items };
    const outcome = decideOutcome(validation.ok, filingsChecked);
    const status = buildStatus({
      previous: previousStatus,
      generatedAt: nowIso,
      laDate,
      outcome,
      filingsChecked,
      newItems: merged.added.length,
      queueLength: merged.items.length,
      issuersWatched: crawledCiks.size,
      sofrAsOf: dateField(applied.next?.sofr_as_of),
      ust10yAsOf: dateField(applied.next?.ust10y_as_of),
      warnings,
      validationOk: validation.ok,
      note: noteFor(outcome, merged.added.length, filingsChecked),
    });
    const model = modelFrom({
      laDate,
      generatedAt: nowIso,
      window,
      validation,
      filingsChecked,
      status,
      failedThisRun: outcome !== "success",
      macroBefore: macroRecord,
      sofrPrint,
      ustPrint,
      added: merged.added,
      unchangedQueue: existing.items.length,
      watched: watchedLines,
      manual: watch.manual.map((row) => ({ ticker: row.ticker, reason: row.reason })),
      sweeps,
      sources,
      warnings,
    });
    return {
      exitCode: outcome === "success" ? 0 : 2,
      macro: applied.next,
      macroChanged: applied.changed,
      queue,
      report: renderReport(model),
      status,
      title: titleFor(laDate, outcome, merged.added.length),
      warnings,
    };
  }

  const existing = parseQueue(input.queue);
  const merged = mergeQueue(existing.items, discovered, nowIso);
  const queue: QueueFile = { schemaVersion: 1, updatedAt: nowIso, items: merged.items };
  const outcome = decideOutcome(validation.ok, filingsChecked);
  const status = buildStatus({
    previous: previousStatus,
    generatedAt: nowIso,
    laDate,
    outcome,
    filingsChecked,
    newItems: merged.added.length,
    queueLength: merged.items.length,
    issuersWatched: 0,
    sofrAsOf: dateField(applied.next?.sofr_as_of),
    ust10yAsOf: dateField(applied.next?.ust10y_as_of),
    warnings,
    validationOk: validation.ok,
    note: noteFor(outcome, merged.added.length, filingsChecked),
  });
  const model = modelFrom({
    laDate,
    generatedAt: nowIso,
    window,
    validation,
    filingsChecked,
    status,
    failedThisRun: outcome !== "success",
    macroBefore: macroRecord,
    sofrPrint,
    ustPrint,
    added: merged.added,
    unchangedQueue: existing.items.length,
    watched: watchedLines,
    manual: watch.manual.map((row) => ({ ticker: row.ticker, reason: row.reason })),
    sweeps: [],
    sources,
    warnings,
  });
  return {
    exitCode: outcome === "success" ? 0 : 2,
    macro: applied.next,
    macroChanged: applied.changed,
    queue,
    report: renderReport(model),
    status,
    title: titleFor(laDate, outcome, merged.added.length),
    warnings,
  };
}

function toQueueItem(
  entry: WatchEntry,
  secName: string,
  filing: { accession: string; form: string; filingDate: string; items: string[]; primaryDocument: string },
  seenAt: string,
): QueueItem {
  const classification = withRole(classifyFiling(filing.form, filing.items), entry.role === "sponsor" ? "sponsor" : "issuer");
  return {
    accession: filing.accession,
    issuer: secName || entry.issuers[0] || entry.ticker,
    ticker: entry.ticker,
    cik: entry.cik,
    form: filing.form,
    filingDate: filing.filingDate,
    items: filing.items,
    hint: classification.hint,
    detail: classification.detail,
    sourceUrl: archiveUrl(entry.cik, filing.accession, filing.primaryDocument),
    origin: "submissions",
    role: entry.role,
    status: "new",
    firstSeen: seenAt,
  };
}

function resolveWindow(
  today: string,
  previousCheck: string | null,
  lookbackDays: number | undefined,
): { start: string; end: string; capped: boolean } {
  if (previousCheck) {
    const overlapped = addIsoDays(previousCheck, -1);
    if (isoDaysBetween(overlapped, today) > 90) {
      return { start: addIsoDays(today, -90), end: today, capped: true };
    }
    return { start: overlapped, end: today, capped: false };
  }
  const days = clamp(lookbackDays ?? 14, 1, 90);
  return { start: addIsoDays(today, -days), end: today, capped: false };
}

function decideOutcome(validationOk: boolean, filingsChecked: boolean): "success" | "failed" | "validation_failed" {
  if (!validationOk) return "validation_failed";
  if (!filingsChecked) return "failed";
  return "success";
}

function titleFor(laDate: string, outcome: "success" | "failed" | "validation_failed", added: number): string {
  if (outcome === "validation_failed") return `Data review ${laDate}: validation failed`;
  if (outcome === "failed") return `Data review ${laDate}: filing check failed`;
  if (added === 0) return `Data review ${laDate}: no new filings`;
  return `Data review ${laDate}: ${added} filing${added === 1 ? "" : "s"} to review`;
}

function noteFor(outcome: "success" | "failed" | "validation_failed", added: number, filingsChecked: boolean): string {
  if (outcome === "validation_failed") return "Validation failed. Bond files were not modified.";
  if (!filingsChecked) return "The filing check did not finish. Rates may still have been refreshed.";
  if (added === 0) return "Filing check finished. No new accessions were added to the queue.";
  return `Filing check finished. ${added} new accession(s) are in the queue for review.`;
}

function dateField(value: unknown): string | null {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : null;
}

function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, Math.floor(value)));
}

function parseDisplayName(name: string): { issuer: string; ticker: string } {
  const withoutCik = name.replace(/\s*\(CIK[^)]*\)/gi, "").trim();
  const tickerMatch = withoutCik.match(/\(([A-Z0-9][A-Z0-9.\-]{0,7}(?:,\s*[A-Z0-9.\-]+)*)\)\s*$/);
  const ticker = tickerMatch?.[1]?.split(",")[0]?.trim() ?? "";
  const issuer = (tickerMatch ? withoutCik.slice(0, tickerMatch.index) : withoutCik).replace(/\s+/g, " ").trim();
  return { issuer, ticker };
}

function modelFrom(input: {
  laDate: string;
  generatedAt: string;
  window: { start: string; end: string };
  validation: ReturnType<typeof validateBook>;
  filingsChecked: boolean;
  status: UpdateStatus;
  failedThisRun: boolean;
  macroBefore: Record<string, unknown> | null;
  sofrPrint: { rate: number; asOf: string } | null;
  ustPrint: { rate: number; asOf: string } | null;
  added: QueueItem[];
  unchangedQueue: number;
  watched: ReportModel["watched"];
  manual: { ticker: string; reason: string }[];
  sweeps: ReportModel["sweeps"];
  sources: SourceNote[];
  warnings: string[];
}): ReportModel {
  const before = input.macroBefore;
  const rates = [
    {
      name: "SOFR",
      before: rateBefore(before?.sofr, before?.sofr_as_of),
      after: input.sofrPrint
        ? rateAfter(input.sofrPrint.rate, input.sofrPrint.asOf, "unchanged")
        : rateBefore(before?.sofr, before?.sofr_as_of),
      detail: input.sofrPrint ? `NY Fed secured overnight financing rate. ${SOFR_URL}` : "Previous value kept.",
    },
    {
      name: "UST 10Y",
      before: rateBefore(before?.ust10y, before?.ust10y_as_of),
      after: input.ustPrint
        ? rateAfter(input.ustPrint.rate, input.ustPrint.asOf, "unchanged")
        : rateBefore(before?.ust10y, before?.ust10y_as_of),
      detail: input.ustPrint ? `FRED series DGS10. ${FRED_DGS10_PUBLIC_URL}` : "Previous value kept.",
    },
  ];
  if (input.sofrPrint && before && before.sofr === input.sofrPrint.rate && before.sofr_as_of === input.sofrPrint.asOf) {
    rates[0] = { ...rates[0], after: rates[0].before, detail: `Unchanged. ${SOFR_URL}` };
  }
  if (input.ustPrint && before && before.ust10y === input.ustPrint.rate && before.ust10y_as_of === input.ustPrint.asOf) {
    rates[1] = { ...rates[1], after: rates[1].before, detail: `Unchanged. ${FRED_DGS10_PUBLIC_URL}` };
  }
  return {
    laDate: input.laDate,
    generatedAt: input.generatedAt,
    windowStart: input.window.start,
    windowEnd: input.window.end,
    validationOk: input.validation.ok,
    validationErrors: input.validation.errors,
    filingsChecked: input.filingsChecked,
    consecutiveEmptyRuns: input.status.consecutiveEmptyRuns,
    consecutiveFailedRuns: input.status.consecutiveFailedRuns,
    failedThisRun: input.failedThisRun,
    rates,
    added: input.added,
    unchangedQueue: input.unchangedQueue,
    watched: input.watched,
    manual: input.manual,
    sweeps: input.sweeps,
    sources: input.sources,
    warnings: input.warnings,
    stale: staleGroups(input.validation.stale),
    staleCount: input.validation.stale.length,
    bondCount: input.validation.bondCount,
    totalParM: input.validation.totalParM,
  };
}
