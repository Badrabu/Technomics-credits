import { padCik } from "./edgar.ts";

export type WatchRole = "issuer" | "sponsor";

export interface WatchEntry {
  ticker: string;
  cik: string;
  role: WatchRole;
  issuers: string[];
  nameMustInclude?: string;
  note: string;
}

export interface ManualIssuer {
  ticker: string;
  issuers: string[];
  reason: string;
}

export interface DeniedCik {
  cik: string;
  reason: string;
}

/**
 * Wrong-entity traps confirmed against live EDGAR submissions on 2026-12-01.
 * Strategy Inc (formerly MicroStrategy) uses ticker MSTR. Vantage Corp (Singapore)
 * uses ticker VNTG. Neither is the company on this book.
 */
export const DENIED_CIKS: readonly DeniedCik[] = [
  {
    cik: "0001050446",
    reason:
      "CIK 0001050446 is Strategy Inc (formerly MicroStrategy), ticker MSTR. The MSTR row on this book is Mistral AI. Do not crawl it.",
  },
  {
    cik: "0002027160",
    reason:
      "CIK 0002027160 is Vantage Corp (Singapore), NYSE ticker VNTG. It is not Vantage Data Centers. Do not crawl it.",
  },
];

interface ExtraCik {
  ticker: string;
  cik: string;
  role: WatchRole;
  nameMustInclude: string;
  note: string;
}

/**
 * CIKs that are not embedded in bonds.json source URLs.
 * Each one is used only after the submissions name matches nameMustInclude.
 * Anthropic and Nscale were confirmed live on 2026-12-01.
 * Blue Owl and BlackRock are sponsors of SPVs, not the SPV issuers.
 * BlackRock Finance, Inc. (0001364742) last filed 2025-04-04 and is not the parent. It is not listed.
 * Zayo (0001608249) last filed Form 15-12B on 2020-03-19 and is manual-only.
 */
const EXTRA_CIKS: readonly ExtraCik[] = [
  {
    ticker: "ANTH",
    cik: "0002130357",
    role: "issuer",
    nameMustInclude: "anthropic",
    note: "SEC ticker is ANT, not ANTH. Confirmed as Anthropic, PBC.",
  },
  {
    ticker: "NSCL",
    cik: "0002110365",
    role: "issuer",
    nameMustInclude: "nscale",
    note: "Nscale plc. Submissions had no ticker array on 2026-12-01; company_tickers listed NSCL.",
  },
  {
    ticker: "HYPR",
    cik: "0001823945",
    role: "sponsor",
    nameMustInclude: "blue owl",
    note: "Blue Owl Capital Inc. is the sponsor of Beignet / Hyperion, not the SPV.",
  },
  {
    ticker: "SOPP",
    cik: "0002012383",
    role: "sponsor",
    nameMustInclude: "blackrock",
    note: "BlackRock, Inc. is the sponsor of Sopaipilla, not the SPV. Do not use 0001364742 (BlackRock Finance, Inc.).",
  },
];

const MANUAL_REASONS: Record<string, string> = {
  MSTR: "Mistral AI is private. Do not use Strategy Inc / MicroStrategy CIK 0001050446.",
  VNTG: "Vantage Data Centers is private. Do not use Vantage Corp (Singapore) CIK 0002027160.",
  MARC: "Meridian Arc / Vantage campus has no EDGAR CIK on the book. Do not use Vantage Corp (Singapore).",
  ZAYO: "Zayo Group Holdings CIK 0001608249 last filed Form 15-12B on 2020-03-19 (deregistration). Keep the IR page. Do not crawl it.",
  SPCX: "SpaceX is private. No EDGAR CIK on the book.",
  XAI: "xAI is private. No EDGAR CIK on the book.",
  OAI: "OpenAI is private. No EDGAR CIK on the book.",
  STGT: "Stargate is private. No distinct EDGAR CIK on the book.",
  CRSO: "Crusoe is private. No EDGAR CIK on the book.",
  FLDS: "Fluidstack is private. No EDGAR CIK on the book.",
  LMBD: "Lambda is private. No EDGAR CIK on the book.",
  HGRD: "Helion is private. No EDGAR CIK on the book.",
  SSI: "Safe Superintelligence is private. No EDGAR CIK on the book.",
  JPTR: "Project Jupiter has only an Oracle news link on the book. No distinct EDGAR CIK.",
};

const EDGAR_CIK = /sec\.gov\/Archives\/edgar\/data\/(\d+)\//i;

export interface DerivedWatchlist {
  entries: WatchEntry[];
  manual: ManualIssuer[];
  warnings: string[];
}

interface IssuerGroup {
  ticker: string;
  issuers: Set<string>;
  ciks: Set<string>;
}

export function deriveWatchlist(bonds: unknown): DerivedWatchlist {
  const warnings: string[] = [];
  const groups = new Map<string, IssuerGroup>();
  if (!Array.isArray(bonds)) {
    return { entries: [], manual: [], warnings: ["bonds.json was not an array, so no CIK watchlist was built."] };
  }
  for (const row of bonds) {
    if (!row || typeof row !== "object") continue;
    const record = row as { ticker?: unknown; issuer?: unknown; sourceUrl?: unknown };
    if (typeof record.ticker !== "string" || !record.ticker.trim()) continue;
    const ticker = record.ticker.trim().toUpperCase();
    const group = groups.get(ticker) ?? { ticker, issuers: new Set<string>(), ciks: new Set<string>() };
    if (typeof record.issuer === "string" && record.issuer.trim()) group.issuers.add(record.issuer.trim());
    if (typeof record.sourceUrl === "string") {
      const match = EDGAR_CIK.exec(record.sourceUrl);
      if (match?.[1]) group.ciks.add(padCik(match[1]));
    }
    groups.set(ticker, group);
  }

  const entries: WatchEntry[] = [];
  const seenCik = new Set<string>();

  for (const group of groups.values()) {
    for (const cik of group.ciks) {
      const denied = DENIED_CIKS.find((item) => item.cik === cik);
      if (denied) {
        warnings.push(`${group.ticker}: ${denied.reason}`);
        continue;
      }
      if (seenCik.has(`${group.ticker}:${cik}`)) continue;
      seenCik.add(`${group.ticker}:${cik}`);
      entries.push({
        ticker: group.ticker,
        cik,
        role: "issuer",
        issuers: [...group.issuers],
        note: "CIK taken from a sourceUrl already on the book.",
      });
    }
  }

  for (const extra of EXTRA_CIKS) {
    const group = groups.get(extra.ticker);
    if (!group) continue;
    const denied = DENIED_CIKS.find((item) => item.cik === extra.cik);
    if (denied) {
      warnings.push(`${extra.ticker}: ${denied.reason}`);
      continue;
    }
    if (entries.some((entry) => entry.ticker === extra.ticker && entry.cik === extra.cik)) continue;
    entries.push({
      ticker: extra.ticker,
      cik: extra.cik,
      role: extra.role,
      issuers: [...group.issuers],
      nameMustInclude: extra.nameMustInclude,
      note: extra.note,
    });
  }

  const watchedTickers = new Set(entries.map((entry) => entry.ticker));
  const manual: ManualIssuer[] = [];
  for (const group of groups.values()) {
    if (watchedTickers.has(group.ticker)) continue;
    manual.push({
      ticker: group.ticker,
      issuers: [...group.issuers],
      reason: MANUAL_REASONS[group.ticker] ?? "No EDGAR CIK in the row source URLs. Left as a company disclosure.",
    });
  }

  entries.sort((a, b) => a.ticker.localeCompare(b.ticker) || a.cik.localeCompare(b.cik));
  manual.sort((a, b) => a.ticker.localeCompare(b.ticker));
  return { entries, manual, warnings };
}

export interface SubmissionIdentity {
  name: string;
  tickers: readonly string[];
}

export function verifyIdentity(entry: WatchEntry, identity: SubmissionIdentity): { ok: boolean; reason: string } {
  const denied = DENIED_CIKS.find((item) => item.cik === entry.cik);
  if (denied) return { ok: false, reason: denied.reason };
  const name = identity.name.trim();
  const lower = name.toLowerCase();
  if (entry.ticker === "MSTR" && /strategy inc|microstrategy/.test(lower)) {
    return { ok: false, reason: DENIED_CIKS[0]?.reason ?? "Refusing Strategy Inc for Mistral." };
  }
  if ((entry.ticker === "VNTG" || entry.ticker === "MARC") && /vantage corp/.test(lower) && /singapore/.test(lower)) {
    return { ok: false, reason: DENIED_CIKS[1]?.reason ?? "Refusing Vantage Corp (Singapore)." };
  }
  if (entry.nameMustInclude && !lower.includes(entry.nameMustInclude.toLowerCase())) {
    return {
      ok: false,
      reason: `SEC name "${name || "(blank)"}" does not contain "${entry.nameMustInclude}". ${entry.ticker} was not crawled.`,
    };
  }
  if (entry.nameMustInclude) {
    return { ok: true, reason: `SEC name "${name}" matches ${entry.nameMustInclude}.` };
  }
  const secTickers = identity.tickers.map((ticker) => ticker.toUpperCase());
  if (secTickers.includes(entry.ticker)) {
    return { ok: true, reason: `SEC ticker list includes ${entry.ticker} (${name}).` };
  }
  if (sharesToken(name, entry.issuers, entry.ticker)) {
    return { ok: true, reason: `SEC name "${name}" shares a name token with the book.` };
  }
  return {
    ok: false,
    reason: `SEC name "${name || "(blank)"}" and tickers [${secTickers.join(", ")}] do not match ${entry.ticker}. Not crawled.`,
  };
}

const STOP = new Set([
  "inc",
  "incorporated",
  "corp",
  "corporation",
  "co",
  "company",
  "ltd",
  "limited",
  "plc",
  "nv",
  "sa",
  "llc",
  "holdings",
  "holding",
  "group",
  "the",
  "and",
]);

function sharesToken(secName: string, issuers: readonly string[], ticker: string): boolean {
  const haystack = new Set(tokens(`${issuers.join(" ")} ${ticker}`));
  return tokens(secName).some((token) => token.length >= 4 && haystack.has(token));
}

function tokens(value: string): string[] {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .split(" ")
    .filter((token) => token.length > 0 && !STOP.has(token));
}

export function blockedIdentityNote(cik: string, name: string): string | null {
  const padded = padCik(cik);
  const denied = DENIED_CIKS.find((item) => item.cik === padded);
  if (denied) return denied.reason;
  const lower = name.toLowerCase();
  if (/strategy inc|microstrategy/.test(lower)) {
    return "This filer is Strategy Inc (formerly MicroStrategy), not Mistral AI.";
  }
  if (/vantage corp/.test(lower) && /singapore/.test(lower)) {
    return "This filer is Vantage Corp (Singapore), not Vantage Data Centers.";
  }
  return null;
}
