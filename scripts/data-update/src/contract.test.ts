import assert from "node:assert/strict";
import test from "node:test";
import { parseBondsJson, parseMacroBenchmarksJson } from "../../../src/data/bondUniverse.ts";
import { formatUpdateStatusChip, getUpdateStatusDetails } from "../../../src/lib/updateStatus.ts";

test("the bond parser keeps lastVerified, asOf, cik, and unknown keys", () => {
  const parsed = parseBondsJson([
    {
      id: "msft-1",
      ticker: "MSFT",
      issuer: "Microsoft",
      baseOas: 1,
      basePrice: 100,
      duration: 5,
      issueSizeM: 100,
      cakeLayer: 1,
      structureBucket: "Senior Unsecured",
      debtToAssetPct: 10,
      sourceUrl: "https://www.sec.gov/Archives/edgar/data/789019/000119312526442618/d150456d424b2.htm",
      lastVerified: "2026-11-30",
      asOf: "2026-11-04",
      cik: "0000789019",
      sources: {
        coupon: {
          url: "https://www.sec.gov/Archives/edgar/data/789019/000119312526442618/d150456d424b2.htm",
          locator: "424B2 cover: 4.85%",
          verifiedAt: "2026-11-30",
        },
      },
      mysteryFlag: true,
    },
  ]);
  const row = parsed?.[0] as Record<string, unknown> | undefined;
  assert.equal(row?.lastVerified, "2026-11-30");
  assert.equal(row?.asOf, "2026-11-04");
  assert.equal(row?.cik, "0000789019");
  assert.deepEqual((row?.sources as { coupon?: { locator?: string } })?.coupon?.locator, "424B2 cover: 4.85%");
  assert.equal(row?.mysteryFlag, true);
});

test("the macro parser keeps an unknown key", () => {
  const parsed = parseMacroBenchmarksJson({
    lastDataSync: "Nov 30, 2026",
    ust10y: 4.14,
    sofr: 3.98,
    extraSeries: 1,
    benchmarks: [],
    fedMacro: {},
  });
  assert.equal((parsed as { extraSeries?: number } | null)?.extraSeries, 1);
});

test("the status chip stays quiet until a check has actually run", () => {
  assert.equal(formatUpdateStatusChip(null), null);
  assert.equal(
    formatUpdateStatusChip({
      filingsLastChecked: null,
      sofrAsOf: null,
      note: "No scheduled check has run yet.",
    }),
    null,
  );
  assert.equal(
    formatUpdateStatusChip({
      filingsLastChecked: "2026-12-01",
      sofrAsOf: "2026-11-30",
      ust10yAsOf: "2026-11-30",
    }),
    "Rates as of Nov 30, 2026 · Filings last checked Dec 1, 2026",
  );
  assert.match(
    formatUpdateStatusChip({
      filingsLastChecked: "2026-12-01T14:00:00.000Z",
      sofrAsOf: "2026-11-30",
      ust10yAsOf: "2026-11-26",
    }) ?? "",
    /SOFR/,
  );
  assert.equal(
    formatUpdateStatusChip({
      sofrAsOf: "2026-11-30",
      ust10yAsOf: "2026-11-30",
    }),
    "Rates as of Nov 30, 2026",
  );
  assert.equal(
    (formatUpdateStatusChip({
      sofrAsOf: "2026-11-30",
      ust10yAsOf: "2026-11-30",
      filingsLastChecked: "2026-12-01",
    }) ?? "").includes("live"),
    false,
  );
});

test("getUpdateStatusDetails flags rates older than 2 business days and run failures", () => {
  const fresh = getUpdateStatusDetails(
    {
      sofrAsOf: "2026-12-04",
      ust10yAsOf: "2026-12-04",
      ratesAsOf: "2026-12-04",
      consecutiveFailedRuns: 0,
      validationOk: true,
    },
    new Date("2026-12-08T18:00:00Z"),
  );
  assert.ok(fresh);
  assert.equal(fresh.ratesLabel, "Rates as of Dec 4, 2026");
  assert.equal(fresh.staleBusinessDays, 2);
  assert.equal(fresh.isStale, false);
  assert.equal(fresh.staleWarning, null);
  assert.equal(fresh.hasRunFailure, false);

  const stale = getUpdateStatusDetails(
    {
      sofrAsOf: "2026-12-04",
      ust10yAsOf: "2026-12-04",
      ratesAsOf: "2026-12-04",
      consecutiveFailedRuns: 0,
      validationOk: true,
    },
    new Date("2026-12-09T18:00:00Z"),
  );
  assert.ok(stale);
  assert.equal(stale.staleBusinessDays, 3);
  assert.equal(stale.isStale, true);
  assert.equal(stale.staleWarning, "Rates stale (3 business days old)");
  assert.equal(stale.staleWarning.includes("live"), false);

  const failed = getUpdateStatusDetails(
    {
      sofrAsOf: "2026-12-08",
      ust10yAsOf: "2026-12-08",
      ratesAsOf: "2026-12-08",
      consecutiveFailedRuns: 2,
      validationOk: true,
    },
    new Date("2026-12-08T18:00:00Z"),
  );
  assert.ok(failed);
  assert.equal(failed.isStale, false);
  assert.equal(failed.hasRunFailure, true);
  assert.equal(failed.staleWarning, "Last scheduled data check reported an error");
  assert.equal(failed.staleWarning.includes("live"), false);
});
