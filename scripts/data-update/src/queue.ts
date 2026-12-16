import type { QueueFile, QueueItem } from "./types.ts";

export function emptyQueue(): QueueFile {
  return { schemaVersion: 1, updatedAt: null, items: [] };
}

export function parseQueue(raw: unknown): QueueFile {
  if (!raw || typeof raw !== "object") return emptyQueue();
  const itemsRaw = (raw as { items?: unknown }).items;
  if (!Array.isArray(itemsRaw)) return emptyQueue();
  const items: QueueItem[] = [];
  for (const row of itemsRaw) {
    const item = coerceQueueItem(row);
    if (item) items.push(item);
  }
  return { schemaVersion: 1, updatedAt: null, items };
}

export function dedupeIncoming(items: readonly QueueItem[]): QueueItem[] {
  const byAccession = new Map<string, QueueItem>();
  for (const item of items) {
    const accession = item.accession.trim();
    if (!accession) continue;
    const previous = byAccession.get(accession);
    if (!previous) {
      byAccession.set(accession, { ...item, accession });
      continue;
    }
    if (previous.origin === "efts" && item.origin === "submissions") {
      byAccession.set(accession, { ...item, accession, status: previous.status, firstSeen: previous.firstSeen });
    }
  }
  return [...byAccession.values()];
}

export function mergeQueue(
  existing: readonly QueueItem[],
  incoming: readonly QueueItem[],
  seenAt: string,
): { items: QueueItem[]; added: QueueItem[] } {
  const byAccession = new Map<string, QueueItem>();
  for (const item of existing) {
    if (!item.accession) continue;
    byAccession.set(item.accession, item);
  }
  const added: QueueItem[] = [];
  for (const item of dedupeIncoming(incoming)) {
    if (byAccession.has(item.accession)) continue;
    const next: QueueItem = { ...item, status: "new", firstSeen: seenAt };
    byAccession.set(item.accession, next);
    added.push(next);
  }
  const items = [...byAccession.values()].sort(
    (a, b) => b.filingDate.localeCompare(a.filingDate) || a.accession.localeCompare(b.accession),
  );
  return { items, added };
}

export function overlayReviewedQueueItems(mainQueueRaw: unknown, prQueueRaw: unknown): QueueFile {
  const mainQueue = parseQueue(mainQueueRaw);
  const prQueue = parseQueue(prQueueRaw);
  const byAccession = new Map<string, QueueItem>();
  for (const item of mainQueue.items) {
    if (item.accession) byAccession.set(item.accession, item);
  }
  for (const item of prQueue.items) {
    if (!item.accession || item.status === "new") continue;
    byAccession.set(item.accession, item);
  }
  const items = [...byAccession.values()].sort(
    (a, b) => b.filingDate.localeCompare(a.filingDate) || a.accession.localeCompare(b.accession),
  );
  return { schemaVersion: 1, updatedAt: null, items };
}

function coerceQueueItem(row: unknown): QueueItem | null {
  if (!row || typeof row !== "object") return null;
  const record = row as Partial<QueueItem>;
  if (typeof record.accession !== "string" || !record.accession.trim()) return null;
  return {
    accession: record.accession.trim(),
    issuer: typeof record.issuer === "string" ? record.issuer : "",
    ticker: typeof record.ticker === "string" ? record.ticker : "",
    cik: typeof record.cik === "string" ? record.cik : "",
    form: typeof record.form === "string" ? record.form : "",
    filingDate: typeof record.filingDate === "string" ? record.filingDate : "",
    items: Array.isArray(record.items) ? record.items.filter((item): item is string => typeof item === "string") : [],
    hint: typeof record.hint === "string" ? record.hint : "review",
    detail: typeof record.detail === "string" ? record.detail : "",
    sourceUrl: typeof record.sourceUrl === "string" ? record.sourceUrl : "",
    origin: record.origin === "efts" ? "efts" : "submissions",
    role: record.role === "sponsor" || record.role === "off-watchlist" ? record.role : "issuer",
    status: typeof record.status === "string" && record.status.trim() ? record.status.trim() : "new",
    firstSeen: typeof record.firstSeen === "string" ? record.firstSeen : "",
  };
}
