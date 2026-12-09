/**
 * Relative-value helpers for Tier B4. Pure functions; they need price/spread history (Tier B1)
 * to be useful, but work on any array of numbers.
 */

/** Percent of history values at or below `value` (0 to 100). Returns null with no history. */
export function percentileRank(value: number, history: readonly number[]): number | null {
  const clean = history.filter((n) => Number.isFinite(n));
  if (clean.length === 0 || !Number.isFinite(value)) return null;
  const atOrBelow = clean.filter((n) => n <= value).length;
  return (atOrBelow / clean.length) * 100;
}

export interface RelativeValueInput {
  id: string;
  oas: number;
  /** Peer bucket key, e.g. rating bucket or structure bucket. */
  bucket: string;
}

export interface RelativeValueRow {
  id: string;
  bucket: string;
  oas: number;
  bucketMedianOas: number;
  /** oas minus the bucket median, in bps. Positive = wider (cheaper) than peers. */
  spreadVsBucket: number;
  /** Only set when the bucket has at least `minPeers` bonds. */
  flag: "cheap" | "rich" | "inline" | null;
}

export function median(values: readonly number[]): number | null {
  const sorted = values.filter((n) => Number.isFinite(n)).sort((a, b) => a - b);
  if (sorted.length === 0) return null;
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1 ? sorted[mid]! : (sorted[mid - 1]! + sorted[mid]!) / 2;
}

export function relativeValue(
  bonds: readonly RelativeValueInput[],
  options: { thresholdBps?: number; minPeers?: number } = {},
): RelativeValueRow[] {
  const thresholdBps = options.thresholdBps ?? 50;
  const minPeers = options.minPeers ?? 3;
  const buckets = new Map<string, number[]>();
  for (const bond of bonds) {
    const list = buckets.get(bond.bucket) ?? [];
    list.push(bond.oas);
    buckets.set(bond.bucket, list);
  }
  return bonds.map((bond) => {
    const peers = buckets.get(bond.bucket) ?? [];
    const bucketMedianOas = median(peers) ?? bond.oas;
    const spreadVsBucket = bond.oas - bucketMedianOas;
    let flag: RelativeValueRow["flag"] = null;
    if (peers.length >= minPeers) {
      flag = spreadVsBucket >= thresholdBps ? "cheap" : spreadVsBucket <= -thresholdBps ? "rich" : "inline";
    }
    return { id: bond.id, bucket: bond.bucket, oas: bond.oas, bucketMedianOas, spreadVsBucket, flag };
  });
}
