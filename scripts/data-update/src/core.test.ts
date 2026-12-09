import assert from "node:assert/strict";
import test from "node:test";
import { evaluateAlertRules, type AlertRule, type BondSnapshot } from "../../../src/core/alertEngine.ts";
import { csvCell, parsePortfolioCsv, toCsv } from "../../../src/core/csv.ts";
import { can, hasRoom, limitFor, normalizePlan } from "../../../src/core/entitlements.ts";
import { checkField, validateExtraction } from "../../../src/core/extractionValidator.ts";
import { BASE_SCENARIO, runPortfolio, shockBond, type ScenarioBond, type ScenarioSpec } from "../../../src/core/scenario.ts";

const bond: ScenarioBond = {
  id: "b1",
  ticker: "CRWV",
  layer: 4,
  structureBucket: "GPU-Collateralized",
  price: 100,
  ytw: 8,
  oas: 400,
  duration: 3,
  recoveryStressPct: 60,
};

test("entitlements: free has no alerts, pro does, unknown plans fall back to free", () => {
  assert.equal(can("free", "alerts"), false);
  assert.equal(can("pro", "alerts"), true);
  assert.equal(can("pro", "api_access"), false);
  assert.equal(can("team", "api_access"), true);
  assert.equal(normalizePlan("enterprise"), "free");
  assert.equal(can(undefined, "weekly_digest"), true);
  assert.equal(limitFor("pro", "alertRules"), 25);
  assert.equal(hasRoom("pro", "alertRules", 24), true);
  assert.equal(hasRoom("pro", "alertRules", 25), false);
});

test("alerts: triggers on threshold, skips disabled rules, and dedupes per day", () => {
  const rules: AlertRule[] = [
    { id: "r1", ownerId: "u1", bondId: "b1", metric: "oas_bps", direction: "above", threshold: 450, severity: "warning", enabled: true },
    { id: "r2", ownerId: "u1", bondId: "b1", metric: "oas_bps", direction: "above", threshold: 450, severity: "warning", enabled: false },
    { id: "r3", ownerId: "u1", bondId: "b1", metric: "price_pts", direction: "below", threshold: 90, severity: "info", enabled: true },
    { id: "r4", ownerId: "u1", bondId: "missing", metric: "ytw_pct", direction: "above", threshold: 1, severity: "info", enabled: true },
  ];
  const snapshots: BondSnapshot[] = [{ bondId: "b1", issuer: "CoreWeave", oas: 470, ytw: 9, price: 95, oasChange1D: 5 }];
  const first = evaluateAlertRules({ rules, snapshots, today: "2026-12-09", existingKeys: new Set() });
  assert.deepEqual(first.map((event) => event.ruleId), ["r1"]);
  assert.equal(first[0]?.dedupeKey, "r1:2026-12-09");
  const rerun = evaluateAlertRules({ rules, snapshots, today: "2026-12-09", existingKeys: new Set(["r1:2026-12-09"]) });
  assert.equal(rerun.length, 0);
  const nextDay = evaluateAlertRules({ rules, snapshots, today: "2026-12-10", existingKeys: new Set(["r1:2026-12-09"]) });
  assert.equal(nextDay.length, 1);
});

test("scenario: the base scenario returns the input price exactly", () => {
  const shocked = shockBond(bond, BASE_SCENARIO);
  assert.equal(shocked.shockedPrice, bond.price);
  assert.equal(shocked.priceDeltaPts, 0);
  assert.equal(shocked.expectedLossPts, 0);
  assert.equal(shocked.shockedOas, bond.oas);
});

test("scenario: +100bp rates on a 3-duration bond falls about 3 points", () => {
  const rates: ScenarioSpec = { id: "r", label: "r", rateShockBps: 100, spreadShockBpsByLayer: {} };
  const shocked = shockBond(bond, rates);
  assert.ok(shocked.priceDeltaPts < -2.5 && shocked.priceDeltaPts > -3.2, String(shocked.priceDeltaPts));
  assert.equal(shocked.shockedOas, bond.oas);
});

test("scenario: spread widening and default probability both reduce stressed value", () => {
  const spec: ScenarioSpec = {
    id: "s",
    label: "s",
    rateShockBps: 0,
    spreadShockBpsByLayer: { 4: 200 },
    spreadShockBpsByStructure: { "GPU-Collateralized": 100 },
    defaultProbPctByLayer: { 4: 10 },
  };
  const shocked = shockBond(bond, spec);
  assert.equal(shocked.shockedOas, 700);
  assert.ok(shocked.shockedPrice < 100);
  assert.ok(shocked.expectedLossPts > 0);
  assert.ok(shocked.stressedValue < shocked.shockedPrice);
});

test("portfolio: base scenario has zero P&L, DV01 is positive, missing bonds are reported", () => {
  const result = runPortfolio(
    [
      { bondId: "b1", parM: 10 },
      { bondId: "nope", parM: 5 },
    ],
    [bond],
    BASE_SCENARIO,
  );
  assert.equal(result.scenarioPnlM, 0);
  assert.equal(result.marketValueM, 10);
  assert.ok(Math.abs(result.dv01 - 10 * 1_000_000 * 3 * 0.0001) < 1e-6);
  assert.deepEqual(result.missingBondIds, ["nope"]);
  assert.equal(result.byLayer.L4, 10);
  assert.equal(result.byTicker.CRWV, 10);
});

test("csv: parses a portfolio, reports bad lines, and rejects a bad header", () => {
  const ok = parsePortfolioCsv('cusip,par_m\n80414SAA2,"1,250"\n,5\nX123,-1\nY456,2.5\n');
  assert.deepEqual(ok.rows, [
    { key: "80414SAA2", parM: 1250 },
    { key: "Y456", parM: 2.5 },
  ]);
  assert.equal(ok.errors.length, 2);
  assert.match(parsePortfolioCsv("name,amount\na,1").errors[0] ?? "", /Header/);
  assert.match(parsePortfolioCsv("").errors[0] ?? "", /empty/);
});

test("csv: writer blocks formula injection and quotes special cells", () => {
  assert.equal(csvCell("=SUM(A1)"), "'=SUM(A1)");
  assert.equal(csvCell("-5"), "-5");
  assert.equal(csvCell('a,"b"'), '"a,""b"""');
  assert.equal(toCsv(["a", "b"], [[1, "=x"]]), "a,b\n1,'=x\n");
});

const filing =
  "The Notes will bear interest at a rate of 8.375% per year and will mature on June 15, 2030. " +
  "We are offering $4.5 billion aggregate principal amount of Senior Secured Notes.";

test("extraction: verified when the quote is verbatim and the value is in the quote", () => {
  const check = validateExtraction(
    [
      { name: "coupon", value: 8.375, quote: "interest at a rate of 8.375% per year" },
      { name: "issueSizeM", value: 4500, quote: "$4.5 billion aggregate principal amount" },
      { name: "maturityDate", value: "June 15, 2030", quote: "will mature on June 15, 2030" },
    ],
    filing,
  );
  assert.equal(check.ok, true);
});

test("extraction: invented quotes and wrong values are flagged for review", () => {
  assert.equal(checkField({ name: "coupon", value: 9, quote: "interest at a rate of 8.375% per year" }, filing).status, "needs_review");
  assert.match(
    checkField({ name: "coupon", value: 9, quote: "interest at a rate of 9% per year" }, filing).reason ?? "",
    /verbatim/,
  );
  assert.equal(checkField({ name: "x", value: 1, quote: "" }, filing).status, "needs_review");
  assert.equal(
    checkField({ name: "issueSizeM", value: 450, quote: "$4.5 billion aggregate principal amount" }, filing, "millions").status,
    "needs_review",
  );
});
