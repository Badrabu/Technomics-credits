import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { DAILY_RATE_FILES, appendRatesHistory, decideDailyRates, runDailyRates, validateDailyPrint } from "./ratesDaily.ts";
import type { FetchLike } from "./http.ts";

const macro = {
  lastDataSync: "Nov 30, 2026",
  ust10y: 4.14,
  ust10y_as_of: "2026-11-27",
  sofr: 3.98,
  sofr_as_of: "2026-11-27",
  benchmarks: [{ id: "ICE_HY", baseOas: 328 }],
  fedMacro: { reportDate: "Nov 13, 2026" },
};

test("accepts a print inside 0–15 and a move of 50 basis points", () => {
  assert.equal(validateDailyPrint("SOFR", { rate: 0, asOf: "2026-11-28" }, 0.5, "2026-11-27"), null);
  assert.equal(validateDailyPrint("SOFR", { rate: 15, asOf: "2026-11-28" }, 14.5, "2026-11-27"), null);
  assert.equal(validateDailyPrint("UST 10Y", { rate: 4.64, asOf: "2026-11-28" }, 4.14, "2026-11-27"), null);
});

test("rejects an out-of-range print, a move above 50 basis points, and an older as-of date", () => {
  assert.match(validateDailyPrint("SOFR", { rate: 15.01, asOf: "2026-11-28" }, 15, "2026-11-27") ?? "", /outside/);
  assert.match(validateDailyPrint("SOFR", { rate: -0.01, asOf: "2026-11-28" }, 0, "2026-11-27") ?? "", /outside/);
  assert.match(validateDailyPrint("UST 10Y", { rate: 4.65, asOf: "2026-11-28" }, 4.14, "2026-11-27") ?? "", /50 basis points/);
  assert.match(validateDailyPrint("SOFR", { rate: 4.0, asOf: "2026-11-26" }, 3.98, "2026-11-27") ?? "", /older/);
});

test("a passing update keeps the benchmarks and files only the rate fields on the status", () => {
  const status = {
    schemaVersion: 1,
    filingsLastChecked: "2026-12-01",
    consecutiveEmptyRuns: 2,
    note: "Filing check finished.",
  };
  const result = decideDailyRates({
    macro,
    status,
    history: { schemaVersion: 1, entries: [] },
    sofr: { rate: 4.03, asOf: "2026-11-30" },
    ust10y: { rate: 4.2, asOf: "2026-11-28" },
    recordedOn: "2026-12-01",
    ratesUpdatedAt: "2026-12-01T16:00:00.000Z",
  });
  assert.equal(result.ok, true);
  if (!result.ok || !result.changed) return;
  assert.equal(result.macro.sofr, 4.03);
  assert.equal(result.macro.ust10y, 4.2);
  assert.deepEqual(result.macro.benchmarks, macro.benchmarks);
  assert.equal(result.status.filingsLastChecked, "2026-12-01");
  assert.equal(result.status.consecutiveEmptyRuns, 2);
  assert.equal(result.status.sofrAsOf, "2026-11-30");
  assert.equal(result.status.ust10yAsOf, "2026-11-28");
  assert.equal(result.status.ratesUpdatedAt, "2026-12-01T16:00:00.000Z");
  assert.equal(result.history.entries.length, 1);
  assert.equal(result.history.entries[0]?.date, "2026-12-01");
  assert.equal(result.message, "rates: SOFR 4.03 as of 2026-11-30 / UST10Y 4.20 as of 2026-11-28");
});

test("an unchanged print does not ask for a commit", () => {
  const result = decideDailyRates({
    macro,
    status: {},
    history: null,
    sofr: { rate: 3.98, asOf: "2026-11-27" },
    ust10y: { rate: 4.14, asOf: "2026-11-27" },
    recordedOn: "2026-12-01",
    ratesUpdatedAt: "2026-12-01T16:00:00.000Z",
  });
  assert.deepEqual(result, { ok: true, changed: false });
});

test("a failed check does not describe a publish", () => {
  const result = decideDailyRates({
    macro,
    status: { filingsLastChecked: "2026-12-01" },
    history: null,
    sofr: { rate: 4.6, asOf: "2026-11-30" },
    ust10y: { rate: 4.14, asOf: "2026-11-27" },
    recordedOn: "2026-12-01",
    ratesUpdatedAt: "2026-12-01T16:00:00.000Z",
  });
  assert.equal(result.ok, false);
  if (!result.ok) assert.match(result.reason, /50 basis points/);
});

test("history dedupes by date and keeps the latest 90 rows", () => {
  let history: unknown = { schemaVersion: 1, entries: [] };
  for (let index = 0; index < 95; index += 1) {
    const day = String(index + 1).padStart(2, "0");
    const date = index < 9 ? `2026-01-${day}` : `2026-02-${String(index - 8).padStart(2, "0")}`;
    history = appendRatesHistory(history, {
      date,
      sofr: 4,
      ust10y: 4,
      sofrAsOf: date,
      ust10yAsOf: date,
    });
  }
  history = appendRatesHistory(history, {
    date: "2026-02-01",
    sofr: 4.1,
    ust10y: 4.2,
    sofrAsOf: "2026-02-01",
    ust10yAsOf: "2026-02-01",
  });
  const entries = (history as { entries: { date: string; sofr: number }[] }).entries;
  assert.equal(entries.length, 90);
  assert.equal(entries.filter((row) => row.date === "2026-02-01").length, 1);
  assert.equal(entries.find((row) => row.date === "2026-02-01")?.sofr, 4.1);
  assert.ok(entries[0] && entries[0].date < entries[entries.length - 1]!.date);
});

test("a missing FRED key and a SOFR error publish nothing", async () => {
  const missing = await runDailyRates({
    now: new Date("2026-12-01T16:00:00.000Z"),
    macro,
    status: null,
    history: null,
    fetchImpl: async () => {
      throw new Error("SOFR should not be required once the key is missing");
    },
  });
  assert.equal(missing.ok, false);

  const fetchImpl: FetchLike = async (url) => {
    if (String(url).includes("sofr")) return new Response("nope", { status: 503 });
    throw new Error("FRED should not be called after SOFR fails");
  };
  const failed = await runDailyRates({
    now: new Date("2026-12-01T16:00:00.000Z"),
    macro,
    status: { filingsLastChecked: "2026-12-01" },
    history: null,
    fredApiKey: "test-key-not-real",
    fetchImpl,
  });
  assert.equal(failed.ok, false);
  if (!failed.ok) assert.equal(failed.reason.includes("test-key-not-real"), false);
});

test("the published 30 Nov baseline passes the daily check unchanged", () => {
  const root = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
  const macro = JSON.parse(readFileSync(resolve(root, "public/data/macro_benchmarks.json"), "utf8")) as {
    sofr: number;
    sofr_as_of: string;
    ust10y: number;
    ust10y_as_of: string;
  };
  const history = JSON.parse(readFileSync(resolve(root, "public/data/rates_history.json"), "utf8")) as {
    entries: { date: string; sofr: number; ust10y: number }[];
  };
  assert.equal(macro.sofr, 4.03);
  assert.equal(macro.sofr_as_of, "2026-11-30");
  assert.equal(macro.ust10y, 4.93);
  assert.equal(macro.ust10y_as_of, "2026-11-30");
  const nov27 = history.entries.find((row) => row.date === "2026-11-27");
  const nov30 = history.entries.find((row) => row.date === "2026-11-30");
  assert.deepEqual(nov27, { date: "2026-11-27", sofr: 3.98, ust10y: 4.94, sofrAsOf: "2026-11-27", ust10yAsOf: "2026-11-27" });
  assert.equal(nov30?.sofr, 4.03);
  assert.equal(nov30?.ust10y, 4.93);
  const result = decideDailyRates({
    macro,
    status: {},
    history,
    sofr: { rate: 4.03, asOf: "2026-11-30" },
    ust10y: { rate: 4.93, asOf: "2026-11-30" },
    recordedOn: "2026-12-01",
    ratesUpdatedAt: "2026-12-01T16:00:00.000Z",
  });
  assert.deepEqual(result, { ok: true, changed: false });
});

test("the daily writer is limited to the three rate files", () => {
  assert.deepEqual(DAILY_RATE_FILES, [
    "public/data/macro_benchmarks.json",
    "public/data/update_status.json",
    "public/data/rates_history.json",
  ]);
  assert.equal(DAILY_RATE_FILES.some((path) => path.includes("bonds") || path.includes("pending")), false);
});
