import { can, hasRoom, limitFor, normalizePlan } from "../../src/core/entitlements.ts";
import {
  getSessionUser,
  isAllowedOrigin,
  randomToken,
  readCookie,
  resolveCookieOptions,
  SESSION_COOKIE_NAME,
  sessionCookie,
  sha256Hex,
  toSqliteUtc,
  type SessionUser,
} from "./auth.ts";
import type { Env } from "./env.ts";
import { sendEmail, type EmailSender } from "./mail.ts";

export interface WorkerDeps {
  sendEmail?: EmailSender;
  now?: () => Date;
}

const FALLBACK_ALLOWED_ORIGIN = "https://technomics-credits.badrdeen-mail.workers.dev";
const EMAIL_RE = /^[^\s@]{1,64}@[^\s@]{1,255}\.[^\s@]{2,}$/;
const VALID_METRICS = new Set(["oas_bps", "ytw_pct", "price_pts", "spread_delta_bps"]);
const VALID_DIRECTIONS = new Set(["above", "below"]);
const VALID_SEVERITIES = new Set(["info", "warning", "critical"]);
const MUTATING_METHODS = new Set(["POST", "PUT", "DELETE", "PATCH"]);

function getAllowedOrigin(env: Env): string {
  try {
    return new URL(env.APP_URL).origin;
  } catch {
    return FALLBACK_ALLOWED_ORIGIN;
  }
}

export function corsHeaders(origin: string | null, env: Env): Record<string, string> {
  const allowedOrigin = getAllowedOrigin(env);
  return {
    "Access-Control-Allow-Origin": origin === allowedOrigin ? origin : allowedOrigin,
    "Access-Control-Allow-Credentials": "true",
    "Access-Control-Allow-Methods": "GET, POST, PUT, PATCH, DELETE, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    "Access-Control-Max-Age": "86400",
    Vary: "Origin",
  };
}

function withCors(request: Request, env: Env, response: Response): Response {
  const headers = new Headers(response.headers);
  const cors = corsHeaders(request.headers.get("Origin"), env);
  for (const [key, value] of Object.entries(cors)) {
    headers.set(key, value);
  }
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

function json(data: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
      ...headers,
    },
  });
}

function appBaseUrl(appUrl: string): string {
  return appUrl.replace(/\/+$/, "");
}

export function createWorker(deps: WorkerDeps = {}): ExportedHandler<Env> {
  const mailer: EmailSender = deps.sendEmail ?? sendEmail;
  const clock = deps.now ?? (() => new Date());

  async function handleRequest(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const path = url.pathname;
    const method = request.method.toUpperCase();

    if (MUTATING_METHODS.has(method) && !isAllowedOrigin(request, env.APP_URL)) {
      return json({ error: "forbidden_origin" }, 403);
    }

    if (path === "/api/health" && method === "GET") {
      await env.DB.prepare("SELECT 1 AS ok").first<{ ok: number }>();
      return json({ ok: true, service: "technomics-credits" });
    }

    if (path === "/api/auth/request" && method === "POST") {
      return requestLink(request, env, mailer, clock());
    }

    if (path === "/api/auth/verify" && method === "GET") {
      return verifyLink(request, url, env, clock());
    }

    if (path === "/api/auth/logout" && method === "POST") {
      return logoutSession(request, env);
    }

    if (!path.startsWith("/api/")) {
      if (env.ASSETS) {
        return env.ASSETS.fetch(request);
      }
      return json({ error: "not_found" }, 404);
    }

    const user = await getSessionUser(request, env, clock());
    if (!user) {
      return json({ error: "unauthorized" }, 401);
    }
    const plan = normalizePlan(user.plan);

    if (path === "/api/me" && method === "GET") {
      return json({ id: user.id, email: user.email, plan });
    }

    if (path === "/api/watchlist") {
      if (method === "GET") {
        return getWatchlist(env, user);
      }
      if (method === "PUT") {
        return putWatchlist(request, env, user, plan, clock());
      }
    }

    if (path === "/api/alert-rules") {
      if (!can(plan, "alerts")) {
        return json({ error: "upgrade_required", feature: "alerts" }, 402);
      }
      if (method === "GET") {
        return listAlertRules(env, user);
      }
      if (method === "POST") {
        return createAlertRule(request, env, user, plan, clock());
      }
    }

    if (path.startsWith("/api/alert-rules/") && method === "DELETE") {
      if (!can(plan, "alerts")) {
        return json({ error: "upgrade_required", feature: "alerts" }, 402);
      }
      const ruleId = decodeURIComponent(path.slice("/api/alert-rules/".length));
      if (!ruleId) return json({ error: "not_found" }, 404);
      const res = await env.DB.prepare("DELETE FROM alert_rules WHERE id = ? AND user_id = ?")
        .bind(ruleId, user.id)
        .run();
      if ((res.meta?.changes ?? 0) === 0) {
        return json({ error: "not_found" }, 404);
      }
      return json({ ok: true });
    }

    if (path === "/api/scenarios" && method === "POST") {
      if (!can(plan, "custom_scenarios")) {
        return json({ error: "upgrade_required", feature: "custom_scenarios" }, 402);
      }
      return createScenario(request, env, user, plan, clock());
    }

    if (path === "/api/keys" && method === "POST") {
      if (!can(plan, "api_access")) {
        return json({ error: "upgrade_required", feature: "api_access" }, 402);
      }
      return json({ error: "implemented_in_tier_a4" }, 501);
    }

    return json({ error: "not_found" }, 404);
  }

  return {
    async fetch(request: Request, env: Env): Promise<Response> {
      const path = new URL(request.url).pathname;
      if (!path.startsWith("/api/") && env.ASSETS) {
        return env.ASSETS.fetch(request);
      }
      if (request.method.toUpperCase() === "OPTIONS") {
        return new Response(null, {
          status: 204,
          headers: corsHeaders(request.headers.get("Origin"), env),
        });
      }
      return withCors(request, env, await handleRequest(request, env));
    },
  };
}

async function requestLink(
  request: Request,
  env: Env,
  mailer: EmailSender,
  now: Date,
): Promise<Response> {
  const body = (await request.json().catch(() => ({}))) as { email?: unknown };
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  if (!EMAIL_RE.test(email)) {
    return json({ error: "invalid_email" }, 400);
  }

  const nowUtc = toSqliteUtc(now);
  const oneHourAgoUtc = toSqliteUtc(new Date(now.getTime() - 60 * 60 * 1000));
  const recent = await env.DB.prepare(
    "SELECT COUNT(*) AS n FROM magic_links WHERE email = ? AND created_at > ?",
  )
    .bind(email, oneHourAgoUtc)
    .first<{ n: number }>();

  // Always answer identically so this endpoint never leaks account or rate-limit state.
  if ((recent?.n ?? 0) >= 5) {
    return json({ ok: true });
  }

  const token = randomToken(32);
  const expiresUtc = toSqliteUtc(new Date(now.getTime() + 15 * 60 * 1000));
  await env.DB.prepare(
    "INSERT INTO magic_links (token_hash, email, expires_at, created_at) VALUES (?, ?, ?, ?)",
  )
    .bind(await sha256Hex(token), email, expiresUtc, nowUtc)
    .run();

  const apiOrigin = new URL(request.url).origin;
  const verifyUrl = `${apiOrigin}/api/auth/verify?token=${token}`;
  await mailer(env, {
    to: email,
    subject: "Your Technomics sign-in link",
    html: `<p><a href="${verifyUrl}">Sign in to Technomics</a> (valid 15 minutes).</p>`,
    text: `Sign in to Technomics (valid 15 minutes): ${verifyUrl}`,
  });

  return json({ ok: true });
}

async function verifyLink(
  request: Request,
  url: URL,
  env: Env,
  now: Date,
): Promise<Response> {
  const token = url.searchParams.get("token")?.trim() ?? "";
  if (!token) {
    return new Response("Missing token.", { status: 400, headers: { "Cache-Control": "no-store" } });
  }

  const nowUtc = toSqliteUtc(now);
  const hash = await sha256Hex(token);
  const redeem = await env.DB.prepare(
    `UPDATE magic_links
     SET used_at = ?
     WHERE token_hash = ? AND used_at IS NULL AND expires_at > ?`,
  )
    .bind(nowUtc, hash, nowUtc)
    .run();

  if ((redeem.meta?.changes ?? 0) !== 1) {
    return new Response("Link expired or already used.", {
      status: 400,
      headers: { "Cache-Control": "no-store" },
    });
  }

  const link = await env.DB.prepare("SELECT email FROM magic_links WHERE token_hash = ?")
    .bind(hash)
    .first<{ email: string }>();
  if (!link) {
    return new Response("Account lookup failed.", {
      status: 500,
      headers: { "Cache-Control": "no-store" },
    });
  }

  await env.DB.prepare("INSERT OR IGNORE INTO users (id, email, created_at) VALUES (?, ?, ?)")
    .bind(crypto.randomUUID(), link.email, nowUtc)
    .run();
  const user = await env.DB.prepare("SELECT id FROM users WHERE email = ?")
    .bind(link.email)
    .first<{ id: string }>();
  if (!user) {
    return new Response("Account creation failed.", {
      status: 500,
      headers: { "Cache-Control": "no-store" },
    });
  }

  const sessionToken = randomToken(32);
  const sessionExpiresUtc = toSqliteUtc(new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000));
  await env.DB.prepare(
    "INSERT INTO sessions (token_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)",
  )
    .bind(await sha256Hex(sessionToken), user.id, sessionExpiresUtc, nowUtc)
    .run();

  const cookieOpts = resolveCookieOptions(request.url, env.APP_URL);
  return new Response(null, {
    status: 302,
    headers: {
      Location: `${appBaseUrl(env.APP_URL)}/`,
      "Cache-Control": "no-store",
      "Set-Cookie": sessionCookie(
        sessionToken,
        60 * 60 * 24 * 30,
        cookieOpts.secure,
        cookieOpts.sameSite,
      ),
    },
  });
}

async function logoutSession(request: Request, env: Env): Promise<Response> {
  const token = readCookie(request, SESSION_COOKIE_NAME);
  if (token) {
    await env.DB.prepare("DELETE FROM sessions WHERE token_hash = ?")
      .bind(await sha256Hex(token))
      .run();
  }
  const cookieOpts = resolveCookieOptions(request.url, env.APP_URL);
  return json({ ok: true }, 200, {
    "Set-Cookie": sessionCookie("", 0, cookieOpts.secure, cookieOpts.sameSite),
  });
}

async function getWatchlist(env: Env, user: SessionUser): Promise<Response> {
  const rows = await env.DB.prepare(
    "SELECT bond_id FROM watchlist WHERE user_id = ? ORDER BY added_at ASC, bond_id ASC",
  )
    .bind(user.id)
    .all<{ bond_id: string }>();
  return json({ bondIds: rows.results.map((r) => r.bond_id) });
}

async function putWatchlist(
  request: Request,
  env: Env,
  user: SessionUser,
  plan: ReturnType<typeof normalizePlan>,
  now: Date,
): Promise<Response> {
  const body = (await request.json().catch(() => null)) as { bondIds?: unknown } | null;
  if (!body || !Array.isArray(body.bondIds)) {
    return json({ error: "invalid_watchlist" }, 400);
  }

  const seen = new Set<string>();
  const unique: string[] = [];
  for (const item of body.bondIds) {
    if (typeof item !== "string") continue;
    const trimmed = item.trim();
    if (!trimmed || trimmed.length > 128 || seen.has(trimmed)) continue;
    seen.add(trimmed);
    unique.push(trimmed);
  }

  const limit = limitFor(plan, "watchlistItems");
  if (unique.length > limit) {
    return json({ error: "plan_limit", limit }, 402);
  }

  const nowUtc = toSqliteUtc(now);
  const statements = [
    env.DB.prepare("DELETE FROM watchlist WHERE user_id = ?").bind(user.id),
    ...unique.map((bondId) =>
      env.DB.prepare("INSERT INTO watchlist (user_id, bond_id, added_at) VALUES (?, ?, ?)").bind(
        user.id,
        bondId,
        nowUtc,
      ),
    ),
  ];
  await env.DB.batch(statements);
  return json({ ok: true, bondIds: unique });
}

async function listAlertRules(env: Env, user: SessionUser): Promise<Response> {
  const rows = await env.DB.prepare(
    `SELECT id, bond_id AS bondId, metric, direction, threshold, severity, enabled, created_at AS createdAt
     FROM alert_rules
     WHERE user_id = ?
     ORDER BY created_at DESC, id ASC`,
  )
    .bind(user.id)
    .all<{
      id: string;
      bondId: string;
      metric: string;
      direction: string;
      threshold: number;
      severity: string;
      enabled: number;
      createdAt: string;
    }>();

  return json({
    rules: rows.results.map((r) => ({ ...r, enabled: Boolean(r.enabled) })),
  });
}

async function createAlertRule(
  request: Request,
  env: Env,
  user: SessionUser,
  plan: ReturnType<typeof normalizePlan>,
  now: Date,
): Promise<Response> {
  const count = await env.DB.prepare("SELECT COUNT(*) AS n FROM alert_rules WHERE user_id = ?")
    .bind(user.id)
    .first<{ n: number }>();

  if (!hasRoom(plan, "alertRules", count?.n ?? 0)) {
    return json({ error: "plan_limit", limit: limitFor(plan, "alertRules") }, 402);
  }

  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const bondId = typeof body.bondId === "string" ? body.bondId.trim() : "";
  const metric = typeof body.metric === "string" ? body.metric : "";
  const direction = typeof body.direction === "string" ? body.direction : "";
  const severity = typeof body.severity === "string" ? body.severity : "";
  const threshold = body.threshold;

  if (
    !bondId ||
    bondId.length > 128 ||
    !VALID_METRICS.has(metric) ||
    !VALID_DIRECTIONS.has(direction) ||
    typeof threshold !== "number" ||
    !Number.isFinite(threshold) ||
    !VALID_SEVERITIES.has(severity)
  ) {
    return json({ error: "invalid_rule" }, 400);
  }

  const id = crypto.randomUUID();
  await env.DB.prepare(
    `INSERT INTO alert_rules (id, user_id, bond_id, metric, direction, threshold, severity, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
  )
    .bind(id, user.id, bondId, metric, direction, threshold, severity, toSqliteUtc(now))
    .run();

  return json({ id, bondId, metric, direction, threshold, severity, enabled: true }, 201);
}

async function createScenario(
  request: Request,
  env: Env,
  user: SessionUser,
  plan: ReturnType<typeof normalizePlan>,
  now: Date,
): Promise<Response> {
  const count = await env.DB.prepare("SELECT COUNT(*) AS n FROM scenarios WHERE user_id = ?")
    .bind(user.id)
    .first<{ n: number }>();

  if (!hasRoom(plan, "savedScenarios", count?.n ?? 0)) {
    return json({ error: "plan_limit", limit: limitFor(plan, "savedScenarios") }, 402);
  }

  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const name = typeof body.name === "string" ? body.name.trim() : "";
  if (!name || name.length > 120 || !body.spec || typeof body.spec !== "object" || Array.isArray(body.spec)) {
    return json({ error: "invalid_scenario" }, 400);
  }

  const id = crypto.randomUUID();
  await env.DB.prepare(
    "INSERT INTO scenarios (id, user_id, name, spec_json, created_at) VALUES (?, ?, ?, ?, ?)",
  )
    .bind(id, user.id, name, JSON.stringify(body.spec), toSqliteUtc(now))
    .run();

  return json({ id, name }, 201);
}

export default createWorker();
