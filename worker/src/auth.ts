import type { Env } from "./env.ts";

export const SESSION_COOKIE_NAME = "tk_session";

const encoder = new TextEncoder();

export interface SessionUser {
  id: string;
  email: string;
  plan: string;
}

export function toSqliteUtc(date: Date): string {
  return date.toISOString().slice(0, 19).replace("T", " ");
}

export async function sha256Hex(input: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", encoder.encode(input));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export function randomToken(bytes = 32): string {
  const buf = new Uint8Array(bytes);
  crypto.getRandomValues(buf);
  return [...buf].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export function readCookie(request: Request, name: string): string | null {
  const header = request.headers.get("Cookie") ?? "";
  for (const part of header.split(";")) {
    const trimmed = part.trim();
    if (!trimmed) continue;
    const eqIdx = trimmed.indexOf("=");
    if (eqIdx === -1) continue;
    if (trimmed.slice(0, eqIdx) === name) {
      return trimmed.slice(eqIdx + 1);
    }
  }
  return null;
}

export async function getSessionUser(
  request: Request,
  env: Env,
  now: Date = new Date(),
): Promise<SessionUser | null> {
  const token = readCookie(request, SESSION_COOKIE_NAME);
  if (!token) return null;
  const row = await env.DB.prepare(
    `SELECT u.id, u.email, u.plan
     FROM sessions s
     JOIN users u ON u.id = s.user_id
     WHERE s.token_hash = ? AND s.expires_at > ?`,
  )
    .bind(await sha256Hex(token), toSqliteUtc(now))
    .first<SessionUser>();
  return row ?? null;
}

export function isHttpsUrl(urlValue: string): boolean {
  try {
    return new URL(urlValue).protocol === "https:";
  } catch {
    return false;
  }
}

export type SameSitePolicy = "Lax" | "None";

export function resolveCookieOptions(
  requestUrl: string,
  appUrl: string,
): { secure: boolean; sameSite: SameSitePolicy } {
  const secure = isHttpsUrl(appUrl) || isHttpsUrl(requestUrl);
  try {
    const reqOrigin = new URL(requestUrl).origin;
    const appOrigin = new URL(appUrl).origin;
    if (secure && reqOrigin !== appOrigin) {
      return { secure: true, sameSite: "None" };
    }
  } catch {
    // Fall back to Lax when either URL is not parseable.
  }
  return { secure, sameSite: "Lax" };
}

export function sessionCookie(
  token: string,
  maxAgeSeconds: number,
  secure: boolean,
  sameSite: SameSitePolicy = "Lax",
): string {
  const effectiveSameSite: SameSitePolicy = sameSite === "None" && !secure ? "Lax" : sameSite;
  const parts = [
    `${SESSION_COOKIE_NAME}=${token}`,
    "HttpOnly",
    ...(secure ? ["Secure"] : []),
    `SameSite=${effectiveSameSite}`,
    "Path=/",
    `Max-Age=${maxAgeSeconds}`,
  ];
  return parts.join("; ");
}

export function isAllowedOrigin(request: Request, appUrl: string): boolean {
  const originHeader = request.headers.get("Origin");
  if (!originHeader) return true;
  try {
    const originUrl = new URL(originHeader).origin;
    const requestOrigin = new URL(request.url).origin;
    if (originUrl === requestOrigin) return true;
    const expectedOrigin = new URL(appUrl).origin;
    return originUrl === expectedOrigin;
  } catch {
    return false;
  }
}
