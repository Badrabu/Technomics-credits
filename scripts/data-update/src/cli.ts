import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, relative, resolve } from "node:path";
import { laDateString } from "./dates.ts";
import { isInPlaceWrite, isProtectedBookFile, normalizeRelative } from "./paths.ts";
import { overlayReviewedQueueItems } from "./queue.ts";
import { appendRatesHistory } from "./ratesDaily.ts";
import { runUpdate } from "./run.ts";

const root = process.cwd();
const outDir = readOutDir(process.argv.slice(2));
if (outDir && normalizeRelative(outDir).startsWith("public/data")) {
  console.error("--out cannot write into public/data. That tree is the dashboard.");
  process.exit(1);
}

const bondsPath = resolve(root, "public/data/bonds.json");
const pendingPath = resolve(root, "public/data/pending_deals.json");
const macroPath = resolve(root, "public/data/macro_benchmarks.json");
const historyPath = resolve(root, "public/data/rates_history.json");
const queuePath = resolve(root, "data-review/queue.json");
const statusPath = resolve(root, "public/data/update_status.json");
const expectedPath = resolve(root, "scripts/data-update/expected-totals.json");
const allowlistPath = resolve(root, "scripts/data-update/provenance-allowlist.json");

const bondsBefore = readFileSync(bondsPath);
const pendingBefore = readFileSync(pendingPath);

const lookbackRaw = process.env.LOOKBACK_DAYS;
const lookbackDays = lookbackRaw ? Number(lookbackRaw) : undefined;
const baseQueue = readOptionalJson(queuePath);
const priorPrQueuePath = process.env.PRIOR_PR_QUEUE_PATH?.trim();
const queueInput =
  priorPrQueuePath
    ? overlayReviewedQueueItems(baseQueue, readOptionalJson(resolve(root, priorPrQueuePath)))
    : baseQueue;
const now = new Date();

const result = await runUpdate({
  now,
  bonds: JSON.parse(bondsBefore.toString("utf8")) as unknown,
  macro: JSON.parse(readFileSync(macroPath, "utf8")) as unknown,
  queue: queueInput,
  status: readOptionalJson(statusPath),
  expectedTotals: JSON.parse(readFileSync(expectedPath, "utf8")) as unknown,
  provenanceAllowlist: readOptionalJson(allowlistPath) ?? undefined,
  env: {
    fredApiKey: process.env.FRED_API_KEY,
    secUserAgent: process.env.SEC_USER_AGENT,
    ...(lookbackDays !== undefined ? { lookbackDays } : {}),
  },
});

const bondsAfter = readFileSync(bondsPath);
const pendingAfter = readFileSync(pendingPath);
if (!bondsBefore.equals(bondsAfter) || !pendingBefore.equals(pendingAfter)) {
  console.error("bonds.json or pending_deals.json changed during the run. The script must not do that.");
  process.exit(1);
}

const report = outDir
  ? `> Local dry run written under \`${outDir}\`. The public dashboard files were not changed.\n\n${result.report}`
  : result.report;

writeText(outDir, "data-review/REPORT.md", report);
writeJson(outDir, "data-review/queue.json", result.queue);
writeJson(outDir, "public/data/update_status.json", result.status);
writeJson(outDir, "data-review/run-meta.json", {
  title: result.title,
  exitCode: result.exitCode,
  itemsFound: result.status.itemsFound,
  validationOk: result.status.validationOk,
  filingsLastChecked: result.status.filingsLastChecked,
});
if (result.macro && result.macroChanged) {
  writeJson(outDir, "public/data/macro_benchmarks.json", result.macro);
  const macroNext = result.macro;
  if (
    typeof macroNext.sofr === "number" &&
    Number.isFinite(macroNext.sofr) &&
    typeof macroNext.ust10y === "number" &&
    Number.isFinite(macroNext.ust10y) &&
    typeof macroNext.sofr_as_of === "string" &&
    typeof macroNext.ust10y_as_of === "string"
  ) {
    const updatedHistory = appendRatesHistory(readOptionalJson(historyPath), {
      date: laDateString(now),
      sofr: macroNext.sofr,
      ust10y: macroNext.ust10y,
      sofrAsOf: macroNext.sofr_as_of,
      ust10yAsOf: macroNext.ust10y_as_of,
      ...(typeof macroNext.ust2y === "number" &&
      Number.isFinite(macroNext.ust2y) &&
      typeof macroNext.ust2y_as_of === "string"
        ? { ust2y: macroNext.ust2y, ust2yAsOf: macroNext.ust2y_as_of }
        : {}),
      ...(typeof macroNext.ust5y === "number" &&
      Number.isFinite(macroNext.ust5y) &&
      typeof macroNext.ust5y_as_of === "string"
        ? { ust5y: macroNext.ust5y, ust5yAsOf: macroNext.ust5y_as_of }
        : {}),
      ...(typeof macroNext.ust30y === "number" &&
      Number.isFinite(macroNext.ust30y) &&
      typeof macroNext.ust30y_as_of === "string"
        ? { ust30y: macroNext.ust30y, ust30yAsOf: macroNext.ust30y_as_of }
        : {}),
    });
    writeJson(outDir, "public/data/rates_history.json", updatedHistory);
  }
}

console.log(result.title);
console.log(result.status.note);
for (const warning of result.warnings) console.log(`warning: ${warning}`);
process.exit(result.exitCode);

function readOutDir(args: string[]): string | null {
  const index = args.indexOf("--out");
  if (index === -1) return null;
  const value = args[index + 1];
  if (!value || value.startsWith("--")) {
    console.error("--out needs a directory.");
    process.exit(1);
  }
  return value;
}

function readOptionalJson(path: string): unknown {
  try {
    return JSON.parse(readFileSync(path, "utf8")) as unknown;
  } catch {
    return null;
  }
}

function writeJson(out: string | null, relativePath: string, value: unknown): void {
  writeText(out, relativePath, `${JSON.stringify(value, null, 2)}\n`);
}

function writeText(out: string | null, relativePath: string, contents: string): void {
  if (isProtectedBookFile(relativePath)) {
    throw new Error(`Refusing to write ${relativePath}`);
  }
  if (!out && !isInPlaceWrite(relativePath)) {
    throw new Error(`Refusing to write ${relativePath}`);
  }
  const target = out ? resolve(root, out, relativePath) : resolve(root, relativePath);
  if (out) {
    const escaped = normalizeRelative(relative(resolve(root, out), target));
    if (escaped.startsWith("..")) throw new Error(`Refusing to write outside ${out}`);
  }
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, contents);
}