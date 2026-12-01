import assert from "node:assert/strict";
import test from "node:test";
import { validateBook } from "./validate.ts";

function row(over: Record<string, unknown> = {}) {
  return {
    id: "msft-1",
    ticker: "MSFT",
    cusip: "594918AH2",
    coupon: 4.85,
    maturityYear: 2028,
    maturityDate: "2028-11-01",
    issueSizeM: 100,
    dealStatus: "Closed",
    sourceUrl: "https://www.sec.gov/Archives/edgar/data/789019/000119312526442618/d150456d424b2.htm",
    asOf: "2026-11-04",
    ...over,
  };
}

test("accepts a specific EDGAR URL and a company URL", () => {
  const result = validateBook(
    [
      row(),
      row({
        id: "xai-1",
        ticker: "XAI",
        cusip: "XAI000001",
        issueSizeM: 10,
        sourceUrl: "https://x.ai/news",
      }),
    ],
    { totalParM: 110, checks: [] },
    "2026-12-01",
  );
  assert.equal(result.ok, true);
});

test("fails a generic SEC search URL, a duplicate CUSIP, and a bad coupon", () => {
  const result = validateBook(
    [
      row({ sourceUrl: "https://www.sec.gov/edgar/searchedgar/companysearch" }),
      row({ id: "msft-2", cusip: "594918AH2", coupon: 21, issueSizeM: 5 }),
    ],
    { totalParM: 105, checks: [] },
    "2026-12-01",
  );
  assert.equal(result.ok, false);
  assert.ok(result.errors.some((error) => error.includes("sourceUrl")));
  assert.ok(result.errors.some((error) => error.includes("Duplicate CUSIP")));
  assert.ok(result.errors.some((error) => error.includes("coupon")));
});

test("keeps pending principal out of the closed total and reports stale rows without failing", () => {
  const result = validateBook(
    [
      row({ ticker: "CRWV", id: "closed", cusip: "AAA", issueSizeM: 47505, asOf: "2026-09-30" }),
      row({
        ticker: "CRWV",
        id: "pending",
        cusip: "BBB",
        issueSizeM: 4300,
        dealStatus: "Pending Syndication",
        sourceUrl: "https://pitchbook.com/news/articles/example",
        asOf: "2025-01-01",
      }),
      row({ id: "old", ticker: "MSFT", cusip: "CCC", issueSizeM: 1, asOf: "2025-01-01" }),
    ],
    {
      totalParM: 51806,
      checks: [
        { id: "CRWV_CLOSED", ticker: "CRWV", dealStatus: "Closed", issueSizeM: 47505 },
        { id: "CRWV_PENDING", ticker: "CRWV", dealStatus: "Pending Syndication", issueSizeM: 4300 },
      ],
    },
    "2026-12-01",
  );
  assert.equal(result.ok, true);
  assert.equal(result.stale.some((row) => row.id === "old"), true);
  assert.equal(result.stale.some((row) => row.id === "pending"), false);
});

test("fails when the closed sum swallows the pending loan", () => {
  const result = validateBook(
    [row({ ticker: "CRWV", id: "all", cusip: "AAA", issueSizeM: 51805, dealStatus: "Closed" })],
    {
      totalParM: 51805,
      checks: [
        { id: "CRWV_CLOSED", ticker: "CRWV", dealStatus: "Closed", issueSizeM: 47505 },
        { id: "CRWV_PENDING", ticker: "CRWV", dealStatus: "Pending Syndication", issueSizeM: 4300 },
      ],
    },
    "2026-12-01",
  );
  assert.equal(result.ok, false);
  assert.match(result.errors.join(" "), /CRWV_CLOSED/);
  assert.match(result.errors.join(" "), /CRWV_PENDING/);
});
