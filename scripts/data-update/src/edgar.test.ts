import assert from "node:assert/strict";
import test from "node:test";
import { archiveUrl, parseEfts, parseSubmissions } from "./edgar.ts";

test("builds the Archives URL the live Anthropic prospectus used", () => {
  assert.equal(
    archiveUrl("0002130357", "0001628280-26-074944", "anthropicpbc-424b4.htm"),
    "https://www.sec.gov/Archives/edgar/data/2130357/000162828026074944/anthropicpbc-424b4.htm",
  );
});

test("parses a submissions recent column and ignores a non-accession", () => {
  const snapshot = parseSubmissions({
    cik: "789019",
    name: "MICROSOFT CORP",
    tickers: ["MSFT"],
    filings: {
      recent: {
        form: ["8-K", "4"],
        filingDate: ["2026-11-20", "2026-11-20"],
        accessionNumber: ["0001193125-26-442618", "not-an-accession"],
        primaryDocument: ["msft.htm", "x.xml"],
        items: ["2.03,9.01", ""],
      },
    },
  });
  assert.equal(snapshot?.name, "MICROSOFT CORP");
  assert.deepEqual(snapshot?.tickers, ["MSFT"]);
  assert.equal(snapshot?.filings.length, 1);
  assert.deepEqual(snapshot?.filings[0]?.items, ["2.03", "9.01"]);
});

test("parses an EFTS hit", () => {
  const page = parseEfts({
    hits: {
      total: { value: 11, relation: "eq" },
      hits: [
        {
          _source: {
            adsh: "0001193125-26-465656",
            form: "424B5",
            file_date: "2026-11-17",
            ciks: ["798941"],
            display_names: ["FIRST CITIZENS BANCSHARES INC /DE/  (FCNCA)  (CIK 0000798941)"],
            items: [],
          },
        },
      ],
    },
  });
  assert.equal(page.total, 11);
  assert.equal(page.hits[0]?.ciks[0], "0000798941");
  assert.equal(page.hits[0]?.form, "424B5");
});
