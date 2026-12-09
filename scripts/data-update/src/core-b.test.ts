import assert from "node:assert/strict";
import test from "node:test";
import { compareCovenants } from "../../../src/core/covenantDiff.ts";
import { tenantExposure, tenantFailureImpact, tenantHhi } from "../../../src/core/exposure.ts";
import { median, percentileRank, relativeValue } from "../../../src/core/relativeValue.ts";
import { extractCoverFields } from "./extract/regex424b.ts";
import { validateExtraction } from "../../../src/core/extractionValidator.ts";

test("percentile rank and median handle empty and normal input", () => {
  assert.equal(percentileRank(5, []), null);
  assert.equal(percentileRank(5, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]), 50);
  assert.equal(percentileRank(100, [1, 2]), 100);
  assert.equal(median([3, 1, 2]), 2);
  assert.equal(median([1, 2, 3, 4]), 2.5);
  assert.equal(median([]), null);
});

test("relative value flags wide and tight bonds only when the bucket has enough peers", () => {
  const rows = relativeValue([
    { id: "a", oas: 300, bucket: "BB" },
    { id: "b", oas: 350, bucket: "BB" },
    { id: "c", oas: 450, bucket: "BB" },
    { id: "d", oas: 250, bucket: "BB" },
    { id: "solo", oas: 900, bucket: "CCC" },
  ]);
  const byId = Object.fromEntries(rows.map((r) => [r.id, r]));
  assert.equal(byId.c?.bucketMedianOas, 325);
  assert.equal(byId.c?.flag, "cheap");
  assert.equal(byId.d?.flag, "rich");
  assert.equal(byId.a?.flag, "inline");
  assert.equal(byId.solo?.flag, null);
});

test("tenant exposure sums par-weighted dependence and ranks tenants", () => {
  const bonds = [
    { id: "x", ticker: "X", parM: 1000, tenants: [{ tenant: "OpenAI", sharePct: 60 }, { tenant: "Microsoft", sharePct: 40 }] },
    { id: "y", ticker: "Y", parM: 500, tenants: [{ tenant: "OpenAI", sharePct: 100 }] },
  ];
  const exposure = tenantExposure(bonds);
  assert.equal(exposure[0]?.tenant, "OpenAI");
  assert.equal(exposure[0]?.dependentParM, 1100);
  assert.deepEqual(exposure[0]?.bondIds, ["x", "y"]);
  assert.deepEqual(tenantFailureImpact(bonds, "OpenAI"), [
    { bondId: "y", cashFlowLostPct: 100 },
    { bondId: "x", cashFlowLostPct: 60 },
  ]);
  assert.equal(tenantFailureImpact(bonds, "Nobody").length, 0);
  assert.equal(tenantHhi([{ tenant: "a", sharePct: 100 }]), 10000);
  assert.equal(tenantHhi([{ tenant: "a", sharePct: 50 }, { tenant: "b", sharePct: 50 }]), 5000);
  assert.equal(tenantHhi([]), 0);
});

test("covenant comparison marks only terms that differ", () => {
  const rows = compareCovenants([
    { id: "a", terms: { "Max leverage": "4.0x", "Call": "NC2" } },
    { id: "b", terms: { "Max leverage": "5.0x", "Call": "nc2", "Cross-default": "Yes" } },
  ]);
  const byTerm = Object.fromEntries(rows.map((r) => [r.term, r]));
  assert.equal(byTerm["Max leverage"]?.differs, true);
  assert.equal(byTerm["Call"]?.differs, false);
  assert.equal(byTerm["Cross-default"]?.differs, false);
  assert.equal(byTerm["Cross-default"]?.values.a, null);
});

const cover =
  "We are offering $1.5 billion aggregate principal amount of our 7.250% Senior Secured Notes due 2031 (the Notes). " +
  "The Notes will mature on March 1, 2031.";

test("regex cover extractor produces fields the validator verifies", () => {
  const fields = extractCoverFields(cover);
  const byName = Object.fromEntries(fields.map((f) => [f.name, f.value]));
  assert.equal(byName.coupon, 7.25);
  assert.equal(byName.maturityYear, 2031);
  assert.equal(byName.maturityDate, "March 1, 2031");
  assert.equal(byName.issueSizeM, 1500);
  assert.equal(validateExtraction(fields, cover).ok, true);
});

test("regex cover extractor returns nothing for unrelated text", () => {
  assert.deepEqual(extractCoverFields("Quarterly results were strong."), []);
});
