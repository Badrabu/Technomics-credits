import assert from "node:assert/strict";
import test from "node:test";
import { sanitizeSecUserAgent, secUserAgentMissingEmailMessage, type FetchLike } from "./http.ts";
import { runUpdate } from "./run.ts";

test("SEC_USER_AGENT quotes and line breaks collapse to one line", () => {
  assert.equal(sanitizeSecUserAgent('"Technomics\r\nmail@example.com"'), "Technomics mail@example.com");
  assert.equal(sanitizeSecUserAgent("  'Technomics   mail@example.com'  "), "Technomics mail@example.com");
  assert.equal(sanitizeSecUserAgent('"\'Technomics\nmail@example.com\'"'), "Technomics mail@example.com");
});

test("SEC_USER_AGENT with no email left after sanitizing does not call EDGAR", async () => {
  let edgarCalled = false;
  const fetchImpl: FetchLike = async (url) => {
    const href = String(url);
    if (href.includes("sec.gov")) edgarCalled = true;
    if (href.includes("sofr")) {
      return new Response(JSON.stringify({ refRates: [{ effectiveDate: "2026-11-30", percentRate: 4.03 }] }), {
        status: 200,
      });
    }
    throw new Error(`unexpected ${href}`);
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
    env: { secUserAgent: '"Technomics\r\nResearch Desk"' },
    fetchImpl,
    minIntervalMs: 0,
    sleep: async () => undefined,
    nowMs: () => 0,
  });
  assert.equal(edgarCalled, false);
  assert.equal(result.exitCode, 2);
  assert.match(result.report, /no contact email after removing line breaks/);
  assert.match(secUserAgentMissingEmailMessage(), /SEC_USER_AGENT/);
});
