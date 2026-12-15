import assert from "node:assert/strict";
import test from "node:test";
import { APP_TABS, parseAppViewHash, toAppViewHash } from "../../../src/core/routes.ts";
import {
  buildApiUrl,
  fetchMe,
  normalizeApiBaseUrl,
  requestSignIn,
  saveWatchlist,
  type FetchLike,
} from "../../../src/lib/api.ts";

test("parseAppViewHash and toAppViewHash handle all 6 workspace tabs cleanly", () => {
  assert.equal(APP_TABS.length, 6);
  for (const tab of APP_TABS) {
    assert.equal(parseAppViewHash(toAppViewHash(tab.id)), tab.id);
    assert.equal(parseAppViewHash(tab.hash), tab.id);
  }
  assert.equal(parseAppViewHash(""), "dashboard");
  assert.equal(parseAppViewHash("#"), "dashboard");
  assert.equal(parseAppViewHash("#/"), "dashboard");
  assert.equal(parseAppViewHash("#/dashboard"), "dashboard");
  assert.equal(parseAppViewHash("#/ALERTS/?tab=open"), "alerts");
  assert.equal(parseAppViewHash("#/unknown-tab"), "dashboard");
  assert.equal(toAppViewHash("dashboard"), "#/");
  assert.equal(toAppViewHash("screener"), "#/screener");
});

test("buildApiUrl and normalizeApiBaseUrl handle relative paths and Worker origins cleanly", () => {
  assert.equal(normalizeApiBaseUrl(" https://technomics-api.badrdeen-mail.workers.dev/ "), "https://technomics-api.badrdeen-mail.workers.dev");
  assert.equal(normalizeApiBaseUrl(undefined), "");
  assert.equal(
    buildApiUrl("/api/me", "https://technomics-api.badrdeen-mail.workers.dev/"),
    "https://technomics-api.badrdeen-mail.workers.dev/api/me",
  );
  assert.equal(buildApiUrl("/api/me", ""), "/api/me");
});

test("fetchMe rejects static HTML 200 fallbacks and sends credentials include", async () => {
  let seenInit: RequestInit | undefined;
  const htmlFallback: FetchLike = async (_url, init) => {
    seenInit = init;
    return new Response("<!doctype html><html><body>SPA</body></html>", {
      status: 200,
      headers: { "Content-Type": "text/html" },
    });
  };
  assert.equal(await fetchMe(htmlFallback), null);
  assert.equal(seenInit?.credentials, "include");

  const unauth: FetchLike = async () =>
    new Response(JSON.stringify({ error: "unauthorized" }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  assert.equal(await fetchMe(unauth), null);

  const valid: FetchLike = async () =>
    new Response(JSON.stringify({ id: "u1", email: "desk@firm.com", plan: "UNKNOWN_TIER" }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  assert.deepEqual(await fetchMe(valid), {
    id: "u1",
    email: "desk@firm.com",
    plan: "free",
  });
});

test("requestSignIn distinguishes invalid emails, unavailable API HTML fallbacks, and success with credentials include", async () => {
  const badEmail = await requestSignIn("bad", async () =>
    new Response(JSON.stringify({ error: "invalid_email" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    }),
  );
  assert.equal(badEmail.ok, false);
  if (!badEmail.ok) assert.match(badEmail.error, /valid email/i);

  const staticHost = await requestSignIn("desk@firm.com", async () =>
    new Response("<html>404</html>", {
      status: 404,
      headers: { "Content-Type": "text/html" },
    }),
  );
  assert.equal(staticHost.ok, false);
  if (!staticHost.ok) assert.match(staticHost.error, /Worker/i);

  let signInInit: RequestInit | undefined;
  const sent = await requestSignIn("desk@firm.com", async (_url, init) => {
    signInInit = init;
    return new Response(JSON.stringify({ ok: true }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  });
  assert.deepEqual(sent, { ok: true });
  assert.equal(signInInit?.credentials, "include");
});

test("saveWatchlist sends credentials include and returns 402 plan_limit error or saved bondIds", async () => {
  let saveInit: RequestInit | undefined;
  const overLimit = await saveWatchlist(["a", "b"], async (_url, init) => {
    saveInit = init;
    return new Response(JSON.stringify({ error: "plan_limit", limit: 10 }), {
      status: 402,
      headers: { "Content-Type": "application/json" },
    });
  });
  assert.deepEqual(overLimit, { ok: false, status: 402, error: "plan_limit" });
  assert.equal(saveInit?.credentials, "include");

  const ok = await saveWatchlist(["msft-1"], async () =>
    new Response(JSON.stringify({ ok: true, bondIds: ["msft-1"] }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    }),
  );
  assert.deepEqual(ok, { ok: true, bondIds: ["msft-1"] });
});
