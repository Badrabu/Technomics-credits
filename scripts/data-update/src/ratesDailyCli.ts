import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { isProtectedBookFile } from "./paths.ts";
import { DAILY_RATE_FILES, runDailyRates } from "./ratesDaily.ts";

const root = process.cwd();
const paths = {
  macro: resolve(root, "public/data/macro_benchmarks.json"),
  status: resolve(root, "public/data/update_status.json"),
  history: resolve(root, "public/data/rates_history.json"),
  bonds: resolve(root, "public/data/bonds.json"),
  pending: resolve(root, "public/data/pending_deals.json"),
};

const bondsBefore = readFileSync(paths.bonds);
const pendingBefore = readFileSync(paths.pending);

const result = await runDailyRates({
  now: new Date(),
  macro: readJson(paths.macro),
  status: readOptionalJson(paths.status),
  history: readOptionalJson(paths.history),
  fredApiKey: process.env.FRED_API_KEY,
});

if (!bondsBefore.equals(readFileSync(paths.bonds)) || !pendingBefore.equals(readFileSync(paths.pending))) {
  console.error("bonds.json or pending_deals.json changed. The daily rates job must not do that.");
  process.exit(1);
}

if (!result.ok) {
  console.error(result.reason);
  process.exit(1);
}

if (!result.changed) {
  console.log("Rates unchanged. Nothing written.");
  process.exit(0);
}

writeJson("public/data/macro_benchmarks.json", result.macro);
writeJson("public/data/update_status.json", result.status);
writeJson("public/data/rates_history.json", result.history);

const messagePath = process.env.RATES_MESSAGE_PATH;
if (messagePath) writeFileSync(messagePath, `${result.message}\n`);
console.log(result.message);

function readJson(path: string): unknown {
  return JSON.parse(readFileSync(path, "utf8")) as unknown;
}

function readOptionalJson(path: string): unknown {
  try {
    return readJson(path);
  } catch {
    return null;
  }
}

function writeJson(relativePath: string, value: unknown): void {
  if (isProtectedBookFile(relativePath) || !(DAILY_RATE_FILES as readonly string[]).includes(relativePath)) {
    throw new Error(`Refusing to write ${relativePath}`);
  }
  writeFileSync(resolve(root, relativePath), `${JSON.stringify(value, null, 2)}\n`);
}
