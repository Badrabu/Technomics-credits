import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { parseExpectedTotals, validateBook } from "./validate.ts";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");

test("the current book passes the checks and reports stale rows", () => {
  const bonds = JSON.parse(readFileSync(resolve(root, "public/data/bonds.json"), "utf8")) as unknown;
  const expected = parseExpectedTotals(
    JSON.parse(readFileSync(resolve(root, "scripts/data-update/expected-totals.json"), "utf8")) as unknown,
  );
  const result = validateBook(bonds, expected, "2026-12-01");
  assert.equal(result.ok, true, result.errors.join("\n"));
  assert.equal(result.bondCount, 117);
  assert.equal(result.totalParM, 356385);
  assert.ok(result.stale.length > 0);
});
