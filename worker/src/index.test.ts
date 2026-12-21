import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { DatabaseSync, type SQLInputValue } from "node:sqlite";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { createWorker, purgeExpired } from "./index.ts";
import type { Env } from "./env.ts";
import type { EmailMessage } from "./mail.ts";

const migrationsDir = resolve(dirname(fileURLToPath(import.meta.url)), "../migrations");
const migrationSql = readdirSync(migrationsDir)
  .filter((f) => f.endsWith(".sql"))
  .sort()
  .map((f) => readFileSync(resolve(migrationsDir, f), "utf8"))
  .join("\n");

class SqliteD1Statement {
  private readonly db: DatabaseSync;
  private readonly sql: string;
  private readonly values: SQLInputValue[];

  constructor(db: DatabaseSync, sql: string, values: SQLInputValue[] = []) {
    this.db = db;
    this.sql = sql;
    this.values = values;
  }

  bind(...values: unknown[]): SqliteD1Statement {
    return new SqliteD1Statement(this.db, this.sql, values as SQLInputValue[]);
  }

  async first<T = Record<string, unknown>>(colName?: string): Promise<T | null> {
    const row = this.db.prepare(this.sql).get(...this.values) as Record<string, unknown> | undefined;
    if (!row) return null;
    const plain = { ...row };
    if (colName) return (plain[colName] as T) ?? null;
    return plain as T;
  }

  async all<T = Record<string, unknown>>(): Promise<D1Result<T>> {
    const rows = this.db.prepare(this.sql).all(...this.values) as Record<string, unknown>[];
    return {
      results: rows.map((row) => ({ ...row }) as T),
      success: true,
      meta: {} as D1Result<T>["meta"],
    };
  }

  /** Like D1 batch(): statements that return rows give results, others give meta. */
  async execForBatch<T = Record<string, unknown>>(): Promise<D1Result<T>> {
    return /^\s*select\b|\breturning\b/i.test(this.sql) ? this.all<T>() : this.run<T>();
  }

  async run<T = Record<string, unknown>>(): Promise<D1Result<T>> {
    const res = this.db.prepare(this.sql).run(...this.values);
    return {
      results: [],
      success: true,
      meta: {
        changes: Number(res.changes),
        last_row_id: Number(res.lastInsertRowid),
        duration: 0,
        size_after: 0,
        rows_read: 0,
        rows_written: Number(res.changes),
        changed_db: Number(res.changes) > 0,
      },
    };
  }
}

function createTestD1(): { db: D1Database; raw: DatabaseSync } {
  const raw = new DatabaseSync(":memory:");
  raw.exec("PRAGMA foreign_keys = ON;");
  raw.exec(migrationSql);

  const db = {
    prepare(sql: string) {
      return new SqliteD1Statement(raw, sql) as unknown as D1PreparedStatement;
    },
    async batch<T = unknown>(statements: D1PreparedStatement[]): Promise<D1Result<T>[]> {
      raw.exec("BEGIN");
      try {
        const results: D1Result<T>[] = [];
        for (const stmt of statements) {
          results.push(await (stmt as unknown as SqliteD1Statement).execForBatch<T>());
        }
        raw.exec("COMMIT");
        return results;
      } catch (err) {
        raw.exec("ROLLBACK");
        throw err;
      }
    },
    async exec(sql: string): Promise<D1ExecResult> {
      raw.exec(sql);
      return { count: 1, duration: 0 };
    },
  } as unknown as D1Database;

  return { db, raw };
}

function setupHarness(initialTime = "2026-12-09T14:00:00Z") {
  const { db, raw } = createTestD1();
  let now = new Date(initialTime);
  const emails: EmailMessage[] = [];
  const worker = createWorker({
    now: () => now,
    sendEmail: async (_env, msg) => {
      emails.push(msg);
      return true;
    },
  });
  const env: Env = {
    DB: db,
    APP_URL: "https://app.technomics.example",
    MAIL_FROM: "Technomics <alerts@technomics.example>",
    DEV_LOG_EMAIL: "0",
  };

  async function call(path: string, init?: RequestInit): Promise<Response> {
    const req = new Request(`https://app.technomics.example${path}`, init);
    return worker.fetch!(req, env, {} as ExecutionContext);
  }

  return {
    db,
    raw,
    env,
    emails,
    call,
    advanceSeconds(sec: number) {
      now = new Date(now.getTime() + sec * 1000);
    },
  };
}

function extractVerifyPath(text: string): string {
  const match = text.match(/https:\/\/app\.technomics\.example(\/api\/auth\/verify\?token=[a-f0-9]+)/);
  assert.ok(match, `Expected verify link in: ${text}`);
  return match[1];
}

function extractSessionCookie(setCookie: string | null): string {
  assert.ok(setCookie, "Expected Set-Cookie header");
  const pair = setCookie.split(";")[0];
  assert.ok(pair.startsWith("tk_session="));
  return pair;
}

test("GET /api/health checks DB and returns ok", async () => {
  const { call } = setupHarness();
  const res = await call("/api/health");
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { ok: true, service: "technomics-credits" });
  assert.equal(res.headers.get("Cache-Control"), "no-store");
});

test("magic-link request validates email, hashes tokens, and rate-limits 6th attempt silently", async () => {
  const { call, raw, emails } = setupHarness();

  const bad = await call("/api/auth/request", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: "not-an-email" }),
  });
  assert.equal(bad.status, 400);

  for (let i = 0; i < 5; i += 1) {
    const ok = await call("/api/auth/request", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "Analyst@Firm.com" }),
    });
    assert.equal(ok.status, 200);
    assert.deepEqual(await ok.json(), { ok: true });
  }
  assert.equal(emails.length, 5);

  const sixth = await call("/api/auth/request", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: "analyst@firm.com" }),
  });
  assert.equal(sixth.status, 200);
  assert.deepEqual(await sixth.json(), { ok: true });
  assert.equal(emails.length, 5);

  // Raw token never stored in DB.
  const verifyPath = extractVerifyPath(emails[0].text);
  const rawToken = verifyPath.split("token=")[1];
  const stored = raw.prepare("SELECT token_hash, email FROM magic_links").all() as {
    token_hash: string;
    email: string;
  }[];
  assert.equal(stored.length, 5);
  assert.ok(stored.every((row) => row.email === "analyst@firm.com" && row.token_hash !== rawToken));
});

test("magic-link verify works once, sets HttpOnly/Secure cookie, fails on reuse or expiry, and logout revokes session", async () => {
  const { call, emails, advanceSeconds } = setupHarness();

  await call("/api/auth/request", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: "user@desk.io" }),
  });
  const verifyPath = extractVerifyPath(emails[0].text);

  const verifyRes = await call(verifyPath);
  assert.equal(verifyRes.status, 302);
  assert.equal(verifyRes.headers.get("Location"), "https://app.technomics.example/");
  const setCookie = verifyRes.headers.get("Set-Cookie");
  assert.ok(setCookie?.includes("HttpOnly"));
  assert.ok(setCookie?.includes("Secure"));
  assert.ok(setCookie?.includes("SameSite=Lax"));
  const cookie = extractSessionCookie(setCookie);

  // Replay fails cleanly with 400.
  const replay = await call(verifyPath);
  assert.equal(replay.status, 400);

  // /api/me works with cookie and rejects unauthenticated requests.
  assert.equal((await call("/api/me")).status, 401);
  const meRes = await call("/api/me", { headers: { Cookie: cookie } });
  assert.equal(meRes.status, 200);
  const me = (await meRes.json()) as { id: string; email: string; plan: string };
  assert.equal(me.email, "user@desk.io");
  assert.equal(me.plan, "free");

  // Logout deletes session from DB so same cookie becomes invalid.
  const logoutRes = await call("/api/auth/logout", {
    method: "POST",
    headers: { Cookie: cookie, Origin: "https://app.technomics.example" },
  });
  assert.equal(logoutRes.status, 200);
  assert.ok(logoutRes.headers.get("Set-Cookie")?.includes("Max-Age=0"));
  assert.equal((await call("/api/me", { headers: { Cookie: cookie } })).status, 401);

  // Expired link fails.
  await call("/api/auth/request", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: "user@desk.io" }),
  });
  const expiringPath = extractVerifyPath(emails[1].text);
  advanceSeconds(16 * 60);
  assert.equal((await call(expiringPath)).status, 400);
});

test("watchlist persists across requests and enforces plan item limits", async () => {
  const { call, emails } = setupHarness();
  await call("/api/auth/request", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: "watch@desk.io" }),
  });
  const verifyRes = await call(extractVerifyPath(emails[0].text));
  const cookie = extractSessionCookie(verifyRes.headers.get("Set-Cookie"));

  const putOk = await call("/api/watchlist", {
    method: "PUT",
    headers: { "Content-Type": "application/json", Cookie: cookie },
    body: JSON.stringify({ bondIds: ["b-1", "b-2", "b-1"] }),
  });
  assert.equal(putOk.status, 200);
  assert.deepEqual(await putOk.json(), { ok: true, bondIds: ["b-1", "b-2"] });

  const getOk = await call("/api/watchlist", { headers: { Cookie: cookie } });
  assert.deepEqual(await getOk.json(), { bondIds: ["b-1", "b-2"] });

  const tooMany = Array.from({ length: 11 }, (_, idx) => `bond-${idx}`);
  const putLimit = await call("/api/watchlist", {
    method: "PUT",
    headers: { "Content-Type": "application/json", Cookie: cookie },
    body: JSON.stringify({ bondIds: tooMany }),
  });
  assert.equal(putLimit.status, 402);
  assert.deepEqual(await putLimit.json(), { error: "plan_limit", limit: 10 });
});

test("plan gating blocks free features with 402 and enforces pro 25-rule cap", async () => {
  const { call, raw, emails } = setupHarness();
  await call("/api/auth/request", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: "plan@desk.io" }),
  });
  const verifyRes = await call(extractVerifyPath(emails[0].text));
  const cookie = extractSessionCookie(verifyRes.headers.get("Set-Cookie"));

  // Free plan blocked across paid endpoints.
  for (const [path, body] of [
    ["/api/alert-rules", { bondId: "msft-1", metric: "oas_bps", direction: "above", threshold: 200, severity: "warning" }],
    ["/api/scenarios", { name: "Test", spec: { id: "s1" } }],
  ] as const) {
    const res = await call(path, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: cookie },
      body: JSON.stringify(body),
    });
    assert.equal(res.status, 402, `Expected 402 on ${path}`);
  }

  // Upgrade to Pro: 25 rules allowed, 26th blocked with plan_limit.
  raw.prepare("UPDATE users SET plan = 'pro' WHERE email = 'plan@desk.io'").run();
  let createdRuleId = "";
  for (let i = 0; i < 25; i += 1) {
    const res = await call("/api/alert-rules", {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: cookie },
      body: JSON.stringify({
        bondId: `bond-${i}`,
        metric: "oas_bps",
        direction: "above",
        threshold: 500 + i,
        severity: "critical",
      }),
    });
    assert.equal(res.status, 201);
    if (i === 0) createdRuleId = ((await res.json()) as { id: string }).id;
  }

  const rule26 = await call("/api/alert-rules", {
    method: "POST",
    headers: { "Content-Type": "application/json", Cookie: cookie },
    body: JSON.stringify({
      bondId: "bond-26",
      metric: "oas_bps",
      direction: "above",
      threshold: 700,
      severity: "critical",
    }),
  });
  assert.equal(rule26.status, 402);
  assert.deepEqual(await rule26.json(), { error: "plan_limit", limit: 25 });

  // Delete 1 rule and confirm rule list shrinks cleanly.
  const delRes = await call(`/api/alert-rules/${createdRuleId}`, {
    method: "DELETE",
    headers: { Cookie: cookie },
  });
  assert.equal(delRes.status, 200);
  const listRes = await call("/api/alert-rules", { headers: { Cookie: cookie } });
  const listed = (await listRes.json()) as { rules: { id: string }[] };
  assert.equal(listed.rules.length, 24);

  // POST /api/keys is not a route until Tier A4 ships, for every plan.
  assert.equal(
    (await call("/api/keys", { method: "POST", headers: { Cookie: cookie } })).status,
    404,
  );
  raw.prepare("UPDATE users SET plan = 'team' WHERE email = 'plan@desk.io'").run();
  assert.equal(
    (await call("/api/keys", { method: "POST", headers: { Cookie: cookie } })).status,
    404,
  );
});

test("CSRF origin check rejects cross-origin mutating requests", async () => {
  const { call } = setupHarness();
  const res = await call("/api/auth/request", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Origin: "https://evil.example",
    },
    body: JSON.stringify({ email: "victim@desk.io" }),
  });
  assert.equal(res.status, 403);
  assert.deepEqual(await res.json(), { error: "forbidden_origin" });
});

test("dual-worker cross-origin CORS handles OPTIONS preflight, verify URL, and SameSite=None Secure cookies", async () => {
  const { db } = createTestD1();
  const emails: EmailMessage[] = [];
  const worker = createWorker({
    now: () => new Date("2026-12-15T22:00:00Z"),
    sendEmail: async (_env, msg) => {
      emails.push(msg);
      return true;
    },
  });
  const frontendOrigin = "https://technomics-credits.badrdeen-mail.workers.dev";
  const apiOrigin = "https://technomics-api.badrdeen-mail.workers.dev";
  const env: Env = {
    DB: db,
    APP_URL: frontendOrigin,
    MAIL_FROM: "Technomics <alerts@technomics.example>",
    DEV_LOG_EMAIL: "0",
  };

  async function apiCall(path: string, init?: RequestInit): Promise<Response> {
    const req = new Request(`${apiOrigin}${path}`, init);
    return worker.fetch!(req, env, {} as ExecutionContext);
  }

  // 1. Preflight OPTIONS returns 204 + full CORS headers
  const preflight = await apiCall("/api/auth/request", {
    method: "OPTIONS",
    headers: { Origin: frontendOrigin },
  });
  assert.equal(preflight.status, 204);
  assert.equal(preflight.headers.get("Access-Control-Allow-Origin"), frontendOrigin);
  assert.equal(preflight.headers.get("Access-Control-Allow-Credentials"), "true");
  assert.equal(
    preflight.headers.get("Access-Control-Allow-Methods"),
    "GET, POST, PUT, PATCH, DELETE, OPTIONS",
  );
  assert.equal(preflight.headers.get("Access-Control-Allow-Headers"), "Content-Type, Authorization");
  assert.equal(preflight.headers.get("Access-Control-Max-Age"), "86400");
  assert.equal(preflight.headers.get("Vary"), "Origin");

  // 2. Normal 200 and 401 responses also include CORS headers
  const health = await apiCall("/api/health", { headers: { Origin: frontendOrigin } });
  assert.equal(health.status, 200);
  assert.equal(health.headers.get("Access-Control-Allow-Origin"), frontendOrigin);
  assert.equal(health.headers.get("Access-Control-Allow-Credentials"), "true");

  const unauthMe = await apiCall("/api/me", { headers: { Origin: frontendOrigin } });
  assert.equal(unauthMe.status, 401);
  assert.equal(unauthMe.headers.get("Access-Control-Allow-Origin"), frontendOrigin);
  assert.equal(unauthMe.headers.get("Access-Control-Allow-Credentials"), "true");

  // 3. Magic link points to the API Worker origin so verification hits technomics-api
  const reqRes = await apiCall("/api/auth/request", {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: frontendOrigin },
    body: JSON.stringify({ email: "analyst@desk.io" }),
  });
  assert.equal(reqRes.status, 200);
  assert.equal(reqRes.headers.get("Access-Control-Allow-Origin"), frontendOrigin);
  assert.equal(emails.length, 1);

  const linkMatch = emails[0].text.match(
    /https:\/\/technomics-api\.badrdeen-mail\.workers\.dev(\/api\/auth\/verify\?token=[a-f0-9]+)/,
  );
  assert.ok(linkMatch, `Expected verify link to target API origin, got: ${emails[0].text}`);

  // 4. Verify sets SameSite=None; Secure for cross-origin cookie and redirects to APP_URL
  const verifyRes = await apiCall(linkMatch[1]);
  assert.equal(verifyRes.status, 302);
  assert.equal(verifyRes.headers.get("Location"), `${frontendOrigin}/`);
  assert.equal(verifyRes.headers.get("Access-Control-Allow-Origin"), frontendOrigin);
  assert.equal(verifyRes.headers.get("Access-Control-Allow-Credentials"), "true");
  const setCookie = verifyRes.headers.get("Set-Cookie") ?? "";
  assert.ok(setCookie.includes("HttpOnly"));
  assert.ok(setCookie.includes("Secure"));
  assert.ok(setCookie.includes("SameSite=None"));

  // 5. Authenticated cross-origin call with cookie succeeds + returns CORS headers
  const sessionCookie = extractSessionCookie(setCookie);
  const meRes = await apiCall("/api/me", {
    headers: { Origin: frontendOrigin, Cookie: sessionCookie },
  });
  assert.equal(meRes.status, 200);
  assert.equal(meRes.headers.get("Access-Control-Allow-Origin"), frontendOrigin);
  assert.equal(meRes.headers.get("Access-Control-Allow-Credentials"), "true");
  const me = (await meRes.json()) as { email: string; plan: string };
  assert.equal(me.email, "analyst@desk.io");
  assert.equal(me.plan, "free");
});

test("single-worker same-origin serves static ASSETS outside /api/* and issues first-party SameSite=Lax cookies", async () => {
  const { db } = createTestD1();
  const emails: EmailMessage[] = [];
  let assetCalls = 0;
  const worker = createWorker({
    now: () => new Date("2026-12-17T15:00:00Z"),
    sendEmail: async (_env, msg) => {
      emails.push(msg);
      return true;
    },
  });

  const unifiedOrigin = "https://technomics-credits.badrdeen-mail.workers.dev";
  const previewOrigin = "https://preview-123.technomics-credits.badrdeen-mail.workers.dev";
  const assetsFetcher = {
    fetch: async (input: RequestInfo | URL) => {
      assetCalls += 1;
      const reqUrl = typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url;
      return new Response(`asset:${new URL(reqUrl).pathname}`, {
        status: 200,
        headers: { "Content-Type": "text/html", "Cache-Control": "public, max-age=0" },
      });
    },
  } as unknown as Fetcher;

  const env: Env = {
    DB: db,
    ASSETS: assetsFetcher,
    APP_URL: unifiedOrigin,
    MAIL_FROM: "Technomics <alerts@technomics.example>",
    DEV_LOG_EMAIL: "0",
  };

  // 1. Non-/api/* serves static assets cleanly without API CORS or Cache-Control overrides.
  const indexRes = await worker.fetch!(new Request(`${unifiedOrigin}/`), env, {} as ExecutionContext);
  assert.equal(indexRes.status, 200);
  assert.equal(await indexRes.text(), "asset:/");
  assert.equal(assetCalls, 1);
  assert.equal(indexRes.headers.get("Cache-Control"), "public, max-age=0");

  // 2. Magic-link request on the unified origin points verify URL to the same origin and issues SameSite=Lax.
  const reqRes = await worker.fetch!(
    new Request(`${unifiedOrigin}/api/auth/request`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: unifiedOrigin },
      body: JSON.stringify({ email: "unified@desk.io" }),
    }),
    env,
    {} as ExecutionContext,
  );
  assert.equal(reqRes.status, 200);
  assert.equal(emails.length, 1);

  const linkMatch = emails[0].text.match(
    /https:\/\/technomics-credits\.badrdeen-mail\.workers\.dev(\/api\/auth\/verify\?token=[a-f0-9]+)/,
  );
  assert.ok(linkMatch, `Expected verify link to target unified origin, got: ${emails[0].text}`);

  const verifyRes = await worker.fetch!(new Request(`${unifiedOrigin}${linkMatch[1]}`), env, {} as ExecutionContext);
  assert.equal(verifyRes.status, 302);
  assert.equal(verifyRes.headers.get("Location"), `${unifiedOrigin}/`);
  const setCookie = verifyRes.headers.get("Set-Cookie") ?? "";
  assert.ok(setCookie.includes("HttpOnly"));
  assert.ok(setCookie.includes("Secure"));
  assert.ok(setCookie.includes("SameSite=Lax"));
  assert.equal(setCookie.includes("SameSite=None"), false);

  // 3. Same-origin mutating requests on a Cloudflare preview URL pass CSRF check, while evil third-party origins fail.
  const previewOk = await worker.fetch!(
    new Request(`${previewOrigin}/api/auth/request`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: previewOrigin },
      body: JSON.stringify({ email: "preview@desk.io" }),
    }),
    env,
    {} as ExecutionContext,
  );
  assert.equal(previewOk.status, 200);

  const evilBlocked = await worker.fetch!(
    new Request(`${previewOrigin}/api/auth/request`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: "https://evil.example" },
      body: JSON.stringify({ email: "evil@desk.io" }),
    }),
    env,
    {} as ExecutionContext,
  );
  assert.equal(evilBlocked.status, 403);
  assert.deepEqual(await evilBlocked.json(), { error: "forbidden_origin" });
});


async function signIn(h: ReturnType<typeof setupHarness>, email: string): Promise<string> {
  await h.call("/api/auth/request", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email }),
  });
  const verifyRes = await h.call(extractVerifyPath(h.emails[h.emails.length - 1].text));
  return extractSessionCookie(verifyRes.headers.get("Set-Cookie"));
}

function authRequest(email: string, ip?: string): RequestInit {
  return {
    method: "POST",
    headers: { "Content-Type": "application/json", ...(ip ? { "CF-Connecting-IP": ip } : {}) },
    body: JSON.stringify({ email }),
  };
}

test("auth request caps 10 links per IP per hour without revealing it, and stores only a hashed IP", async () => {
  const { call, emails, raw } = setupHarness();
  for (let i = 0; i < 10; i += 1) {
    const res = await call("/api/auth/request", authRequest(`spray${i}@desk.io`, "203.0.113.7"));
    assert.equal(res.status, 200);
  }
  assert.equal(emails.length, 10);

  const blocked = await call("/api/auth/request", authRequest("spray10@desk.io", "203.0.113.7"));
  assert.equal(blocked.status, 200);
  assert.deepEqual(await blocked.json(), { ok: true });
  assert.equal(emails.length, 10);

  // A different IP is still served.
  await call("/api/auth/request", authRequest("other@desk.io", "198.51.100.2"));
  assert.equal(emails.length, 11);

  const rows = raw.prepare("SELECT DISTINCT ip_hash FROM magic_links").all() as { ip_hash: string }[];
  assert.ok(rows.every((r) => /^[a-f0-9]{64}$/.test(r.ip_hash) && !r.ip_hash.includes("203.0.113.7")));
});

test("auth request global cap stops sending after 60 links in an hour, then recovers", async () => {
  const { call, emails, advanceSeconds } = setupHarness();
  for (let i = 0; i < 60; i += 1) {
    await call("/api/auth/request", authRequest(`user${i}@desk.io`, `192.0.2.${i}`));
  }
  assert.equal(emails.length, 60);
  const blocked = await call("/api/auth/request", authRequest("late@desk.io", "192.0.2.200"));
  assert.equal(blocked.status, 200);
  assert.equal(emails.length, 60);

  advanceSeconds(61 * 60);
  await call("/api/auth/request", authRequest("late@desk.io", "192.0.2.200"));
  assert.equal(emails.length, 61);
});

test("auth request returns 503 email_unavailable when the email cannot be sent", async () => {
  const { db } = createTestD1();
  const worker = createWorker({ sendEmail: async () => false });
  const env: Env = { DB: db, APP_URL: "https://app.technomics.example", MAIL_FROM: "x <x@y.z>", DEV_LOG_EMAIL: "0" };
  const res = await worker.fetch!(
    new Request("https://app.technomics.example/api/auth/request", authRequest("a@desk.io")),
    env,
    {} as ExecutionContext,
  );
  assert.equal(res.status, 503);
  assert.deepEqual(await res.json(), { error: "email_unavailable" });
});

test("verify signs in an existing user again with the same account", async () => {
  const h = setupHarness();
  const first = await signIn(h, "repeat@desk.io");
  const second = await signIn(h, "repeat@desk.io");
  const me1 = (await (await h.call("/api/me", { headers: { Cookie: first } })).json()) as { id: string };
  const me2 = (await (await h.call("/api/me", { headers: { Cookie: second } })).json()) as { id: string };
  assert.equal(me1.id, me2.id);
  assert.equal((h.raw.prepare("SELECT COUNT(*) AS n FROM users").get() as { n: number }).n, 1);
});

test("watchlist save only writes changes and keeps added_at for untouched items", async () => {
  const h = setupHarness();
  const cookie = await signIn(h, "diff@desk.io");
  const put = (bondIds: string[]) =>
    h.call("/api/watchlist", {
      method: "PUT",
      headers: { "Content-Type": "application/json", Cookie: cookie },
      body: JSON.stringify({ bondIds }),
    });

  await put(["b-2", "b-1"]);
  h.advanceSeconds(60);
  await put(["b-2", "b-1", "b-3"]);
  h.advanceSeconds(60);
  await put(["b-1", "b-3"]);

  const rows = h.raw
    .prepare("SELECT bond_id, added_at FROM watchlist ORDER BY added_at, bond_id")
    .all() as { bond_id: string; added_at: string }[];
  assert.deepEqual(
    rows.map((r) => [r.bond_id, r.added_at]),
    [
      ["b-1", "2026-12-09 14:00:00"],
      ["b-3", "2026-12-09 14:01:00"],
    ],
  );
  const got = (await (await h.call("/api/watchlist", { headers: { Cookie: cookie } })).json()) as { bondIds: string[] };
  assert.deepEqual(got.bondIds, ["b-1", "b-3"]);
});

test("watchlist removal of more than 99 items is chunked under the D1 parameter limit", async () => {
  const h = setupHarness();
  const cookie = await signIn(h, "big@desk.io");
  h.raw.prepare("UPDATE users SET plan = 'team' WHERE email = 'big@desk.io'").run();
  const many = Array.from({ length: 250 }, (_, i) => `bond-${i}`);
  const put = (bondIds: string[]) =>
    h.call("/api/watchlist", {
      method: "PUT",
      headers: { "Content-Type": "application/json", Cookie: cookie },
      body: JSON.stringify({ bondIds }),
    });
  assert.equal((await put(many)).status, 200);
  assert.equal((await put(["bond-0"])).status, 200);
  assert.equal((h.raw.prepare("SELECT COUNT(*) AS n FROM watchlist").get() as { n: number }).n, 1);
});

test("unhandled errors return CORS-wrapped JSON 500 instead of crashing the Worker", async () => {
  const worker = createWorker();
  const brokenDb = {
    prepare() {
      throw new Error("D1 down");
    },
  } as unknown as D1Database;
  const env: Env = { DB: brokenDb, APP_URL: "https://app.technomics.example", MAIL_FROM: "x <x@y.z>" };
  const origErr = console.error;
  const logged: string[] = [];
  console.error = (msg: string) => logged.push(msg);
  try {
    const res = await worker.fetch!(
      new Request("https://app.technomics.example/api/auth/verify?token=secret123"),
      env,
      {} as ExecutionContext,
    );
    assert.equal(res.status, 500);
    assert.deepEqual(await res.json(), { error: "internal_error" });
    assert.equal(res.headers.get("Access-Control-Allow-Origin"), "https://app.technomics.example");
  } finally {
    console.error = origErr;
  }
  assert.equal(logged.length, 1);
  assert.ok(logged[0].includes("unhandled_error") && logged[0].includes("/api/auth/verify"));
  assert.equal(logged[0].includes("secret123"), false);
});

test("purgeExpired removes expired sessions and day-old magic links only", async () => {
  const h = setupHarness();
  const cookie = await signIn(h, "purge@desk.io");
  // Move 31 days on: the session (30 days) and the link are both stale.
  h.advanceSeconds(31 * 24 * 60 * 60);
  await h.call("/api/auth/request", authRequest("fresh@desk.io"));

  const result = await purgeExpired(h.env, new Date("2027-01-09T14:00:01Z"));
  assert.deepEqual(result, { sessions: 1, magicLinks: 1 });
  const left = h.raw.prepare("SELECT email FROM magic_links").all() as { email: string }[];
  assert.deepEqual(left.map((r) => r.email), ["fresh@desk.io"]);
  assert.equal((await h.call("/api/me", { headers: { Cookie: cookie } })).status, 401);
});
