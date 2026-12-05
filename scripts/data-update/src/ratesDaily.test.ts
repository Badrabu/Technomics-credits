import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { DAILY_RATE_FILES, appendRatesHistory, decideDailyRates, parseRatesHistory, runDailyRates, validateDailyPrint } from "./ratesDaily.ts";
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

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

function assertDailyPrint(label: string, rate: unknown, asOf: unknown): void {
  assert.equal(typeof rate, "number", `${label} is present`);
  assert.equal(Number.isFinite(rate), true, `${label} is numeric`);
  assert.equal(typeof asOf, "string", `${label} as-of is present`);
  assert.match(asOf, ISO_DATE, `${label} as-of is YYYY-MM-DD`);
  assert.equal(validateDailyPrint(label, { rate, asOf }, rate, asOf), null);
}

test("the published rates pass the daily print rules and replay unchanged", () => {
  const root = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
  const macro = JSON.parse(readFileSync(resolve(root, "public/data/macro_benchmarks.json"), "utf8")) as Record<string, unknown>;
  const history = JSON.parse(readFileSync(resolve(root, "public/data/rates_history.json"), "utf8")) as {
    schemaVersion: number;
    entries: { date: string; sofr: number; ust10y: number; sofrAsOf: string; ust10yAsOf: string }[];
  };
  const status = JSON.parse(readFileSync(resolve(root, "public/data/update_status.json"), "utf8")) as Record<string, unknown>;

  assert.equal(typeof macro.lastDataSync, "string");
  assert.ok((macro.lastDataSync as string).trim().length > 0);
  assertDailyPrint("SOFR", macro.sofr, macro.sofr_as_of);
  assertDailyPrint("UST 10Y", macro.ust10y, macro.ust10y_as_of);
  assert.equal(status.schemaVersion, 1);
  assert.equal(status.sofrAsOf, macro.sofr_as_of);
  assert.equal(status.ust10yAsOf, macro.ust10y_as_of);
  assert.match(String(status.ratesAsOf), ISO_DATE);

  assert.ok(Array.isArray(macro.benchmarks));
  const benchmarkIds = new Set<string>();
  for (const row of macro.benchmarks as unknown[]) {
    assert.ok(row && typeof row === "object" && !Array.isArray(row));
    const series = row as Record<string, unknown>;
    assert.equal(typeof series.id, "string");
    assert.ok((series.id as string).trim().length > 0);
    assert.equal(benchmarkIds.has(series.id as string), false);
    benchmarkIds.add(series.id as string);
    for (const key of ["shortName", "name", "code", "description"]) {
      assert.equal(typeof series[key], "string", `${String(series.id)} ${key}`);
      assert.ok((series[key] as string).trim().length > 0);
    }
    for (const key of ["baseOas", "baseYtw", "duration"]) {
      assert.equal(typeof series[key], "number", `${String(series.id)} ${key}`);
      assert.equal(Number.isFinite(series[key]), true, `${String(series.id)} ${key}`);
    }
  }

  assert.equal(history.schemaVersion, 1);
  const parsedHistory = parseRatesHistory(history);
  assert.equal(parsedHistory.schemaVersion, 1);
  assert.equal(parsedHistory.entries.length, history.entries.length);
  assert.ok(parsedHistory.entries.length > 0);
  for (const row of parsedHistory.entries) {
    assert.match(row.date, ISO_DATE);
    assertDailyPrint("SOFR", row.sofr, row.sofrAsOf);
    assertDailyPrint("UST 10Y", row.ust10y, row.ust10yAsOf);
  }
  const latest = [...parsedHistory.entries].sort((a, b) => a.date.localeCompare(b.date)).at(-1);
  assert.ok(latest);
  assert.equal(latest.sofr, macro.sofr);
  assert.equal(latest.ust10y, macro.ust10y);
  assert.equal(latest.sofrAsOf, macro.sofr_as_of);
  assert.equal(latest.ust10yAsOf, macro.ust10y_as_of);

  const nov27 = history.entries.find((row) => row.date === "2026-11-27");
  const nov30 = history.entries.find((row) => row.date === "2026-11-30");
  assert.deepEqual(nov27, { date: "2026-11-27", sofr: 3.98, ust10y: 4.94, sofrAsOf: "2026-11-27", ust10yAsOf: "2026-11-27" });
  assert.equal(nov30?.sofr, 4.03);
  assert.equal(nov30?.ust10y, 4.93);

  const result = decideDailyRates({
    macro,
    status,
    history,
    sofr: { rate: macro.sofr as number, asOf: macro.sofr_as_of as string },
    ust10y: { rate: macro.ust10y as number, asOf: macro.ust10y_as_of as string },
    recordedOn: "2026-12-01",
    ratesUpdatedAt: "2026-12-01T16:00:00.000Z",
  });
  assert.deepEqual(result, { ok: true, changed: false });
});

test("a one basis point move from the 4.03 baseline to 4.02 passes the daily rule", () => {
  assert.equal(validateDailyPrint("SOFR", { rate: 4.02, asOf: "2026-12-01" }, 4.03, "2026-11-30"), null);
});

test("the daily writer is limited to the three rate files", () => {
  assert.deepEqual(DAILY_RATE_FILES, [
    "public/data/macro_benchmarks.json",
    "public/data/update_status.json",
    "public/data/rates_history.json",
  ]);
  assert.equal(DAILY_RATE_FILES.some((path) => path.includes("bonds") || path.includes("pending")), false);
});
