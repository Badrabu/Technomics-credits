import assert from "node:assert/strict";
import test from "node:test";
import { APP_TABS, parseAppViewHash, toAppViewHash } from "../../../src/core/routes.ts";
import { fetchMe, requestSignIn, saveWatchlist, type FetchLike } from "../../../src/lib/api.ts";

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

test("fetchMe rejects static HTML 200 fallbacks and normalizes valid JSON user responses", async () => {
  const htmlFallback: FetchLike = async () =>
    new Response("<!doctype html><html><body>SPA</body></html>", {
      status: 200,
      headers: { "Content-Type": "text/html" },
    });
  assert.equal(await fetchMe(htmlFallback), null);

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

test("requestSignIn distinguishes invalid emails, unavailable API HTML fallbacks, and success", async () => {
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

  const sent = await requestSignIn("desk@firm.com", async () =>
    new Response(JSON.stringify({ ok: true }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    }),
  );
  assert.deepEqual(sent, { ok: true });
});

test("saveWatchlist returns structured 402 plan_limit error and saved bondIds on success", async () => {
  const overLimit = await saveWatchlist(["a", "b"], async () =>
    new Response(JSON.stringify({ error: "plan_limit", limit: 10 }), {
      status: 402,
      headers: { "Content-Type": "application/json" },
    }),
  );
  assert.deepEqual(overLimit, { ok: false, status: 402, error: "plan_limit" });

  const ok = await saveWatchlist(["msft-1"], async () =>
    new Response(JSON.stringify({ ok: true, bondIds: ["msft-1"] }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    }),
  );
  assert.deepEqual(ok, { ok: true, bondIds: ["msft-1"] });
});
