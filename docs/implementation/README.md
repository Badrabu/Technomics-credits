# Implementation handoff (for the implementing agent)

This folder turns the tier-by-tier plan into work an agent can pick up in GitHub. Read this file first, then the tier file you were assigned.

| File | Scope |
| --- | --- |
| [00-tier0-foundations.md](00-tier0-foundations.md) | Backend (Cloudflare Workers + D1), accounts, app shell, provenance schema, plan gating |
| [10-tier-a.md](10-tier-a.md) | A1 alerts + digest, A2 filing extraction, A3 scenario builder, A4 export + API, A5 billing |
| [20-tier-b.md](20-tier-b.md) | B1 price history, B2 counterparty graph, B3 covenants, B4 relative value, B5 AI summaries |
| [30-tier-c.md](30-tier-c.md) | C1 to C5 expansion specs |

## What is already real and tested (do not rewrite)

These pure TypeScript modules are in the repo, type-checked by `bun run lint`, and covered by [core.test.ts](../../scripts/data-update/src/core.test.ts) and [core-b.test.ts](../../scripts/data-update/src/core-b.test.ts). Reuse them from the UI, the Worker and scripts.

| Module | Purpose |
| --- | --- |
| [src/core/entitlements.ts](../../src/core/entitlements.ts) | `can(plan, feature)`, `limitFor`, `hasRoom`. The only place plan rules live. |
| [src/core/alertEngine.ts](../../src/core/alertEngine.ts) | `evaluateAlertRules` with per-day de-duplication keys. |
| [src/core/scenario.ts](../../src/core/scenario.ts) | `shockBond`, `runPortfolio`, `BASE_SCENARIO`. Duration/convexity pricing, default-probability loss, DV01. |
| [src/core/csv.ts](../../src/core/csv.ts) | `parsePortfolioCsv`, `toCsv` (blocks formula injection). |
| [src/core/extractionValidator.ts](../../src/core/extractionValidator.ts) | `validateExtraction`: quote must be verbatim in the filing and contain the value. |
| [scripts/data-update/src/extract/regex424b.ts](../../scripts/data-update/src/extract/regex424b.ts) | `extractCoverFields`: 424B cover-page extractor (tested on synthetic text only; harden on real filings in A2). |
| [src/core/relativeValue.ts](../../src/core/relativeValue.ts) | `percentileRank`, `median`, `relativeValue` bucket cheap/rich flags (B4). |
| [src/core/exposure.ts](../../src/core/exposure.ts) | `tenantExposure`, `tenantFailureImpact`, `tenantHhi` (B2). |
| [src/core/covenantDiff.ts](../../src/core/covenantDiff.ts) | `compareCovenants` highlights differing terms (B3). |

## What is a scaffold (written but NOT compiled or run)

All code in the tier markdown files (Worker, SQL, React hooks, workflow YAML, extraction script) is a starting point. Nobody has compiled or run it. Treat it as a draft: install dependencies, compile, run, fix, then test. Do not assume it works.

## Confirmed decisions & $0/mo budget policy

1. **Backend: Cloudflare Workers + D1 (Free tier).** The `src/core` pure modules remain decoupled from storage/auth.
2. **Budget cap: \$0/month operating cost until the first 10 paying clients.** Use Cloudflare Pages / Workers Static Assets (Free), Cloudflare Workers + D1 (Free tier: 100k req/day, 5M D1 reads/day, 100k D1 writes/day), Resend Free tier (3,000 emails/mo, 100/day) behind `sendEmail` (with `DEV_LOG_EMAIL=1` local dev fallback), GitHub Actions (free on public repos), and Stripe (`\$0/mo` fixed fee, pay-as-you-go only when clients pay in Tier A5).
3. **Row approval:** Solo owner approves extracted drafts via GitHub PR review. Use deterministic regex/HTML extraction first; no paid LLM spend is required.
4. **Bond pricing:** No paid pricing vendor until 10 paying clients (Tier B1 stays deferred). Continue verified public SEC EDGAR filings, NY Fed SOFR, FRED UST10Y, and clearly labeled desk estimates.
5. **Remaining open decision:** First target customer segment (does not block Tier 0).

## Rules for every PR

- One task per PR. Title format: `Tier A1: <short title>`.
- Branch from `main`. Never push to `main`.
- Before opening a PR run: `bun run test && bun run lint && bun run build && bun run data:check-stale`. All must pass.
- Do not edit `public/data/bonds.json` or `public/data/pending_deals.json` from code. Data edits are manual and reviewed.
- Do not commit secrets. Use Worker secrets (`wrangler secret put`) and GitHub Actions secrets.
- Do not change `bun.lock` unless you add a dependency to the root `package.json`. Put Worker dependencies in `worker/package.json`.
- Keep `formatUpdateStatusChip` behavior unchanged (a contract test asserts exact strings).
- Add or update tests for every behavior you add. Put pure logic in `src/core/` (no DOM or Node imports there) and tests in `scripts/data-update/src/*.test.ts`.
- Never publish a bond field without a source link and a human approval.

## Order of work and dependencies

```mermaid
flowchart LR
  T0a["0.1 Worker + D1"] --> T0b["0.2 Accounts"]
  T0b --> T0c["0.3 App shell"]
  T0d["0.4 Provenance schema"] --> A2
  T0b --> A1
  T0c --> A3
  A1 --> A4
  A3 --> A4
  A4 --> A5
  A5 --> B1
  B1 --> B4
  A2 --> B5
```

## GitHub issue checklist (create one issue per line)

- [ ] 0.1 Worker + D1 scaffold and CI
- [ ] 0.2 Magic-link accounts and sessions
- [ ] 0.3 App shell: mount Screener, Trends, Alerts, Insights, Overview
- [ ] 0.4 Provenance schema and CI validator
- [ ] 0.5 Plan gating in UI and API
- [ ] A1 Alert runner, email, weekly digest
- [ ] A2 Filing extraction to draft rows
- [ ] A3 Custom scenario builder and portfolio mode
- [ ] A4 CSV export and API keys
- [ ] A5 Stripe billing and launch checklist
- [ ] B1 to B5, C1 to C5 (only after the Tier A decision gate)

## Prompt to give the implementing agent

> Implement task `<ID>` from `docs/implementation/<file>.md` in this repository. Read `docs/implementation/README.md` first and follow its rules. The code in the task file is an uncompiled draft: compile it, run it, fix it, and add tests. Use the modules in `src/core/` instead of re-implementing them. Open one pull request for this task only, with passing `bun run test`, `bun run lint`, `bun run build`, and `bun run data:check-stale`. List anything you could not verify in the PR description.
