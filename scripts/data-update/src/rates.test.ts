import assert from "node:assert/strict";
import test from "node:test";
import { applyMacroRates, parseFredDgs10Body, parseSofrBody } from "./rates.ts";

test("parses the NY Fed SOFR shape", () => {
  const parsed = parseSofrBody({
    refRates: [{ effectiveDate: "2026-11-30", type: "SOFR", percentRate: 4.03, volumeInBillions: 3445 }],
  });
  assert.equal(parsed.ok, true);
  if (parsed.ok) {
    assert.equal(parsed.print.rate, 4.03);
    assert.equal(parsed.print.asOf, "2026-11-30");
  }
});

test("does not treat an empty SOFR list as a number", () => {
  const parsed = parseSofrBody({ refRates: [] });
  assert.equal(parsed.ok, false);
});

test("skips FRED weekend dots and keeps the latest numeric observation", () => {
  const parsed = parseFredDgs10Body({
    observations: [
      { date: "2026-11-28", value: "." },
      { date: "2026-11-27", value: "4.14" },
      { date: "2026-11-26", value: "4.11" },
    ],
  });
  assert.equal(parsed.ok, true);
  if (parsed.ok) {
    assert.equal(parsed.print.rate, 4.14);
    assert.equal(parsed.print.asOf, "2026-11-27");
  }
});

test("reports a missing FRED key message from the API body", () => {
  const parsed = parseFredDgs10Body({
    error_code: 400,
    error_message: "Bad Request. Variable api_key is not set.",
  });
  assert.equal(parsed.ok, false);
  if (!parsed.ok) assert.match(parsed.reason, /api_key/);
});

test("updates only SOFR, UST, their dates, and lastDataSync", () => {
  const macro = {
    lastDataSync: "Nov 30, 2026",
    ust10y: 4.14,
    ust10y_as_of: "2026-11-27",
    sofr: 3.98,
    sofr_as_of: "2026-11-27",
    benchmarks: [{ id: "ICE_HY", baseOas: 328 }],
    fedMacro: { reportDate: "Nov 13, 2026" },
    extraSeries: 1,
  };
  const { next, changed } = applyMacroRates(macro, {
    sofr: { rate: 4.03, asOf: "2026-11-30" },
    ust10y: null,
    syncedOnLabel: "Dec 1, 2026",
  });
  assert.equal(changed, true);
  assert.equal(next.sofr, 4.03);
  assert.equal(next.sofr_as_of, "2026-11-30");
  assert.equal(next.ust10y, 4.14);
  assert.equal(next.ust10y_as_of, "2026-11-27");
  assert.equal(next.lastDataSync, "Dec 1, 2026");
  assert.deepEqual(next.benchmarks, macro.benchmarks);
  assert.deepEqual(next.fedMacro, macro.fedMacro);
  assert.equal(next.extraSeries, 1);
});
