import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { laDateString } from "./dates.ts";
import { evaluateStaleness } from "./staleness.ts";

const root = process.cwd();
const statusPath = resolve(root, "public/data/update_status.json");

let rawStatus: unknown = null;
try {
  rawStatus = JSON.parse(readFileSync(statusPath, "utf8")) as unknown;
} catch (error) {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`Failed to read public/data/update_status.json: ${message}`);
  process.exit(1);
}

const today = laDateString(new Date());
const report = evaluateStaleness(rawStatus, today);

const reportPath = process.env.STALENESS_REPORT_PATH;
if (reportPath) {
  writeFileSync(reportPath, report.markdown);
}

if (!report.ok) {
  console.error(report.reasons.join("\n"));
  process.exit(1);
}

console.log(
  `Data status OK as of ${report.today} (ratesAsOf: ${report.ratesAsOf}, elapsed: ${report.ratesBusinessDaysElapsed} business day(s), consecutiveFailedRuns: ${report.consecutiveFailedRuns}).`,
);
