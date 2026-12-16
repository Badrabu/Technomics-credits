export interface RateCurveSnapshot {
  sofr: number;
  ust10y: number;
  ust2y?: number;
  ust5y?: number;
  ust30y?: number;
}

export interface RatesHistoryRow extends RateCurveSnapshot {
  date: string;
  sofrAsOf?: string;
  ust10yAsOf?: string;
  ust2yAsOf?: string;
  ust5yAsOf?: string;
  ust30yAsOf?: string;
}

export interface BondMarkInput {
  basePrice: number;
  baseYtw: number;
  baseOas: number;
  duration: number;
  maturityDate?: string;
  maturityYear?: number;
  isFloatingRate?: boolean;
  oidAmortizationPct?: number;
  dealStatus?: string;
}

export interface DailyBondMark {
  price: number;
  ytw: number;
  priceChange1D: number;
  ytwChange1D: number;
  lastTickDirection: 'up' | 'down' | 'flat';
}

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function optionalFiniteNumber(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined;
}

function optionalIsoDate(value: unknown): string | undefined {
  return typeof value === 'string' && ISO_DATE_RE.test(value.trim()) ? value.trim() : undefined;
}

export function parseRatesHistoryJson(raw: unknown): RatesHistoryRow[] {
  if (!raw || typeof raw !== 'object') return [];
  const rows = (raw as { entries?: unknown }).entries;
  if (!Array.isArray(rows)) return [];

  const byDate = new Map<string, RatesHistoryRow>();
  for (const row of rows) {
    if (!row || typeof row !== 'object') continue;
    const record = row as Record<string, unknown>;
    const date = optionalIsoDate(record.date);
    const sofr = optionalFiniteNumber(record.sofr);
    const ust10y = optionalFiniteNumber(record.ust10y);
    if (!date || sofr === undefined || ust10y === undefined) continue;

    const ust2y = optionalFiniteNumber(record.ust2y);
    const ust5y = optionalFiniteNumber(record.ust5y);
    const ust30y = optionalFiniteNumber(record.ust30y);
    const sofrAsOf = optionalIsoDate(record.sofrAsOf);
    const ust10yAsOf = optionalIsoDate(record.ust10yAsOf);
    const ust2yAsOf = optionalIsoDate(record.ust2yAsOf);
    const ust5yAsOf = optionalIsoDate(record.ust5yAsOf);
    const ust30yAsOf = optionalIsoDate(record.ust30yAsOf);

    byDate.set(date, {
      date,
      sofr,
      ust10y,
      ...(ust2y !== undefined ? { ust2y } : {}),
      ...(ust5y !== undefined ? { ust5y } : {}),
      ...(ust30y !== undefined ? { ust30y } : {}),
      ...(sofrAsOf !== undefined ? { sofrAsOf } : {}),
      ...(ust10yAsOf !== undefined ? { ust10yAsOf } : {}),
      ...(ust2yAsOf !== undefined ? { ust2yAsOf } : {}),
      ...(ust5yAsOf !== undefined ? { ust5yAsOf } : {}),
      ...(ust30yAsOf !== undefined ? { ust30yAsOf } : {}),
    });
  }

  return [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date));
}

export function interpolateTreasuryRate(curve: RateCurveSnapshot, tenorYears: number): number {
  const points: [number, number][] = [];
  if (typeof curve.ust2y === 'number' && Number.isFinite(curve.ust2y)) {
    points.push([2, curve.ust2y]);
  }
  if (typeof curve.ust5y === 'number' && Number.isFinite(curve.ust5y)) {
    points.push([5, curve.ust5y]);
  }
  points.push([10, curve.ust10y]);
  if (typeof curve.ust30y === 'number' && Number.isFinite(curve.ust30y)) {
    points.push([30, curve.ust30y]);
  }

  if (points.length === 1) return points[0][1];

  const t = Number.isFinite(tenorYears) ? tenorYears : 10;
  if (t <= points[0][0]) return points[0][1];
  const last = points[points.length - 1];
  if (t >= last[0]) return last[1];

  for (let i = 0; i < points.length - 1; i += 1) {
    const [t0, y0] = points[i];
    const [t1, y1] = points[i + 1];
    if (t >= t0 && t <= t1) {
      const w = (t - t0) / (t1 - t0);
      return y0 + w * (y1 - y0);
    }
  }

  return curve.ust10y;
}

export function resolveBondTenorYears(
  bond: Pick<BondMarkInput, 'maturityDate' | 'maturityYear' | 'duration'>,
  referenceDateIso?: string
): number {
  if (
    referenceDateIso &&
    ISO_DATE_RE.test(referenceDateIso) &&
    bond.maturityDate &&
    ISO_DATE_RE.test(bond.maturityDate)
  ) {
    const matMs = Date.parse(`${bond.maturityDate}T00:00:00Z`);
    const refMs = Date.parse(`${referenceDateIso}T00:00:00Z`);
    if (Number.isFinite(matMs) && Number.isFinite(refMs)) {
      const years = (matMs - refMs) / (365.25 * 86_400_000);
      return Math.max(0.5, years);
    }
  }
  const safeDuration = Number.isFinite(bond.duration) ? bond.duration : 5;
  return Math.max(0.5, safeDuration * 1.15);
}

export function markBondAtCurve(
  bond: BondMarkInput,
  curve: RateCurveSnapshot,
  referenceDateIso?: string
): { price: number; ytw: number } {
  const safeBasePrice = Number.isFinite(bond.basePrice) ? bond.basePrice : 100;

  if (bond.isFloatingRate) {
    const ytwRaw = curve.sofr + bond.baseOas / 100 + (bond.oidAmortizationPct ?? 0);
    const ytw = Number(ytwRaw.toFixed(2));
    if (bond.dealStatus === 'Pending Syndication') {
      return { price: Number(safeBasePrice.toFixed(2)), ytw };
    }
    const baseYtw = Number.isFinite(bond.baseYtw) ? bond.baseYtw : ytwRaw;
    const deltaY = (ytwRaw - baseYtw) / 100;
    const rateDur = Math.min(0.25, Math.max(0, Number.isFinite(bond.duration) ? bond.duration : 0.25));
    const price = Number(clamp(safeBasePrice * (1 - rateDur * deltaY), 35, 135).toFixed(2));
    return { price, ytw };
  }

  const tenorYears = resolveBondTenorYears(bond, referenceDateIso);
  const benchYield = interpolateTreasuryRate(curve, tenorYears);
  const ytwRaw = benchYield + bond.baseOas / 100;
  const ytw = Number(ytwRaw.toFixed(2));
  if (bond.dealStatus === 'Pending Syndication') {
    return { price: Number(safeBasePrice.toFixed(2)), ytw };
  }

  const baseYtw = Number.isFinite(bond.baseYtw) ? bond.baseYtw : ytwRaw;
  const deltaY = (ytwRaw - baseYtw) / 100;
  const dur = Math.max(0, Number.isFinite(bond.duration) ? bond.duration : 0);
  const convexity = dur * dur + dur;
  const price = Number(
    clamp(safeBasePrice * (1 - dur * deltaY + 0.5 * convexity * deltaY * deltaY), 35, 135).toFixed(2)
  );
  return { price, ytw };
}

function effectivePrintDate(row: RatesHistoryRow): string {
  const ust = row.ust10yAsOf ?? '';
  const sofr = row.sofrAsOf ?? '';
  const maxPrint = ust >= sofr ? ust : sofr;
  return maxPrint || row.date;
}

export function pickPriorRateCurve(
  entries: readonly RatesHistoryRow[],
  currentAsOf?: string
): RateCurveSnapshot | null {
  if (entries.length === 0) return null;
  const sorted = [...entries].sort((a, b) => a.date.localeCompare(b.date));

  if (currentAsOf && ISO_DATE_RE.test(currentAsOf)) {
    for (let i = sorted.length - 1; i >= 0; i -= 1) {
      const candidate = sorted[i];
      if (effectivePrintDate(candidate) < currentAsOf) {
        return candidate;
      }
    }
    return null;
  }

  if (sorted.length >= 2) {
    return sorted[sorted.length - 2];
  }
  return null;
}

export function markBondDaily(
  bond: BondMarkInput,
  todayCurve: RateCurveSnapshot,
  priorCurve?: RateCurveSnapshot | null,
  referenceDateIso?: string
): DailyBondMark {
  const today = markBondAtCurve(bond, todayCurve, referenceDateIso);
  const prior = priorCurve ? markBondAtCurve(bond, priorCurve, referenceDateIso) : today;
  const priceChange1D = Number((today.price - prior.price).toFixed(2));
  const ytwChange1D = Number((today.ytw - prior.ytw).toFixed(2));
  const lastTickDirection: 'up' | 'down' | 'flat' =
    priceChange1D > 0 ? 'up' : priceChange1D < 0 ? 'down' : 'flat';
  return {
    price: today.price,
    ytw: today.ytw,
    priceChange1D,
    ytwChange1D,
    lastTickDirection,
  };
}
