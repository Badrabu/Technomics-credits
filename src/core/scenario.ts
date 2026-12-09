/**
 * Scenario engine for the custom stress builder and portfolio mode.
 *
 * Simplified model (documented so users can see the math):
 *   yield change (decimal)   dy = (rateShockBps + spreadShockBps) / 10,000
 *   price change (fraction)  = -duration * dy + 0.5 * convexity * dy^2
 *   expected credit loss     = defaultProb * max(0, shockedPrice - stressRecovery)   (in price points)
 *   stressed value           = shockedPrice - expected credit loss
 * Convexity defaults to duration^2, a rough approximation when no bond-level value is stored.
 * The base scenario (all zeros) must return the input price exactly.
 */

export type LayerKey = 1 | 2 | 3 | 4 | 5;

export interface ScenarioSpec {
  id: string;
  label: string;
  /** Parallel rate shock in bps (applies to every bond). */
  rateShockBps: number;
  /** Spread shock in bps by capital-stack layer. Missing layers default to 0. */
  spreadShockBpsByLayer: Partial<Record<LayerKey, number>>;
  /** Extra spread shock in bps by structure bucket (added on top of the layer shock). */
  spreadShockBpsByStructure?: Record<string, number>;
  /** Probability of default over the scenario horizon, percent, by layer. */
  defaultProbPctByLayer?: Partial<Record<LayerKey, number>>;
}

export interface ScenarioBond {
  id: string;
  ticker: string;
  layer: LayerKey;
  structureBucket: string;
  /** Clean price, points of par. */
  price: number;
  ytw: number;
  oas: number;
  duration: number;
  convexity?: number;
  /** Stressed recovery, points of par. */
  recoveryStressPct: number;
}

export interface ShockedBond {
  id: string;
  shockedPrice: number;
  priceDeltaPts: number;
  shockedOas: number;
  shockedYtw: number;
  expectedLossPts: number;
  stressedValue: number;
}

export const BASE_SCENARIO: ScenarioSpec = {
  id: "base",
  label: "Base",
  rateShockBps: 0,
  spreadShockBpsByLayer: {},
};

export function shockBond(bond: ScenarioBond, scenario: ScenarioSpec): ShockedBond {
  const spreadShock =
    (scenario.spreadShockBpsByLayer[bond.layer] ?? 0) +
    (scenario.spreadShockBpsByStructure?.[bond.structureBucket] ?? 0);
  const dy = (scenario.rateShockBps + spreadShock) / 10000;
  const convexity = bond.convexity ?? bond.duration * bond.duration;
  const priceFraction = -bond.duration * dy + 0.5 * convexity * dy * dy;
  const shockedPrice = bond.price * (1 + priceFraction);
  const pd = (scenario.defaultProbPctByLayer?.[bond.layer] ?? 0) / 100;
  const expectedLossPts = pd * Math.max(0, shockedPrice - bond.recoveryStressPct);
  return {
    id: bond.id,
    shockedPrice,
    priceDeltaPts: shockedPrice - bond.price,
    shockedOas: bond.oas + spreadShock,
    shockedYtw: bond.ytw + (scenario.rateShockBps + spreadShock) / 100,
    expectedLossPts,
    stressedValue: shockedPrice - expectedLossPts,
  };
}

export interface Position {
  bondId: string;
  /** Par held, in millions. */
  parM: number;
}

export interface PortfolioResult {
  marketValueM: number;
  /** Dollar value of a 1bp yield rise, in dollars (positive number = loss per bp). */
  dv01: number;
  /** Dollar loss per 1bp spread widening (same sensitivity as dv01 for fixed-rate bonds). */
  cs01: number;
  /** Scenario P&L in millions of dollars (negative = loss). */
  scenarioPnlM: number;
  byLayer: Record<string, number>;
  byTicker: Record<string, number>;
  missingBondIds: string[];
}

export function runPortfolio(
  positions: readonly Position[],
  bonds: readonly ScenarioBond[],
  scenario: ScenarioSpec,
): PortfolioResult {
  const byId = new Map(bonds.map((bond) => [bond.id, bond]));
  const result: PortfolioResult = {
    marketValueM: 0,
    dv01: 0,
    cs01: 0,
    scenarioPnlM: 0,
    byLayer: {},
    byTicker: {},
    missingBondIds: [],
  };
  for (const position of positions) {
    const bond = byId.get(position.bondId);
    if (!bond) {
      result.missingBondIds.push(position.bondId);
      continue;
    }
    const marketValueM = (position.parM * bond.price) / 100;
    const shocked = shockBond(bond, scenario);
    const stressedM = (position.parM * shocked.stressedValue) / 100;
    result.marketValueM += marketValueM;
    result.dv01 += marketValueM * 1_000_000 * bond.duration * 0.0001;
    result.cs01 = result.dv01;
    result.scenarioPnlM += stressedM - marketValueM;
    const layerKey = `L${bond.layer}`;
    result.byLayer[layerKey] = (result.byLayer[layerKey] ?? 0) + marketValueM;
    result.byTicker[bond.ticker] = (result.byTicker[bond.ticker] ?? 0) + marketValueM;
  }
  return result;
}
