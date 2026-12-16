import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, relative, resolve } from "node:path";
import { isInPlaceWrite, isProtectedBookFile, normalizeRelative } from "./paths.ts";
import { overlayReviewedQueueItems } from "./queue.ts";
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

const result = await runUpdate({
  now: new Date(),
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