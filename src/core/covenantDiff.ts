/**
 * Covenant comparison for Tier B3. Compares sourced covenant terms across bonds and marks
 * which rows differ, so the compare table can highlight them.
 */

export interface CovenantTerms {
  /** key -> display value, e.g. { "Max net leverage": "4.0x", "Restricted payments": "Limited" } */
  [term: string]: string;
}

export interface CovenantRow {
  term: string;
  values: Record<string, string | null>;
  /** True when at least two bonds have different non-empty values for this term. */
  differs: boolean;
}

export function compareCovenants(bonds: readonly { id: string; terms: CovenantTerms }[]): CovenantRow[] {
  const allTerms = [...new Set(bonds.flatMap((b) => Object.keys(b.terms)))].sort();
  return allTerms.map((term) => {
    const values: Record<string, string | null> = {};
    for (const bond of bonds) values[bond.id] = bond.terms[term]?.trim() || null;
    const present = Object.values(values).filter((v): v is string => v !== null).map((v) => v.toLowerCase());
    return { term, values, differs: new Set(present).size > 1 };
  });
}
