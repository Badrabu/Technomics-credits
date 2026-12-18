export const IN_PLACE_FILES = [
  "public/data/macro_benchmarks.json",
  "public/data/rates_history.json",
  "public/data/update_status.json",
  "data-review/queue.json",
  "data-review/REPORT.md",
  "data-review/run-meta.json",
] as const;

export function normalizeRelative(path: string): string {
  return path.replace(/\\/g, "/").replace(/^\.\//, "");
}

export function isInPlaceWrite(path: string): boolean {
  return (IN_PLACE_FILES as readonly string[]).includes(normalizeRelative(path));
}

export function isProtectedBookFile(path: string): boolean {
  const relative = normalizeRelative(path);
  return relative === "public/data/bonds.json" || relative === "public/data/pending_deals.json";
}
