import type { ExtractedField } from "../../../../src/core/extractionValidator.ts";

/** Returns the first match and its whitespace-normalized text, used as the verbatim quote. */
function firstQuote(text: string, pattern: RegExp): { match: RegExpExecArray; quote: string } | null {
  const match = pattern.exec(text);
  return match ? { match, quote: match[0].replace(/\s+/g, " ").trim() } : null;
}

/**
 * Deterministic extraction for 424B2/424B5 cover-page language. Each field carries the exact text
 * it came from, so validateExtraction can confirm it appears in the filing. Misses are fine:
 * a missing field goes to a human, a wrong field must never be marked verified.
 */
export function extractCoverFields(filingText: string): ExtractedField[] {
  const fields: ExtractedField[] = [];

  const coupon = firstQuote(
    filingText,
    /(\d{1,2}(?:\.\d{1,4})?)%\s+(?:senior|subordinated|secured|unsecured|convertible)?[^.]{0,60}?notes?\s+due\s+(\d{4})/i,
  );
  if (coupon) {
    fields.push({ name: "coupon", value: Number(coupon.match[1]), quote: coupon.quote });
    fields.push({ name: "maturityYear", value: Number(coupon.match[2]), quote: coupon.quote });
  }

  const size = firstQuote(
    filingText,
    /\$\s?(\d[\d,]*(?:\.\d+)?)\s*(million|billion)[^.]{0,80}?(?:aggregate\s+)?principal\s+amount/i,
  );
  if (size) {
    const n = Number(size.match[1]!.replace(/,/g, ""));
    fields.push({
      name: "issueSizeM",
      value: size.match[2]!.toLowerCase() === "billion" ? n * 1000 : n,
      quote: size.quote,
    });
  }

  const maturity = firstQuote(
    filingText,
    /(?:will\s+mature|maturity\s+date)[^.]{0,40}?((?:January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{1,2},\s+\d{4})/i,
  );
  if (maturity) fields.push({ name: "maturityDate", value: maturity.match[1]!, quote: maturity.quote });

  return fields;
}
