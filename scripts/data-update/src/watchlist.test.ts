import assert from "node:assert/strict";
import test from "node:test";
import { deriveWatchlist, verifyIdentity } from "./watchlist.ts";

const bonds = [
  {
    ticker: "MSFT",
    issuer: "Microsoft Corp 4.850% Notes",
    sourceUrl: "https://www.sec.gov/Archives/edgar/data/789019/000119312526442618/d150456d424b2.htm",
  },
  {
    ticker: "ANTH",
    issuer: "Anthropic Rainier Cluster Lease SPV",
    sourceUrl: "https://www.anthropic.com/news",
  },
  {
    ticker: "MSTR",
    issuer: "Mistral Sovereign AI Compute Notes",
    sourceUrl: "https://mistral.ai/news",
  },
  {
    ticker: "MSTR",
    issuer: "Mistral trap row",
    sourceUrl: "https://www.sec.gov/Archives/edgar/data/1050446/000119312526480940/mstr-20261130.htm",
  },
  {
    ticker: "VNTG",
    issuer: "Vantage AI Campus Escrow",
    sourceUrl: "https://www.sec.gov/Archives/edgar/data/2027160/000202716026000001/vntg.htm",
  },
  {
    ticker: "HYPR",
    issuer: "Beignet Investor LLC (Meta Hyperion SPV)",
    sourceUrl: "https://ir.blueowl.com/news-events/press-releases",
  },
];

test("derives CIKs from filing URLs and refuses the known wrong entities", () => {
  const watch = deriveWatchlist(bonds);
  assert.ok(watch.entries.some((entry) => entry.ticker === "MSFT" && entry.cik === "0000789019"));
  assert.ok(watch.entries.some((entry) => entry.ticker === "ANTH" && entry.cik === "0002130357" && entry.nameMustInclude === "anthropic"));
  assert.ok(watch.entries.some((entry) => entry.ticker === "HYPR" && entry.role === "sponsor" && entry.cik === "0001823945"));
  assert.equal(watch.entries.some((entry) => entry.cik === "0001050446"), false);
  assert.equal(watch.entries.some((entry) => entry.cik === "0002027160"), false);
  assert.match(watch.manual.find((row) => row.ticker === "MSTR")?.reason ?? "", /Mistral/);
  assert.match(watch.manual.find((row) => row.ticker === "VNTG")?.reason ?? "", /Singapore/);
  assert.match(watch.warnings.join(" "), /Strategy Inc/);
});

test("name check accepts Anthropic and rejects a swapped name", () => {
  const entry = deriveWatchlist(bonds).entries.find((row) => row.ticker === "ANTH");
  assert.ok(entry);
  assert.equal(verifyIdentity(entry, { name: "Anthropic, PBC", tickers: ["ANT"] }).ok, true);
  assert.equal(verifyIdentity(entry, { name: "Strategy Inc", tickers: ["MSTR"] }).ok, false);
});

test("ticker match accepts a deal name that does not contain the SEC name", () => {
  const entry = deriveWatchlist([
    {
      ticker: "IREN",
      issuer: "Iris AI Campus Funding",
      sourceUrl: "https://www.sec.gov/Archives/edgar/data/1878848/000187884826000066/iren-20260930.htm",
    },
  ]).entries[0];
  assert.ok(entry);
  assert.equal(verifyIdentity(entry, { name: "IREN Ltd", tickers: ["IREN"] }).ok, true);
});
