import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { businessDaysBetween } from "./dates.ts";
import { evaluateStaleness } from "./staleness.ts";

test("businessDaysBetween counts Monday-Friday days strictly after start up to end", () => {
  // Friday 2026-12-04 to Monday 2026-12-07 = 1 business day (Mon)
  assert.equal(businessDaysBetween("2026-12-04", "2026-12-07"), 1);
  // Friday 2026-12-04 to Tuesday 2026-12-08 = 2 business days (Mon, Tue)
  assert.equal(businessDaysBetween("2026-12-04", "2026-12-08"), 2);
  // Friday 2026-12-04 to Wednesday 2026-12-09 = 3 business days (Mon, Tue, Wed)
  assert.equal(businessDaysBetween("2026-12-04", "2026-12-09"), 3);
  // Same day and reverse dates = 0
  assert.equal(businessDaysBetween("2026-12-08", "2026-12-08"), 0);
  assert.equal(businessDaysBetween("2026-12-08", "2026-12-04"), 0);
});

test("evaluateStaleness passes when rates are 1 or 2 business days old and runs are healthy", () => {
  const oneDayOld = evaluateStaleness(
    {
      schemaVersion: 1,
      ratesAsOf: "2026-12-07",
      consecutiveFailedRuns: 0,
      validationOk: true,
      lastRunOutcome: "success",
    },
    "2026-12-08",
  );
  assert.equal(oneDayOld.ok, true);
  assert.equal(oneDayOld.ratesBusinessDaysElapsed, 1);
  assert.deepEqual(oneDayOld.reasons, []);

  const twoDaysOld = evaluateStaleness(
    {
      schemaVersion: 1,
      ratesAsOf: "2026-12-04",
      consecutiveFailedRuns: 0,
      validationOk: true,
      lastRunOutcome: "success",
    },
    "2026-12-08",
  );
  assert.equal(twoDaysOld.ok, true);
  assert.equal(twoDaysOld.ratesBusinessDaysElapsed, 2);
  assert.deepEqual(twoDaysOld.reasons, []);
});

test("evaluateStaleness fails when ratesAsOf is 3 business days old", () => {
  const stale = evaluateStaleness(
    {
      schemaVersion: 1,
      ratesAsOf: "2026-12-04",
      consecutiveFailedRuns: 0,
      validationOk: true,
      lastRunOutcome: "success",
    },
    "2026-12-09",
  );
  assert.equal(stale.ok, false);
  assert.equal(stale.ratesBusinessDaysElapsed, 3);
  assert.match(stale.reasons[0] ?? "", /3 business days/);
  assert.match(stale.markdown, /ALERT/);
});

test("evaluateStaleness fails when consecutiveFailedRuns > 0 or validationOk is false", () => {
  const failedRuns = evaluateStaleness(
    {
      schemaVersion: 1,
      ratesAsOf: "2026-12-08",
      consecutiveFailedRuns: 1,
      validationOk: true,
      lastRunOutcome: "failed",
    },
    "2026-12-08",
  );
  assert.equal(failedRuns.ok, false);
  assert.match(failedRuns.reasons[0] ?? "", /consecutiveFailedRuns is 1/);

  const invalid = evaluateStaleness(
    {
      schemaVersion: 1,
      ratesAsOf: "2026-12-08",
      consecutiveFailedRuns: 0,
      validationOk: false,
      lastRunOutcome: "validation_failed",
    },
    "2026-12-08",
  );
  assert.equal(invalid.ok, false);
  assert.match(invalid.reasons[0] ?? "", /validationOk is false/);
});

test("evaluateStaleness passes on the repository public/data/update_status.json at its published ratesAsOf date", () => {
  const root = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
  const rawStatus = JSON.parse(
    readFileSync(resolve(root, "public/data/update_status.json"), "utf8"),
  ) as { ratesAsOf?: string };
  assert.match(rawStatus.ratesAsOf ?? "", /^\d{4}-\d{2}-\d{2}$/);
  const report = evaluateStaleness(rawStatus, rawStatus.ratesAsOf!);
  assert.equal(report.ok, true);
  assert.equal(report.ratesAsOf, rawStatus.ratesAsOf);
  assert.equal(report.ratesBusinessDaysElapsed, 0);
  assert.equal(report.consecutiveFailedRuns, 0);
});
