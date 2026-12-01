import assert from "node:assert/strict";
import test from "node:test";
import { createSecGet, type FetchLike } from "./http.ts";
import { runUpdate } from "./run.ts";

test("backs off on 503 and then reads the body", async () => {
  const statuses = [503, 200];
  const fetchImpl: FetchLike = async () => {
    const status = statuses.shift() ?? 200;
    return new Response(status === 200 ? '{"ok":true}' : "busy", { status });
  };
  const sleeps: number[] = [];
  let clock = 10_000;
  const secGet = createSecGet({
    userAgent: "Technomics AI Capital Stack Monitor (data@example.com)",
    fetchImpl,
    minIntervalMs: 0,
    now: () => clock,
    sleep: async (ms) => {
      sleeps.push(ms);
      clock += ms;
    },
    maxRetries: 3,
  });
  const result = await secGet("https://data.sec.gov/submissions/CIK0000789019.json");
  assert.equal(result.ok, true);
  assert.equal(result.body, '{"ok":true}');
  assert.deepEqual(sleeps, [2000]);
});

test("paces SEC calls", async () => {
  let clock = 0;
  const sleeps: number[] = [];
  const fetchImpl: FetchLike = async () => new Response("{}", { status: 200 });
  const secGet = createSecGet({
    userAgent: "Technomics AI Capital Stack Monitor (data@example.com)",
    fetchImpl,
    minIntervalMs: 200,
    now: () => clock,
    sleep: async (ms) => {
      sleeps.push(ms);
      clock += ms;
    },
  });
  await secGet("https://data.sec.gov/a");
  await secGet("https://data.sec.gov/b");
  assert.deepEqual(sleeps, [200]);
});

test("run updates SOFR, queues a filing, and does not call FRED without a key", async () => {
  const calls: string[] = [];
  const fetchImpl: FetchLike = async (url) => {
    const href = String(url);
    calls.push(href);
    if (href.includes("stlouisfed")) throw new Error("FRED was called without a key");
    if (href.includes("sofr")) {
      return new Response(JSON.stringify({ refRates: [{ effectiveDate: "2026-11-30", percentRate: 4.03 }] }), {
        status: 200,
      });
    }
    if (href.includes("CIK0000789019")) {
      return new Response(
        JSON.stringify({
          cik: "0000789019",
          name: "MICROSOFT CORP",
          tickers: ["MSFT"],
          filings: {
            recent: {
              form: ["8-K", "4"],
              filingDate: ["2026-11-20", "2026-11-20"],
              accessionNumber: ["0001193125-26-442618", "0001193125-26-000111"],
              primaryDocument: ["msft.htm", "form4.xml"],
              items: ["2.03", ""],
            },
          },
        }),
        { status: 200 },
      );
    }
    if (href.includes("efts.sec.gov")) {
      return new Response(
        JSON.stringify({
          hits: {
            total: { value: 2 },
            hits: [
              {
                _source: {
                  adsh: "0001193125-26-442618",
                  form: "8-K",
                  file_date: "2026-11-20",
                  ciks: ["0000789019"],
                  display_names: ["MICROSOFT CORP  (MSFT)  (CIK 0000789019)"],
                  items: ["2.03"],
                },
              },
              {
                _source: {
                  adsh: "0001193125-26-999999",
                  form: "8-K",
                  file_date: "2026-11-21",
                  ciks: ["0001050446"],
                  display_names: ["Strategy Inc  (MSTR)  (CIK 0001050446)"],
                  items: ["2.04"],
                },
              },
            ],
          },
        }),
        { status: 200 },
      );
    }
    return new Response("missing", { status: 404 });
  };

  const bonds = [
    {
      id: "msft-1",
      ticker: "MSFT",
      issuer: "Microsoft Corp",
      cusip: "594918AH2",
      coupon: 4.85,
      maturityYear: 2028,
      maturityDate: "2028-11-01",
      issueSizeM: 100,
      dealStatus: "Closed",
      sourceUrl: "https://www.sec.gov/Archives/edgar/data/789019/000119312526442618/d150456d424b2.htm",
      asOf: "2026-11-04",
    },
  ];
  const macro = {
    lastDataSync: "Nov 30, 2026",
    ust10y: 4.14,
    ust10y_as_of: "2026-11-27",
    sofr: 3.98,
    sofr_as_of: "2026-11-27",
    benchmarks: [{ id: "ICE_HY" }],
  };
  const result = await runUpdate({
    now: new Date("2026-12-01T18:00:00.000Z"),
    bonds,
    macro,
    queue: { schemaVersion: 1, items: [] },
    status: null,
    expectedTotals: { totalParM: 100, checks: [] },
    env: { secUserAgent: "Technomics AI Capital Stack Monitor (data@example.com)", lookbackDays: 14 },
    fetchImpl,
    minIntervalMs: 0,
    sleep: async () => undefined,
    nowMs: () => 0,
  });

  assert.equal(result.exitCode, 0);
  assert.equal(result.macroChanged, true);
  assert.equal(result.macro?.sofr, 4.03);
  assert.equal(result.macro?.ust10y, 4.14);
  assert.equal(result.macro?.benchmarks && Array.isArray(result.macro.benchmarks), true);
  assert.equal(calls.some((url) => url.includes("stlouisfed")), false);
  assert.match(result.report, /FRED_API_KEY is not set/);
  const microsoft = result.queue.items.find((item) => item.accession === "0001193125-26-442618");
  assert.equal(microsoft?.origin, "submissions");
  assert.equal(microsoft?.hint, "new issue");
  assert.match(microsoft?.sourceUrl ?? "", /msft\.htm$/);
  const strategy = result.queue.items.find((item) => item.accession === "0001193125-26-999999");
  assert.equal(strategy?.ticker, "");
  assert.match(strategy?.detail ?? "", /Strategy Inc/);
  assert.equal(result.status.filingsLastChecked, "2026-12-01");
  assert.equal(result.status.consecutiveEmptyRuns, 0);

  const again = await runUpdate({
    now: new Date("2026-12-08T18:00:00.000Z"),
    bonds,
    macro: result.macro,
    queue: result.queue,
    status: result.status,
    expectedTotals: { totalParM: 100, checks: [] },
    env: { secUserAgent: "Technomics AI Capital Stack Monitor (data@example.com)" },
    fetchImpl,
    minIntervalMs: 0,
    sleep: async () => undefined,
    nowMs: () => 0,
  });
  assert.equal(again.queue.items.filter((item) => item.accession === "0001193125-26-442618").length, 1);
});

test("a missing SEC user agent fails the filing check visibly and still refreshes SOFR", async () => {
  const fetchImpl: FetchLike = async (url) => {
    if (String(url).includes("sofr")) {
      return new Response(JSON.stringify({ refRates: [{ effectiveDate: "2026-11-30", percentRate: 4.03 }] }), {
        status: 200,
      });
    }
    throw new Error(`unexpected ${url}`);
  };
  const result = await runUpdate({
    now: new Date("2026-12-01T18:00:00.000Z"),
    bonds: [
      {
        id: "msft-1",
        ticker: "MSFT",
        issuer: "Microsoft",
        cusip: "594918AH2",
        coupon: 5,
        maturityYear: 2030,
        maturityDate: "2030-01-01",
        issueSizeM: 10,
        dealStatus: "Closed",
        sourceUrl: "https://www.sec.gov/Archives/edgar/data/789019/000119312526442618/x.htm",
        asOf: "2026-11-01",
      },
    ],
    macro: { sofr: 1, sofr_as_of: "2026-11-01", ust10y: 2, ust10y_as_of: "2026-11-01", benchmarks: [] },
    queue: null,
    status: null,
    expectedTotals: { totalParM: 10, checks: [] },
    env: {},
    fetchImpl,
  });
  assert.equal(result.exitCode, 2);
  assert.equal(result.status.lastRunOutcome, "failed");
  assert.equal(result.status.consecutiveFailedRuns, 1);
  assert.equal(result.status.filingsLastChecked, null);
  assert.match(result.report, /SEC_USER_AGENT/);
  assert.equal(result.macro?.sofr, 4.03);
});
