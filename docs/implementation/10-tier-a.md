# Tier A: Revenue core

Read [README.md](README.md) and finish [Tier 0](00-tier0-foundations.md) first. All code below is an **uncompiled draft** unless it points to a file under `src/core/` (those are tested).

---

## A1. Alert runner, email, weekly digest

**Depends on:** 0.1, 0.2, 0.5. **Reuses:** `src/core/alertEngine.ts`, `src/core/entitlements.ts`.

> [!NOTE]
> Bond prices and spreads in `bonds.json` are static desk estimates, so price and spread alerts only change when someone edits the file. The alerts that produce real signal today are **new filing for a watched issuer** and **maturity within N months**. Build those two first; keep the metric rules for when Tier B1 adds price history. On the \$0/mo budget policy, stay on Resend Free tier (3,000 emails/mo) until paying clients justify an upgrade.

### Routes (add to `worker/src/index.ts`)

```ts
// POST /api/alert-rules   GET /api/alert-rules   DELETE /api/alert-rules/:id
async function createAlertRule(request: Request, env: Env, user: SessionUser): Promise<Response> {
  if (!can(user.plan, "alerts")) return json({ error: "upgrade_required" }, 402);
  const count = await env.DB.prepare("SELECT COUNT(*) AS n FROM alert_rules WHERE user_id = ?").bind(user.id).first<{ n: number }>();
  if (!hasRoom(user.plan, "alertRules", count?.n ?? 0)) return json({ error: "plan_limit" }, 402);

  const b = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const metrics = ["oas_bps", "ytw_pct", "price_pts", "spread_delta_bps"];
  const severities = ["info", "warning", "critical"];
  if (
    typeof b.bondId !== "string" || b.bondId.length > 128 ||
    !metrics.includes(String(b.metric)) ||
    !["above", "below"].includes(String(b.direction)) ||
    typeof b.threshold !== "number" || !Number.isFinite(b.threshold) ||
    !severities.includes(String(b.severity))
  ) return json({ error: "invalid_rule" }, 400);

  const id = crypto.randomUUID();
  await env.DB.prepare(
    "INSERT INTO alert_rules (id, user_id, bond_id, metric, direction, threshold, severity) VALUES (?,?,?,?,?,?,?)",
  ).bind(id, user.id, b.bondId, b.metric, b.direction, b.threshold, b.severity).run();
  return json({ id }, 201);
}
```

### Scheduled runner (`worker/src/alerts.ts`)

```ts
import { evaluateAlertRules, type AlertRule, type BondSnapshot } from "../../src/core/alertEngine";
import type { Env } from "./env";
import { sendEmail } from "./mail";

interface BondRow { id: string; issuer: string; baseOas: number; baseYtw: number; basePrice: number }

export async function runAlerts(env: Env, now = new Date()): Promise<{ created: number; emailed: number }> {
  const today = now.toISOString().slice(0, 10); // UTC date; fine for once-a-day dedupe
  const bonds = (await (await fetch(`${env.APP_URL}/data/bonds.json`)).json()) as BondRow[];
  const snapshots: BondSnapshot[] = bonds.map((b) => ({
    bondId: b.id, issuer: b.issuer, oas: b.baseOas, ytw: b.baseYtw, price: b.basePrice, oasChange1D: 0,
  }));

  const ruleRows = await env.DB.prepare(
    "SELECT id, user_id AS ownerId, bond_id AS bondId, metric, direction, threshold, severity, enabled FROM alert_rules WHERE enabled = 1",
  ).all<AlertRule & { enabled: number }>();
  const rules: AlertRule[] = ruleRows.results.map((r) => ({ ...r, enabled: Boolean(r.enabled) }));

  const existing = await env.DB.prepare("SELECT dedupe_key FROM alert_events WHERE triggered_on = ?").bind(today).all<{ dedupe_key: string }>();
  const events = evaluateAlertRules({ rules, snapshots, today, existingKeys: new Set(existing.results.map((r) => r.dedupe_key)) });

  let created = 0;
  for (const e of events) {
    // UNIQUE(dedupe_key) makes a concurrent rerun safe; INSERT OR IGNORE skips duplicates.
    const res = await env.DB.prepare(
      "INSERT OR IGNORE INTO alert_events (id, dedupe_key, rule_id, user_id, bond_id, headline, observed_value, severity, triggered_on) VALUES (?,?,?,?,?,?,?,?,?)",
    ).bind(crypto.randomUUID(), e.dedupeKey, e.ruleId, e.ownerId, e.bondId, e.headline, e.observedValue, e.severity, e.triggeredOn).run();
    created += res.meta.changes ?? 0;
  }

  const pending = await env.DB.prepare(
    "SELECT ae.id, ae.headline, u.email FROM alert_events ae JOIN users u ON u.id = ae.user_id WHERE ae.emailed_at IS NULL LIMIT 200",
  ).all<{ id: string; headline: string; email: string }>();
  let emailed = 0;
  for (const row of pending.results) {
    const ok = await sendEmail(env, row.email, `Alert: ${row.headline}`, `<p>${escapeHtml(row.headline)}</p>`, row.headline);
    if (ok) {
      await env.DB.prepare("UPDATE alert_events SET emailed_at = datetime('now') WHERE id = ?").bind(row.id).run();
      emailed += 1;
    }
  }
  return { created, emailed };
}

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}
```

Wire it in the Worker default export: `async scheduled(_e: ScheduledController, env: Env, ctx: ExecutionContext) { ctx.waitUntil(runAlerts(env)); }`.

### Filing alerts (the high-signal rule)

Add a `watch_issuers` concept: watchlist items are bond ids, so map a bond to its CIK from `bonds.json` (`cik` field). When the weekly workflow publishes a trimmed queue (see below), create an event per (user, accession) with `dedupe_key = "filing:<userId>:<accession>"`.

Change `scripts/data-update/src/run.ts` (or the workflow) so each weekly run also writes `public/data/filing_queue_public.json` with only `accession, issuer, ticker, cik, form, filingDate, sourceUrl`. Test that it contains no `status` or reviewer fields.

### Weekly digest

Cron (Mondays, odd minute): select users with `digest_opt_in = 1`, build one email from `filing_queue_public.json` (last 7 days) and `pending_deals.json`, send with `sendEmail`. Every email needs an unsubscribe link: `GET /api/digest/unsubscribe?token=` using a signed token (HMAC of the user id with a Worker secret) that sets `digest_opt_in = 0`.

### Tests and acceptance

- Unit tests for the new Worker functions with a D1 mock or Miniflare.
- A rule created via the API fires once in a run and is not duplicated on a second run the same day.
- Free users get 402 on rule creation; pro users are limited to 25 rules.
- Digest email contains an unsubscribe link that works.
- Before launch: configure SPF, DKIM and a real sending domain.

---

## A2. Filing extraction to draft rows ("Deal Radar")

**Depends on:** 0.4. **Reuses:** `src/core/extractionValidator.ts`, `scripts/data-update/src/classify.ts`, `edgar.ts`, `http.ts`, `queue.ts`.

Principle: **extraction proposes, a human approves, nothing writes to `bonds.json` automatically.** The output is `data-review/drafts/<accession>.json`, included in the Monday PR for review.

### Types (`scripts/data-update/src/extract/types.ts`)

```ts
import type { ExtractedField } from "../../../../src/core/extractionValidator.ts";

export interface DraftRow {
  accession: string;
  issuer: string;
  sourceUrl: string;
  extractedAt: string;
  fields: ExtractedField[];
  /** Filled by validateExtraction. Any "needs_review" blocks promotion. */
  checks: { name: string; status: "verified" | "needs_review"; reason: string | null }[];
  allVerified: boolean;
}
```

### Regex-first extractor (already implemented and tested)

[`scripts/data-update/src/extract/regex424b.ts`](../../scripts/data-update/src/extract/regex424b.ts) exports `extractCoverFields(filingText)`. It extracts coupon, maturity year, maturity date and issue size from 424B2/424B5 cover language, each with the exact quote it came from. It is covered by tests in [core-b.test.ts](../../scripts/data-update/src/core-b.test.ts) on synthetic text only. **Your job is to harden it against real filings** (the fixture set below), not to rewrite it. Deterministic patterns catch the common language at no cost; use an LLM only for what they miss.

### LLM fallback (optional — deferred until paid revenue under \$0/mo policy)

Skip paid LLM API calls until the first 10 paying clients; rely on hardening the deterministic regex/HTML extractor above first. When an LLM fallback is eventually enabled, keep the exact same output shape:
Prompt (system): "Extract only fields that are stated in the text. For each field return `name`, `value`, and `quote`, where `quote` is copied character-for-character from the text. If a field is not stated, omit it. Never infer or compute values." The result goes through the same `validateExtraction`; any field whose quote is not verbatim is dropped to `needs_review`. Never let the model write to the repo directly.

### Runner (`extract/run.ts`, draft)

```ts
import { mkdirSync, writeFileSync } from "node:fs";
import { validateExtraction } from "../../../../src/core/extractionValidator.ts";
import { extractCoverFields } from "./regex424b.ts";
import type { DraftRow } from "./types.ts";

// For each queue item with form 424B2/424B5 (and 8-K 1.01/2.03 later):
//  1. fetch sourceUrl using the existing paced SEC client (http.ts) with the SEC_USER_AGENT header
//  2. strip HTML to text (keep it simple: remove tags, decode &amp; &#160; etc.)
//  3. extractCoverFields -> validateExtraction -> write DraftRow
export function buildDraft(item: { accession: string; issuer: string; sourceUrl: string }, filingText: string, now: Date): DraftRow {
  const fields = extractCoverFields(filingText);
  const check = validateExtraction(fields, filingText);
  return {
    accession: item.accession,
    issuer: item.issuer,
    sourceUrl: item.sourceUrl,
    extractedAt: now.toISOString(),
    fields,
    checks: check.fields,
    allVerified: fields.length > 0 && check.ok,
  };
}

export function writeDraft(draft: DraftRow, dir = "data-review/drafts"): void {
  mkdirSync(dir, { recursive: true });
  writeFileSync(`${dir}/${draft.accession}.json`, `${JSON.stringify(draft, null, 2)}\n`);
}
```

Add `"data:extract": "tsx scripts/data-update/src/extract/run.ts"` to `package.json`, call it from the weekly workflow after `data:update`, and add `data-review/drafts/*.json` to the files `open-pr.sh` stages (update its `stage` list and the `git add` line).

### Tests and acceptance

- Build a fixture set of **30 real filings' cover-page text** in `scripts/data-update/fixtures/filings/` with hand-keyed expected values in `expected.json`.
- Test: for each fixture, `buildDraft` matches the expected coupon, maturity and size, or marks the field `needs_review`. Target: at least 90% of fields correct and **zero wrong values marked verified**.
- A test where the quote is altered must produce `needs_review`.
- The PR description must include the measured accuracy on the fixture set.
- No code path writes `public/data/bonds.json`.

### Promotion (manual, small)

`scripts/data-update/src/extract/promote.ts <accession>`: prints a ready-to-paste `bonds.json` row (with `sources` filled from the verified fields) to stdout. A human pastes it, adds credit fields, and updates `expected-totals.json`. It never writes the file.

---

## A3. Custom scenario builder and portfolio mode

**Depends on:** 0.3. **Reuses:** `src/core/scenario.ts`, `src/core/csv.ts`.

### Map existing bonds to the engine (`src/lib/scenarioAdapter.ts`)

```ts
import type { LiveBond } from "../data/bondUniverse";
import type { ScenarioBond, LayerKey } from "../core/scenario";

export function toScenarioBond(bond: LiveBond): ScenarioBond {
  return {
    id: bond.id,
    ticker: bond.ticker,
    layer: bond.cakeLayer as LayerKey,
    structureBucket: bond.structureBucket,
    price: bond.price,
    ytw: bond.ytw,
    oas: bond.oas,
    duration: bond.duration,
    recoveryStressPct: bond.haircutRecoveryStressPct ?? 0,
  };
}
```
Check the actual field names (`haircutRecoveryStressPct`, `structureBucket`) against `BondStatic` before use.

### Presets (`src/lib/scenarioPresets.ts`)

Approximate the existing three scenarios using the midpoints stated in `STRESS_SCENARIOS` banners and `computeScenarioBonds` in `src/hooks/useLiveMarketFeed.ts`. These are starting values; compare against the hook's output and document any intentional difference.

```ts
import type { ScenarioSpec } from "../core/scenario";

export const PRESETS: ScenarioSpec[] = [
  { id: "gpu_obsolescence", label: "GPU Obsolescence", rateShockBps: 0,
    spreadShockBpsByLayer: { 1: 8, 2: 13, 5: 140 },
    spreadShockBpsByStructure: { "GPU-Collateralized": 250 },
    defaultProbPctByLayer: { 4: 8, 5: 5 } },
  { id: "capex_pause", label: "Capex Pause", rateShockBps: 0,
    spreadShockBpsByLayer: { 2: 75, 3: 250, 4: 160, 5: 250 },
    defaultProbPctByLayer: { 3: 4, 4: 6, 5: 4 } },
  { id: "rates_100bps", label: "+100bps Rates", rateShockBps: 100,
    spreadShockBpsByLayer: { 1: 20, 2: 20, 3: 20, 4: 20, 5: 20 } },
];
```

### UI (`src/components/ScenarioBuilder.tsx`, draft outline)

- Sliders: rate shock (-200 to +300 bps), per-layer spread shock (L1 to L5, 0 to 600 bps), per-layer default probability (0 to 30%).
- A "Show the math" panel that prints the formula from the header comment of `scenario.ts` and the inputs for the selected bond.
- Results table per bond from `shockBond`, sorted by loss; summary row for the filtered universe.
- Save (calls `POST /api/scenarios`, gated by `custom_scenarios` and the `savedScenarios` limit) and "Copy share link" (`share_token`, read-only view at `#/scenario/<token>`).

### Portfolio mode

- Upload a CSV (`cusip,par_m` or `bond_id,par_m`) parsed by `parsePortfolioCsv` in the browser. Do not upload positions to the server in v1; compute locally. State this in the UI.
- Resolve `cusip` against `bonds.json` (match the `cusip` field, case-insensitive). Show unmatched identifiers.
- Call `runPortfolio` for the selected scenario. Show market value, DV01, scenario P&L, and concentration by layer and ticker.
- Gate with `portfolio_upload` and the `portfolioPositions` limit (use `hasRoom`).

### Tests and acceptance

- Parity test: for each preset, the average absolute difference in price versus the existing hook's shocked price is within a documented tolerance, or the PR explains why not.
- The base scenario reproduces today's numbers exactly (already tested in `core.test.ts`).
- A 500-position portfolio computes in under one second (add a timing assertion with generous margin).
- Free users see the three presets; custom sliders prompt an upgrade.

---

## A4. CSV export and API keys

**Depends on:** A3, 0.5. **Reuses:** `src/core/csv.ts`.

### Export (browser)

```ts
import { toCsv } from "../core/csv";

export function downloadCsv(filename: string, headers: string[], rows: unknown[][]): void {
  const blob = new Blob([toCsv(headers, rows)], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
```
Add an Export button to the blotter, the scenario results and the portfolio results; gate with `can(plan, 'csv_export')`. The columns exported must equal the columns shown (add a test that compares header lists).

### API keys (Worker)

```ts
// POST /api/keys  -> returns the key ONCE; only its hash is stored
async function createKey(request: Request, env: Env, user: SessionUser): Promise<Response> {
  if (!can(user.plan, "api_access")) return json({ error: "upgrade_required" }, 402);
  const raw = `tk_${randomToken(24)}`;
  await env.DB.prepare("INSERT INTO api_keys (id, user_id, key_hash, label) VALUES (?,?,?,?)")
    .bind(crypto.randomUUID(), user.id, await sha256Hex(raw), "default").run();
  return json({ key: raw }, 201);
}

// GET /api/v1/bonds  with  Authorization: Bearer tk_...
async function apiBonds(request: Request, env: Env): Promise<Response> {
  const token = (request.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
  const row = await env.DB.prepare(
    "SELECT k.id, u.plan FROM api_keys k JOIN users u ON u.id = k.user_id WHERE k.key_hash = ? AND k.revoked_at IS NULL",
  ).bind(await sha256Hex(token)).first<{ id: string; plan: string }>();
  if (!row || !can(row.plan, "api_access")) return json({ error: "unauthorized" }, 401);

  const day = new Date().toISOString().slice(0, 10);
  await env.DB.prepare(
    "INSERT INTO api_usage (key_id, day, count) VALUES (?,?,1) ON CONFLICT(key_id, day) DO UPDATE SET count = count + 1",
  ).bind(row.id, day).run();
  const usage = await env.DB.prepare("SELECT count FROM api_usage WHERE key_id = ? AND day = ?").bind(row.id, day).first<{ count: number }>();
  if ((usage?.count ?? 0) > limitFor(row.plan, "apiRequestsPerDay")) return json({ error: "rate_limited" }, 429);

  const bonds = await (await fetch(`${env.APP_URL}/data/bonds.json`)).json();
  return json({ asOf: day, data: bonds });
}
```
Import `limitFor` from `src/core/entitlements`. Document the response shape in `docs/api.md`, and include the `lastVerified` and `sources` fields so customers can see provenance.

**Acceptance:** no key → 401; revoked key → 401; over the daily limit → 429; export headers match the screen; keys are never logged or stored in plaintext.

---

## A5. Stripe billing and launch

**Depends on:** A1 to A4. Configure two products (Pro, Team) in Stripe and set the price ids as Worker vars `STRIPE_PRICE_PRO` and `STRIPE_PRICE_TEAM` (add them to `Env`).

### Checkout and portal (Worker, draft)

```ts
async function stripe(env: Env, path: string, form: Record<string, string>): Promise<any> {
  const response = await fetch(`https://api.stripe.com/v1/${path}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${env.STRIPE_SECRET_KEY}`, "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams(form),
  });
  return response.json();
}

// POST /api/billing/checkout  { plan: "pro" | "team" }
async function checkout(request: Request, env: Env, user: SessionUser): Promise<Response> {
  const { plan } = (await request.json().catch(() => ({}))) as { plan?: string };
  const price = plan === "team" ? env.STRIPE_PRICE_TEAM : plan === "pro" ? env.STRIPE_PRICE_PRO : null;
  if (!price) return json({ error: "invalid_plan" }, 400);
  const session = await stripe(env, "checkout/sessions", {
    mode: "subscription",
    "line_items[0][price]": price,
    "line_items[0][quantity]": "1",
    customer_email: user.email,
    client_reference_id: user.id,
    success_url: `${env.APP_URL}/#/billing?ok=1`,
    cancel_url: `${env.APP_URL}/#/billing`,
  });
  return json({ url: session.url });
}
```

### Webhook with signature check

```ts
async function verifyStripeSignature(payload: string, header: string, secret: string, toleranceSec = 300): Promise<boolean> {
  const parts = Object.fromEntries(header.split(",").map((p) => p.split("=") as [string, string]));
  const timestamp = Number(parts.t);
  if (!Number.isFinite(timestamp) || Math.abs(Date.now() / 1000 - timestamp) > toleranceSec) return false;
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const mac = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`${timestamp}.${payload}`));
  const expected = [...new Uint8Array(mac)].map((b) => b.toString(16).padStart(2, "0")).join("");
  return parts.v1 !== undefined && timingSafeEqual(expected, parts.v1);
}

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}
```

Handle these events and map them to `users.plan` (price id → plan): `checkout.session.completed` (set plan, store `customer`), `customer.subscription.updated` (change plan or set `free` when `status` is `canceled` or `unpaid`), `customer.subscription.deleted` (set `free`). Make handlers **idempotent** (store processed event ids in a table). Route the raw body to the verifier before parsing JSON.

Add a billing page with: current plan, Upgrade buttons, and "Manage billing" (`billing_portal/sessions`).

### Launch checklist (a PR that adds `docs/launch.md` plus the code below)

- [ ] Terms of service, privacy policy, and a visible "not investment advice" disclaimer
- [ ] Pricing page matching `entitlements.ts` exactly (add a test that the page's feature list is generated from `FEATURES`, not typed by hand)
- [ ] Stripe in test mode end to end: subscribe, upgrade, cancel, failed payment
- [ ] Entitlements change within one minute of a webhook
- [ ] Error monitoring and an alert on webhook failures
- [ ] Private beta with 10 to 15 analysts before public launch

---

## Tier A decision gate

Do not start Tier B until: at least 5 paying beta users, the median filing-to-approved-row time is under 24 hours, and no unreviewed field has been published. If free-to-paid conversion is low, fix Tier A first.
