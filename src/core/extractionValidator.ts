/**
 * Guard for filing extraction (regex or LLM). A field is accepted only when:
 *   1. its supporting quote appears verbatim in the filing text (whitespace-normalized), and
 *   2. its value appears in that quote (percent, dollar amount with scale, date, or text).
 * Anything else is flagged "needs_review". Nothing here writes to bonds.json.
 */

export type FieldValue = string | number;

export interface ExtractedField {
  name: string;
  value: FieldValue;
  quote: string;
}

export interface FieldCheck {
  name: string;
  status: "verified" | "needs_review";
  reason: string | null;
}

export interface ExtractionCheck {
  ok: boolean;
  fields: FieldCheck[];
}

export function normalizeText(text: string): string {
  return text.replace(/[\u2018\u2019]/g, "'").replace(/[\u201C\u201D]/g, '"').replace(/\s+/g, " ").trim().toLowerCase();
}

const SCALES: Record<string, number> = { thousand: 1e3, million: 1e6, billion: 1e9, trillion: 1e12 };

/** Numbers in a quote, with optional "million/billion" scale applied (returns base units). */
export function numbersInQuote(quote: string): number[] {
  const out: number[] = [];
  const pattern = /(\d[\d,]*(?:\.\d+)?)(?:\s*(thousand|million|billion|trillion))?/gi;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(quote)) !== null) {
    const raw = Number(match[1]!.replace(/,/g, ""));
    if (!Number.isFinite(raw)) continue;
    out.push(raw);
    const scale = match[2] ? SCALES[match[2].toLowerCase()] : undefined;
    if (scale) out.push(raw * scale);
  }
  return out;
}

function numberMatches(quote: string, value: number, unit: "plain" | "millions"): boolean {
  const target = unit === "millions" ? value * 1e6 : value;
  return numbersInQuote(quote).some((candidate) => Math.abs(candidate - target) <= 1e-9 * Math.max(1, Math.abs(target)));
}

/** unit "millions" means `value` is in $ millions and the quote may say "$4.5 billion" or "$4,500,000,000". */
export function checkField(
  field: ExtractedField,
  sourceText: string,
  unit: "plain" | "millions" = "plain",
): FieldCheck {
  const quote = normalizeText(field.quote);
  if (!quote) return { name: field.name, status: "needs_review", reason: "No supporting quote." };
  if (!normalizeText(sourceText).includes(quote)) {
    return { name: field.name, status: "needs_review", reason: "Quote not found verbatim in the filing." };
  }
  if (typeof field.value === "number") {
    if (!numberMatches(field.quote, field.value, unit)) {
      return { name: field.name, status: "needs_review", reason: "Value not found in the quote." };
    }
  } else if (!quote.includes(normalizeText(field.value))) {
    return { name: field.name, status: "needs_review", reason: "Value text not found in the quote." };
  }
  return { name: field.name, status: "verified", reason: null };
}

export function validateExtraction(
  fields: readonly ExtractedField[],
  sourceText: string,
  millionsFields: ReadonlySet<string> = new Set(["issueSizeM"]),
): ExtractionCheck {
  const checks = fields.map((field) => checkField(field, sourceText, millionsFields.has(field.name) ? "millions" : "plain"));
  return { ok: checks.every((check) => check.status === "verified"), fields: checks };
}
