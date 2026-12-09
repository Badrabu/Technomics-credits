# Tier B: Differentiators

Read [README.md](README.md). Start only after the Tier A decision gate in [10-tier-a.md](10-tier-a.md). Modules marked **real** are in the repo and tested; everything else is an uncompiled draft.

---

## B1. Price history

**Blocker (owner decision):** you need a source you are allowed to display and store. Check licensing for bond price feeds (e.g. TRACE-derived data), ICE index data and agency ratings before showing any of it behind a paywall. Until then, store **user-entered or issuer-disclosed prices with a source and date**, and label them that way. Never present static desk estimates as market prices.

### Schema (`worker/migrations/0002_price_history.sql`)

```sql
CREATE TABLE price_history (
  bond_id TEXT NOT NULL,
  as_of TEXT NOT NULL,                -- YYYY-MM-DD
  price REAL,
  ytw REAL,
  oas REAL,
  source TEXT NOT NULL,               -- e.g. 'issuer_disclosure', 'manual', 'licensed:<vendor>'
  source_url TEXT,
  PRIMARY KEY (bond_id, as_of, source)
);
CREATE INDEX idx_price_history_bond ON price_history(bond_id, as_of);
```

### Ingestion rules (write these as tests first)

- Reject a row with `price` outside 0 to 200, `ytw` outside -5 to 60, `oas` outside -500 to 5000, or a future `as_of`.
- Reject a one-day price move over 25 points unless `source` is flagged `reviewed`; put it in a review list instead.
- Never overwrite an existing `(bond_id, as_of, source)` silently; log the change.

### API

`GET /api/history?bondId=<id>&from=YYYY-MM-DD` returns `[{ asOf, price, ytw, oas, source }]`, gated by `price_history`. Wire it into `HistoricalTrendsView` (read its props first). Show the `source` and `asOf` next to every chart.

**Acceptance:** a bond with no history shows "No sourced history yet" rather than a chart; every plotted point has a source.

---

## B2. Counterparty and concentration graph

**Real:** [`src/core/exposure.ts`](../../src/core/exposure.ts) with tests.

### Data

Add to each bond (sourced; see 0.4):
```ts
// BondStatic
tenants?: { tenant: string; sharePct: number; source: FieldSource }[];
```
Fill it for the GPU SPVs and data-center rows first, where the filings name the lessee or offtaker. Leave it empty rather than guessing. Add a validator rule: `sum(sharePct) <= 100` per bond and every entry has a `source`.

### UI (`src/components/ExposureView.tsx`, draft outline)

- A ranked table from `tenantExposure(bonds)`: tenant, dependent par ($M), number of bonds.
- A tenant picker. Selecting one calls `tenantFailureImpact(bonds, tenant)` and lists affected bonds with the cash-flow share lost.
- Feed the same selection into the scenario builder (A3) as a "tenant default" shock: raise `defaultProbPctByLayer` for the affected bonds. Do this by passing per-bond overrides; extend `ScenarioSpec` with an optional `defaultProbPctByBondId` and add a test.
- A small bubble or Sankey chart with Recharts (already a dependency): tenants on one side, bonds on the other, link width = dependent par.

**Acceptance:** totals in the table equal a hand calculation on three sample bonds; a bond with no `tenants` is excluded and counted in a "no tenant data" note.

---

## B3. Covenant comparison

**Real:** [`src/core/covenantDiff.ts`](../../src/core/covenantDiff.ts) with tests.

### Data

```ts
// BondStatic
covenants?: Record<string, { value: string; source: FieldSource }>;
```
Suggested terms (keep the set small and consistent): `Max net leverage`, `Min interest coverage`, `Restricted payments`, `Additional debt`, `Asset sales`, `Change of control put`, `Cross-default`, `Call schedule`, `Make-whole`, `Unrestricted subsidiary designation`.

### UI

Add a "Covenants" tab to `BondCompareModal`: build `terms` as `Record<string, string>` from `covenants` (value only), call `compareCovenants`, render rows, and highlight `differs` rows. Show the source link on hover or in a footnote column.

**Acceptance:** differing terms are highlighted; a missing term shows "Not disclosed in sources reviewed", not "None".

---

## B4. Relative-value tools

**Real:** [`src/core/relativeValue.ts`](../../src/core/relativeValue.ts) with tests. Needs B1 for percentile.

### UI

- Screener columns: `spreadVsBucket` and `flag` from `relativeValue(bonds.map(b => ({ id: b.id, oas: b.oas, bucket: b.ratingBucket })))`. Let the user switch the bucket between rating bucket and structure bucket.
- Bond drawer: "Spread percentile" from `percentileRank(bond.oas, history.map(h => h.oas))`, shown only when there are at least 20 history points; otherwise "Not enough history".
- Copy for flags: "Wider than peer median" and "Tighter than peer median". Do **not** say "buy" or "sell". Add the disclaimer that flags are descriptive, not advice.

**Acceptance:** flags only appear for buckets with at least 3 bonds; the percentile label never shows without enough history.

---

## B5. AI filing summaries

**Depends on:** A2 (same evidence rule). **Real:** `src/core/extractionValidator.ts` for the quote check.

### Pipeline

1. For a filing, split the text into numbered paragraphs.
2. Ask the model for 3 to 6 bullet points. Each bullet must cite paragraph numbers.
3. Reject any bullet that has no citation or cites a paragraph that does not exist.
4. For every number in a bullet, require that the same number appears in a cited paragraph (reuse `numbersInQuote` from `src/core/extractionValidator.ts`). Otherwise drop the bullet.
5. Save as `data-review/summaries/<accession>.json` for human review. Publish only after approval.

Prompt (system): "Summarize the filing for a credit analyst. Use only facts stated in the numbered paragraphs. Every bullet must end with the paragraph numbers it relies on, like [12, 14]. Do not infer, estimate, or add outside knowledge. If the filing does not state something, do not mention it."

Add a helper (draft, then add a test):
```ts
import { numbersInQuote } from "../../src/core/extractionValidator";

export function bulletIsSupported(bullet: string, cited: readonly string[]): boolean {
  const citedText = cited.join(" ");
  const bulletNumbers = numbersInQuote(bullet.replace(/\[[\d,\s]+\]/g, "")).filter((n) => !(n >= 1900 && n <= 2100));
  const available = numbersInQuote(citedText);
  return bulletNumbers.every((n) => available.some((a) => Math.abs(a - n) < 1e-9 * Math.max(1, Math.abs(n))));
}
```
Gate display with `ai_summaries`. Mark every summary "AI-assisted, human reviewed" with a link to the filing.

**Acceptance:** on 10 test filings, no published bullet contains a number absent from its cited paragraphs; unreviewed summaries are never shown.

---

## Tier B exit

At least two Tier B features are used weekly by Team-plan users, and the data-quality score (share of rows with sourced coupon, maturity, size and tenants) is tracked on a simple admin page.
