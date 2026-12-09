import assert from "node:assert/strict";
import test from "node:test";
import { parseProvenanceAllowlist, validateBook } from "./validate.ts";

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

function validSources(over: Record<string, unknown> = {}) {
  const url = "https://www.sec.gov/Archives/edgar/data/789019/000119312526442618/d150456d424b2.htm";
  return {
    coupon: { url, locator: "424B2 cover: 4.850% Notes", verifiedAt: "2026-12-01" },
    maturityDate: { url, locator: "424B2 cover: due November 1, 2028", verifiedAt: "2026-12-01" },
    issueSizeM: { url, locator: "424B2 cover: $100,000,000", verifiedAt: "2026-12-01" },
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

test("requires field-level sources on new rows not in provenance allowlist", () => {
  const allowlist = parseProvenanceAllowlist({ grandfatheredIds: ["msft-legacy"] });
  const fail = validateBook(
    [
      row({ id: "msft-legacy", cusip: "594918AH2", issueSizeM: 100 }),
      row({ id: "msft-new", cusip: "594918AJ8", issueSizeM: 50 }),
    ],
    { totalParM: 150, checks: [] },
    "2026-12-01",
    { provenanceAllowlist: allowlist },
  );
  assert.equal(fail.ok, false);
  assert.match(fail.errors.join(" "), /msft-new.*coupon.*maturityDate.*issueSizeM/);

  const pass = validateBook(
    [
      row({ id: "msft-legacy", cusip: "594918AH2", issueSizeM: 100 }),
      row({ id: "msft-new", cusip: "594918AJ8", issueSizeM: 50, sources: validSources() }),
    ],
    { totalParM: 150, checks: [] },
    "2026-12-01",
    { provenanceAllowlist: allowlist },
  );
  assert.equal(pass.ok, true, pass.errors.join("\n"));
});

test("rejects malformed sources entries and retired allowlist IDs", () => {
  const allowlist = parseProvenanceAllowlist({ grandfatheredIds: ["retired-bond-id"] });
  const result = validateBook(
    [
      row({
        id: "msft-new",
        cusip: "594918AJ8",
        sources: validSources({
          coupon: {
            url: "https://www.sec.gov/edgar/searchedgar/companysearch",
            locator: "",
            verifiedAt: "12/01/2026",
          },
          madeUpField: {
            url: "https://x.ai/news",
            locator: "quote",
            verifiedAt: "2026-12-01",
          },
        }),
      }),
    ],
    { totalParM: 100, checks: [] },
    "2026-12-01",
    { provenanceAllowlist: allowlist },
  );
  assert.equal(result.ok, false);
  const combined = result.errors.join("\n");
  assert.match(combined, /sources\.coupon\.url/);
  assert.match(combined, /sources\.coupon\.locator/);
  assert.match(combined, /sources\.coupon\.verifiedAt/);
  assert.match(combined, /sources\.madeUpField/);
  assert.match(combined, /retired-bond-id/);
});
