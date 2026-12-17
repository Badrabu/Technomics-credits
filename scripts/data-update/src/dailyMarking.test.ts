import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import {
  interpolateTreasuryRate,
  markBondDaily,
  parseRatesHistoryJson,
  pickPriorRateCurve,
} from "../../../src/core/dailyMarking.ts";
import { parseBondsJson, parseMacroBenchmarksJson } from "../../../src/data/bondUniverse.ts";
import { overlayReviewedQueueItems } from "./queue.ts";
import { applyMacroRates } from "./rates.ts";
import { decideDailyRates, runDailyRates } from "./ratesDaily.ts";
import type { FetchLike } from "./http.ts";

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");

test("interpolateTreasuryRate interpolates across 2Y/5Y/10Y/30Y and falls back to ust10y when flat", () => {
  const flatCurve = { sofr: 4.14, ust10y: 4.86 };
  assert.equal(interpolateTreasuryRate(flatCurve, 2), 4.86);
  assert.equal(interpolateTreasuryRate(flatCurve, 7.5), 4.86);
  assert.equal(interpolateTreasuryRate(flatCurve, 25), 4.86);

  const curve = { sofr: 4.14, ust2y: 4.1, ust5y: 4.3, ust10y: 4.7, ust30y: 5.1 };
  assert.equal(interpolateTreasuryRate(curve, 1), 4.1);
  assert.equal(interpolateTreasuryRate(curve, 2), 4.1);
  assert.ok(Math.abs(interpolateTreasuryRate(curve, 3.5) - 4.2) < 1e-9);
  assert.ok(Math.abs(interpolateTreasuryRate(curve, 7.5) - 4.5) < 1e-9);
  assert.ok(Math.abs(interpolateTreasuryRate(curve, 20) - 4.9) < 1e-9);
  assert.equal(interpolateTreasuryRate(curve, 40), 5.1);
});

test("markBondDaily preserves basePrice at zero yield delta and reprices fixed-rate bonds with duration and convexity", () => {
  const bond = {
    basePrice: 100.4,
    baseYtw: 8.26, // 4.14 + 412 bps
    baseOas: 412,
    duration: 5.0,
    maturityDate: "2036-12-15",
    maturityYear: 2036,
    isFloatingRate: false,
    dealStatus: "Closed",
  };

  const atCalibrated = markBondDaily(bond, { sofr: 4.0, ust10y: 4.14 }, null, "2026-12-15");
  assert.equal(atCalibrated.price, 100.4);
  assert.equal(atCalibrated.ytw, 8.26);
  assert.equal(atCalibrated.priceChange1D, 0);
  assert.equal(atCalibrated.ytwChange1D, 0);
  assert.equal(atCalibrated.lastTickDirection, "flat");

  // Higher yield lowers clean dollar price; convexity softens drop slightly vs linear -dur * deltaY
  const prior = { sofr: 4.0, ust10y: 4.94 };
  const today = { sofr: 4.0, ust10y: 5.14 }; // +20 bps 1D yield move -> lower bond price
  const repriced = markBondDaily(bond, today, prior, "2026-12-15");
  assert.equal(repriced.ytw, 9.26);
  assert.equal(repriced.ytwChange1D, 0.2);
  assert.ok(repriced.price < 100.4);
  assert.ok(repriced.priceChange1D < 0);
  assert.equal(repriced.lastTickDirection, "down");

  // Lower yield today vs yesterday lifts clean dollar price
  const rally = markBondDaily(bond, { sofr: 4.0, ust10y: 4.74 }, prior, "2026-12-15");
  assert.equal(rally.ytwChange1D, -0.2);
  assert.ok(rally.priceChange1D > 0);
  assert.equal(rally.lastTickDirection, "up");
});

test("markBondDaily reprices floating-rate SOFR loans with <= 0.25y rate duration and leaves Pending Syndication price at basePrice", () => {
  const floater = {
    basePrice: 99.65,
    baseYtw: 6.23, // 3.98 SOFR + 225 bps
    baseOas: 225,
    duration: 3.55, // credit spread duration, rate reset lag capped at 0.25y
    maturityDate: "2032-12-01",
    isFloatingRate: true,
    dealStatus: "Closed",
  };
  const mark = markBondDaily(
    floater,
    { sofr: 4.14, ust10y: 4.86 },
    { sofr: 3.91, ust10y: 5.01 },
    "2026-12-14",
  );
  assert.equal(mark.ytw, 6.39);
  assert.equal(mark.ytwChange1D, 0.23);
  assert.ok(Math.abs(mark.price - 99.65) <= 0.1, "floating-rate clean price moves minimally on pure SOFR reset");
  assert.ok(Math.abs(mark.priceChange1D) <= 0.1);

  const pendingDeal = {
    basePrice: 98.75,
    baseYtw: 7.92,
    baseOas: 325,
    duration: 4.65,
    maturityDate: "2032-12-01",
    isFloatingRate: true,
    oidAmortizationPct: 0.69,
    dealStatus: "Pending Syndication",
  };
  const pendingMark = markBondDaily(
    pendingDeal,
    { sofr: 4.14, ust10y: 4.86 },
    { sofr: 3.91, ust10y: 5.01 },
    "2026-12-14",
  );
  assert.equal(pendingMark.price, 98.75);
  assert.equal(pendingMark.priceChange1D, 0);
  assert.equal(pendingMark.ytwChange1D, 0.23);
});

test("pickPriorRateCurve and live repository data produce valid non-clamped daily marks for all bonds", () => {
  const macroRaw = JSON.parse(readFileSync(resolve(repoRoot, "public/data/macro_benchmarks.json"), "utf8")) as unknown;
  const historyRaw = JSON.parse(readFileSync(resolve(repoRoot, "public/data/rates_history.json"), "utf8")) as unknown;
  const bondsRaw = JSON.parse(readFileSync(resolve(repoRoot, "public/data/bonds.json"), "utf8")) as unknown;

  const macro = parseMacroBenchmarksJson(macroRaw);
  const history = parseRatesHistoryJson(historyRaw);
  const bonds = parseBondsJson(bondsRaw);
  assert.ok(macro);
  assert.ok(history.length >= 2);
  assert.ok(bonds && bonds.length > 0);

  const effectiveAsOf = [macro.ust10y_as_of, macro.sofr_as_of].filter((d): d is string => Boolean(d)).sort().at(-1);
  const prior = pickPriorRateCurve(history, effectiveAsOf);
  assert.ok(prior, "expected a prior rate print strictly older than current macro as-of");
  assert.equal(Number.isFinite(prior.ust10y), true);
  assert.equal(Number.isFinite(prior.sofr), true);
  const priorMeta = prior as { ust10yAsOf?: string; sofrAsOf?: string; date?: string };
  const priorPrintDate =
    (priorMeta.ust10yAsOf ?? "") >= (priorMeta.sofrAsOf ?? "")
      ? (priorMeta.ust10yAsOf ?? priorMeta.date ?? "")
      : (priorMeta.sofrAsOf ?? priorMeta.date ?? "");
  assert.ok(effectiveAsOf && priorPrintDate < effectiveAsOf, `expected prior print (${priorPrintDate}) < ${effectiveAsOf}`);

  for (const bond of bonds) {
    const mark = markBondDaily(
      bond,
      {
        sofr: macro.sofr,
        ust10y: macro.ust10y,
        ...(macro.ust2y !== undefined ? { ust2y: macro.ust2y } : {}),
        ...(macro.ust5y !== undefined ? { ust5y: macro.ust5y } : {}),
        ...(macro.ust30y !== undefined ? { ust30y: macro.ust30y } : {}),
      },
      prior,
      effectiveAsOf,
    );
    assert.equal(Number.isFinite(mark.price), true, `${bond.id} price finite`);
    assert.equal(Number.isFinite(mark.ytw), true, `${bond.id} ytw finite`);
    assert.ok(mark.price > 35 && mark.price < 135, `${bond.id} price (${mark.price}) within unclamped range`);
  }
});

test("multi-tenor decideDailyRates and runDailyRates store DGS2/DGS5/DGS10/DGS30 and fall back gracefully on 404 auxiliary tenors", async () => {
  const baseMacro = {
    lastDataSync: "Dec 15, 2026",
    ust10y: 4.86,
    ust10y_as_of: "2026-12-14",
    sofr: 4.14,
    sofr_as_of: "2026-12-14",
  };
  const { next, changed } = applyMacroRates(baseMacro, {
    ust2y: { rate: 4.21, asOf: "2026-12-14" },
    ust5y: { rate: 4.42, asOf: "2026-12-14" },
    ust30y: { rate: 5.05, asOf: "2026-12-14" },
    syncedOnLabel: "Dec 16, 2026",
  });
  assert.equal(changed, true);
  assert.equal(next.ust2y, 4.21);
  assert.equal(next.ust5y, 4.42);
  assert.equal(next.ust30y, 5.05);

  const fetchAllOk: FetchLike = async (url) => {
    const href = String(url);
    if (href.includes("sofr")) {
      return new Response(JSON.stringify({ refRates: [{ effectiveDate: "2026-12-15", percentRate: 4.15 }] }), { status: 200 });
    }
    if (href.includes("series_id=DGS10")) {
      return new Response(JSON.stringify({ observations: [{ date: "2026-12-15", value: "4.88" }] }), { status: 200 });
    }
    if (href.includes("series_id=DGS2")) {
      return new Response(JSON.stringify({ observations: [{ date: "2026-12-15", value: "4.22" }] }), { status: 200 });
    }
    if (href.includes("series_id=DGS5")) {
      return new Response(JSON.stringify({ observations: [{ date: "2026-12-15", value: "4.45" }] }), { status: 200 });
    }
    if (href.includes("series_id=DGS30")) {
      return new Response(JSON.stringify({ observations: [{ date: "2026-12-15", value: "5.07" }] }), { status: 200 });
    }
    return new Response("not found", { status: 404 });
  };

  const fullResult = await runDailyRates({
    now: new Date("2026-12-16T17:00:00Z"),
    macro: baseMacro,
    status: { schemaVersion: 1 },
    history: { schemaVersion: 1, entries: [] },
    fredApiKey: "fake-test-key",
    fetchImpl: fetchAllOk,
  });
  assert.equal(fullResult.ok, true);
  if (fullResult.ok && fullResult.changed) {
    assert.equal(fullResult.macro.ust2y, 4.22);
    assert.equal(fullResult.macro.ust5y, 4.45);
    assert.equal(fullResult.macro.ust30y, 5.07);
    assert.equal(fullResult.history.entries[0]?.ust2y, 4.22);
    assert.equal(fullResult.history.entries[0]?.ust30yAsOf, "2026-12-15");
  }

  // Auxiliary 404 should NOT break SOFR + DGS10 update
  const fetchNoAux: FetchLike = async (url) => {
    const href = String(url);
    if (href.includes("sofr")) {
      return new Response(JSON.stringify({ refRates: [{ effectiveDate: "2026-12-15", percentRate: 4.15 }] }), { status: 200 });
    }
    if (href.includes("series_id=DGS10")) {
      return new Response(JSON.stringify({ observations: [{ date: "2026-12-15", value: "4.88" }] }), { status: 200 });
    }
    return new Response("not found", { status: 404 });
  };
  const fallbackResult = await runDailyRates({
    now: new Date("2026-12-16T17:00:00Z"),
    macro: baseMacro,
    status: { schemaVersion: 1 },
    history: { schemaVersion: 1, entries: [] },
    fredApiKey: "fake-test-key",
    fetchImpl: fetchNoAux,
  });
  assert.equal(fallbackResult.ok, true);
  if (fallbackResult.ok && fallbackResult.changed) {
    assert.equal(fallbackResult.macro.ust10y, 4.88);
    assert.equal(fallbackResult.macro.ust2y, undefined);
  }

  const badAuxMove = decideDailyRates({
    macro: { ...baseMacro, ust2y: 4.2, ust2y_as_of: "2026-12-14" },
    status: {},
    history: null,
    sofr: { rate: 4.15, asOf: "2026-12-15" },
    ust10y: { rate: 4.88, asOf: "2026-12-15" },
    ust2y: { rate: 5.0, asOf: "2026-12-15" },
    recordedOn: "2026-12-16",
    ratesUpdatedAt: "2026-12-16T17:00:00.000Z",
  });
  assert.equal(badAuxMove.ok, false);
});

test("overlayReviewedQueueItems preserves accepted/rejected/deferred PR statuses and lets new PR items re-surface", () => {
  const mainQueue = {
    schemaVersion: 1,
    items: [
      {
        accession: "0001-26-000001",
        issuer: "Existing Main",
        ticker: "MSFT",
        cik: "0000789019",
        form: "8-K",
        filingDate: "2026-12-10",
        status: "accepted",
      },
    ],
  };
  const prQueue = {
    schemaVersion: 1,
    items: [
      {
        accession: "0001-26-000002",
        issuer: "Reviewed on Rolling PR",
        ticker: "NVDA",
        cik: "0001045810",
        form: "8-K",
        filingDate: "2026-12-15",
        status: "deferred",
      },
      {
        accession: "0001-26-000003",
        issuer: "Unreviewed PR Item",
        ticker: "ORCL",
        cik: "0001341439",
        form: "8-K",
        filingDate: "2026-12-15",
        status: "new",
      },
    ],
  };
  const merged = overlayReviewedQueueItems(mainQueue, prQueue);
  assert.equal(merged.items.length, 2);
  assert.equal(merged.items.find((i) => i.accession === "0001-26-000001")?.status, "accepted");
  assert.equal(merged.items.find((i) => i.accession === "0001-26-000002")?.status, "deferred");
  assert.equal(merged.items.find((i) => i.accession === "0001-26-000003"), undefined);
});
