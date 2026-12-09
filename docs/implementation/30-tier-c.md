# Tier C: Expansion

Read [README.md](README.md). Do not start any of these until Tier A and Tier B show traction (see the decision gates). These are specifications with schema sketches, not finished code. For each item, write a one-page design note and get the owner's approval before coding.

---

## C1. Loans, ABS and CMBS tied to data centers

- **Why:** much AI infrastructure financing is private credit, bank loans and structured finance, not bonds.
- **Schema:** add `instrumentType` values (`TermLoan`, `ABS`, `CMBS`, `LeaseBackedNote`) to `BondStatic`, plus optional fields `tranche`, `attachmentPct`, `detachmentPct`, `collateralPool`, `servicer`. Do not reuse bond-only fields (`coupon`, `cusip`) with fake values; allow them to be absent and update the validator accordingly.
- **Sources:** SEC Form ABS-EE and 10-D for registered ABS/CMBS; 8-K credit-agreement exhibits (Item 1.01) for loans. Many private loans have **no public source**; do not add rows you cannot source.
- **Engine:** extend `src/core/scenario.ts` with a tranche loss function: pool loss % minus attachment, divided by tranche width, clamped to 0 to 100. Add tests for boundaries (loss below attachment is 0, above detachment is 100).
- **Acceptance:** each new instrument type has at least 3 sourced rows, validator rules, and a screener filter.

## C2. Non-US issuers and non-SEC sources

- **Why:** Gulf, European and Asian AI infrastructure issuers.
- **Design note must answer:** which sources (exchange filings, regulator portals, issuer IR), what license or terms of use apply, how currency is handled (add `currency` and `fxToUsd` with a dated rate and source), and who verifies the language.
- **Code:** a `SourceAdapter` interface (`listFilings(since)`, `fetchText(url)`) with the EDGAR client as the first implementation, so new sources plug into the queue and extraction pipeline without changes to the pipeline.
```ts
export interface SourceAdapter {
  id: string;
  listFilings(sinceIso: string): Promise<{ id: string; issuer: string; form: string; date: string; url: string }[]>;
  fetchText(url: string): Promise<string>;
}
```
- **Acceptance:** one non-SEC source working end to end into the review queue, with its terms of use documented in `docs/sources.md`.

## C3. Research library and PDF reports

- **Why:** analysts pay for explanation, not only data.
- **Content model:** markdown files in `research/` with front matter (`title`, `date`, `tickers`, `layers`, `status: draft|published`). Render in the app at `#/research/<slug>`. Gate full text by plan; show the first paragraph free.
- **Charts in reports:** generate static images or embed live components for the tickers listed.
- **PDF export:** use the browser's print stylesheet first (no new dependency). Add a server-side renderer only if customers ask.
- **Rules:** every number in a report must link to a row or a source; add a script that fails CI if a published report references a `ticker` that is not in `bonds.json`.
- **Acceptance:** one published sample report with all numbers traceable.

## C4. Team workspace, shared notes, SSO

- **Schema sketch:**
```sql
CREATE TABLE orgs (id TEXT PRIMARY KEY, name TEXT NOT NULL, plan TEXT NOT NULL DEFAULT 'team');
CREATE TABLE org_members (org_id TEXT NOT NULL REFERENCES orgs(id), user_id TEXT NOT NULL REFERENCES users(id), role TEXT NOT NULL CHECK (role IN ('owner','admin','member')), PRIMARY KEY (org_id, user_id));
CREATE TABLE notes (id TEXT PRIMARY KEY, org_id TEXT, user_id TEXT NOT NULL, bond_id TEXT NOT NULL, body TEXT NOT NULL CHECK (length(body) <= 2000), created_at TEXT NOT NULL DEFAULT (datetime('now')));
```
- **Rules:** plan lives on the org for team and data plans; update `entitlements` so `plan` is resolved from the org when the user belongs to one. Every query must filter by `org_id` or `user_id` (add a test that user A cannot read org B's notes).
- **SSO:** start with Google Workspace OIDC. SAML only on a customer request.
- **Acceptance:** two users in one org share notes and scenarios; a user outside the org gets 403.

## C5. Data and API licensing

- **Offer:** bulk JSON/CSV of rows with provenance, filing-extraction feed, and change events (webhook or daily file).
- **Needs before building:** a licensing review of every upstream source (what you may redistribute), a data-use agreement template, and a written accuracy policy with a corrections log.
- **Code:** a `GET /api/v1/changes?since=` endpoint that returns row-level diffs (field, old, new, source, approvedAt). Build it from git history of `bonds.json` or a `bond_changes` table written when a row is approved. Add a test that every change has an `approvedAt`.
- **Acceptance:** a customer can poll `changes` and reconstruct the current table exactly.
