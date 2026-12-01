export interface Classification {
  hint: string;
  detail: string;
}

const DEBT_ITEM_ORDER = ["2.04", "2.03", "1.02", "1.01"] as const;

export function parseItemList(raw: unknown): string[] {
  if (Array.isArray(raw)) {
    return raw.map((item) => String(item).trim()).filter(Boolean);
  }
  if (typeof raw === "string") {
    return raw
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);
  }
  return [];
}

export function classifyFiling(form: string, items: readonly string[]): Classification {
  const normalized = form.trim();
  const upper = normalized.toUpperCase();
  const itemList = items.map((item) => item.trim()).filter(Boolean);
  const listed = itemList.length > 0 ? `Items ${itemList.join(", ")}.` : "No item numbers were listed.";

  if (upper.endsWith("/A")) {
    return {
      hint: "amendment",
      detail: `${normalized} amends an earlier filing.`,
    };
  }

  if (upper === "424B2" || upper === "424B5" || upper === "FWP") {
    return {
      hint: "new issue",
      detail:
        upper === "FWP"
          ? "Free writing prospectus (FWP), often a pricing term sheet."
          : `Prospectus supplement (${upper}), typically a note offering.`,
    };
  }

  if (upper === "424B3") {
    return {
      hint: "amendment",
      detail: "Prospectus supplement (424B3). Often an update to an existing registration.",
    };
  }

  if (upper === "424B4") {
    return {
      hint: "new issue",
      detail:
        "Final prospectus (424B4). This form is often an equity IPO prospectus. Confirm it is debt before adding a bond.",
    };
  }

  if (upper === "10-Q") {
    return {
      hint: "quarterly update",
      detail: "Quarterly report (10-Q). Read the debt footnote for draws, repayments, and amendments.",
    };
  }

  if (upper === "6-K") {
    return {
      hint: "quarterly update",
      detail: "Foreign private issuer report (6-K). Read it for debt balances, draws, and repayments.",
    };
  }

  if (upper === "10-K") {
    return {
      hint: "annual update",
      detail: "Annual report (10-K). Read the debt footnote.",
    };
  }

  if (upper === "20-F") {
    return {
      hint: "annual update",
      detail: "Foreign private issuer annual report (20-F).",
    };
  }

  if (upper === "8-K") {
    const present = new Set(itemList);
    if (present.has("2.04")) {
      return {
        hint: "repayment",
        detail: `8-K Item 2.04 means a direct financial obligation was accelerated or increased. ${listed}`,
      };
    }
    if (present.has("2.03")) {
      return {
        hint: "new issue",
        detail: `8-K Item 2.03 means the issuer created a direct financial obligation. ${listed}`,
      };
    }
    if (present.has("1.02")) {
      return {
        hint: "termination",
        detail: `8-K Item 1.02 means a material agreement was terminated. ${listed}`,
      };
    }
    if (present.has("1.01")) {
      return {
        hint: "material agreement",
        detail: `8-K Item 1.01 means a material definitive agreement. ${listed}`,
      };
    }
    return {
      hint: "current report",
      detail: `8-K without Items ${DEBT_ITEM_ORDER.join(", ")}. ${listed}`,
    };
  }

  return {
    hint: "review",
    detail: `Form ${normalized || "(blank)"} is outside the debt form list. Confirm whether it changes the book.`,
  };
}

export function withRole(classification: Classification, role: "issuer" | "sponsor" | "off-watchlist"): Classification {
  if (role === "sponsor") {
    return {
      ...classification,
      detail: `Sponsor filing, not the project SPV. ${classification.detail}`,
    };
  }
  if (role === "off-watchlist") {
    return {
      ...classification,
      detail: `Issuer is not on the CIK watchlist. ${classification.detail}`,
    };
  }
  return classification;
}

export const WATCHED_FORMS = new Set([
  "424B2",
  "424B3",
  "424B4",
  "424B5",
  "FWP",
  "8-K",
  "8-K/A",
  "10-Q",
  "10-Q/A",
  "10-K",
  "10-K/A",
  "6-K",
  "6-K/A",
  "20-F",
  "20-F/A",
]);

const SPONSOR_DEBT_ITEMS = new Set(["1.01", "1.02", "2.03", "2.04"]);

/** Sponsors file a lot that is not the SPV. Keep debt forms and 8-K/6-K items that mention an agreement or a debt obligation. */
export function sponsorShouldQueue(form: string, items: readonly string[]): boolean {
  const upper = form.trim().toUpperCase();
  if (/^(424B\d|FWP|10-Q|10-K|20-F)/.test(upper)) return true;
  if (upper.startsWith("8-K") || upper.startsWith("6-K")) {
    return items.some((item) => SPONSOR_DEBT_ITEMS.has(item.trim()));
  }
  return false;
}
