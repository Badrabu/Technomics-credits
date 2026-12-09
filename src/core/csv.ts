/**
 * CSV helpers for portfolio upload and exports.
 * Parser: header row required, columns `cusip` or `bond_id`, and `par_m` (par in millions).
 * Writer: guards against spreadsheet formula injection (cells starting with = + - @ tab or CR).
 */

export interface PortfolioCsvRow {
  /** Either a CUSIP or a bond id; the caller resolves it against bonds.json. */
  key: string;
  parM: number;
}

export interface PortfolioCsvResult {
  rows: PortfolioCsvRow[];
  errors: string[];
}

export function parseCsvLine(line: string): string[] {
  const cells: string[] = [];
  let current = "";
  let quoted = false;
  for (let i = 0; i < line.length; i += 1) {
    const char = line[i]!;
    if (quoted) {
      if (char === '"' && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else if (char === '"') {
        quoted = false;
      } else {
        current += char;
      }
    } else if (char === '"') {
      quoted = true;
    } else if (char === ",") {
      cells.push(current.trim());
      current = "";
    } else {
      current += char;
    }
  }
  cells.push(current.trim());
  return cells;
}

export function parsePortfolioCsv(text: string, maxRows = 2000): PortfolioCsvResult {
  const lines = text.replace(/^\uFEFF/, "").split(/\r?\n/).filter((line) => line.trim() !== "");
  const result: PortfolioCsvResult = { rows: [], errors: [] };
  if (lines.length === 0) {
    result.errors.push("The file is empty.");
    return result;
  }
  const header = parseCsvLine(lines[0]!).map((cell) => cell.toLowerCase());
  const keyIndex = header.includes("cusip") ? header.indexOf("cusip") : header.indexOf("bond_id");
  const parIndex = header.indexOf("par_m");
  if (keyIndex < 0 || parIndex < 0) {
    result.errors.push("Header must include par_m and either cusip or bond_id.");
    return result;
  }
  if (lines.length - 1 > maxRows) {
    result.errors.push(`Too many rows. The limit is ${maxRows}.`);
    return result;
  }
  for (let i = 1; i < lines.length; i += 1) {
    const cells = parseCsvLine(lines[i]!);
    const key = (cells[keyIndex] ?? "").trim();
    const parM = Number((cells[parIndex] ?? "").replace(/[$,]/g, ""));
    if (!key) {
      result.errors.push(`Line ${i + 1}: missing identifier.`);
    } else if (!Number.isFinite(parM) || parM <= 0) {
      result.errors.push(`Line ${i + 1}: par_m must be a positive number.`);
    } else {
      result.rows.push({ key, parM });
    }
  }
  return result;
}

export function csvCell(value: unknown): string {
  let text = value === null || value === undefined ? "" : String(value);
  if (/^[=+\-@\t\r]/.test(text) && Number.isNaN(Number(text))) text = `'${text}`;
  if (/[",\n\r]/.test(text)) text = `"${text.replace(/"/g, '""')}"`;
  return text;
}

export function toCsv(headers: readonly string[], rows: readonly (readonly unknown[])[]): string {
  const lines = [headers.map(csvCell).join(",")];
  for (const row of rows) lines.push(row.map(csvCell).join(","));
  return `${lines.join("\n")}\n`;
}
