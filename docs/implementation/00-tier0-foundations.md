# Tier 0: Foundations

Goal: a signed-in user can log in, see every mounted view, and have their watchlist persist across devices. Guests keep the public read-only dashboard.

Read [README.md](README.md) first. All code below is an **uncompiled draft** unless implemented in a dedicated PR (see `worker/` and `src/`).

> [!NOTE]
> **$0/mo budget policy (until 10 paying clients):** Run on Cloudflare Workers + D1 Free tier, Resend Free tier (`3,000` emails/mo) behind `sendEmail`, and use `DEV_LOG_EMAIL=1` for zero-cost local development when `RESEND_API_KEY` is unset.

## 0.1 Worker + D1 scaffold

Create a `worker/` folder with its own `package.json` (so the root `bun.lock` is untouched). Add `"worker"` to the `exclude` list in the root `tsconfig.json` so `bun run lint` does not try to type-check it with the browser config.

`worker/package.json`
```json
{
  "name": "technomics-worker",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "wrangler dev",
    "deploy": "wrangler deploy",
    "typecheck": "tsc --noEmit"
  },
  "devDependencies": {
    "@cloudflare/workers-types": "^4.20250101.0",
    "typescript": "^5.6.0",
    "wrangler": "^4.0.0"
  }
}
```

`worker/tsconfig.json`
```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "bundler",
    "strict": true,
    "noEmit": true,
    "skipLibCheck": true,
    "types": ["@cloudflare/workers-types"],
    "allowImportingTsExtensions": true
  },
  "include": ["src/**/*.ts", "../src/core/**/*.ts"]
}
```

Root `wrangler.toml` (unified single full-stack Worker serving Vite `./dist` static assets + `/api/*` + D1):
```toml
name = "technomics-credits"
main = "worker/src/index.ts"
compatibility_date = "2025-04-01"

[build]
command = "test -f dist/index.html || npm run build"

[assets]
directory = "./dist"
binding = "ASSETS"
not_found_handling = "single-page-application"
run_worker_first = ["/api/*"]

[[d1_databases]]
binding = "DB"
database_name = "technomics"
database_id = "REPLACE_AFTER_wrangler_d1_create"
migrations_dir = "worker/migrations"

[vars]
APP_URL = "https://REPLACE_WITH_WORKER_DOMAIN"
MAIL_FROM = "Technomics <alerts@REPLACE_DOMAIN>"

# Cron for Tier A1 (alerts). Odd minute avoids top-of-hour delays.
[triggers]
crons = ["17 14 * * 1-5"]

# Secrets (never commit): npx wrangler secret put RESEND_API_KEY
#                         npx wrangler secret put STRIPE_SECRET_KEY
#                         npx wrangler secret put STRIPE_WEBHOOK_SECRET
```

`worker/migrations/0001_init.sql`
```sql
CREATE TABLE users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  plan TEXT NOT NULL DEFAULT 'free' CHECK (plan IN ('free','pro','team','data')),
  stripe_customer_id TEXT,
  digest_opt_in INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE magic_links (
  token_hash TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  used_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX idx_magic_links_email ON magic_links(email, created_at);

CREATE TABLE sessions (
  token_hash TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE watchlist (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  bond_id TEXT NOT NULL,
  added_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (user_id, bond_id)
);

CREATE TABLE alert_rules (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  bond_id TEXT NOT NULL,
  metric TEXT NOT NULL CHECK (metric IN ('oas_bps','ytw_pct','price_pts','spread_delta_bps')),
  direction TEXT NOT NULL CHECK (direction IN ('above','below')),
  threshold REAL NOT NULL,
  severity TEXT NOT NULL CHECK (severity IN ('info','warning','critical')),
  enabled INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX idx_alert_rules_user ON alert_rules(user_id);

CREATE TABLE alert_events (
  id TEXT PRIMARY KEY,
  dedupe_key TEXT NOT NULL UNIQUE,
  rule_id TEXT NOT NULL REFERENCES alert_rules(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  bond_id TEXT NOT NULL,
  headline TEXT NOT NULL,
  observed_value REAL NOT NULL,
  severity TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open','acknowledged','resolved')),
  emailed_at TEXT,
  triggered_on TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE scenarios (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  spec_json TEXT NOT NULL,
  share_token TEXT UNIQUE,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE api_keys (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  key_hash TEXT NOT NULL UNIQUE,
  label TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  revoked_at TEXT
);

CREATE TABLE api_usage (
  key_id TEXT NOT NULL,
  day TEXT NOT NULL,
  count INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (key_id, day)
);
```

Commands:
```bash
cd worker && bun install
npx wrangler d1 create technomics          # paste the id into wrangler.toml
npx wrangler d1 migrations apply technomics --local
```

CI: add `.github/workflows/worker-ci.yml` that runs `bun install` and `bun run typecheck` inside `worker/` on pull requests that touch `worker/**` or `src/core/**`.

**Acceptance:** `bun run typecheck` passes in `worker/`; migrations apply locally; `wrangler dev` starts.

## 0.2 Magic-link accounts

`worker/src/auth.ts`
```ts
import type { Env } from "./env";

const enc = new TextEncoder();

export async function sha256Hex(input: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", enc.encode(input));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export function randomToken(bytes = 32): string {
  const buf = new Uint8Array(bytes);
  crypto.getRandomValues(buf);
  return [...buf].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export interface SessionUser {
  id: string;
  email: string;
  plan: string;
}

export function readCookie(request: Request, name: string): string | null {
  const header = request.headers.get("Cookie") ?? "";
  for (const part of header.split(";")) {
    const [key, ...rest] = part.trim().split("=");
    if (key === name) return rest.join("=");
  }
  return null;
}

export async function getSessionUser(request: Request, env: Env): Promise<SessionUser | null> {
  const token = readCookie(request, "tk_session");
  if (!token) return null;
  const row = await env.DB.prepare(
    `SELECT u.id, u.email, u.plan FROM sessions s JOIN users u ON u.id = s.user_id
     WHERE s.token_hash = ? AND s.expires_at > datetime('now')`,
  )
    .bind(await sha256Hex(token))
    .first<SessionUser>();
  return row ?? null;
}

export function sessionCookie(token: string, maxAgeSeconds: number): string {
  return `tk_session=${token}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=${maxAgeSeconds}`;
}
```

`worker/src/env.ts`
```ts
export interface Env {
  DB: D1Database;
  APP_URL: string;
  MAIL_FROM: string;
  RESEND_API_KEY: string;
  STRIPE_SECRET_KEY: string;
  STRIPE_WEBHOOK_SECRET: string;
}
```

`worker/src/mail.ts` (behind one function so the provider can change)
```ts
import type { Env } from "./env";

export async function sendEmail(env: Env, to: string, subject: string, html: string, text: string): Promise<boolean> {
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: env.MAIL_FROM, to, subject, html, text }),
  });
  return response.ok;
}
```

`worker/src/index.ts` (router; later tasks add routes)
```ts
import { getSessionUser, randomToken, sessionCookie, sha256Hex } from "./auth";
import type { Env } from "./env";
import { sendEmail } from "./mail";
import { can, hasRoom } from "../../src/core/entitlements";

const json = (data: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json", ...headers } });

const EMAIL = /^[^\s@]{1,64}@[^\s@]{1,255}\.[^\s@]{2,}$/;

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const path = url.pathname;

    if (path === "/api/auth/request" && request.method === "POST") return requestLink(request, env);
    if (path === "/api/auth/verify" && request.method === "GET") return verifyLink(url, env);
    if (path === "/api/auth/logout" && request.method === "POST") {
      return json({ ok: true }, 200, { "Set-Cookie": sessionCookie("", 0) });
    }

    const user = await getSessionUser(request, env);
    if (!user) return json({ error: "unauthorized" }, 401);

    if (path === "/api/me") return json({ id: user.id, email: user.email, plan: user.plan });

    if (path === "/api/watchlist") {
      if (request.method === "GET") {
        const rows = await env.DB.prepare("SELECT bond_id FROM watchlist WHERE user_id = ?").bind(user.id).all<{ bond_id: string }>();
        return json({ bondIds: rows.results.map((r) => r.bond_id) });
      }
      if (request.method === "PUT") {
        const body = (await request.json()) as { bondIds?: unknown };
        const ids = Array.isArray(body.bondIds) ? body.bondIds.filter((v): v is string => typeof v === "string") : [];
        const unique = [...new Set(ids)].slice(0, 5000);
        if (!hasRoom(user.plan, "watchlistItems", unique.length - 1)) return json({ error: "plan_limit" }, 402);
        const statements = [
          env.DB.prepare("DELETE FROM watchlist WHERE user_id = ?").bind(user.id),
          ...unique.map((id) => env.DB.prepare("INSERT INTO watchlist (user_id, bond_id) VALUES (?, ?)").bind(user.id, id)),
        ];
        await env.DB.batch(statements);
        return json({ ok: true, count: unique.length });
      }
    }

    // Example of plan gating; A1 adds the real alert-rule routes.
    if (path === "/api/alert-rules" && !can(user.plan, "alerts")) return json({ error: "upgrade_required" }, 402);

    return json({ error: "not_found" }, 404);
  },
};

async function requestLink(request: Request, env: Env): Promise<Response> {
  const body = (await request.json().catch(() => ({}))) as { email?: unknown };
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  if (!EMAIL.test(email)) return json({ error: "invalid_email" }, 400);

  const recent = await env.DB.prepare(
    "SELECT COUNT(*) AS n FROM magic_links WHERE email = ? AND created_at > datetime('now', '-1 hour')",
  )
    .bind(email)
    .first<{ n: number }>();
  // Always answer the same way so the endpoint does not reveal who has an account.
  if ((recent?.n ?? 0) >= 5) return json({ ok: true });

  const token = randomToken();
  await env.DB.prepare("INSERT INTO magic_links (token_hash, email, expires_at) VALUES (?, ?, datetime('now', '+15 minutes'))")
    .bind(await sha256Hex(token), email)
    .run();
  const link = `${env.APP_URL}/api/auth/verify?token=${token}`;
  await sendEmail(env, email, "Your Technomics sign-in link", `<p><a href="${link}">Sign in</a> (valid 15 minutes).</p>`, `Sign in: ${link}`);
  return json({ ok: true });
}

async function verifyLink(url: URL, env: Env): Promise<Response> {
  const token = url.searchParams.get("token") ?? "";
  const hash = await sha256Hex(token);
  const link = await env.DB.prepare(
    "SELECT email FROM magic_links WHERE token_hash = ? AND used_at IS NULL AND expires_at > datetime('now')",
  )
    .bind(hash)
    .first<{ email: string }>();
  if (!link) return new Response("Link expired or already used.", { status: 400 });

  await env.DB.prepare("UPDATE magic_links SET used_at = datetime('now') WHERE token_hash = ?").bind(hash).run();
  await env.DB.prepare("INSERT OR IGNORE INTO users (id, email) VALUES (?, ?)").bind(crypto.randomUUID(), link.email).run();
  const user = await env.DB.prepare("SELECT id FROM users WHERE email = ?").bind(link.email).first<{ id: string }>();
  if (!user) return new Response("Account error.", { status: 500 });

  const session = randomToken();
  await env.DB.prepare("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, datetime('now', '+30 days'))")
    .bind(await sha256Hex(session), user.id)
    .run();
  return new Response(null, {
    status: 302,
    headers: { Location: `${env.APP_URL}/`, "Set-Cookie": sessionCookie(session, 60 * 60 * 24 * 30) },
  });
}
```

Notes for the implementer:
- Serve the Pages site and the Worker on the same domain (route `/api/*` to the Worker) so the cookie is first-party.
- Add a CORS policy only if you must use separate domains; prefer same-origin.
- Add tests for `requestLink` and `verifyLink` with an in-memory D1 mock (or Miniflare) before shipping.

**Acceptance:** a new email receives a link; the link signs in once and fails on reuse; `/api/me` returns the user; a 6th request in an hour sends no email and still returns `{ ok: true }`.

## 0.3 App shell: mount the existing views

Today `src/App.tsx` renders only the dashboard and passes `isAuthenticated: false` to `useLiveMarketFeed`. The views `OverviewView`, `BondScreenerView`, `HistoricalTrendsView`, `AlertsView`, `ProprietaryInsightsView` already exist in `src/components/`. Read each component's prop type first (`grep -n "export function" -A25 src/components/<File>.tsx`); do not guess props.

Steps:
1. Add `src/lib/api.ts`:
```ts
export interface Me { id: string; email: string; plan: string }

export async function fetchMe(): Promise<Me | null> {
  const response = await fetch("/api/me", { credentials: "same-origin" });
  return response.ok ? ((await response.json()) as Me) : null;
}

export async function requestSignIn(email: string): Promise<boolean> {
  const response = await fetch("/api/auth/request", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email }),
  });
  return response.ok;
}
```
2. Add `src/hooks/useSession.ts`:
```ts
import { useEffect, useState } from "react";
import { fetchMe, type Me } from "../lib/api";

export function useSession(): { me: Me | null; loading: boolean } {
  const [me, setMe] = useState<Me | null>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let alive = true;
    fetchMe()
      .then((value) => alive && setMe(value))
      .catch(() => alive && setMe(null))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, []);
  return { me, loading };
}
```
3. Add a `view` state to `DashboardApp` (`'dashboard' | 'overview' | 'screener' | 'trends' | 'alerts' | 'insights'`) and a tab bar in the header. Move the current main content into a `DashboardView` component. Render the other views with the props they declare. Use hash routing (`#/alerts`) so Cloudflare Pages needs no rewrite rules.
4. Gate by entitlement: if `!can(me?.plan, 'alerts')` show an upgrade prompt instead of `AlertsView`.
5. Keep guest mode: with no session the dashboard, screener and trends stay readable; alerts, notes and saved items prompt for sign-in.

**Acceptance:** each tab renders without console errors in guest and signed-in mode; `bun run build` passes; a screenshot of every tab is attached to the PR.

## 0.4 Provenance schema and CI validator

Add optional sourcing fields to each bond row, then make CI enforce them for new rows (existing rows are grandfathered through an allow-list so the build does not break).

Type addition (in `src/data/bondUniverse.ts`, `BondStatic`):
```ts
export interface FieldSource {
  /** Direct sec.gov/Archives link or an issuer press release. */
  url: string;
  /** Page, section, or a short verbatim quote. */
  locator: string;
  verifiedAt: string; // YYYY-MM-DD
}
// on BondStatic:
//   sources?: Partial<Record<'coupon' | 'maturityDate' | 'issueSizeM' | 'seniority' | 'nextCallDate', FieldSource>>;
```

Validator: extend `scripts/data-update/src/validate.ts` with a rule "every row not listed in `scripts/data-update/provenance-allowlist.json` must have `sources` for coupon, maturityDate and issueSizeM, and each `sources.*.url` must pass the existing EDGAR/IR URL check". Generate the allow-list once from today's `bonds.json` ids. Add tests in `validate.test.ts`.

**Acceptance:** a new row without `sources` fails `bun run test`; existing rows still pass; the allow-list only ever shrinks.

## 0.5 Plan gating

`src/core/entitlements.ts` already exists. Tasks:
- Add `src/hooks/usePlan.ts` returning `{ plan, can: (feature) => boolean }` from `useSession`.
- Add `src/components/UpgradePrompt.tsx` (title, which feature, link to pricing).
- In the Worker, every route that is paid must call `can(user.plan, feature)` and return `402 { error: "upgrade_required" }`, and every create route must call `hasRoom`. Add Worker tests for one gated route per feature.

**Acceptance:** a free user gets 402 on alert-rule creation; a pro user gets 201; limits stop the 26th rule.

## Tier 0 exit checklist

- [ ] Worker deployed, D1 migrated, `/api/me` works behind a session
- [ ] Sign-in link flow works end to end with a real mailbox
- [ ] All six tabs render in guest and signed-in mode
- [ ] Watchlist persists across two browsers
- [ ] New bond rows must carry sources (CI enforced)
- [ ] `bun run test`, `bun run lint`, `bun run build`, `bun run data:check-stale` pass
