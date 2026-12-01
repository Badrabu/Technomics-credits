import type { BondStatic, CakeLayer } from '../data/bondUniverse';

export type ThemeMode = 'dark' | 'light';
export type CreditTierBucket = 'IG' | 'HY' | 'Expected IG';

export interface LayerVisualSpec {
  layer: CakeLayer;
  code: string;
  label: string;
  shortLabel: string;
  hex: string;
  lightHex: string;
}

export const LAYER_PALETTE: Record<CakeLayer, LayerVisualSpec> = {
  1: {
    layer: 1,
    code: 'L1',
    label: 'Hyperscalers & Power',
    shortLabel: 'Hyperscalers',
    hex: '#38bdf8',
    lightHex: '#0284c7',
  },
  2: {
    layer: 2,
    code: 'L2',
    label: 'Chips & Hardware',
    shortLabel: 'Chips & HW',
    hex: '#818cf8',
    lightHex: '#4f46e5',
  },
  3: {
    layer: 3,
    code: 'L3',
    label: 'Data Center Shells & SPVs',
    shortLabel: 'DC Shells & SPVs',
    hex: '#f59e0b',
    lightHex: '#d97706',
  },
  4: {
    layer: 4,
    code: 'L4',
    label: 'Neoclouds & GPU-aaS',
    shortLabel: 'Neoclouds',
    hex: '#fb7185',
    lightHex: '#e11d48',
  },
  5: {
    layer: 5,
    code: 'L5',
    label: 'Model Labs & AI Apps',
    shortLabel: 'Model Labs',
    hex: '#34d399',
    lightHex: '#059669',
  },
};

export const LAYER_LIST: LayerVisualSpec[] = [
  LAYER_PALETTE[1],
  LAYER_PALETTE[2],
  LAYER_PALETTE[3],
  LAYER_PALETTE[4],
  LAYER_PALETTE[5],
];

export interface CreditTierVisualSpec {
  id: CreditTierBucket;
  label: string;
  shortLabel: string;
  hex: string;
  lightHex: string;
  textClass: string;
}

export const CREDIT_TIER_PALETTE: Record<CreditTierBucket, CreditTierVisualSpec> = {
  IG: {
    id: 'IG',
    label: 'Investment Grade (IG)',
    shortLabel: 'IG',
    hex: '#38bdf8',
    lightHex: '#0284c7',
    textClass: 'text-sky-700 dark:text-sky-300',
  },
  HY: {
    id: 'HY',
    label: 'High Yield (HY)',
    shortLabel: 'HY',
    hex: '#fb7185',
    lightHex: '#e11d48',
    textClass: 'text-rose-700 dark:text-rose-300',
  },
  'Expected IG': {
    id: 'Expected IG',
    label: 'Expected IG',
    shortLabel: 'Expected IG',
    hex: '#f59e0b',
    lightHex: '#b45309',
    textClass: 'text-amber-700 dark:text-amber-300',
  },
};

export const CREDIT_TIER_LIST: CreditTierVisualSpec[] = [
  CREDIT_TIER_PALETTE.IG,
  CREDIT_TIER_PALETTE.HY,
  CREDIT_TIER_PALETTE['Expected IG'],
];

export function getBondCreditTierBucket(
  bond: Pick<BondStatic, 'rating' | 'creditTier'>
): CreditTierBucket {
  if (bond.rating === 'Expected IG') return 'Expected IG';
  return bond.creditTier === 'IG' ? 'IG' : 'HY';
}

export function getLayerColor(layer: CakeLayer, theme: ThemeMode): string {
  return theme === 'dark' ? LAYER_PALETTE[layer].hex : LAYER_PALETTE[layer].lightHex;
}

export function getCreditTierColor(tier: CreditTierBucket, theme: ThemeMode): string {
  return theme === 'dark' ? CREDIT_TIER_PALETTE[tier].hex : CREDIT_TIER_PALETTE[tier].lightHex;
}

const ISSUER_FAMILY_NAMES: Record<string, string> = {
  META: 'Meta Platforms',
  CRWV: 'CoreWeave',
  GOOGL: 'Alphabet',
  AMZN: 'Amazon',
  ORCL: 'Oracle',
  MSFT: 'Microsoft',
  HYPR: 'Meta Hyperion SPV (Beignet)',
  SOPP: 'Meta El Paso SPV (Sopaipilla)',
  SPCX: 'SpaceX GPU SPV',
  XAI: 'xAI Colossus',
  AVGO: 'Broadcom',
  NVDA: 'Nvidia',
  OAI: 'OpenAI Stargate SPV',
  STGT: 'Stargate Abilene SPV',
  MARC: 'Meridian Arc SPV',
  ANTH: 'Anthropic Rainier SPV',
  INTC: 'Intel',
  EQIX: 'Equinix',
  VNTG: 'Vantage AI Campus',
  JPTR: 'Project Jupiter SPV',
  VST: 'Vistra',
  SNPS: 'Synopsys',
  TLN: 'Talen Nuclear SPV',
  LUMN: 'Lumen Technologies',
  SMCI: 'Supermicro',
  VRT: 'Vertiv',
  CORZ: 'Core Scientific',
  ZAYO: 'Zayo Fiber',
  NBIS: 'Nebius',
  NSCL: 'Nscale',
  COHR: 'Coherent',
  MSTR: 'Mistral AI',
  FLDS: 'Fluidstack',
  LMBD: 'Lambda Compute',
  LITE: 'Lumentum',
  SSI: 'Safe Superintelligence',
  CRSO: 'Crusoe Energy',
  WOLF: 'Wolfspeed',
  IREN: 'Iris AI Campus',
  HUT: 'Hut 8',
  APLD: 'Applied Digital',
  WULF: 'TeraWulf',
  CIFR: 'Cipher Compute',
  HGRD: 'Helion Grid SPV',
};

export function getIssuerFamilyName(bond: Pick<BondStatic, 'ticker' | 'issuer'>): string {
  return ISSUER_FAMILY_NAMES[bond.ticker] ?? bond.issuer;
}

export function getLayerTreemapFill(layer: CakeLayer): string {
  switch (layer) {
    case 1:
      return '#0369a1';
    case 2:
      return '#4338ca';
    case 3:
      return '#b45309';
    case 4:
      return '#be123c';
    case 5:
      return '#047857';
  }
}

export function getAiShareColor(aiSharePct: number, theme: ThemeMode): string {
  if (aiSharePct >= 95) return theme === 'dark' ? '#075985' : '#0c4a6e';
  if (aiSharePct >= 75) return theme === 'dark' ? '#0369a1' : '#075985';
  if (aiSharePct >= 55) return theme === 'dark' ? '#0284c7' : '#0369a1';
  if (aiSharePct >= 35) return theme === 'dark' ? '#475569' : '#475569';
  return theme === 'dark' ? '#334155' : '#64748b';
}

export interface ChartThemeColors {
  grid: string;
  axis: string;
  tick: string;
  label: string;
  tooltipBg: string;
  tooltipBorder: string;
  tooltipText: string;
  accent: string;
  ghostStroke: string;
  ghostFill: string;
  connector: string;
}

export function getChartThemeColors(theme: ThemeMode): ChartThemeColors {
  if (theme === 'dark') {
    return {
      grid: '#27272a',
      axis: '#3f3f46',
      tick: '#a1a1aa',
      label: '#a1a1aa',
      tooltipBg: '#111216',
      tooltipBorder: '#27272a',
      tooltipText: '#f4f4f5',
      accent: '#38bdf8',
      ghostStroke: '#71717a',
      ghostFill: '#3f3f46',
      connector: '#f59e0b',
    };
  }
  return {
    grid: '#e2e8f0',
    axis: '#cbd5e1',
    tick: '#475569',
    label: '#475569',
    tooltipBg: '#ffffff',
    tooltipBorder: '#cbd5e1',
    tooltipText: '#0f172a',
    accent: '#0284c7',
    ghostStroke: '#94a3b8',
    ghostFill: '#cbd5e1',
    connector: '#d97706',
  };
}
