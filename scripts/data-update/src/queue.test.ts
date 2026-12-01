import assert from "node:assert/strict";
import test from "node:test";
import { dedupeIncoming, mergeQueue } from "./queue.ts";
import type { QueueItem } from "./types.ts";

function item(over: Partial<QueueItem>): QueueItem {
  return {
    accession: "0001193125-26-442618",
    issuer: "Microsoft",
    ticker: "MSFT",
    cik: "0000789019",
    form: "8-K",
    filingDate: "2026-11-20",
    items: ["2.03"],
    hint: "new issue",
    detail: "from submissions",
    sourceUrl: "https://www.sec.gov/Archives/edgar/data/789019/000119312526442618/msft.htm",
    origin: "submissions",
    role: "issuer",
    status: "new",
    firstSeen: "2026-12-01T00:00:00.000Z",
    ...over,
  };
}

test("prefers the submissions URL when the same accession also comes from search", () => {
  const [kept] = dedupeIncoming([
    item({ origin: "efts", sourceUrl: "https://www.sec.gov/Archives/edgar/data/789019/000119312526442618/0001193125-26-442618-index.html", detail: "search" }),
    item({ origin: "submissions", detail: "submissions" }),
  ]);
  assert.equal(kept?.origin, "submissions");
  assert.equal(kept?.detail, "submissions");
});

test("keeps a human status when the same accession is seen again", () => {
  const existing = item({ status: "rejected" });
  const { items, added } = mergeQueue([existing], [item({ status: "new", detail: "again" })], "2026-12-08T00:00:00.000Z");
  assert.equal(added.length, 0);
  assert.equal(items.length, 1);
  assert.equal(items[0]?.status, "rejected");
  assert.equal(items[0]?.detail, "from submissions");
});

test("adds a new accession once", () => {
  const { added } = mergeQueue([], [item(), item({ detail: "dup" })], "2026-12-01T00:00:00.000Z");
  assert.equal(added.length, 1);
  assert.equal(added[0]?.status, "new");
});
