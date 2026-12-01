import assert from "node:assert/strict";
import test from "node:test";
import { parseBondsJson, parseMacroBenchmarksJson } from "../../../src/data/bondUniverse.ts";
import { formatUpdateStatusChip } from "../../../src/lib/updateStatus.ts";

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
      mysteryFlag: true,
    },
  ]);
  const row = parsed?.[0] as Record<string, unknown> | undefined;
  assert.equal(row?.lastVerified, "2026-11-30");
  assert.equal(row?.asOf, "2026-11-04");
  assert.equal(row?.cik, "0000789019");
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
