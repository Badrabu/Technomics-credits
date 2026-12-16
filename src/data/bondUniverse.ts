export type SubSector =
  | 'GPU Financing SPVs'
  | 'Neocloud Compute'
  | 'AI Data Centers'
  | 'Power & Thermal'
  | 'Servers & Optical';

export type BondStructure =
  | 'Senior Unsecured'
  | 'SPV / Project-Backed'
  | 'GPU-Collateralized';

export type CreditRating =
  | 'AAA'
  | 'AA+'
  | 'AA'
  | 'AA-'
  | 'A+'
  | 'A'
  | 'A-'
  | 'BBB+'
  | 'BBB'
  | 'BBB-'
  | 'Expected IG'
  | 'BB+'
  | 'BB'
  | 'BB-'
  | 'B+'
  | 'B'
  | 'B-'
  | 'CCC+';

export type RatingBucket = 'IG' | 'BB' | 'B' | 'CCC';

export type CreditTier = 'IG' | 'HY';

export type BenchmarkId = 'ICE_HY' | 'ICE_IG' | 'BBG_HY_TECH' | 'ICE_BB_B';

export type TimeframeKey = '1M' | '3M' | '6M' | '1Y' | '2Y';

export type CakeLayer = 5 | 4 | 3 | 2 | 1;

export type TerminalStructureBucket = BondStructure;

export interface CakeLayerMeta {
  layer: CakeLayer;
  code: string;
  name: string;
  shortName: string;
  exemplars: string;
  creditProfile: string;
}

export const CAKE_LAYERS: CakeLayerMeta[] = [
  {
    layer: 5,
    code: 'L5',
    name: 'Model Labs & AI Apps',
    shortName: 'Model Labs',
    exemplars: 'OpenAI, Anthropic, xAI, Mistral, SSI',
    creditProfile: 'Frontier compute burn; off-balance-sheet GPU & cluster lease SPVs',
  },
  {
    layer: 4,
    code: 'L4',
    name: 'Neoclouds & GPU-aaS',
    shortName: 'Neoclouds',
    exemplars: 'CoreWeave, Nebius, Lambda, Crusoe, Nscale, SpaceX Saturn',
    creditProfile: 'High-yield GPU-collateralized trusts & subordinated HoldCo debt',
  },
  {
    layer: 3,
    code: 'L3',
    name: 'Data Center Shells & SPVs',
    shortName: 'DC Shells & SPVs',
    exemplars: 'Beignet/Hyperion, Sopaipilla, Stargate, Equinix',
    creditProfile: 'Ring-fenced 80–90% LTV campus JVs backed by hyperscaler RVG leases',
  },
  {
    layer: 2,
    code: 'L2',
    name: 'Chips & Networking Hardware',
    shortName: 'Chips & Optical',
    exemplars: 'Nvidia, Broadcom, Intel, Coherent, Synopsys',
    creditProfile: 'Investment-grade silicon leaders paired with high-yield fiber & rack debt',
  },
  {
    layer: 1,
    code: 'L1',
    name: 'Hyperscalers & Power Base',
    shortName: 'Hyperscalers & Power',
    exemplars: 'Microsoft, Alphabet, Amazon, Meta, Oracle + Utilities',
    creditProfile: 'Fortress parent balance sheets funding foundational AI & nuclear power',
  },
];

export const CAKE_LAYER_MAP: Record<CakeLayer, CakeLayerMeta> = CAKE_LAYERS.reduce(
  (acc, item) => {
    acc[item.layer] = item;
    return acc;
  },
  {} as Record<CakeLayer, CakeLayerMeta>
);

export interface CategoryMeta {
  id: SubSector;
  shortLabel: string;
  description: string;
  primaryCollateral: string;
  keyCreditDriver: string;
  ret3M: number;
  ret1Y: number;
}

export interface StructureMeta {
  id: BondStructure;
  shortLabel: string;
  description: string;
  collateralProfile: string;
  ret3M: number;
  ret1Y: number;
}

export const STRUCTURE_LIST: StructureMeta[] = [
  {
    id: 'Senior Unsecured',
    shortLabel: 'Senior Unsecured',
    description:
      'On-balance-sheet corporate debt spanning investment-grade hyperscalers & chipmakers (Microsoft, Alphabet, Amazon, Meta, Oracle, Nvidia, Broadcom) and high-yield corporate unsecured issuers (CoreWeave HoldCo, Lumen, Zayo, Supermicro, Vertiv).',
    collateralProfile: 'General corporate parent guarantee (IG fortress balance sheets to subordinated HY HoldCos)',
    ret3M: 1.54,
    ret1Y: 7.82,
  },
  {
    id: 'SPV / Project-Backed',
    shortLabel: 'SPV / Project',
    description:
      'Ring-fenced single-project AI campus & power SPVs (Beignet/Hyperion, Sopaipilla El Paso, Stargate Abilene, Project Jupiter, Meridian Arc, Vantage, Talen) backed by long-dated hyperscaler leases, PPAs, or Residual Value Guarantees.',
    collateralProfile: 'Dedicated project real estate, power lockbox & long-dated offtake contracts',
    ret3M: 2.34,
    ret1Y: 9.18,
  },
  {
    id: 'GPU-Collateralized',
    shortLabel: 'GPU-Collateralized',
    description:
      'Ring-fenced GPU equipment trusts & syndicated facilities (CoreWeave MS/MUFG Dalton Loan & DDTL 5.5, SpaceX Saturn, xAI Colossus 2, Fluidstack, Lambda) secured by Nvidia GPU clusters and compute lease waterfalls.',
    collateralProfile: 'Perfected liens on terrestrial GPU clusters + non-cancellable compute contracts',
    ret3M: 2.68,
    ret1Y: 9.84,
  },
];

export const STRUCTURE_MAP: Record<BondStructure, StructureMeta> = STRUCTURE_LIST.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<BondStructure, StructureMeta>
);

export const CATEGORY_LIST: CategoryMeta[] = [
  {
    id: 'GPU Financing SPVs',
    shortLabel: 'GPU SPVs',
    description:
      'Off-balance-sheet silicon trusts & standalone GPU facilities (CoreWeave Dalton GA, SpaceX Saturn, xAI Colossus, Fluidstack) financing Nvidia fleets on contracted leases.',
    primaryCollateral: 'Ring-fenced Hopper / Blackwell GPU fleets + lease waterfalls',
    keyCreditDriver: '36-month silicon residual value & lease counterparty solvency',
    ret3M: 2.68,
    ret1Y: 9.84,
  },
  {
    id: 'Neocloud Compute',
    shortLabel: 'Neoclouds',
    description:
      'GPU-collateralized facilities and high-yield corporate unsecured debt issued by specialized GPU-as-a-service cloud builders funding rapid multi-site cluster capex.',
    primaryCollateral: 'Multi-site GPU racks, InfiniBand fabrics & hyperscaler contracts',
    keyCreditDriver: 'Utilization ramp, refinancing wall & contract duration match',
    ret3M: 2.42,
    ret1Y: 10.35,
  },
  {
    id: 'AI Data Centers',
    shortLabel: 'Data Centers',
    description:
      'Contract-backed mega-campus SPVs (Beignet/Hyperion, Sopaipilla, Stargate, Meridian Arc, Project Jupiter) and hyperscaler corporate campuses.',
    primaryCollateral: 'Fee-simple land, energized substations & 10–25y hyperscaler leases',
    keyCreditDriver: 'Construction delivery timing, power permits & anchor tenant credit quality',
    ret3M: 2.08,
    ret1Y: 8.64,
  },
  {
    id: 'Power & Thermal',
    shortLabel: 'Power & Thermal',
    description:
      'Dedicated nuclear PPAs, fast-ramping grid peakers, high-voltage substations, and direct-to-chip liquid cooling manufacturers.',
    primaryCollateral: 'Long-dated PPA cash flows, generation units & cooling backlog',
    keyCreditDriver: 'Interconnection queue clearance & rising-star upgrade path',
    ret3M: 2.48,
    ret1Y: 9.25,
  },
  {
    id: 'Servers & Optical',
    shortLabel: 'Servers & Fiber',
    description:
      'Investment-grade silicon leaders paired with high-yield corporate unsecured & secured hardware debt funding AI server racks, dark-fiber backbones (Lumen, Zayo), and 1.6T photonics.',
    primaryCollateral: 'Fiber networks, optical fabs, server integration lines & working capital',
    keyCreditDriver: 'Hyperscaler fiber bookings, gross margin durability & refinancing liquidity',
    ret3M: 1.38,
    ret1Y: 7.28,
  },
];

export const CATEGORY_MAP: Record<SubSector, CategoryMeta> = CATEGORY_LIST.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<SubSector, CategoryMeta>
);

export type ParViewMode = 'full' | 'ai_capex';

export type DealStatus = 'Closed' | 'Pending Syndication';

export type SourcedBondField =
  | 'coupon'
  | 'maturityDate'
  | 'issueSizeM'
  | 'seniority'
  | 'nextCallDate';

export interface FieldSource {
  /** Direct sec.gov/Archives link or an issuer press release. */
  url: string;
  /** Page, section, or a short verbatim quote. */
  locator: string;
  /** YYYY-MM-DD verification date. */
  verifiedAt: string;
}

export interface BondStatic {
  id: string;
  ticker: string;
  issuer: string;
  cusip: string;
  coupon: number;
  couponDisplay?: string;
  isFloatingRate?: boolean;
  instrumentType?: string;
  dealStatus?: DealStatus;
  oid?: string;
  oidAmortizationPct?: number;
  pricingDate?: string;
  maturityYear: number;
  maturityDate: string;
  maturityLabel?: string;
  nextCallDate: string;
  subSector: SubSector;
  structureType: BondStructure;
  rating: CreditRating;
  ratingBucket: RatingBucket;
  creditTier: CreditTier;
  seniority:
    | 'Senior GPU SPV'
    | 'Mezzanine GPU SPV'
    | 'Contract-Backed SPV'
    | '1L Senior Secured'
    | 'Senior Secured'
    | 'Senior Unsecured'
    | 'Subordinated';
  issueSizeM: number;
  aiSharePct: number;
  aiShareRationale: string;
  sourceUrl: string;
  sourceCitations?: SourceCitation[];
  sources?: Partial<Record<SourcedBondField, FieldSource>>;
  basePrice: number;
  baseYtw: number;
  baseOas: number;
  duration: number;
  netLeverage: number;
  interestCoverage: number;
  collateralType: string;
  specialCovenant: string;
  gpuExposurePct: number;
  takeOrPayCoveragePct: number;
  covenantScore: number;
  unrestrictedSubLeakageRisk: 'Low' | 'Moderate' | 'Elevated' | 'High';
  haircutRecoveryBasePct: number;
  haircutRecoveryStressPct: number;
  projectSummary: string;
  volatility: number;
  cakeLayer: CakeLayer;
  structureBucket: TerminalStructureBucket;
  recourseLabel: string;
  debtToAssetPct: number;
  lastVerified?: string;
  asOf?: string;
  cik?: string | null;
}

export function formatBondCoupon(bond: Pick<BondStatic, 'coupon' | 'couponDisplay'>): string {
  if (bond.couponDisplay && bond.couponDisplay.trim().length > 0) {
    return bond.couponDisplay;
  }
  return `${bond.coupon.toFixed(3).replace(/0$/, '')}%`;
}

export function formatAiShareBadgeLabel(aiSharePct: number): string {
  if (aiSharePct === 100) {
    return 'Desk Estimate — 100% Pure-Play AI';
  }
  return `Desk Estimate — ${aiSharePct}% AI Capex Share`;
}

export const FILING_SOURCE_DATE_DEFINITION =
  'the date of the document the figures come from (filing period end, pricing date or press report), not the date the row was checked.';

export function isBondStale(
  bond: Pick<BondStatic, 'asOf' | 'pricingDate' | 'dealStatus'>,
  referenceDate: Date = new Date()
): boolean {
  if ((bond.dealStatus ?? 'Closed') !== 'Closed') return false;
  const sourceDate = bond.asOf?.trim() || bond.pricingDate?.trim();
  if (!sourceDate) return false;
  const parsed = Date.parse(`${sourceDate}T00:00:00Z`);
  if (Number.isNaN(parsed)) return false;
  const ageDays = (referenceDate.getTime() - parsed) / 86400000;
  return ageDays > 90;
}

export function formatShortAsOfDate(isoDate?: string): string {
  if (!isoDate || !isoDate.trim()) return 'Nov 30';
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim());
  if (!match) return isoDate.trim();
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const monthIdx = Number(match[2]) - 1;
  const day = Number(match[3]);
  if (monthIdx < 0 || monthIdx > 11 || Number.isNaN(day)) return isoDate.trim();
  return `${months[monthIdx]} ${day}`;
}

export interface SourceCitation {
  label: string;
  url: string;
  filed?: string;
}

export type SourceTypeLabel =
  | 'SEC Filing'
  | 'Press-Reported (Syndication — No 8-K Yet)'
  | 'Issuer / IR Disclosure';

export function getBondSourceType(
  bond: Pick<BondStatic, 'sourceUrl' | 'dealStatus'>
): SourceTypeLabel {
  if (bond.sourceUrl && bond.sourceUrl.includes('sec.gov/Archives/edgar/')) {
    return 'SEC Filing';
  }
  if (bond.dealStatus === 'Pending Syndication') {
    return 'Press-Reported (Syndication — No 8-K Yet)';
  }
  return 'Issuer / IR Disclosure';
}

export function listFilingCitations(bond: Pick<BondStatic, 'sourceCitations'>): SourceCitation[] {
  return citationList(bond.sourceCitations) ?? [];
}

export interface LiveBond extends BondStatic {
  effectiveParM: number;
  price: number;
  bidPrice: number;
  askPrice: number;
  ytw: number;
  oas: number;
  priceChange1D: number;
  oasChange1D: number;
  ytwChange1D: number;
  spreadVsBenchmark: number;
  lastTickDirection: 'up' | 'down' | 'flat';
}

export interface BenchmarkSpec {
  id: BenchmarkId;
  shortName: string;
  name: string;
  code: string;
  baseOas: number;
  baseYtw: number;
  duration: number;
  description: string;
}

export interface LiveBenchmark extends BenchmarkSpec {
  oas: number;
  ytw: number;
  oasChange1D: number;
  totalReturn1Y: number;
}

export interface HistoricalPoint {
  date: string;
  label: string;
  aiCompositeOas: number;
  aiCompositeYtw: number;
  aiCompositeReturn: number;
  iceHyOas: number;
  iceHyYtw: number;
  iceHyReturn: number;
  bbgTechOas: number;
  bbgTechYtw: number;
  bbgTechReturn: number;
  iceBbBOas: number;
  iceBbBYtw: number;
  iceBbBReturn: number;
  ust10y: number;
}

export const BENCHMARKS: BenchmarkSpec[] = [
  {
    id: 'ICE_HY',
    shortName: 'ICE BofA US HY',
    name: 'ICE BofA US High Yield Index',
    code: 'H0A0',
    baseOas: 328,
    baseYtw: 7.42,
    duration: 3.24,
    description: 'Broad US dollar below-investment-grade corporate bond benchmark.',
  },
  {
    id: 'ICE_IG',
    shortName: 'ICE BofA US IG',
    name: 'ICE BofA US Corporate IG Index',
    code: 'C0A0',
    baseOas: 88,
    baseYtw: 5.02,
    duration: 6.85,
    description: 'Broad US investment-grade corporate bond benchmark for hyperscaler & chipmakers.',
  },
  {
    id: 'BBG_HY_TECH',
    shortName: 'BBG HY Tech & Infra',
    name: 'Bloomberg US HY Technology & Infrastructure',
    code: 'LF98-T',
    baseOas: 382,
    baseYtw: 7.96,
    duration: 3.55,
    description: 'Non-investment-grade technology, compute hosting, and telecom infrastructure cohort.',
  },
  {
    id: 'ICE_BB_B',
    shortName: 'ICE BofA BB-B HY',
    name: 'ICE BofA BB-B US High Yield Index',
    code: 'H0A4',
    baseOas: 286,
    baseYtw: 7.01,
    duration: 3.38,
    description: 'Higher-quality sub-investment-grade corporate credit excluding CCC distressed tier.',
  },
];

export const UST_10Y_BASE = 4.93;
export const SOFR_BASE = 4.03;

export interface FedMacroFigures {
  reportDate: string;
  reportLabel: string;
  aiDebtIssuance2026: string;
  igSharePct: string;
  aiDebtOutstanding: string;
  big7OffBsLeases: string;
  big7TakeOrPayGuarantees: string;
  deskThesisText: string;
}

export interface MacroBenchmarksPayload {
  lastDataSync: string;
  ust10y: number;
  ust10y_as_of?: string;
  ust2y?: number;
  ust2y_as_of?: string;
  ust5y?: number;
  ust5y_as_of?: string;
  ust30y?: number;
  ust30y_as_of?: string;
  sofr: number;
  sofr_as_of?: string;
  benchmarks: BenchmarkSpec[];
  fedMacro: FedMacroFigures;
}

export const DEFAULT_MACRO_BENCHMARKS: MacroBenchmarksPayload = {
  lastDataSync: 'Nov 30, 2026',
  ust10y: UST_10Y_BASE,
  ust10y_as_of: '2026-11-30',
  sofr: SOFR_BASE,
  sofr_as_of: '2026-11-30',
  benchmarks: BENCHMARKS,
  fedMacro: {
    reportDate: 'Nov 13, 2026',
    reportLabel: 'Federal Reserve Financial Stability Report (Nov 13, 2026)',
    aiDebtIssuance2026: '$680B+',
    igSharePct: '31% of IG',
    aiDebtOutstanding: '$1.1T+',
    big7OffBsLeases: '>$1T Leases',
    big7TakeOrPayGuarantees: '>$2T Take-or-Pay / Guarantees',
    deskThesisText:
      'Advanced-computing debt hit $680B+ in 2026 (31% of IG supply), while >$3T in uncommenced leases and take-or-pay guarantees sit off Big Tech balance sheets.',
  },
};

function normalizeStructureValue(raw: unknown): BondStructure {
  if (raw === 'Senior Unsecured' || raw === 'SPV / Project-Backed' || raw === 'GPU-Collateralized') {
    return raw;
  }
  if (raw === 'GPU-Backed HY' || raw === 'GPU Lease SPV') {
    return 'GPU-Collateralized';
  }
  if (raw === 'Contract-Backed SPV') {
    return 'SPV / Project-Backed';
  }
  return 'Senior Unsecured';
}

function isSafeExternalSourceUrl(url: unknown): url is string {
  if (typeof url !== 'string' || !url.trim()) return false;
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

const RATIONALE_UNVERIFIED_100 =
  'Desk Estimate (100%): No issuer filing or release reviewed for this row states what the proceeds finance. The 100% weight is a desk estimate.';
const RATIONALE_CRWV =
  "Desk Estimate (100%): CoreWeave's Form 10-Q for the quarter ended September 30, 2026 describes the CoreWeave Cloud Platform as software and cloud services that manage AI infrastructure, including GPU clusters. The filing reports total debt principal of $47,505 million and does not state an AI-share percentage. The 100% weight is a desk estimate.";
const RATIONALE_CRWV_PENDING =
  "Desk Estimate (100%): This Nov 30, 2026 facility is still press-reported. CoreWeave's Form 10-Q for the quarter ended September 30, 2026 describes the company as a cloud platform for AI infrastructure, including GPU clusters, and does not include this unsyndicated loan. The 100% weight is a desk estimate.";
const RATIONALE_HUT =
  "Desk Estimate (100%): Hut 8's Form 10-Q for the quarter ended September 30, 2026 says the company develops energy and data-center infrastructure and is expanding it for AI and other high-performance computing, including the River Bend campus in Louisiana. The 100% weight is a desk estimate.";
const RATIONALE_CORZ =
  "Desk Estimate (100%): Core Scientific's Form 10-Q for the quarter ended September 30, 2026 says its colocation revenue is currently derived entirely from CoreWeave, a provider of HPC services, and that it is developing data-center sites. The 100% weight is a desk estimate.";
const RATIONALE_APLD =
  "Desk Estimate (100%): Applied Digital's Form 10-Q for the quarter ended August 31, 2026 describes the company as an operator of high-performance data centers and colocation for artificial intelligence, cloud, networking, and blockchain workloads. The 100% weight is a desk estimate.";
const RATIONALE_CIFR =
  "Desk Estimate (100%): Cipher Mining's Form 10-Q for the quarter ended September 30, 2026 describes bitcoin mining and high-performance compute data-center development. The 100% weight is a desk estimate.";
const RATIONALE_WULF =
  "Desk Estimate (100%): TeraWulf's Form 10-Q for the quarter ended September 30, 2026 describes the company as an owner and operator of digital infrastructure for high-performance computing and AI workloads, and for bitcoin mining. The 100% weight is a desk estimate.";
const RATIONALE_IREN =
  "Desk Estimate (100%): IREN's Form 10-Q for the quarter ended September 30, 2026 describes IREN as a vertically integrated AI Cloud platform that delivers data centers, compute, and software for AI training and inference, including GPUs. The 100% weight is a desk estimate.";
const RATIONALE_TLN =
  "Desk Estimate (100%): Talen Energy's Form 10-Q for the quarter ended September 30, 2026 discusses the Susquehanna nuclear plant and large data-center loads in PJM. It does not describe this row as a separate project bond. The 100% weight is a desk estimate.";
const RATIONALE_NBIS =
  "Desk Estimate (100%): Nebius Group's Nov 12, 2026 Form 6-K exhibit describes Nebius as an AI cloud platform spanning compute, software, and services. That exhibit does not describe this Capacity Funding BV note. The 100% weight is a desk estimate.";
const RATIONALE_HYPR =
  "Desk Estimate (100%): Blue Owl Real Estate Net Lease Trust's Sept 30, 2025 Form 10-Q says Beignet Investor LLC issued 6.581% senior secured notes due May 30, 2049 to fund a Meta-leased data-center campus. That note's amount and October 21, 2025 date are not identical to this row, so the IR link was kept. The 100% weight is a desk estimate.";
const RATIONALE_SOPP =
  "Desk Estimate (100%): Meta's June 30, 2026 Form 10-Q mentions co-developing data centers in El Paso, Texas. It does not describe this Sopaipilla note. The 100% weight is a desk estimate.";
const RATIONALE_ANTH =
  "Desk Estimate (100%): Anthropic's Nov 19, 2026 Form 424B4 is an initial public offering of Class A common stock. It does not describe this lease-SPV note. The 100% weight is a desk estimate.";
const NVDA_FY26_10K_URL =
  'https://www.sec.gov/Archives/edgar/data/1045810/000104581026000021/nvda-20260125.htm';
const NVDA_Q3_FY27_8K_URL =
  'https://www.sec.gov/Archives/edgar/data/1045810/000104581026000088/nvda-20261117.htm';
const NVDA_SOURCE_CITATIONS: SourceCitation[] = [
  { label: 'FY26 10-K', url: NVDA_FY26_10K_URL, filed: '2026-02-25' },
  { label: 'Q3 FY27 8-K', url: NVDA_Q3_FY27_8K_URL, filed: '2026-11-17' },
];
const RATIONALE_NVDA =
  "Desk Estimate (90%): Conservative floor against NVIDIA's Data Center revenue share of total revenue — FY26 89.7% (10-K); Q3 FY27 92.9% (8-K). The FY26 10-K (filed Feb 25, 2026) reports Data Center revenue of $193,737 million and total revenue of $215,938 million. The Nov 17, 2026 8-K exhibit reports Q3 FY27 Data Center revenue of $107.6 billion and total revenue of $115.8 billion. Those percentages are the printed dollar shares, rounded. Neither filing states an AI-capex percentage. The 90% weight is a desk estimate.";

const TICKER_SOURCE_METADATA: Record<
  string,
  { sourceUrl: string; aiShareRationale: string; sourceCitations?: SourceCitation[] }
> = {
  CRWV: {
    sourceUrl: 'https://www.sec.gov/Archives/edgar/data/1769628/000176962826000465/crwv-20260930.htm',
    aiShareRationale: RATIONALE_CRWV,
  },
  AMZN: {
    sourceUrl: 'https://www.sec.gov/Archives/edgar/data/1018724/000101872426000040/amzn-20260930.htm',
    aiShareRationale:
      'Desk Estimate (50%): Balances AWS AI data-center and custom-silicon capex against global e-commerce retail, logistics, and media operations.',
  },
  META: {
    sourceUrl: 'https://www.sec.gov/Archives/edgar/data/1326801/000119312526201738/d109954d424b2.htm',
    aiShareRationale:
      "Desk Estimate (65%): Reflects Meta's heavy AI training and inference cluster capex relative to its core Family of Apps social advertising business.",
  },
  ORCL: {
    sourceUrl: 'https://www.sec.gov/Archives/edgar/data/1341439/000119312526445846/d181336d424b2.htm',
    aiShareRationale:
      'Desk Estimate (65%): Reflects OCI AI GPU cluster expansion relative to legacy enterprise database, ERP, and healthcare software lines.',
  },
  GOOGL: {
    sourceUrl: 'https://www.sec.gov/Archives/edgar/data/1652044/000119312526340264/d32286d424b2.htm',
    aiShareRationale:
      'Desk Estimate (50%): Balances Google Cloud AI compute and TPU infrastructure capex against core Search, YouTube advertising, and Android.',
  },
  MSFT: {
    sourceUrl: 'https://www.sec.gov/Archives/edgar/data/789019/000119312526442618/d150456d424b2.htm',
    aiShareRationale:
      'Desk Estimate (50%): Balances Azure AI data-center capacity buildout against enterprise productivity software (Microsoft 365), Windows, and gaming.',
  },
  NVDA: {
    sourceUrl: NVDA_FY26_10K_URL,
    sourceCitations: NVDA_SOURCE_CITATIONS,
    aiShareRationale: RATIONALE_NVDA,
  },
  AVGO: {
    sourceUrl: 'https://www.sec.gov/Archives/edgar/data/1730168/000173016826000080/avgo-20260802.htm',
    aiShareRationale:
      "Desk Estimate (65%): Anchored to Broadcom's custom AI accelerator (XPU) and Tomahawk Ethernet switching semiconductor mix vs. enterprise infrastructure software.",
  },
  INTC: {
    sourceUrl: 'https://www.sec.gov/Archives/edgar/data/50863/000005086326000191/intc-20260926.htm',
    aiShareRationale:
      "Desk Estimate (55%): Anchored to Intel's advanced-node AI foundry, data-center silicon, and packaging capex share vs. legacy client PC operations.",
  },
  SNPS: {
    sourceUrl: 'https://www.sec.gov/Archives/edgar/data/883241/000088324126000025/snps-20260731.htm',
    aiShareRationale:
      "Desk Estimate (60%): Anchored to Synopsys's AI-driven EDA toolchains and hyperscaler custom-silicon IP design revenue mix.",
  },
  EQIX: {
    sourceUrl: 'https://www.sec.gov/Archives/edgar/data/1101239/000110465926122752/tm2628000-4_424b2.htm',
    aiShareRationale:
      "Desk Estimate (65%): Anchored to Equinix's xScale hyperscale AI data-center and high-density liquid-cooled colocation buildout share.",
  },
  HYPR: {
    sourceUrl: 'https://ir.blueowl.com/news-events/press-releases',
    aiShareRationale: RATIONALE_HYPR,
  },
  SOPP: {
    sourceUrl: 'https://ir.blackrock.com/news-and-events/press-releases',
    aiShareRationale: RATIONALE_SOPP,
  },
  SPCX: {
    sourceUrl: 'https://www.spacex.com/updates',
    aiShareRationale: RATIONALE_UNVERIFIED_100,
  },
  XAI: {
    sourceUrl: 'https://x.ai/news',
    aiShareRationale: RATIONALE_UNVERIFIED_100,
  },
  FLDS: {
    sourceUrl: 'https://www.fluidstack.io/news',
    aiShareRationale: RATIONALE_UNVERIFIED_100,
  },
  HUT: {
    sourceUrl: 'https://www.sec.gov/Archives/edgar/data/1964789/000119312526446146/hut-20260930.htm',
    aiShareRationale: RATIONALE_HUT,
  },
  LMBD: {
    sourceUrl: 'https://lambdalabs.com/blog',
    aiShareRationale: RATIONALE_UNVERIFIED_100,
  },
  CRSO: {
    sourceUrl: 'https://www.crusoe.ai/resources/newsroom',
    aiShareRationale: RATIONALE_UNVERIFIED_100,
  },
  NBIS: {
    sourceUrl: 'https://www.sec.gov/Archives/edgar/data/1513845/000110465926126238/nbis-20261112x6k.htm',
    aiShareRationale: RATIONALE_NBIS,
  },
  NSCL: {
    sourceUrl: 'https://www.nscale.com/news',
    aiShareRationale: RATIONALE_UNVERIFIED_100,
  },
  STGT: {
    sourceUrl: 'https://openai.com/index/announcing-the-stargate-project/',
    aiShareRationale: RATIONALE_UNVERIFIED_100,
  },
  JPTR: {
    sourceUrl: 'https://www.oracle.com/news/',
    aiShareRationale: RATIONALE_UNVERIFIED_100,
  },
  MARC: {
    sourceUrl: 'https://www.vantage-dc.com/news/',
    aiShareRationale: RATIONALE_UNVERIFIED_100,
  },
  VNTG: {
    sourceUrl: 'https://www.vantage-dc.com/news/',
    aiShareRationale: RATIONALE_UNVERIFIED_100,
  },
  CORZ: {
    sourceUrl: 'https://www.sec.gov/Archives/edgar/data/1839341/000183934126000030/core-20260930.htm',
    aiShareRationale: RATIONALE_CORZ,
  },
  APLD: {
    sourceUrl: 'https://www.sec.gov/Archives/edgar/data/1144879/000114487926000059/apld-20260831.htm',
    aiShareRationale: RATIONALE_APLD,
  },
  CIFR: {
    sourceUrl: 'https://www.sec.gov/Archives/edgar/data/1819989/000181998926000050/cifr-20260930.htm',
    aiShareRationale: RATIONALE_CIFR,
  },
  WULF: {
    sourceUrl: 'https://www.sec.gov/Archives/edgar/data/1083301/000162828026071671/wulf-20260930.htm',
    aiShareRationale: RATIONALE_WULF,
  },
  IREN: {
    sourceUrl: 'https://www.sec.gov/Archives/edgar/data/1878848/000187884826000066/iren-20260930.htm',
    aiShareRationale: RATIONALE_IREN,
  },
  TLN: {
    sourceUrl: 'https://www.sec.gov/Archives/edgar/data/1622536/000162253626000086/tln-20260930.htm',
    aiShareRationale: RATIONALE_TLN,
  },
  VRT: {
    sourceUrl: 'https://www.sec.gov/Archives/edgar/data/1674101/000162828026067893/vrt-20260930.htm',
    aiShareRationale:
      "Desk Estimate (80%): Anchored to Vertiv's data-center critical power and thermal management revenue mix.",
  },
  VST: {
    sourceUrl: 'https://www.sec.gov/Archives/edgar/data/1692819/000169281926000025/vistra-20260930.htm',
    aiShareRationale:
      "Desk Estimate (70%): Anchored to Vistra's dedicated data-center nuclear baseload and ERCOT/PJM peaker power capacity expansion vs. retail generation.",
  },
  HGRD: {
    sourceUrl: 'https://www.helionenergy.com/news/',
    aiShareRationale: RATIONALE_UNVERIFIED_100,
  },
  LUMN: {
    sourceUrl: 'https://www.sec.gov/Archives/edgar/data/18926/000001892626000073/lumn-20260930.htm',
    aiShareRationale:
      "Desk Estimate (85%): Anchored to Lumen's hyperscaler Private Connectivity Fabric (PCF) AI dark-fiber buildout share vs. legacy enterprise telecom.",
  },
  ZAYO: {
    sourceUrl: 'https://www.zayo.com/newsroom/',
    aiShareRationale:
      "Desk Estimate (80%): Anchored to Zayo's high-count metro AI cluster dark-fiber interconnect routes vs. carrier wholesale transport.",
  },
  SMCI: {
    sourceUrl: 'https://www.sec.gov/Archives/edgar/data/1375365/000137536526000027/smci-20260930.htm',
    aiShareRationale:
      "Desk Estimate (90%): Anchored to Supermicro's liquid-cooled GPU AI server rack assembly share of total data-center server revenue.",
  },
  COHR: {
    sourceUrl: 'https://www.sec.gov/Archives/edgar/data/820318/000082031826000023/iivi-20260930.htm',
    aiShareRationale:
      "Desk Estimate (75%): Anchored to Coherent's 800G/1.6T AI datacenter optical transceiver and laser fab revenue mix vs. industrial lasers.",
  },
  LITE: {
    sourceUrl: 'https://www.sec.gov/Archives/edgar/data/1633978/000162828026069615/lite-20260926.htm',
    aiShareRationale:
      "Desk Estimate (75%): Anchored to Lumentum's hyperscale AI optical networking backhaul and EML laser capacity mix vs. legacy telecom optics.",
  },
  WOLF: {
    sourceUrl: 'https://www.sec.gov/Archives/edgar/data/895419/000089541926000081/wolf-20260927.htm',
    aiShareRationale:
      "Desk Estimate (65%): Anchored to Wolfspeed's silicon-carbide high-voltage AI data-center power conversion pipeline vs. EV powertrains.",
  },
  OAI: {
    sourceUrl: 'https://openai.com/news/',
    aiShareRationale: RATIONALE_UNVERIFIED_100,
  },
  ANTH: {
    sourceUrl: 'https://www.anthropic.com/news',
    aiShareRationale: RATIONALE_ANTH,
  },
  MSTR: {
    sourceUrl: 'https://mistral.ai/news',
    aiShareRationale: RATIONALE_UNVERIFIED_100,
  },
  SSI: {
    sourceUrl: 'https://ssi.inc/',
    aiShareRationale: RATIONALE_UNVERIFIED_100,
  },
};

const TICKER_FALLBACK_DISCLOSURE_DATES: Record<string, string> = {
  SPCX: '2026-06-15',
  XAI: '2026-06-30',
  FLDS: '2026-07-15',
  HUT: '2026-09-30',
  LMBD: '2026-05-15',
  CRSO: '2026-08-20',
  NBIS: '2026-11-12',
  STGT: '2025-01-21',
  JPTR: '2026-09-18',
  MARC: '2026-06-12',
  VNTG: '2026-08-14',
  CORZ: '2026-09-30',
  APLD: '2026-08-31',
  CIFR: '2026-09-30',
  WULF: '2026-09-30',
  IREN: '2026-09-30',
  TLN: '2026-09-30',
  VRT: '2026-09-30',
  VST: '2026-09-30',
  HGRD: '2026-05-22',
  LUMN: '2026-09-30',
  ZAYO: '2026-09-30',
  SMCI: '2026-09-30',
  COHR: '2026-09-30',
  LITE: '2026-09-26',
  WOLF: '2026-09-27',
  OAI: '2026-10-02',
  ANTH: '2026-09-24',
  MSTR: '2026-09-10',
  SSI: '2026-04-14',
  NSCL: '2026-09-25',
  EQIX: '2026-11-10',
  NVDA: '2026-11-17',
  AVGO: '2026-08-02',
  INTC: '2026-09-26',
  SNPS: '2026-07-31',
};

function resolveBondAsOfDate(bond: {
  id: string;
  ticker: string;
  dealStatus?: DealStatus;
  pricingDate?: string;
  asOf?: string;
  sourceUrl?: string;
}): string {
  if (typeof bond.asOf === 'string' && bond.asOf.trim().length > 0) {
    return bond.asOf.trim();
  }
  const id = bond.id;
  const ticker = bond.ticker.toUpperCase();

  // Explicit filing / source document dates by issue family
  if (id === 'crwv-ms-mufg-gpu-32' || bond.dealStatus === 'Pending Syndication') {
    return '2026-11-30';
  }
  if (ticker === 'CRWV') {
    return '2026-09-30';
  }
  if (ticker === 'MSFT') {
    return '2026-11-04';
  }
  if (ticker === 'ORCL') {
    return id.startsWith('orcl-feb26-') ? '2026-02-04' : '2026-11-04';
  }
  if (id === 'amzn-ddtl-sofr-29') {
    return '2026-06-08';
  }
  if (ticker === 'AMZN') {
    return '2026-07-09';
  }
  if (id.startsWith('googl-feb26-')) {
    return '2026-02-13';
  }
  if (id.startsWith('googl-aug26-')) {
    return '2026-08-10';
  }
  if (id === 'hypr-blueowl-765-35') {
    return '2025-10-16';
  }
  if (id === 'sopp-meta-8125-34') {
    return '2026-07-27';
  }
  if (ticker === 'META') {
    return id === 'meta-555-36' ? '2025-10-30' : '2026-05-04';
  }

  // Remaining issues: prefer pricingDate if present, otherwise extract date from SEC URL or known disclosure date
  if (typeof bond.pricingDate === 'string' && bond.pricingDate.trim().length > 0) {
    return bond.pricingDate.trim();
  }
  if (TICKER_FALLBACK_DISCLOSURE_DATES[ticker]) {
    return TICKER_FALLBACK_DISCLOSURE_DATES[ticker];
  }
  if (typeof bond.sourceUrl === 'string') {
    const m = /-(20\d{2})(\d{2})(\d{2})/.exec(bond.sourceUrl);
    if (m) {
      return `${m[1]}-${m[2]}-${m[3]}`;
    }
  }
  return '2026-09-30';
}

function citationList(raw: unknown): SourceCitation[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const citations: SourceCitation[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const record = item as { label?: unknown; url?: unknown; filed?: unknown };
    if (typeof record.label !== 'string' || !record.label.trim()) continue;
    if (!isSafeExternalSourceUrl(record.url) || !record.url.includes('/Archives/edgar/')) continue;
    const citation: SourceCitation = { label: record.label.trim(), url: record.url.trim() };
    if (typeof record.filed === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(record.filed)) {
      citation.filed = record.filed;
    }
    citations.push(citation);
  }
  return citations.length > 0 ? citations : undefined;
}

function resolveSourceAndRationale(
  ticker: string,
  aiSharePct: number,
  _structureBucket: BondStructure,
  existingUrl?: unknown,
  existingRationale?: unknown,
  existingCitations?: unknown
): { sourceUrl: string; aiShareRationale: string; sourceCitations?: SourceCitation[] } {
  const tickerMeta = TICKER_SOURCE_METADATA[ticker.toUpperCase()];
  const sourceUrl = isSafeExternalSourceUrl(existingUrl)
    ? existingUrl.trim()
    : tickerMeta?.sourceUrl ?? 'https://www.sec.gov/edgar/searchedgar/companysearch';
  const aiShareRationale =
    typeof existingRationale === 'string' && existingRationale.trim().length > 0
      ? existingRationale.trim()
      : tickerMeta?.aiShareRationale ??
        (aiSharePct === 100
          ? RATIONALE_UNVERIFIED_100
          : `Desk Estimate (${aiSharePct}%): Weighted to AI infrastructure & data-center operating mix vs. core business lines.`);
  const sourceCitations = citationList(existingCitations) ?? tickerMeta?.sourceCitations;
  return {
    sourceUrl,
    aiShareRationale,
    ...(sourceCitations && sourceCitations.length > 0 ? { sourceCitations } : {}),
  };
}

export function parseBondsJson(raw: unknown): BondStatic[] | null {
  if (!Array.isArray(raw) || raw.length === 0) return null;
  const valid: BondStatic[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const b = item as Partial<BondStatic>;
    if (
      typeof b.id === 'string' &&
      typeof b.ticker === 'string' &&
      typeof b.issuer === 'string' &&
      typeof b.baseOas === 'number' &&
      typeof b.basePrice === 'number' &&
      typeof b.duration === 'number' &&
      typeof b.issueSizeM === 'number' &&
      typeof b.cakeLayer === 'number' &&
      typeof b.structureBucket === 'string' &&
      typeof b.debtToAssetPct === 'number'
    ) {
      const normalizedBucket = normalizeStructureValue(b.structureBucket);
      const normalizedType = normalizeStructureValue(b.structureType ?? normalizedBucket);
      const creditTier: CreditTier =
        b.creditTier === 'IG' || b.creditTier === 'HY'
          ? b.creditTier
          : b.ratingBucket === 'IG'
          ? 'IG'
          : 'HY';
      const aiSharePct =
        typeof b.aiSharePct === 'number' && Number.isFinite(b.aiSharePct)
          ? Math.max(0, Math.min(100, Math.round(b.aiSharePct)))
          : normalizedBucket === 'Senior Unsecured' && b.cakeLayer === 1
          ? 60
          : 100;
      const isFloatingRate =
        typeof b.isFloatingRate === 'boolean'
          ? b.isFloatingRate
          : typeof b.couponDisplay === 'string' && b.couponDisplay.toUpperCase().includes('SOFR');
      const oidAmortizationPct =
        typeof b.oidAmortizationPct === 'number' && Number.isFinite(b.oidAmortizationPct)
          ? b.oidAmortizationPct
          : undefined;
      const instrumentType =
        typeof b.instrumentType === 'string' && b.instrumentType.trim().length > 0
          ? b.instrumentType.trim()
          : undefined;
      const maturityLabel =
        typeof b.maturityLabel === 'string' && b.maturityLabel.trim().length > 0
          ? b.maturityLabel.trim()
          : undefined;
      const dealStatus: DealStatus =
        b.dealStatus === 'Pending Syndication' ? 'Pending Syndication' : 'Closed';
      const lastVerified =
        typeof b.lastVerified === 'string' && b.lastVerified.trim().length > 0
          ? b.lastVerified.trim()
          : undefined;
      const { sourceUrl, aiShareRationale, sourceCitations } = resolveSourceAndRationale(
        b.ticker,
        aiSharePct,
        normalizedBucket,
        b.sourceUrl,
        b.aiShareRationale,
        (item as { sourceCitations?: unknown }).sourceCitations
      );
      const asOf = resolveBondAsOfDate({
        id: b.id,
        ticker: b.ticker,
        dealStatus,
        pricingDate: b.pricingDate,
        asOf: b.asOf,
        sourceUrl,
      });
      const cik =
        b.cik === null
          ? null
          : typeof b.cik === 'string' && b.cik.trim().length > 0
          ? b.cik.trim()
          : undefined;
      valid.push({
        ...(item as Record<string, unknown>),
        ...(b as BondStatic),
        structureType: normalizedType,
        structureBucket: normalizedBucket,
        creditTier,
        dealStatus,
        aiSharePct,
        aiShareRationale,
        sourceUrl,
        ...(sourceCitations ? { sourceCitations } : {}),
        isFloatingRate,
        ...(instrumentType !== undefined ? { instrumentType } : {}),
        ...(maturityLabel !== undefined ? { maturityLabel } : {}),
        ...(oidAmortizationPct !== undefined ? { oidAmortizationPct } : {}),
        ...(lastVerified !== undefined ? { lastVerified } : {}),
        asOf,
        ...(cik !== undefined ? { cik } : {}),
      });
    }
  }
  return valid.length > 0 ? valid : null;
}

export function parseMacroBenchmarksJson(raw: unknown): MacroBenchmarksPayload | null {
  if (!raw || typeof raw !== 'object') return null;
  const rawRecord = raw as Record<string, unknown>;
  const data = raw as Partial<MacroBenchmarksPayload>;
  const ust10y =
    typeof data.ust10y === 'number' && Number.isFinite(data.ust10y)
      ? data.ust10y
      : DEFAULT_MACRO_BENCHMARKS.ust10y;
  const sofr =
    typeof data.sofr === 'number' && Number.isFinite(data.sofr)
      ? data.sofr
      : DEFAULT_MACRO_BENCHMARKS.sofr;
  const ust10y_as_of =
    typeof data.ust10y_as_of === 'string' && data.ust10y_as_of.trim().length > 0
      ? data.ust10y_as_of.trim()
      : DEFAULT_MACRO_BENCHMARKS.ust10y_as_of;
  const ust2y =
    typeof data.ust2y === 'number' && Number.isFinite(data.ust2y) ? data.ust2y : undefined;
  const ust2y_as_of =
    typeof data.ust2y_as_of === 'string' && data.ust2y_as_of.trim().length > 0
      ? data.ust2y_as_of.trim()
      : undefined;
  const ust5y =
    typeof data.ust5y === 'number' && Number.isFinite(data.ust5y) ? data.ust5y : undefined;
  const ust5y_as_of =
    typeof data.ust5y_as_of === 'string' && data.ust5y_as_of.trim().length > 0
      ? data.ust5y_as_of.trim()
      : undefined;
  const ust30y =
    typeof data.ust30y === 'number' && Number.isFinite(data.ust30y) ? data.ust30y : undefined;
  const ust30y_as_of =
    typeof data.ust30y_as_of === 'string' && data.ust30y_as_of.trim().length > 0
      ? data.ust30y_as_of.trim()
      : undefined;
  const sofr_as_of =
    typeof data.sofr_as_of === 'string' && data.sofr_as_of.trim().length > 0
      ? data.sofr_as_of.trim()
      : DEFAULT_MACRO_BENCHMARKS.sofr_as_of;
  const lastDataSync =
    typeof data.lastDataSync === 'string' && data.lastDataSync.trim().length > 0
      ? data.lastDataSync.trim()
      : DEFAULT_MACRO_BENCHMARKS.lastDataSync;

  const incomingBenchmarks = Array.isArray(data.benchmarks) ? data.benchmarks : [];
  const mergedBenchmarks: BenchmarkSpec[] = BENCHMARKS.map((fallback) => {
    const found = incomingBenchmarks.find(
      (b): b is BenchmarkSpec =>
        Boolean(b) &&
        typeof b === 'object' &&
        (b as BenchmarkSpec).id === fallback.id &&
        typeof (b as BenchmarkSpec).baseOas === 'number' &&
        typeof (b as BenchmarkSpec).baseYtw === 'number'
    );
    return found ? { ...fallback, ...found } : fallback;
  });

  const incomingFed =
    data.fedMacro && typeof data.fedMacro === 'object'
      ? (data.fedMacro as Partial<FedMacroFigures>)
      : {};
  const fedMacro: FedMacroFigures = {
    ...(data.fedMacro && typeof data.fedMacro === 'object'
      ? (data.fedMacro as unknown as Record<string, unknown>)
      : {}),
    reportDate:
      typeof incomingFed.reportDate === 'string' && incomingFed.reportDate.trim()
        ? incomingFed.reportDate.trim()
        : DEFAULT_MACRO_BENCHMARKS.fedMacro.reportDate,
    reportLabel:
      typeof incomingFed.reportLabel === 'string' && incomingFed.reportLabel.trim()
        ? incomingFed.reportLabel.trim()
        : DEFAULT_MACRO_BENCHMARKS.fedMacro.reportLabel,
    aiDebtIssuance2026:
      typeof incomingFed.aiDebtIssuance2026 === 'string' && incomingFed.aiDebtIssuance2026.trim()
        ? incomingFed.aiDebtIssuance2026.trim()
        : DEFAULT_MACRO_BENCHMARKS.fedMacro.aiDebtIssuance2026,
    igSharePct:
      typeof incomingFed.igSharePct === 'string' && incomingFed.igSharePct.trim()
        ? incomingFed.igSharePct.trim()
        : DEFAULT_MACRO_BENCHMARKS.fedMacro.igSharePct,
    aiDebtOutstanding:
      typeof incomingFed.aiDebtOutstanding === 'string' && incomingFed.aiDebtOutstanding.trim()
        ? incomingFed.aiDebtOutstanding.trim()
        : DEFAULT_MACRO_BENCHMARKS.fedMacro.aiDebtOutstanding,
    big7OffBsLeases:
      typeof incomingFed.big7OffBsLeases === 'string' && incomingFed.big7OffBsLeases.trim()
        ? incomingFed.big7OffBsLeases.trim()
        : DEFAULT_MACRO_BENCHMARKS.fedMacro.big7OffBsLeases,
    big7TakeOrPayGuarantees:
      typeof incomingFed.big7TakeOrPayGuarantees === 'string' &&
      incomingFed.big7TakeOrPayGuarantees.trim()
        ? incomingFed.big7TakeOrPayGuarantees.trim()
        : DEFAULT_MACRO_BENCHMARKS.fedMacro.big7TakeOrPayGuarantees,
    deskThesisText:
      typeof incomingFed.deskThesisText === 'string' && incomingFed.deskThesisText.trim()
        ? incomingFed.deskThesisText.trim()
        : DEFAULT_MACRO_BENCHMARKS.fedMacro.deskThesisText,
  };

  return {
    ...rawRecord,
    lastDataSync,
    ust10y,
    ...(ust10y_as_of !== undefined ? { ust10y_as_of } : {}),
    ...(ust2y !== undefined ? { ust2y } : {}),
    ...(ust2y_as_of !== undefined ? { ust2y_as_of } : {}),
    ...(ust5y !== undefined ? { ust5y } : {}),
    ...(ust5y_as_of !== undefined ? { ust5y_as_of } : {}),
    ...(ust30y !== undefined ? { ust30y } : {}),
    ...(ust30y_as_of !== undefined ? { ust30y_as_of } : {}),
    sofr,
    ...(sofr_as_of !== undefined ? { sofr_as_of } : {}),
    benchmarks: mergedBenchmarks,
    fedMacro,
  };
}

type RawBondStatic = Omit<
  BondStatic,
  | 'cakeLayer'
  | 'structureBucket'
  | 'recourseLabel'
  | 'debtToAssetPct'
  | 'creditTier'
  | 'aiSharePct'
  | 'sourceUrl'
  | 'aiShareRationale'
> & {
  sourceUrl?: string;
  aiShareRationale?: string;
};

const RAW_AI_BOND_UNIVERSE: RawBondStatic[] = [
  // =========================================================================
  // 1. GPU FINANCING SPVs (SpaceX Saturn, xAI Colossus, Fluidstack)
  // =========================================================================
  {
    id: 'spcx-saturn-8375-30',
    ticker: 'SPCX',
    issuer: 'SpaceX Saturn Funding Trust (GPU SPV)',
    cusip: '80414SAA2',
    coupon: 8.375,
    maturityYear: 2030,
    maturityDate: '2030-06-15',
    nextCallDate: '2028-06-15',
    subSector: 'GPU Financing SPVs',
    structureType: 'GPU-Collateralized',
    rating: 'BB+',
    ratingBucket: 'BB',
    seniority: 'Senior GPU SPV',
    issueSizeM: 4500,
    basePrice: 100.4,
    baseYtw: 8.26,
    baseOas: 412,
    duration: 2.95,
    netLeverage: 3.9,
    interestCoverage: 3.7,
    collateralType: 'Bankruptcy-Remote SPV Holding Nvidia Blackwell/Rubin GPUs + SpaceX Lease',
    specialCovenant: 'No-Orbit Terrestrial Collateral Clause + Hell-or-High-Water Lease Payments',
    gpuExposurePct: 98,
    takeOrPayCoveragePct: 100,
    covenantScore: 8.7,
    unrestrictedSubLeakageRisk: 'Low',
    haircutRecoveryBasePct: 84,
    haircutRecoveryStressPct: 62,
    projectSummary:
      'Apollo/Goldman-arranged bankruptcy-remote GPU equipment trust leasing massive Nvidia AI processor clusters to SpaceX under non-cancellable hell-or-high-water terms, with an explicit covenant barring collateral chips from orbital launch.',
    volatility: 0.92,
  },
  {
    id: 'spcx-gpu-mezz-9625-31',
    ticker: 'SPCX',
    issuer: 'SpaceX Terrestrial GPU Mezzanine SPV',
    cusip: '80414SAB0',
    coupon: 9.625,
    maturityYear: 2031,
    maturityDate: '2031-03-15',
    nextCallDate: '2028-09-15',
    subSector: 'GPU Financing SPVs',
    structureType: 'GPU-Collateralized',
    rating: 'B+',
    ratingBucket: 'B',
    seniority: 'Mezzanine GPU SPV',
    issueSizeM: 2200,
    basePrice: 98.15,
    baseYtw: 10.14,
    baseOas: 600,
    duration: 3.24,
    netLeverage: 4.9,
    interestCoverage: 2.7,
    collateralType: 'Junior Tranche Lien on SpaceX Terrestrial AI Compute Clusters & Lease Waterfall',
    specialCovenant: 'No-Orbit Restriction + Cash Sweep Trigger if Residual LTV > 72%',
    gpuExposurePct: 97,
    takeOrPayCoveragePct: 96,
    covenantScore: 7.5,
    unrestrictedSubLeakageRisk: 'Low',
    haircutRecoveryBasePct: 69,
    haircutRecoveryStressPct: 44,
    projectSummary:
      'Subordinated high-yield mezzanine tranche sitting behind senior Saturn Trust GPU notes, capturing wide spread carry on SpaceX AI hardware buildout with strict Earth-bound physical repossession rights.',
    volatility: 1.24,
  },
  {
    id: 'xai-colossus2-950-30',
    ticker: 'XAI',
    issuer: 'xAI Colossus 2 GPU Funding SPV',
    cusip: '98377KAA6',
    coupon: 9.5,
    maturityYear: 2030,
    maturityDate: '2030-08-01',
    nextCallDate: '2028-02-01',
    subSector: 'GPU Financing SPVs',
    structureType: 'GPU-Collateralized',
    rating: 'B+',
    ratingBucket: 'B',
    seniority: 'Senior GPU SPV',
    issueSizeM: 3000,
    basePrice: 97.9,
    baseYtw: 10.18,
    baseOas: 604,
    duration: 2.88,
    netLeverage: 5.0,
    interestCoverage: 2.5,
    collateralType: 'Memphis Colossus 2 Nvidia GB200 NVL72 Supercluster + Hell-or-High-Water Lease',
    specialCovenant: 'Mandatory GPU Maintenance Reserve + Accelerated Amortization Schedule',
    gpuExposurePct: 96,
    takeOrPayCoveragePct: 94,
    covenantScore: 7.6,
    unrestrictedSubLeakageRisk: 'Moderate',
    haircutRecoveryBasePct: 77,
    haircutRecoveryStressPct: 52,
    projectSummary:
      'Structured asset-backed debt vehicle financing xAI’s Memphis Colossus 2 supercomputer expansion via bankruptcy-remote silicon ownership and 5-year lease-to-own payments.',
    volatility: 1.28,
  },
  {
    id: 'xai-memphis-10875-31',
    ticker: 'XAI',
    issuer: 'xAI Memphis Compute Mezzanine Notes',
    cusip: '98377KAB4',
    coupon: 10.875,
    maturityYear: 2031,
    maturityDate: '2031-08-01',
    nextCallDate: '2028-08-01',
    subSector: 'GPU Financing SPVs',
    structureType: 'GPU-Collateralized',
    rating: 'B-',
    ratingBucket: 'B',
    seniority: 'Mezzanine GPU SPV',
    issueSizeM: 1500,
    basePrice: 94.6,
    baseYtw: 12.42,
    baseOas: 828,
    duration: 3.16,
    netLeverage: 5.9,
    interestCoverage: 1.9,
    collateralType: 'Second-Lien Silicon Residual Value & Subordinated Lease Cash Flows',
    specialCovenant: 'PIK Toggle Option (Up to 2 Semiannual Periods) + Equity Cure Cap',
    gpuExposurePct: 98,
    takeOrPayCoveragePct: 86,
    covenantScore: 5.6,
    unrestrictedSubLeakageRisk: 'Elevated',
    haircutRecoveryBasePct: 59,
    haircutRecoveryStressPct: 34,
    projectSummary:
      'High-beta mezzanine tranche financing auxiliary cooling, networking switches, and secondary GPU tranches for xAI’s Memphis campus buildout.',
    volatility: 1.58,
  },
  {
    id: 'flds-gpu-10125-29',
    ticker: 'FLDS',
    issuer: 'Fluidstack Blackwell Cluster ABS',
    cusip: '34386PAA9',
    coupon: 10.125,
    maturityYear: 2029,
    maturityDate: '2029-11-15',
    nextCallDate: '2027-11-15',
    subSector: 'GPU Financing SPVs',
    structureType: 'GPU-Collateralized',
    rating: 'B-',
    ratingBucket: 'B',
    seniority: 'Senior GPU SPV',
    issueSizeM: 900,
    basePrice: 95.75,
    baseYtw: 11.72,
    baseOas: 758,
    duration: 2.46,
    netLeverage: 5.4,
    interestCoverage: 2.1,
    collateralType: 'Ring-Fenced Blackwell GPU Pods + Frontier AI Lab Reserved-Compute Contracts',
    specialCovenant: 'DSCR Cash Trap at 1.25x + Replacement Lessee Step-In Rights',
    gpuExposurePct: 95,
    takeOrPayCoveragePct: 82,
    covenantScore: 6.7,
    unrestrictedSubLeakageRisk: 'Moderate',
    haircutRecoveryBasePct: 72,
    haircutRecoveryStressPct: 47,
    projectSummary:
      'Asset-backed GPU financing SPV backed by multi-year AI model training contracts across tier-3 European and US data center halls.',
    volatility: 1.42,
  },

  // =========================================================================
  // 2. NEOCLOUD COMPUTE (CoreWeave $51,805M Pro-Forma: $47,505M Sept 30, 2026 Form 10-Q + $4,300M Nov 30, 2026 DDTL IV-V)
  // =========================================================================
  {
    id: 'crwv-ms-mufg-gpu-32',
    ticker: 'CRWV',
    issuer: 'CoreWeave Financing DDTL IV-V, LLC',
    cusip: '21873VAD8',
    coupon: 7.23,
    couponDisplay: 'SOFR + 325 bps',
    isFloatingRate: true,
    dealStatus: 'Pending Syndication',
    oid: '98.50–99.00',
    oidAmortizationPct: 0.69,
    pricingDate: '2026-11-30',
    maturityYear: 2032,
    maturityDate: '2032-12-01',
    nextCallDate: '2028-12-01',
    subSector: 'GPU Financing SPVs',
    structureType: 'GPU-Collateralized',
    rating: 'Expected IG',
    ratingBucket: 'IG',
    seniority: 'Senior GPU SPV',
    issueSizeM: 4300,
    basePrice: 98.75,
    baseYtw: 7.92,
    baseOas: 325,
    duration: 4.65,
    netLeverage: 4.1,
    interestCoverage: 3.5,
    collateralType:
      'Standalone Ring-Fenced Nvidia GPUs Deployed Under Meta Dalton, GA Data-Center Contract (SOFR + 3.25% · 98.50–99.00 OID · Pending Syndication)',
    specialCovenant:
      'Expected IG · Pending Syndication (Nov 30, 2026 Launch) · Pro-Forma Stacked Above $47,505M Q3 10-Q Reported Debt ($51,805M Pro-Forma Total) · Meta Dalton Lockbox',
    gpuExposurePct: 98,
    takeOrPayCoveragePct: 100,
    covenantScore: 8.6,
    unrestrictedSubLeakageRisk: 'Low',
    haircutRecoveryBasePct: 86,
    haircutRecoveryStressPct: 64,
    projectSummary:
      '$4,300M 6-year standalone GPU-backed syndicated loan (CoreWeave Financing DDTL IV-V, LLC) currently Pending Syndication (launched Nov 30, 2026 at floating SOFR + 3.25%, 98.50–99.00 OID, ~7.92% YTW, Expected IG), backstopped by Nvidia GPUs deployed under Meta’s Dalton, GA data-center contract and shown pro-forma atop CoreWeave’s $47,505M Q3 2026 Form 10-Q reported debt ($51,805M pro-forma).',
    volatility: 0.85,
    sourceUrl: 'https://pitchbook.com/news/articles/coreweave-launches-4-3b-leveraged-loan-to-finance-gpus',
    aiShareRationale: RATIONALE_CRWV_PENDING,
  },
  {
    id: 'crwv-ddtl-40-flt-32',
    ticker: 'CRWV',
    issuer: 'CoreWeave DDTL 4.0 — Floating Tranche (Non-Recourse)',
    cusip: '21873VAG1',
    coupon: 6.23,
    couponDisplay: 'SOFR + 2.25%',
    isFloatingRate: true,
    pricingDate: '2026-03-31',
    maturityYear: 2032,
    maturityDate: '2032-03-31',
    maturityLabel: '2032-03',
    nextCallDate: '2028-09-30',
    subSector: 'GPU Financing SPVs',
    structureType: 'GPU-Collateralized',
    rating: 'BB+',
    ratingBucket: 'BB',
    seniority: 'Senior GPU SPV',
    issueSizeM: 2200,
    basePrice: 99.65,
    baseYtw: 6.23,
    baseOas: 225,
    duration: 3.55,
    netLeverage: 4.3,
    interestCoverage: 3.2,
    collateralType:
      'Non-Recourse Ring-Fenced DDTL 4.0 Floating Tranche ($2,200M Drawn of $4,583M Total DDTL 4.0 Drawn / $8,500M Cap · BB+ / Ba2 · SOFR + 2.25% · Due 2032-03)',
    specialCovenant:
      'Strictly Non-Recourse to CoreWeave Parent (CCAC VIII / MUFG Admin Agent) · Direct Hyperscaler Offtake Lockbox',
    gpuExposurePct: 96,
    takeOrPayCoveragePct: 95,
    covenantScore: 8.2,
    unrestrictedSubLeakageRisk: 'Low',
    haircutRecoveryBasePct: 83,
    haircutRecoveryStressPct: 60,
    projectSummary:
      '$2,200M floating-rate tranche (SOFR + 2.25%, 225 bps spread, maturing March 2032, BB+ / Ba2) of CoreWeave’s $4,583M drawn non-recourse DDTL 4.0 GPU-collateralized facility ($8,500M total capacity) per Note 10 of CoreWeave’s Sept 30, 2026 Form 10-Q.',
    volatility: 0.94,
    sourceUrl: 'https://www.sec.gov/Archives/edgar/data/1769628/000176962826000465/crwv-20260930.htm',
    aiShareRationale: RATIONALE_CRWV,
  },
  {
    id: 'crwv-ddtl-40-fix-32',
    ticker: 'CRWV',
    issuer: 'CoreWeave DDTL 4.0 — Fixed Tranche (Non-Recourse)',
    cusip: '21873VAX4',
    coupon: 6.15,
    couponDisplay: 'UST + 2.00% (~6.15%)',
    isFloatingRate: false,
    pricingDate: '2026-03-31',
    maturityYear: 2032,
    maturityDate: '2032-03-31',
    maturityLabel: '2032-03',
    nextCallDate: '2028-09-30',
    subSector: 'GPU Financing SPVs',
    structureType: 'GPU-Collateralized',
    rating: 'BB+',
    ratingBucket: 'BB',
    seniority: 'Senior GPU SPV',
    issueSizeM: 2383,
    basePrice: 99.75,
    baseYtw: 6.15,
    baseOas: 200,
    duration: 4.35,
    netLeverage: 4.3,
    interestCoverage: 3.2,
    collateralType:
      'Non-Recourse Ring-Fenced DDTL 4.0 Fixed Tranche ($2,383M Drawn of $4,583M Total DDTL 4.0 Drawn / $8,500M Cap · BB+ / Ba2 · UST + 2.00% (~6.15%) · Due 2032-03)',
    specialCovenant:
      'Strictly Non-Recourse to CoreWeave Parent (CCAC VIII / MUFG Admin Agent) · Fixed-Rate Treasury + 2.00% Pricing · Direct Hyperscaler Offtake Lockbox',
    gpuExposurePct: 96,
    takeOrPayCoveragePct: 95,
    covenantScore: 8.2,
    unrestrictedSubLeakageRisk: 'Low',
    haircutRecoveryBasePct: 83,
    haircutRecoveryStressPct: 60,
    projectSummary:
      '$2,383M fixed-rate tranche (UST + 2.00% / ~6.15%, 200 bps spread, maturing March 2032, BB+ / Ba2) of CoreWeave’s $4,583M drawn non-recourse DDTL 4.0 GPU-collateralized facility ($8,500M total capacity) per Note 10 of CoreWeave’s Sept 30, 2026 Form 10-Q.',
    volatility: 0.92,
    sourceUrl: 'https://www.sec.gov/Archives/edgar/data/1769628/000176962826000465/crwv-20260930.htm',
    aiShareRationale: RATIONALE_CRWV,
  },
  {
    id: 'crwv-ddtl-50-31',
    ticker: 'CRWV',
    issuer: 'CoreWeave DDTL 5.0 Facility',
    cusip: '21873VAH9',
    coupon: 8.48,
    couponDisplay: 'SOFR + 4.50%',
    isFloatingRate: true,
    pricingDate: '2026-05-31',
    maturityYear: 2031,
    maturityDate: '2031-11-30',
    nextCallDate: '2028-11-30',
    subSector: 'Neocloud Compute',
    structureType: 'GPU-Collateralized',
    rating: 'BB+',
    ratingBucket: 'BB',
    seniority: 'Senior GPU SPV',
    issueSizeM: 2749,
    basePrice: 99.15,
    baseYtw: 8.48,
    baseOas: 450,
    duration: 3.45,
    netLeverage: 4.7,
    interestCoverage: 2.8,
    collateralType:
      'DDTL 5.0 GPU-Collateralized Facility ($2,749M Drawn of $3,100M Committed Capacity · BB+ / Ba2 · Floating SOFR + 4.50% / 450 bps · Due Nov 2031)',
    specialCovenant:
      'Contracted Backlog Coverage Floor >= 1.45x Drawn Principal + Quarterly Amortization Sweep · Due Nov 2031',
    gpuExposurePct: 95,
    takeOrPayCoveragePct: 88,
    covenantScore: 7.7,
    unrestrictedSubLeakageRisk: 'Moderate',
    haircutRecoveryBasePct: 78,
    haircutRecoveryStressPct: 54,
    projectSummary:
      '$2,749M drawn (out of $3,100M committed capacity) under CoreWeave’s DDTL 5.0 floating-rate GPU-collateralized facility priced at SOFR + 4.50% (450 bps spread, ~9% effective rate, maturing November 2031, BB+ / Ba2) per Note 10 of CoreWeave’s Sept 30, 2026 Form 10-Q.',
    volatility: 1.08,
    sourceUrl: 'https://www.sec.gov/Archives/edgar/data/1769628/000176962826000465/crwv-20260930.htm',
    aiShareRationale: RATIONALE_CRWV,
  },
  {
    id: 'crwv-ddtl-55-31',
    ticker: 'CRWV',
    issuer: 'CoreWeave DDTL 5.5 Facility',
    cusip: '21873VAA4',
    coupon: 9.48,
    couponDisplay: 'SOFR + 5.50%',
    isFloatingRate: true,
    pricingDate: '2026-08-31',
    maturityYear: 2031,
    maturityDate: '2031-09-30',
    nextCallDate: '2028-09-30',
    subSector: 'Neocloud Compute',
    structureType: 'GPU-Collateralized',
    rating: 'BB+',
    ratingBucket: 'BB',
    seniority: 'Senior GPU SPV',
    issueSizeM: 1555,
    basePrice: 98.65,
    baseYtw: 9.48,
    baseOas: 550,
    duration: 3.45,
    netLeverage: 4.8,
    interestCoverage: 2.6,
    collateralType:
      'DDTL 5.5 GPU-Collateralized Facility ($1,555M Drawn of $2,600M Total Capacity · BB+ / Ba2 · Term SOFR + 5.50% / 550 bps · Due Sep 2031)',
    specialCovenant:
      'Contracted Backlog Floor >= 1.4x Drawn Principal + Anti-Priming Supermajority · Due Sep 2031',
    gpuExposurePct: 94,
    takeOrPayCoveragePct: 86,
    covenantScore: 7.6,
    unrestrictedSubLeakageRisk: 'Moderate',
    haircutRecoveryBasePct: 77,
    haircutRecoveryStressPct: 53,
    projectSummary:
      '$1,555M drawn (out of $2,600M total capacity) under CoreWeave’s DDTL 5.5 floating-rate GPU-collateralized facility priced at Term SOFR + 5.50% (550 bps spread, ~11% effective rate, maturing September 2031, BB+ / Ba2) per Note 10 of CoreWeave’s Sept 30, 2026 Form 10-Q.',
    volatility: 1.15,
    sourceUrl: 'https://www.sec.gov/Archives/edgar/data/1769628/000176962826000465/crwv-20260930.htm',
    aiShareRationale: RATIONALE_CRWV,
  },
  {
    id: 'crwv-ddtl-10-28',
    ticker: 'CRWV',
    issuer: 'CoreWeave DDTL 1.0 Facility',
    cusip: '21873VAB2',
    coupon: 15.0,
    couponDisplay: '~15.0% (10-Q eff. rate)',
    pricingDate: '2023-08-03',
    maturityYear: 2028,
    maturityDate: '2028-03-31',
    nextCallDate: '2027-03-31',
    subSector: 'Neocloud Compute',
    structureType: 'GPU-Collateralized',
    rating: 'BB-',
    ratingBucket: 'BB',
    seniority: 'Senior GPU SPV',
    issueSizeM: 1139,
    basePrice: 101.25,
    baseYtw: 12.45,
    baseOas: 831,
    duration: 1.2,
    netLeverage: 4.9,
    interestCoverage: 2.5,
    collateralType:
      'DDTL 1.0 Amortizing GPU-Collateralized Facility ($1,139M Principal · 15% Eff. Rate · Due Mar 2028 per Q3 2026 Form 10-Q)',
    specialCovenant:
      'First-Lien Legacy Hopper GPU Fleet & Customer Contract Receivables Lockbox · Amortizing Through Mar 2028',
    gpuExposurePct: 96,
    takeOrPayCoveragePct: 88,
    covenantScore: 7.4,
    unrestrictedSubLeakageRisk: 'Moderate',
    haircutRecoveryBasePct: 76,
    haircutRecoveryStressPct: 48,
    projectSummary:
      '$1,139M remaining principal under CoreWeave’s legacy DDTL 1.0 GPU-collateralized facility (15% effective interest rate, maturing March 2028) per Note 10 of CoreWeave’s Sept 30, 2026 Form 10-Q.',
    volatility: 1.28,
    sourceUrl: 'https://www.sec.gov/Archives/edgar/data/1769628/000176962826000465/crwv-20260930.htm',
    aiShareRationale: RATIONALE_CRWV,
  },
  {
    id: 'crwv-ddtl-20-30',
    ticker: 'CRWV',
    issuer: 'CoreWeave DDTL 2.0 Facility',
    cusip: '21873VAC0',
    coupon: 11.0,
    couponDisplay: '~11.0% (10-Q eff. rate)',
    pricingDate: '2024-05-17',
    maturityYear: 2030,
    maturityDate: '2030-08-31',
    nextCallDate: '2027-08-31',
    subSector: 'Neocloud Compute',
    structureType: 'GPU-Collateralized',
    rating: 'BB-',
    ratingBucket: 'BB',
    seniority: 'Senior GPU SPV',
    issueSizeM: 2796,
    basePrice: 100.4,
    baseYtw: 10.62,
    baseOas: 648,
    duration: 2.75,
    netLeverage: 4.9,
    interestCoverage: 2.6,
    collateralType:
      'DDTL 2.0 GPU-Collateralized Facility ($2,796M Principal · 11% Eff. Rate · Due Aug 2030 per Q3 2026 Form 10-Q)',
    specialCovenant:
      'First-Lien Pledged GPU Clusters & Contracted Hyperscaler Cash-Flow Sweep · Amortizing Through Aug 2030',
    gpuExposurePct: 95,
    takeOrPayCoveragePct: 87,
    covenantScore: 7.5,
    unrestrictedSubLeakageRisk: 'Moderate',
    haircutRecoveryBasePct: 77,
    haircutRecoveryStressPct: 51,
    projectSummary:
      '$2,796M outstanding principal under CoreWeave’s DDTL 2.0 GPU-collateralized facility (11% effective interest rate, maturing August 2030) per Note 10 of CoreWeave’s Sept 30, 2026 Form 10-Q.',
    volatility: 1.2,
    sourceUrl: 'https://www.sec.gov/Archives/edgar/data/1769628/000176962826000465/crwv-20260930.htm',
    aiShareRationale: RATIONALE_CRWV,
  },
  {
    id: 'crwv-ddtl-21-31',
    ticker: 'CRWV',
    issuer: 'CoreWeave DDTL 2.1 Facility',
    cusip: '21873VAE6',
    coupon: 9.0,
    couponDisplay: '~9.0% (10-Q eff. rate)',
    pricingDate: '2025-03-31',
    maturityYear: 2031,
    maturityDate: '2031-03-31',
    nextCallDate: '2028-03-31',
    subSector: 'Neocloud Compute',
    structureType: 'GPU-Collateralized',
    rating: 'BB',
    ratingBucket: 'BB',
    seniority: 'Senior GPU SPV',
    issueSizeM: 2494,
    basePrice: 99.45,
    baseYtw: 9.02,
    baseOas: 488,
    duration: 3.15,
    netLeverage: 4.8,
    interestCoverage: 2.7,
    collateralType:
      'DDTL 2.1 Incremental GPU-Collateralized Facility ($2,494M Principal · 9% Eff. Rate · Due Mar 2031 per Q3 2026 Form 10-Q)',
    specialCovenant:
      'First-Lien Blackwell / H200 GPU Cluster Collateral + Minimum Contracted Backlog Coverage Covenant',
    gpuExposurePct: 95,
    takeOrPayCoveragePct: 88,
    covenantScore: 7.6,
    unrestrictedSubLeakageRisk: 'Moderate',
    haircutRecoveryBasePct: 78,
    haircutRecoveryStressPct: 53,
    projectSummary:
      '$2,494M outstanding principal under CoreWeave’s DDTL 2.1 GPU-collateralized facility (9% effective interest rate, maturing March 2031) per Note 10 of CoreWeave’s Sept 30, 2026 Form 10-Q.',
    volatility: 1.12,
    sourceUrl: 'https://www.sec.gov/Archives/edgar/data/1769628/000176962826000465/crwv-20260930.htm',
    aiShareRationale: RATIONALE_CRWV,
  },
  {
    id: 'crwv-ddtl-30-30',
    ticker: 'CRWV',
    issuer: 'CoreWeave DDTL 3.0 Facility',
    cusip: '21873VAF3',
    coupon: 9.0,
    couponDisplay: '~9.0% (10-Q eff. rate)',
    pricingDate: '2025-08-31',
    maturityYear: 2030,
    maturityDate: '2030-08-31',
    nextCallDate: '2028-02-28',
    subSector: 'Neocloud Compute',
    structureType: 'GPU-Collateralized',
    rating: 'BB',
    ratingBucket: 'BB',
    seniority: 'Senior GPU SPV',
    issueSizeM: 2323,
    basePrice: 99.5,
    baseYtw: 9.05,
    baseOas: 491,
    duration: 2.85,
    netLeverage: 4.8,
    interestCoverage: 2.7,
    collateralType:
      'DDTL 3.0 GPU-Collateralized Facility ($2,323M Principal · 9% Eff. Rate · Due Aug 2030 per Q3 2026 Form 10-Q)',
    specialCovenant:
      'First-Lien Pledged Blackwell Clusters + Recourse Parent Guaranty & Contracted Lease Waterfall',
    gpuExposurePct: 95,
    takeOrPayCoveragePct: 88,
    covenantScore: 7.6,
    unrestrictedSubLeakageRisk: 'Moderate',
    haircutRecoveryBasePct: 78,
    haircutRecoveryStressPct: 53,
    projectSummary:
      '$2,323M outstanding principal under CoreWeave’s DDTL 3.0 GPU-collateralized facility (9% effective interest rate, maturing August 2030) per Note 10 of CoreWeave’s Sept 30, 2026 Form 10-Q.',
    volatility: 1.12,
    sourceUrl: 'https://www.sec.gov/Archives/edgar/data/1769628/000176962826000465/crwv-20260930.htm',
    aiShareRationale: RATIONALE_CRWV,
  },
  {
    id: 'crwv-sn-925-30',
    ticker: 'CRWV',
    issuer: 'CoreWeave 9.250% Senior Notes due 2030',
    cusip: '21873VAN6',
    coupon: 9.25,
    pricingDate: '2025-05-21',
    maturityYear: 2030,
    maturityDate: '2030-06-01',
    nextCallDate: '2027-06-01',
    subSector: 'Neocloud Compute',
    structureType: 'Senior Unsecured',
    rating: 'B+',
    ratingBucket: 'B',
    seniority: 'Senior Unsecured',
    issueSizeM: 2000,
    basePrice: 94.8,
    baseYtw: 10.95,
    baseOas: 681,
    duration: 2.85,
    netLeverage: 5.3,
    interestCoverage: 2.3,
    collateralType:
      'Senior Unsecured Corporate Notes ($2,000M Principal · 9.250% Coupon / 10% Eff. Rate · Due Jun 2030 per Q3 2026 Form 10-Q)',
    specialCovenant:
      'High-Yield Unsecured Parent Indenture · Structurally Subordinated to Subsidiary GPU DDTL Facilities',
    gpuExposurePct: 92,
    takeOrPayCoveragePct: 82,
    covenantScore: 6.1,
    unrestrictedSubLeakageRisk: 'Elevated',
    haircutRecoveryBasePct: 60,
    haircutRecoveryStressPct: 35,
    projectSummary:
      '$2,000M CoreWeave 9.250% Senior Unsecured Notes due June 2030 (10% effective rate) per Note 10 of CoreWeave’s Sept 30, 2026 Form 10-Q.',
    volatility: 1.48,
    sourceUrl: 'https://www.sec.gov/Archives/edgar/data/1769628/000176962826000465/crwv-20260930.htm',
    aiShareRationale: RATIONALE_CRWV,
  },
  {
    id: 'crwv-sn-900-31',
    ticker: 'CRWV',
    issuer: 'CoreWeave 9.000% Senior Notes due 2031',
    cusip: '21873VAP1',
    coupon: 9.0,
    pricingDate: '2025-07-25',
    maturityYear: 2031,
    maturityDate: '2031-02-01',
    nextCallDate: '2028-02-01',
    subSector: 'Neocloud Compute',
    structureType: 'Senior Unsecured',
    rating: 'B+',
    ratingBucket: 'B',
    seniority: 'Senior Unsecured',
    issueSizeM: 1750,
    basePrice: 93.6,
    baseYtw: 10.92,
    baseOas: 678,
    duration: 3.35,
    netLeverage: 5.3,
    interestCoverage: 2.3,
    collateralType:
      'Senior Unsecured Corporate Notes ($1,750M Principal · 9.000% Coupon / 10% Eff. Rate · Due Feb 2031 per Q3 2026 Form 10-Q)',
    specialCovenant:
      'High-Yield Unsecured Parent Indenture · Structurally Subordinated to Subsidiary GPU DDTL Facilities',
    gpuExposurePct: 92,
    takeOrPayCoveragePct: 82,
    covenantScore: 6.1,
    unrestrictedSubLeakageRisk: 'Elevated',
    haircutRecoveryBasePct: 60,
    haircutRecoveryStressPct: 35,
    projectSummary:
      '$1,750M CoreWeave 9.000% Senior Unsecured Notes due February 2031 (10% effective rate) per Note 10 of CoreWeave’s Sept 30, 2026 Form 10-Q.',
    volatility: 1.5,
    sourceUrl: 'https://www.sec.gov/Archives/edgar/data/1769628/000176962826000465/crwv-20260930.htm',
    aiShareRationale: RATIONALE_CRWV,
  },
  {
    id: 'crwv-sn-975-31',
    ticker: 'CRWV',
    issuer: 'CoreWeave 9.750% Senior Notes due 2031',
    cusip: '21873VAQ9',
    coupon: 9.75,
    pricingDate: '2026-04-15',
    maturityYear: 2031,
    maturityDate: '2031-10-01',
    nextCallDate: '2028-10-01',
    subSector: 'Neocloud Compute',
    structureType: 'Senior Unsecured',
    rating: 'B+',
    ratingBucket: 'B',
    seniority: 'Senior Unsecured',
    issueSizeM: 2750,
    basePrice: 95.1,
    baseYtw: 11.08,
    baseOas: 694,
    duration: 3.72,
    netLeverage: 5.3,
    interestCoverage: 2.3,
    collateralType:
      'Senior Unsecured Corporate Notes ($2,750M Principal · 9.750% Coupon / 10% Eff. Rate · Issued Apr 2026, Due Oct 2031)',
    specialCovenant:
      'High-Yield Unsecured Parent Indenture · Structurally Subordinated to Subsidiary GPU DDTL Facilities',
    gpuExposurePct: 92,
    takeOrPayCoveragePct: 82,
    covenantScore: 6.0,
    unrestrictedSubLeakageRisk: 'Elevated',
    haircutRecoveryBasePct: 59,
    haircutRecoveryStressPct: 34,
    projectSummary:
      '$2,750M CoreWeave 9.750% Senior Unsecured Notes issued April 2026 and maturing October 2031 (10% effective rate) per Note 10 of CoreWeave’s Sept 30, 2026 Form 10-Q.',
    volatility: 1.52,
    sourceUrl: 'https://www.sec.gov/Archives/edgar/data/1769628/000176962826000465/crwv-20260930.htm',
    aiShareRationale: RATIONALE_CRWV,
  },
  {
    id: 'crwv-sn-9625-32',
    ticker: 'CRWV',
    issuer: 'CoreWeave 9.625% Senior Notes due 2032',
    cusip: '21873VAR7',
    coupon: 9.625,
    pricingDate: '2026-06-15',
    maturityYear: 2032,
    maturityDate: '2032-07-01',
    nextCallDate: '2029-07-01',
    subSector: 'Neocloud Compute',
    structureType: 'Senior Unsecured',
    rating: 'B+',
    ratingBucket: 'B',
    seniority: 'Senior Unsecured',
    issueSizeM: 1250,
    basePrice: 94.15,
    baseYtw: 11.05,
    baseOas: 691,
    duration: 4.18,
    netLeverage: 5.3,
    interestCoverage: 2.3,
    collateralType:
      'Senior Unsecured Corporate Notes ($1,250M Principal · 9.625% Coupon / 10% Eff. Rate · Issued Jun 2026, Due Jul 2032)',
    specialCovenant:
      'High-Yield Unsecured Parent Indenture · Structurally Subordinated to Subsidiary GPU DDTL Facilities',
    gpuExposurePct: 92,
    takeOrPayCoveragePct: 82,
    covenantScore: 6.0,
    unrestrictedSubLeakageRisk: 'Elevated',
    haircutRecoveryBasePct: 59,
    haircutRecoveryStressPct: 34,
    projectSummary:
      '$1,250M CoreWeave 9.625% Senior Unsecured Notes issued June 2026 and maturing July 2032 (10% effective rate) per Note 10 of CoreWeave’s Sept 30, 2026 Form 10-Q.',
    volatility: 1.54,
    sourceUrl: 'https://www.sec.gov/Archives/edgar/data/1769628/000176962826000465/crwv-20260930.htm',
    aiShareRationale: RATIONALE_CRWV,
  },
  {
    id: 'crwv-sn-eur-32',
    ticker: 'CRWV',
    issuer: 'CoreWeave 2032 EUR Senior Notes (8.500%, USD Equiv.)',
    cusip: 'XS3091842600',
    coupon: 8.5,
    couponDisplay: '8.500% EUR (€2.0B)',
    pricingDate: '2026-06-15',
    maturityYear: 2032,
    maturityDate: '2032-07-01',
    nextCallDate: '2029-07-01',
    subSector: 'Neocloud Compute',
    structureType: 'Senior Unsecured',
    rating: 'B+',
    ratingBucket: 'B',
    seniority: 'Senior Unsecured',
    issueSizeM: 2272,
    basePrice: 93.4,
    baseYtw: 10.12,
    baseOas: 598,
    duration: 4.25,
    netLeverage: 5.3,
    interestCoverage: 2.3,
    collateralType:
      'Senior Unsecured EUR Notes (€2,000M / $2,272M USD Equiv. · 8.50% Coupon / 9% Eff. Rate · Cross-Currency Swapped · Due Jul 2032)',
    specialCovenant:
      'Euro-Denominated Unsecured Parent Notes Hedged via Cross-Currency Interest Rate Swaps (Q3 2026 Form 10-Q)',
    gpuExposurePct: 92,
    takeOrPayCoveragePct: 82,
    covenantScore: 6.0,
    unrestrictedSubLeakageRisk: 'Elevated',
    haircutRecoveryBasePct: 59,
    haircutRecoveryStressPct: 34,
    projectSummary:
      '$2,272M USD-equivalent (€2,000M face, cross-currency swapped) CoreWeave 8.500% EUR Senior Unsecured Notes issued June 2026 and maturing July 2032 (9% effective rate) per Note 10 of CoreWeave’s Sept 30, 2026 Form 10-Q.',
    volatility: 1.5,
    sourceUrl: 'https://www.sec.gov/Archives/edgar/data/1769628/000176962826000465/crwv-20260930.htm',
    aiShareRationale: RATIONALE_CRWV,
  },
  {
    id: 'crwv-conv-175-31',
    ticker: 'CRWV',
    issuer: 'CoreWeave 2031 Convertible Senior Notes',
    cusip: '21873VAJ5',
    coupon: 1.75,
    instrumentType: 'Convertible Notes',
    pricingDate: '2025-12-01',
    maturityYear: 2031,
    maturityDate: '2031-12-01',
    nextCallDate: '2028-12-05',
    subSector: 'Neocloud Compute',
    structureType: 'Senior Unsecured',
    rating: 'B',
    ratingBucket: 'B',
    seniority: 'Senior Unsecured',
    issueSizeM: 2588,
    basePrice: 97.1,
    baseYtw: 9.25,
    baseOas: 511,
    duration: 3.45,
    netLeverage: 5.5,
    interestCoverage: 2.2,
    collateralType:
      'Senior Unsecured Convertible Notes ($2,588M Principal · 2% Eff. Rate · Due Dec 2031 per Q3 2026 Form 10-Q)',
    specialCovenant: 'Convertible Notes · Make-Whole Conversion Table + Structural Subordination to GPU DDTLs',
    gpuExposurePct: 93,
    takeOrPayCoveragePct: 80,
    covenantScore: 5.6,
    unrestrictedSubLeakageRisk: 'Elevated',
    haircutRecoveryBasePct: 54,
    haircutRecoveryStressPct: 29,
    projectSummary:
      '$2,588M CoreWeave Convertible Senior Notes due December 2031 (2% effective interest rate) per Note 10 of CoreWeave’s Sept 30, 2026 Form 10-Q.',
    volatility: 1.52,
    sourceUrl: 'https://www.sec.gov/Archives/edgar/data/1769628/000176962826000465/crwv-20260930.htm',
    aiShareRationale: RATIONALE_CRWV,
  },
  {
    id: 'crwv-conv-175-32',
    ticker: 'CRWV',
    issuer: 'CoreWeave 1.750% Convertible Senior Notes due 2032',
    cusip: '21873VAL0',
    coupon: 1.75,
    instrumentType: 'Convertible Notes',
    pricingDate: '2026-04-30',
    maturityYear: 2032,
    maturityDate: '2032-10-15',
    nextCallDate: '2029-10-20',
    subSector: 'Neocloud Compute',
    structureType: 'Senior Unsecured',
    rating: 'B',
    ratingBucket: 'B',
    seniority: 'Senior Unsecured',
    issueSizeM: 4000,
    basePrice: 96.25,
    baseYtw: 9.44,
    baseOas: 530,
    duration: 3.85,
    netLeverage: 5.5,
    interestCoverage: 2.2,
    collateralType: 'Senior Unsecured Convertible Notes ($4,000M Principal · 1.750% Coupon / 2% Eff. · Issued Apr 2026, Due Oct 2032)',
    specialCovenant: 'Convertible Notes · Make-Whole Conversion Table + Structural Subordination to GPU DDTLs',
    gpuExposurePct: 93,
    takeOrPayCoveragePct: 80,
    covenantScore: 5.6,
    unrestrictedSubLeakageRisk: 'Elevated',
    haircutRecoveryBasePct: 54,
    haircutRecoveryStressPct: 29,
    projectSummary:
      '$4,000M CoreWeave 1.750% fixed-rate Convertible Senior Notes issued April 2026 and maturing October 2032 (2% effective rate) per Note 10 of CoreWeave’s Sept 30, 2026 Form 10-Q.',
    volatility: 1.55,
    sourceUrl: 'https://www.sec.gov/Archives/edgar/data/1769628/000176962826000465/crwv-20260930.htm',
    aiShareRationale: RATIONALE_CRWV,
  },
  {
    id: 'crwv-conv-2875-33',
    ticker: 'CRWV',
    issuer: 'CoreWeave 2.875% Convertible Senior Notes due 2033',
    cusip: '21873VAM8',
    coupon: 2.875,
    instrumentType: 'Convertible Notes',
    pricingDate: '2026-09-15',
    maturityYear: 2033,
    maturityDate: '2033-04-15',
    nextCallDate: '2030-04-20',
    subSector: 'Neocloud Compute',
    structureType: 'Senior Unsecured',
    rating: 'B',
    ratingBucket: 'B',
    seniority: 'Senior Unsecured',
    issueSizeM: 4200,
    basePrice: 95.8,
    baseYtw: 9.74,
    baseOas: 560,
    duration: 4.35,
    netLeverage: 5.5,
    interestCoverage: 2.1,
    collateralType: 'Senior Unsecured Convertible Notes ($4,200M Principal · 2.875% Coupon / 3% Eff. · Issued Sep 2026, Due Apr 2033)',
    specialCovenant: 'Convertible Notes · Make-Whole Conversion Table + Structural Subordination to GPU DDTLs',
    gpuExposurePct: 93,
    takeOrPayCoveragePct: 80,
    covenantScore: 5.5,
    unrestrictedSubLeakageRisk: 'Elevated',
    haircutRecoveryBasePct: 53,
    haircutRecoveryStressPct: 28,
    projectSummary:
      '$4,200M CoreWeave 2.875% fixed-rate Convertible Senior Notes issued September 2026 and maturing April 2033 (3% effective rate) per Note 10 of CoreWeave’s Sept 30, 2026 Form 10-Q.',
    volatility: 1.6,
    sourceUrl: 'https://www.sec.gov/Archives/edgar/data/1769628/000176962826000465/crwv-20260930.htm',
    aiShareRationale: RATIONALE_CRWV,
  },
  {
    id: 'crwv-rcf-29',
    ticker: 'CRWV',
    issuer: 'CoreWeave Revolving Credit Facility ($2.5B Cap · Drawn)',
    cusip: '21873VAS5',
    coupon: 7.0,
    couponDisplay: '7% Eff. (RCF Drawn)',
    isFloatingRate: true,
    instrumentType: 'Bank Facility',
    pricingDate: '2026-09-30',
    maturityYear: 2029,
    maturityDate: '2029-11-30',
    nextCallDate: '2027-11-30',
    subSector: 'Neocloud Compute',
    structureType: 'Senior Unsecured',
    rating: 'BB',
    ratingBucket: 'BB',
    seniority: '1L Senior Secured',
    issueSizeM: 1200,
    basePrice: 99.6,
    baseYtw: 7.12,
    baseOas: 314,
    duration: 2.4,
    netLeverage: 4.7,
    interestCoverage: 2.8,
    collateralType:
      'Senior Secured Revolving Credit Facility ($1,200M Drawn + $546M Letters of Credit / $754M Available on $2,500M Cap · Due Nov 2029)',
    specialCovenant:
      'Bank Syndicate Revolving Credit Facility · Liquidity & Minimum Availability Covenants (Q3 2026 Form 10-Q)',
    gpuExposurePct: 90,
    takeOrPayCoveragePct: 86,
    covenantScore: 7.8,
    unrestrictedSubLeakageRisk: 'Low',
    haircutRecoveryBasePct: 81,
    haircutRecoveryStressPct: 58,
    projectSummary:
      '$1,200M drawn balance under CoreWeave’s $2,500M Revolving Credit Facility maturing November 2029 (7% effective interest rate; $546M letters of credit and $754M remaining availability as of Sept 30, 2026) per Note 10 of CoreWeave’s Q3 2026 Form 10-Q.',
    volatility: 0.88,
    sourceUrl: 'https://www.sec.gov/Archives/edgar/data/1769628/000176962826000465/crwv-20260930.htm',
    aiShareRationale: RATIONALE_CRWV,
  },
  {
    id: 'crwv-oem-equip-rec-30',
    ticker: 'CRWV',
    issuer: 'CoreWeave OEM & Software Financing (Recourse)',
    cusip: '21873VAK2',
    coupon: 9.75,
    couponDisplay: '10% Eff. (OEM Recourse)',
    instrumentType: 'OEM / Equipment Financing',
    pricingDate: '2026-09-30',
    maturityYear: 2030,
    maturityDate: '2030-07-31',
    maturityLabel: 'Dec 2026–Jul 2030',
    nextCallDate: '2027-06-30',
    subSector: 'Neocloud Compute',
    structureType: 'GPU-Collateralized',
    rating: 'BB-',
    ratingBucket: 'BB',
    seniority: '1L Senior Secured',
    issueSizeM: 6891,
    basePrice: 99.2,
    baseYtw: 9.85,
    baseOas: 571,
    duration: 1.85,
    netLeverage: 4.8,
    interestCoverage: 2.7,
    collateralType:
      'Recourse OEM & Software License Financing Arrangements ($6,891M Principal · 10% Eff. Rate · Maturing Dec 2026–Jul 2030)',
    specialCovenant:
      'Purchase-Money Security Interest on Financed OEM GPU Racks, Networking Hardware & Software Licenses (Parent Recourse)',
    gpuExposurePct: 92,
    takeOrPayCoveragePct: 88,
    covenantScore: 7.5,
    unrestrictedSubLeakageRisk: 'Low',
    haircutRecoveryBasePct: 78,
    haircutRecoveryStressPct: 54,
    projectSummary:
      '$6,891M recourse OEM & software license financing arrangements (10% effective rate, maturing Dec 2026–Jul 2030) per Note 10 of CoreWeave’s Sept 30, 2026 Form 10-Q.',
    volatility: 0.96,
    sourceUrl: 'https://www.sec.gov/Archives/edgar/data/1769628/000176962826000465/crwv-20260930.htm',
    aiShareRationale: RATIONALE_CRWV,
  },
  {
    id: 'crwv-oem-equip-nr-28',
    ticker: 'CRWV',
    issuer: 'CoreWeave OEM & Software Financing (Non-Recourse)',
    cusip: '21873VAT3',
    coupon: 8.9,
    couponDisplay: '9% Eff. (OEM Non-Recourse)',
    instrumentType: 'OEM / Equipment Financing',
    pricingDate: '2026-09-30',
    maturityYear: 2028,
    maturityDate: '2028-08-31',
    maturityLabel: 'Oct 2026–Aug 2028',
    nextCallDate: '2027-03-31',
    subSector: 'Neocloud Compute',
    structureType: 'GPU-Collateralized',
    rating: 'BB-',
    ratingBucket: 'BB',
    seniority: 'Senior GPU SPV',
    issueSizeM: 770,
    basePrice: 99.4,
    baseYtw: 9.02,
    baseOas: 488,
    duration: 1.25,
    netLeverage: 4.6,
    interestCoverage: 2.9,
    collateralType:
      'Non-Recourse OEM & Software License Financing Arrangements ($770M Principal · 9% Eff. Rate · Maturing Oct 2026–Aug 2028)',
    specialCovenant:
      'Ring-Fenced Subsidiary Non-Recourse Equipment Purchase-Money Financing (No Parent Debt-Service Guarantee)',
    gpuExposurePct: 94,
    takeOrPayCoveragePct: 89,
    covenantScore: 7.7,
    unrestrictedSubLeakageRisk: 'Low',
    haircutRecoveryBasePct: 80,
    haircutRecoveryStressPct: 56,
    projectSummary:
      '$770M non-recourse OEM & software license financing arrangements (9% effective rate, maturing Oct 2026–Aug 2028) per Note 10 of CoreWeave’s Sept 30, 2026 Form 10-Q.',
    volatility: 0.92,
    sourceUrl: 'https://www.sec.gov/Archives/edgar/data/1769628/000176962826000465/crwv-20260930.htm',
    aiShareRationale: RATIONALE_CRWV,
  },
  {
    id: 'crwv-magnetar-29',
    ticker: 'CRWV',
    issuer: 'CoreWeave Magnetar Loan (MagAI Ventures)',
    cusip: '21873VAU0',
    coupon: 12.0,
    couponDisplay: '12% Eff. (Magnetar)',
    pricingDate: '2026-06-30',
    maturityYear: 2029,
    maturityDate: '2029-01-31',
    nextCallDate: '2027-01-31',
    subSector: 'Neocloud Compute',
    structureType: 'Senior Unsecured',
    rating: 'B+',
    ratingBucket: 'B',
    seniority: 'Senior Unsecured',
    issueSizeM: 195,
    basePrice: 100.0,
    baseYtw: 12.0,
    baseOas: 786,
    duration: 1.9,
    netLeverage: 5.3,
    interestCoverage: 2.3,
    collateralType:
      'Recourse Magnetar Loan ($195M Remaining Carrying Obligation after June 2026 $100M Partial Settlement · 12% Eff. Rate · Due Jan 2029)',
    specialCovenant:
      'MagAI Ventures Capacity Agreement Refundable Deposit & Redemption Premium Accretion Schedule (Q3 2026 Form 10-Q)',
    gpuExposurePct: 92,
    takeOrPayCoveragePct: 82,
    covenantScore: 6.2,
    unrestrictedSubLeakageRisk: 'Moderate',
    haircutRecoveryBasePct: 62,
    haircutRecoveryStressPct: 38,
    projectSummary:
      '$195M remaining Magnetar Loan obligation (12% effective interest rate, maturing January 2029, following June 2026 $100M partial settlement to MagAI Ventures) completing the exact $47,505M Q3 2026 Form 10-Q debt schedule.',
    volatility: 1.35,
    sourceUrl: 'https://www.sec.gov/Archives/edgar/data/1769628/000176962826000465/crwv-20260930.htm',
    aiShareRationale: RATIONALE_CRWV,
  },
  {
    id: 'hut-cloud-10375-30',
    ticker: 'HUT',
    issuer: 'Hut 8 AI Infrastructure Unsecured Notes',
    cusip: '44812JAA5',
    coupon: 10.375,
    maturityYear: 2030,
    maturityDate: '2030-09-15',
    nextCallDate: '2028-03-15',
    subSector: 'Neocloud Compute',
    structureType: 'Senior Unsecured',
    rating: 'B-',
    ratingBucket: 'B',
    seniority: 'Senior Unsecured',
    issueSizeM: 650,
    basePrice: 92.6,
    baseYtw: 12.88,
    baseOas: 874,
    duration: 2.98,
    netLeverage: 5.5,
    interestCoverage: 1.9,
    collateralType: 'Unsecured Corporate Obligation Backing GPU-as-a-Service & Energy Sites',
    specialCovenant: 'General Debt Basket Flexibility for Project-Level JV Financing',
    gpuExposurePct: 68,
    takeOrPayCoveragePct: 64,
    covenantScore: 5.3,
    unrestrictedSubLeakageRisk: 'Elevated',
    haircutRecoveryBasePct: 55,
    haircutRecoveryStressPct: 31,
    projectSummary:
      'Corporate high-yield senior unsecured bond funding Hut 8’s transition into managed GPU clusters and power-first AI compute hosting.',
    volatility: 1.58,
  },
  {
    id: 'lmbd-9875-29',
    ticker: 'LMBD',
    issuer: 'Lambda Compute Finance LLC',
    cusip: '51327KAA8',
    coupon: 9.875,
    maturityYear: 2029,
    maturityDate: '2029-09-15',
    nextCallDate: '2027-09-15',
    subSector: 'Neocloud Compute',
    structureType: 'GPU-Collateralized',
    rating: 'B-',
    ratingBucket: 'B',
    seniority: '1L Senior Secured',
    issueSizeM: 850,
    basePrice: 96.25,
    baseYtw: 11.15,
    baseOas: 701,
    duration: 2.52,
    netLeverage: 5.2,
    interestCoverage: 2.2,
    collateralType: '1L Lien on Colocated GPU Compute Pods & Reserved-Instance Receivables',
    specialCovenant: 'Minimum Liquidity Covenant ($150M) + Quarterly GPU Valuation Audit',
    gpuExposurePct: 89,
    takeOrPayCoveragePct: 71,
    covenantScore: 6.2,
    unrestrictedSubLeakageRisk: 'Moderate',
    haircutRecoveryBasePct: 68,
    haircutRecoveryStressPct: 42,
    projectSummary:
      'On-demand and reserved enterprise AI training clusters across tier-3 US colocation sites.',
    volatility: 1.35,
  },
  {
    id: 'crso-1025-30',
    ticker: 'CRSO',
    issuer: 'Crusoe Energy & AI Compute',
    cusip: '22876MAA3',
    coupon: 10.25,
    maturityYear: 2030,
    maturityDate: '2030-03-15',
    nextCallDate: '2028-03-15',
    subSector: 'Neocloud Compute',
    structureType: 'SPV / Project-Backed',
    rating: 'B-',
    ratingBucket: 'B',
    seniority: 'Contract-Backed SPV',
    issueSizeM: 750,
    basePrice: 94.9,
    baseYtw: 11.78,
    baseOas: 764,
    duration: 2.86,
    netLeverage: 5.6,
    interestCoverage: 1.9,
    collateralType: 'Abilene AI Campus Leasehold + Behind-the-Meter Generation Assets',
    specialCovenant: 'Construction Milestone Escrow Release + Power Delivery Guarantee',
    gpuExposurePct: 74,
    takeOrPayCoveragePct: 81,
    covenantScore: 6.5,
    unrestrictedSubLeakageRisk: 'Moderate',
    haircutRecoveryBasePct: 71,
    haircutRecoveryStressPct: 46,
    projectSummary:
      'Vertically integrated energy-first AI data centers pairing stranded natural gas and wind power with GPU compute.',
    volatility: 1.4,
  },
  {
    id: 'nbis-875-28',
    ticker: 'NBIS',
    issuer: 'Nebius Capacity Funding BV',
    cusip: '63909BAA7',
    coupon: 8.75,
    maturityYear: 2028,
    maturityDate: '2028-12-01',
    nextCallDate: '2027-06-01',
    subSector: 'Neocloud Compute',
    structureType: 'Senior Unsecured',
    rating: 'BB-',
    ratingBucket: 'BB',
    seniority: 'Senior Secured',
    issueSizeM: 1100,
    basePrice: 100.65,
    baseYtw: 8.42,
    baseOas: 428,
    duration: 1.92,
    netLeverage: 3.4,
    interestCoverage: 3.8,
    collateralType: 'Owned Nordic Data Center Real Estate + Sovereign AI Cloud Receivables',
    specialCovenant: 'Strict Restricted Payment Blocker + Net Leverage Maintenance < 4.25x',
    gpuExposurePct: 82,
    takeOrPayCoveragePct: 68,
    covenantScore: 7.9,
    unrestrictedSubLeakageRisk: 'Low',
    haircutRecoveryBasePct: 82,
    haircutRecoveryStressPct: 61,
    projectSummary:
      'European and US custom-built full-stack AI compute facilities anchored by low-cost hydroelectric cooling.',
    volatility: 0.9,
  },

  // =========================================================================
  // 3. AI DATA CENTERS (Contract-Backed Mega-SPVs: Beignet, Sopaipilla, Stargate, Project Jupiter, Meridian Arc)
  // =========================================================================
  {
    id: 'sopp-meta-8125-34',
    ticker: 'SOPP',
    issuer: 'Sopaipilla Investor LLC (Meta El Paso SPV)',
    cusip: '83578PAA1',
    coupon: 7.534,
    pricingDate: '2026-07-27',
    maturityYear: 2048,
    maturityDate: '2048-11-30',
    nextCallDate: '2034-11-30',
    subSector: 'AI Data Centers',
    structureType: 'SPV / Project-Backed',
    rating: 'A+',
    ratingBucket: 'IG',
    seniority: 'Contract-Backed SPV',
    issueSizeM: 12600,
    basePrice: 102.95,
    baseYtw: 7.24,
    baseOas: 310,
    duration: 11.85,
    netLeverage: 5.2,
    interestCoverage: 3.4,
    collateralType:
      'El Paso AI Campus (BlackRock GIP/HPS 80% / Meta 20% JV) + Meta Lease & Residual Value Guarantee',
    specialCovenant:
      'Placed Jul 27, 2026 · Matures Nov 30, 2048 · Bankruptcy-Remote Lockbox + Meta Lease & RVG',
    gpuExposurePct: 12,
    takeOrPayCoveragePct: 100,
    covenantScore: 9.0,
    unrestrictedSubLeakageRisk: 'Low',
    haircutRecoveryBasePct: 91,
    haircutRecoveryStressPct: 77,
    projectSummary:
      '$12.6B S&P A+ off-balance-sheet project finance SPV (Sopaipilla Investor LLC) placed Jul 27, 2026 and maturing Nov 30, 2048 under an 80% BlackRock GIP/HPS and 20% Meta JV financing the El Paso AI campus, backstopped by Meta lease payments and a residual-value guarantee.',
    volatility: 0.75,
  },
  {
    id: 'stgt-abilene-9375-32',
    ticker: 'STGT',
    issuer: 'Stargate Abilene 1.2GW Campus SPV',
    cusip: '85239KAA7',
    coupon: 9.375,
    maturityYear: 2032,
    maturityDate: '2032-06-01',
    nextCallDate: '2029-06-01',
    subSector: 'AI Data Centers',
    structureType: 'SPV / Project-Backed',
    rating: 'B+',
    ratingBucket: 'B',
    seniority: 'Contract-Backed SPV',
    issueSizeM: 3200,
    basePrice: 97.4,
    baseYtw: 10.02,
    baseOas: 588,
    duration: 4.18,
    netLeverage: 5.1,
    interestCoverage: 2.4,
    collateralType: '1.2GW Abilene TX Hyperscale AI Campus + Long-Term Stargate Compute Offtake',
    specialCovenant: 'Phase-Gated Construction Drawdowns + 12-Month Debt Service Reserve Account',
    gpuExposurePct: 28,
    takeOrPayCoveragePct: 91,
    covenantScore: 7.4,
    unrestrictedSubLeakageRisk: 'Moderate',
    haircutRecoveryBasePct: 78,
    haircutRecoveryStressPct: 57,
    projectSummary:
      'Contract-backed project finance bond funding Abilene Texas gigawatt-scale AI training halls linked to Stargate network infrastructure buildout.',
    volatility: 1.22,
  },
  {
    id: 'jptr-nm-10625-31',
    ticker: 'JPTR',
    issuer: 'Project Jupiter New Mexico AI Campus SPV',
    cusip: '48206MAA3',
    coupon: 10.625,
    maturityYear: 2031,
    maturityDate: '2031-09-15',
    nextCallDate: '2028-09-15',
    subSector: 'AI Data Centers',
    structureType: 'SPV / Project-Backed',
    rating: 'B-',
    ratingBucket: 'B',
    seniority: 'Contract-Backed SPV',
    issueSizeM: 1650,
    basePrice: 90.85,
    baseYtw: 13.28,
    baseOas: 914,
    duration: 3.45,
    netLeverage: 6.1,
    interestCoverage: 1.7,
    collateralType: 'New Mexico AI Campus SPV + Behind-the-Meter Natural Gas Generation Assets',
    specialCovenant: 'Power Force-Majeure Cure Window (180 Days) + Delayed Completion Step-Up (+100 bps)',
    gpuExposurePct: 20,
    takeOrPayCoveragePct: 79,
    covenantScore: 5.8,
    unrestrictedSubLeakageRisk: 'Elevated',
    haircutRecoveryBasePct: 64,
    haircutRecoveryStressPct: 39,
    projectSummary:
      'High-yield contract-backed SPV project bond experiencing secondary repricing amid behind-the-meter power permitting friction and construction timeline scrutiny.',
    volatility: 1.78,
  },
  {
    id: 'marc-indiana-8875-32',
    ticker: 'MARC',
    issuer: 'Meridian Arc Indiana 430MW Campus SPV',
    cusip: '58958RAA4',
    coupon: 8.875,
    maturityYear: 2032,
    maturityDate: '2032-11-15',
    nextCallDate: '2029-05-15',
    subSector: 'AI Data Centers',
    structureType: 'SPV / Project-Backed',
    rating: 'BB-',
    ratingBucket: 'BB',
    seniority: 'Contract-Backed SPV',
    issueSizeM: 2850,
    basePrice: 99.1,
    baseYtw: 9.08,
    baseOas: 494,
    duration: 4.36,
    netLeverage: 4.6,
    interestCoverage: 2.9,
    collateralType: '430MW Indiana Powered-Shell Campus + 15-Year Single-Tenant AI Lease',
    specialCovenant: 'Direct Tenant Rent Lockbox + Mandatory Cash Sweep if DSCR < 1.30x',
    gpuExposurePct: 16,
    takeOrPayCoveragePct: 94,
    covenantScore: 7.9,
    unrestrictedSubLeakageRisk: 'Low',
    haircutRecoveryBasePct: 83,
    haircutRecoveryStressPct: 65,
    projectSummary:
      'Flagship single-site high-yield project bond financing a 430MW Midwest liquid-cooled AI campus supported by an institutional 15-year lease commitment.',
    volatility: 0.96,
  },
  {
    id: 'vntg-7875-31',
    ticker: 'VNTG',
    issuer: 'Vantage AI Campus Escrow',
    cusip: '92211PAA1',
    coupon: 7.875,
    maturityYear: 2031,
    maturityDate: '2031-06-15',
    nextCallDate: '2028-06-15',
    subSector: 'AI Data Centers',
    structureType: 'SPV / Project-Backed',
    rating: 'BB',
    ratingBucket: 'BB',
    seniority: 'Contract-Backed SPV',
    issueSizeM: 1800,
    basePrice: 101.2,
    baseYtw: 7.56,
    baseOas: 342,
    duration: 3.74,
    netLeverage: 4.1,
    interestCoverage: 3.4,
    collateralType: 'Fee-Simple Campus Land, Powered Shells & IG Tenant Leases (12y WALT)',
    specialCovenant: 'Ring-Fenced Lease Waterfall + 75% Supermajority Anti-Priming Vote',
    gpuExposurePct: 18,
    takeOrPayCoveragePct: 95,
    covenantScore: 8.3,
    unrestrictedSubLeakageRisk: 'Low',
    haircutRecoveryBasePct: 89,
    haircutRecoveryStressPct: 74,
    projectSummary:
      '400MW hyperscale AI campus buildout across Northern Virginia and Ohio with investment-grade anchor leases.',
    volatility: 0.72,
  },
  {
    id: 'corz-9125-29',
    ticker: 'CORZ',
    issuer: 'Core Scientific AI Hosting Holdings',
    cusip: '21874AAA9',
    coupon: 9.125,
    maturityYear: 2029,
    maturityDate: '2029-07-15',
    nextCallDate: '2027-07-15',
    subSector: 'AI Data Centers',
    structureType: 'SPV / Project-Backed',
    rating: 'B',
    ratingBucket: 'B',
    seniority: '1L Senior Secured',
    issueSizeM: 1150,
    basePrice: 97.85,
    baseYtw: 9.94,
    baseOas: 580,
    duration: 2.54,
    netLeverage: 4.4,
    interestCoverage: 2.7,
    collateralType: '590MW Energized HPC Hosting Campuses + 12-Year Contracted Neocloud Leases',
    specialCovenant: 'CapEx Reimbursement Prepayment Sweep + Tenant Concentration Cap',
    gpuExposurePct: 24,
    takeOrPayCoveragePct: 89,
    covenantScore: 7.2,
    unrestrictedSubLeakageRisk: 'Moderate',
    haircutRecoveryBasePct: 80,
    haircutRecoveryStressPct: 59,
    projectSummary:
      'Large-scale retrofitted multi-state HPC hosting footprint anchored by multi-billion-dollar contracted AI infrastructure leases.',
    volatility: 1.18,
  },
  {
    id: 'apld-1125-29',
    ticker: 'APLD',
    issuer: 'Applied Digital HPC Holdings',
    cusip: '03824RAA9',
    coupon: 11.25,
    maturityYear: 2029,
    maturityDate: '2029-08-01',
    nextCallDate: '2027-08-01',
    subSector: 'AI Data Centers',
    structureType: 'SPV / Project-Backed',
    rating: 'CCC+',
    ratingBucket: 'CCC',
    seniority: 'Contract-Backed SPV',
    issueSizeM: 625,
    basePrice: 87.4,
    baseYtw: 15.85,
    baseOas: 1171,
    duration: 2.28,
    netLeverage: 7.1,
    interestCoverage: 1.3,
    collateralType: 'Ellendale HPC Campus Construction Collateral & Pending Lease Milestones',
    specialCovenant: 'Unrestricted Sub Transfer Basket Lacks Strict Interconnect Blocker',
    gpuExposurePct: 45,
    takeOrPayCoveragePct: 54,
    covenantScore: 4.2,
    unrestrictedSubLeakageRisk: 'High',
    haircutRecoveryBasePct: 58,
    haircutRecoveryStressPct: 33,
    projectSummary:
      'High-beta North Dakota purpose-built AI hosting campus subject to construction completion and lease ramp execution.',
    volatility: 2.1,
  },
  {
    id: 'cifr-10125-30',
    ticker: 'CIFR',
    issuer: 'Cipher Compute Facilities',
    cusip: '17253FAA5',
    coupon: 10.125,
    maturityYear: 2030,
    maturityDate: '2030-04-15',
    nextCallDate: '2028-04-15',
    subSector: 'AI Data Centers',
    structureType: 'SPV / Project-Backed',
    rating: 'B-',
    ratingBucket: 'B',
    seniority: 'Senior Secured',
    issueSizeM: 550,
    basePrice: 93.15,
    baseYtw: 12.24,
    baseOas: 810,
    duration: 2.91,
    netLeverage: 5.8,
    interestCoverage: 1.8,
    collateralType: 'West Texas Energized Substations & HPC Conversion Shells',
    specialCovenant: 'ERCOT Power Curtailment Reserve + Step-Up Coupon (+75 bps) if Unleased',
    gpuExposurePct: 30,
    takeOrPayCoveragePct: 62,
    covenantScore: 5.7,
    unrestrictedSubLeakageRisk: 'Elevated',
    haircutRecoveryBasePct: 67,
    haircutRecoveryStressPct: 44,
    projectSummary:
      'Conversion of 300MW energized ERCOT interconnection sites into liquid-cooled AI inference and training halls.',
    volatility: 1.55,
  },
  {
    id: 'wulf-975-29',
    ticker: 'WULF',
    issuer: 'TeraWulf AI Hosting Corp',
    cusip: '88080TAA2',
    coupon: 9.75,
    maturityYear: 2029,
    maturityDate: '2029-10-15',
    nextCallDate: '2027-10-15',
    subSector: 'AI Data Centers',
    structureType: 'SPV / Project-Backed',
    rating: 'B',
    ratingBucket: 'B',
    seniority: '1L Senior Secured',
    issueSizeM: 600,
    basePrice: 97.6,
    baseYtw: 10.58,
    baseOas: 644,
    duration: 2.58,
    netLeverage: 4.5,
    interestCoverage: 2.5,
    collateralType: 'Lake Mariner Zero-Carbon Campus + 10-Year HPC Hosting Contracts',
    specialCovenant: 'Excess Cash Flow Offer at 101 + Zero-Carbon Power Supply Covenant',
    gpuExposurePct: 22,
    takeOrPayCoveragePct: 86,
    covenantScore: 7.1,
    unrestrictedSubLeakageRisk: 'Moderate',
    haircutRecoveryBasePct: 79,
    haircutRecoveryStressPct: 58,
    projectSummary:
      'Zero-carbon nuclear-and-hydro-powered New York facility converting legacy compute capacity into long-term AI hosting.',
    volatility: 1.25,
  },
  {
    id: 'iren-950-30',
    ticker: 'IREN',
    issuer: 'Iris AI Campus Funding',
    cusip: '46268HAA6',
    coupon: 9.5,
    maturityYear: 2030,
    maturityDate: '2030-07-01',
    nextCallDate: '2028-01-01',
    subSector: 'AI Data Centers',
    structureType: 'SPV / Project-Backed',
    rating: 'B',
    ratingBucket: 'B',
    seniority: 'Senior Secured',
    issueSizeM: 700,
    basePrice: 96.4,
    baseYtw: 10.68,
    baseOas: 654,
    duration: 3.04,
    netLeverage: 4.7,
    interestCoverage: 2.4,
    collateralType: 'Childress Substation Infrastructure & Liquid-Cooled Hall Phases 1-4',
    specialCovenant: 'Substation Ownership Ring-Fence + Minimum 1.5x Interest Reserve',
    gpuExposurePct: 35,
    takeOrPayCoveragePct: 74,
    covenantScore: 6.8,
    unrestrictedSubLeakageRisk: 'Moderate',
    haircutRecoveryBasePct: 75,
    haircutRecoveryStressPct: 53,
    projectSummary:
      'High-density West Texas AI data center buildout leveraging direct 345kV substation ownership.',
    volatility: 1.3,
  },

  // =========================================================================
  // 4. POWER & THERMAL (Talen SPV, Vertiv Unsecured, Vistra, Helion SPV)
  // =========================================================================
  {
    id: 'tln-7625-31',
    ticker: 'TLN',
    issuer: 'Talen Nuclear AI Power SPV',
    cusip: '87422QAA0',
    coupon: 7.625,
    maturityYear: 2031,
    maturityDate: '2031-03-01',
    nextCallDate: '2028-03-01',
    subSector: 'Power & Thermal',
    structureType: 'SPV / Project-Backed',
    rating: 'BB',
    ratingBucket: 'BB',
    seniority: 'Contract-Backed SPV',
    issueSizeM: 1500,
    basePrice: 102.35,
    baseYtw: 7.04,
    baseOas: 290,
    duration: 3.62,
    netLeverage: 3.6,
    interestCoverage: 4.2,
    collateralType: 'Susquehanna Co-Located Nuclear PPA Cash Flows & Campus Interconnect',
    specialCovenant: '15-Year Hyperscaler PPA Lockbox + Debt Service Reserve (12 Months)',
    gpuExposurePct: 5,
    takeOrPayCoveragePct: 97,
    covenantScore: 8.6,
    unrestrictedSubLeakageRisk: 'Low',
    haircutRecoveryBasePct: 92,
    haircutRecoveryStressPct: 79,
    projectSummary:
      'Baseload nuclear power delivery and substation buildout contracted directly to a hyperscale AI campus.',
    volatility: 0.68,
  },
  {
    id: 'vrt-7125-30',
    ticker: 'VRT',
    issuer: 'Vertiv Thermal Infrastructure (Unsecured)',
    cusip: '92537NAA7',
    coupon: 7.125,
    maturityYear: 2030,
    maturityDate: '2030-09-15',
    nextCallDate: '2027-09-15',
    subSector: 'Power & Thermal',
    structureType: 'Senior Unsecured',
    rating: 'BB+',
    ratingBucket: 'BB',
    seniority: 'Senior Unsecured',
    issueSizeM: 1250,
    basePrice: 102.8,
    baseYtw: 6.36,
    baseOas: 222,
    duration: 3.28,
    netLeverage: 2.7,
    interestCoverage: 5.9,
    collateralType: 'Operating Company Unsecured Guarantee Across Liquid Cooling & Switchgear Backlog',
    specialCovenant: 'Investment-Grade Fall-Away Trigger (Dual BBB-/Baa3 Upgrade)',
    gpuExposurePct: 12,
    takeOrPayCoveragePct: 88,
    covenantScore: 8.1,
    unrestrictedSubLeakageRisk: 'Low',
    haircutRecoveryBasePct: 86,
    haircutRecoveryStressPct: 71,
    projectSummary:
      'Rising-star corporate unsecured candidate financing CDU liquid cooling manufacturing and high-voltage UPS capacity for AI server racks.',
    volatility: 0.62,
  },
  {
    id: 'vst-7375-32',
    ticker: 'VST',
    issuer: 'Vistra AI Grid Peaker Notes',
    cusip: '92840VAA8',
    coupon: 7.375,
    maturityYear: 2032,
    maturityDate: '2032-02-15',
    nextCallDate: '2029-02-15',
    subSector: 'Power & Thermal',
    structureType: 'Senior Unsecured',
    rating: 'BB',
    ratingBucket: 'BB',
    seniority: 'Senior Secured',
    issueSizeM: 1600,
    basePrice: 101.05,
    baseYtw: 7.14,
    baseOas: 300,
    duration: 4.18,
    netLeverage: 3.5,
    interestCoverage: 4.4,
    collateralType: 'ERCOT Dispatchable Gas Peakers & Battery Storage Serving AI Campuses',
    specialCovenant: 'Hedged Capacity Revenue Floor + Change-of-Control Put at 101',
    gpuExposurePct: 8,
    takeOrPayCoveragePct: 91,
    covenantScore: 8.2,
    unrestrictedSubLeakageRisk: 'Low',
    haircutRecoveryBasePct: 88,
    haircutRecoveryStressPct: 73,
    projectSummary:
      'Dedicated fast-ramping generation and grid-stabilizing storage capacity engineered for AI campus load profiles.',
    volatility: 0.75,
  },
  {
    id: 'hgrd-1075-29',
    ticker: 'HGRD',
    issuer: 'Helion Grid Interconnect SPV',
    cusip: '42328MAA4',
    coupon: 10.75,
    maturityYear: 2029,
    maturityDate: '2029-12-15',
    nextCallDate: '2027-12-15',
    subSector: 'Power & Thermal',
    structureType: 'SPV / Project-Backed',
    rating: 'CCC+',
    ratingBucket: 'CCC',
    seniority: 'Subordinated',
    issueSizeM: 480,
    basePrice: 89.2,
    baseYtw: 14.92,
    baseOas: 1078,
    duration: 2.41,
    netLeverage: 6.8,
    interestCoverage: 1.4,
    collateralType: 'Junior Lien on High-Voltage Transformer Queue & Interconnect Easements',
    specialCovenant: 'Permitted Project SPV Drop-Down Basket Creates Subordination Risk',
    gpuExposurePct: 15,
    takeOrPayCoveragePct: 58,
    covenantScore: 4.5,
    unrestrictedSubLeakageRisk: 'High',
    haircutRecoveryBasePct: 52,
    haircutRecoveryStressPct: 28,
    projectSummary:
      'Speculative-grade project finance notes funding multi-year substation transformer procurement for greenfield AI parks.',
    volatility: 1.95,
  },

  // =========================================================================
  // 5. SERVERS & OPTICAL (Lumen & Zayo AI Fiber HY Unsecured, Supermicro, Coherent, Lumentum, Wolfspeed)
  // =========================================================================
  {
    id: 'lumn-fiber-1000-32',
    ticker: 'LUMN',
    issuer: 'Lumen Technologies AI Fiber Unsecured Notes',
    cusip: '550241AA9',
    coupon: 10.0,
    maturityYear: 2032,
    maturityDate: '2032-10-15',
    nextCallDate: '2028-10-15',
    subSector: 'Servers & Optical',
    structureType: 'Senior Unsecured',
    rating: 'CCC+',
    ratingBucket: 'CCC',
    seniority: 'Senior Unsecured',
    issueSizeM: 1450,
    basePrice: 86.25,
    baseYtw: 13.48,
    baseOas: 934,
    duration: 4.02,
    netLeverage: 6.3,
    interestCoverage: 1.7,
    collateralType: 'Unsecured Corporate Debt Junior to Level 3 Super-Priority Secured Fiber Tranches',
    specialCovenant: 'Up-Tiering Priming Exposure via Separate Super-Priority PCF Fiber Silos',
    gpuExposurePct: 26,
    takeOrPayCoveragePct: 76,
    covenantScore: 4.4,
    unrestrictedSubLeakageRisk: 'High',
    haircutRecoveryBasePct: 48,
    haircutRecoveryStressPct: 24,
    projectSummary:
      'High-yield senior unsecured bond funding Lumen’s Private Connectivity Fabric (PCF) dark-fiber backbone linking hyperscale AI training campuses.',
    volatility: 1.85,
  },
  {
    id: 'zayo-metro-950-30',
    ticker: 'ZAYO',
    issuer: 'Zayo AI Metro Dark Fiber Unsecured Notes',
    cusip: '98919VAA6',
    coupon: 9.5,
    maturityYear: 2030,
    maturityDate: '2030-03-01',
    nextCallDate: '2028-03-01',
    subSector: 'Servers & Optical',
    structureType: 'Senior Unsecured',
    rating: 'CCC+',
    ratingBucket: 'CCC',
    seniority: 'Senior Unsecured',
    issueSizeM: 1100,
    basePrice: 83.9,
    baseYtw: 15.95,
    baseOas: 1181,
    duration: 2.74,
    netLeverage: 6.9,
    interestCoverage: 1.4,
    collateralType: 'Unsecured HoldCo Notes Subordinate to Senior Secured Metro Fiber Facilities',
    specialCovenant: 'Permitted ABS Securitization Basket Allows Fiber Conduit Carve-Outs',
    gpuExposurePct: 22,
    takeOrPayCoveragePct: 68,
    covenantScore: 4.6,
    unrestrictedSubLeakageRisk: 'High',
    haircutRecoveryBasePct: 45,
    haircutRecoveryStressPct: 21,
    projectSummary:
      'High-yield senior unsecured notes financing low-latency metro dark fiber routes interconnecting Northern Virginia, Dallas, and Phoenix AI data center clusters.',
    volatility: 1.98,
  },
  {
    id: 'smci-8625-29',
    ticker: 'SMCI',
    issuer: 'Supermicro Liquid-Cooled Rack Notes (Unsecured)',
    cusip: '86800UAA4',
    coupon: 8.625,
    maturityYear: 2029,
    maturityDate: '2029-06-01',
    nextCallDate: '2027-06-01',
    subSector: 'Servers & Optical',
    structureType: 'Senior Unsecured',
    rating: 'BB-',
    ratingBucket: 'BB',
    seniority: 'Senior Unsecured',
    issueSizeM: 1350,
    basePrice: 97.3,
    baseYtw: 9.76,
    baseOas: 562,
    duration: 2.44,
    netLeverage: 3.8,
    interestCoverage: 3.3,
    collateralType: 'OpCo Unsecured Guarantee Backed by DLC Blackwell Rack Integration Facilities',
    specialCovenant: 'Timely Financial Reporting Step-Up (+50 bps) + Inventory Borrowing Cap',
    gpuExposurePct: 76,
    takeOrPayCoveragePct: 60,
    covenantScore: 6.4,
    unrestrictedSubLeakageRisk: 'Moderate',
    haircutRecoveryBasePct: 71,
    haircutRecoveryStressPct: 48,
    projectSummary:
      'High-yield senior unsecured working-capital and liquid-cooled AI server rack assembly financing supporting rapid hyperscaler and neocloud deployments.',
    volatility: 1.38,
  },
  {
    id: 'cohr-775-30',
    ticker: 'COHR',
    issuer: 'Coherent AI Photonics Notes (Unsecured)',
    cusip: '19247GAA3',
    coupon: 7.75,
    maturityYear: 2030,
    maturityDate: '2030-05-01',
    nextCallDate: '2027-11-01',
    subSector: 'Servers & Optical',
    structureType: 'Senior Unsecured',
    rating: 'BB-',
    ratingBucket: 'BB',
    seniority: 'Senior Unsecured',
    issueSizeM: 950,
    basePrice: 100.35,
    baseYtw: 7.64,
    baseOas: 350,
    duration: 3.08,
    netLeverage: 3.7,
    interestCoverage: 3.9,
    collateralType: 'OpCo Unsecured Guarantee Backed by 800G/1.6T Optical Transceiver Fab Lines',
    specialCovenant: 'Asset Sale Reinvestment Mandate (365 Days) + CoC Put at 101',
    gpuExposurePct: 48,
    takeOrPayCoveragePct: 72,
    covenantScore: 7.3,
    unrestrictedSubLeakageRisk: 'Low',
    haircutRecoveryBasePct: 78,
    haircutRecoveryStressPct: 57,
    projectSummary:
      'Capital expansion for 800G and 1.6T silicon photonics optical transceivers linking hyperscale AI training clusters.',
    volatility: 0.88,
  },
  {
    id: 'lite-825-29',
    ticker: 'LITE',
    issuer: 'Lumentum Optical Backhaul (Unsecured)',
    cusip: '55024UAA5',
    coupon: 8.25,
    maturityYear: 2029,
    maturityDate: '2029-11-15',
    nextCallDate: '2027-11-15',
    subSector: 'Servers & Optical',
    structureType: 'Senior Unsecured',
    rating: 'B+',
    ratingBucket: 'B',
    seniority: 'Senior Unsecured',
    issueSizeM: 800,
    basePrice: 98.9,
    baseYtw: 8.65,
    baseOas: 451,
    duration: 2.66,
    netLeverage: 4.3,
    interestCoverage: 3.1,
    collateralType: 'OpCo Unsecured Guarantee & Optical Circuit Switch Manufacturing Footprint',
    specialCovenant: 'Negative Pledge on Core Photonics IP + Debt Incurrence Ratio 2.0x',
    gpuExposurePct: 42,
    takeOrPayCoveragePct: 66,
    covenantScore: 6.9,
    unrestrictedSubLeakageRisk: 'Moderate',
    haircutRecoveryBasePct: 73,
    haircutRecoveryStressPct: 50,
    projectSummary:
      'High-speed laser diode and optical circuit switch expansion supplying inter-campus AI data center fabrics.',
    volatility: 1.02,
  },
  {
    id: 'wolf-1150-29',
    ticker: 'WOLF',
    issuer: 'Wolfspeed SiC AI Power Semi Notes',
    cusip: '977852AA1',
    coupon: 11.5,
    maturityYear: 2029,
    maturityDate: '2029-10-01',
    nextCallDate: '2027-10-01',
    subSector: 'Servers & Optical',
    structureType: 'GPU-Collateralized',
    rating: 'CCC+',
    ratingBucket: 'CCC',
    seniority: '1L Senior Secured',
    issueSizeM: 725,
    basePrice: 84.8,
    baseYtw: 17.65,
    baseOas: 1351,
    duration: 2.15,
    netLeverage: 7.4,
    interestCoverage: 1.2,
    collateralType: 'Mohawk Valley 200mm SiC Fab + High-Voltage AI Server Power Module IP',
    specialCovenant: 'Minimum Cash Liquidity Covenant ($500M) + Fab Utilization Milestones',
    gpuExposurePct: 38,
    takeOrPayCoveragePct: 49,
    covenantScore: 5.4,
    unrestrictedSubLeakageRisk: 'Elevated',
    haircutRecoveryBasePct: 62,
    haircutRecoveryStressPct: 36,
    projectSummary:
      'Distressed-tier silicon carbide wafer and power-delivery semiconductor notes supplying 800V DC power conversion stages for next-gen GPU racks.',
    volatility: 2.25,
  },
  // =========================================================================
  // 6. LAYER 5 — MODEL LABS & AI APPS (OpenAI, Anthropic, Mistral, SSI)
  // =========================================================================
  {
    id: 'oai-stargate-8875-31',
    ticker: 'OAI',
    issuer: 'OpenAI Stargate Compute Facility SPV',
    cusip: '68371PAA4',
    coupon: 8.875,
    maturityYear: 2031,
    maturityDate: '2031-09-15',
    nextCallDate: '2028-09-15',
    subSector: 'GPU Financing SPVs',
    structureType: 'SPV / Project-Backed',
    rating: 'B+',
    ratingBucket: 'B',
    seniority: 'Contract-Backed SPV',
    issueSizeM: 3500,
    basePrice: 99.6,
    baseYtw: 9.29,
    baseOas: 515,
    duration: 3.62,
    netLeverage: 5.8,
    interestCoverage: 2.4,
    collateralType: 'Ring-Fenced Frontier Training Cluster + SoftBank/Oracle Joint Capacity Commitment',
    specialCovenant: '12-Month Debt Service Reserve + API Revenue Waterfall Sweeps',
    gpuExposurePct: 92,
    takeOrPayCoveragePct: 88,
    covenantScore: 7.4,
    unrestrictedSubLeakageRisk: 'Moderate',
    haircutRecoveryBasePct: 75,
    haircutRecoveryStressPct: 48,
    projectSummary:
      'Dedicated off-balance-sheet compute SPV funding multi-gigawatt Nvidia GB200/Rubin training clusters for OpenAI frontier model runs.',
    volatility: 1.38,
  },
  {
    id: 'anth-rainier-850-31',
    ticker: 'ANTH',
    issuer: 'Anthropic Rainier Cluster Lease SPV',
    cusip: '03678RAA9',
    coupon: 8.5,
    maturityYear: 2031,
    maturityDate: '2031-06-01',
    nextCallDate: '2028-06-01',
    subSector: 'GPU Financing SPVs',
    structureType: 'SPV / Project-Backed',
    rating: 'BB-',
    ratingBucket: 'BB',
    seniority: 'Contract-Backed SPV',
    issueSizeM: 2600,
    basePrice: 100.1,
    baseYtw: 8.62,
    baseOas: 448,
    duration: 3.54,
    netLeverage: 4.9,
    interestCoverage: 2.8,
    collateralType: 'Ring-Fenced Custom Trainium/TPU & GPU Cluster + Hyperscaler Anchor Backstop',
    specialCovenant: 'Hyperscaler Cloud Credit Lockbox + Minimum Enterprise ARR Maintenance',
    gpuExposurePct: 84,
    takeOrPayCoveragePct: 91,
    covenantScore: 7.9,
    unrestrictedSubLeakageRisk: 'Low',
    haircutRecoveryBasePct: 79,
    haircutRecoveryStressPct: 54,
    projectSummary:
      'Structured compute lease trust financing dedicated frontier-model training clusters backed by enterprise API revenue sweeps and cloud partner step-in rights.',
    volatility: 1.15,
  },
  {
    id: 'mstr-sovereign-925-30',
    ticker: 'MSTR',
    issuer: 'Mistral Sovereign AI Compute Notes',
    cusip: '60651EAA2',
    coupon: 9.25,
    maturityYear: 2030,
    maturityDate: '2030-11-15',
    nextCallDate: '2028-05-15',
    subSector: 'Neocloud Compute',
    structureType: 'Senior Unsecured',
    rating: 'B',
    ratingBucket: 'B',
    seniority: 'Senior Unsecured',
    issueSizeM: 950,
    basePrice: 97.4,
    baseYtw: 10.04,
    baseOas: 590,
    duration: 3.18,
    netLeverage: 5.4,
    interestCoverage: 2.1,
    collateralType: 'General Corporate Obligation + European Sovereign Cloud Backlog',
    specialCovenant: 'Negative Pledge on Core Model IP + Minimum Cash Floor ($400M)',
    gpuExposurePct: 68,
    takeOrPayCoveragePct: 72,
    covenantScore: 6.3,
    unrestrictedSubLeakageRisk: 'Elevated',
    haircutRecoveryBasePct: 58,
    haircutRecoveryStressPct: 34,
    projectSummary:
      'High-yield senior unsecured notes funding European sovereign frontier-model training capacity and enterprise inference infrastructure.',
    volatility: 1.48,
  },
  {
    id: 'ssi-compute-1025-30',
    ticker: 'SSI',
    issuer: 'Safe Superintelligence (SSI) Compute SPV',
    cusip: '78652SAA7',
    coupon: 10.25,
    maturityYear: 2030,
    maturityDate: '2030-08-15',
    nextCallDate: '2028-02-15',
    subSector: 'GPU Financing SPVs',
    structureType: 'GPU-Collateralized',
    rating: 'B-',
    ratingBucket: 'B',
    seniority: 'Mezzanine GPU SPV',
    issueSizeM: 800,
    basePrice: 94.8,
    baseYtw: 11.99,
    baseOas: 785,
    duration: 2.85,
    netLeverage: 6.8,
    interestCoverage: 1.6,
    collateralType: 'Ring-Fenced Blackwell GPU Cluster + Pre-Funded 18M Interest Reserve Escrow',
    specialCovenant: 'Cash-Funded Reserve Escrow + Mandatory Silicon Remarketing Trigger',
    gpuExposurePct: 100,
    takeOrPayCoveragePct: 76,
    covenantScore: 6.1,
    unrestrictedSubLeakageRisk: 'Elevated',
    haircutRecoveryBasePct: 66,
    haircutRecoveryStressPct: 38,
    projectSummary:
      'Pre-revenue frontier lab GPU financing vehicle relying on cash-funded interest escrow and secondary GPU remarketing covenants.',
    volatility: 1.85,
  },
  // =========================================================================
  // 7. LAYER 4 — NSCALE NEOCLOUD GPU SPV
  // =========================================================================
  {
    id: 'nscl-gpu-9625-30',
    ticker: 'NSCL',
    issuer: 'Nscale Sovereign GPU SPV',
    cusip: '67019RAA1',
    coupon: 9.625,
    maturityYear: 2030,
    maturityDate: '2030-04-15',
    nextCallDate: '2027-10-15',
    subSector: 'Neocloud Compute',
    structureType: 'GPU-Collateralized',
    rating: 'B',
    ratingBucket: 'B',
    seniority: 'Senior GPU SPV',
    issueSizeM: 1100,
    basePrice: 97.9,
    baseYtw: 10.59,
    baseOas: 645,
    duration: 2.92,
    netLeverage: 5.9,
    interestCoverage: 2.2,
    collateralType: 'UK/Nordic Hydro-Powered Blackwell GPU Clusters + Hyperscaler Lease Assignments',
    specialCovenant: 'Quarterly Amortization Sweep (15% p.a.) + Direct Power Lockbox',
    gpuExposurePct: 95,
    takeOrPayCoveragePct: 86,
    covenantScore: 7.2,
    unrestrictedSubLeakageRisk: 'Moderate',
    haircutRecoveryBasePct: 73,
    haircutRecoveryStressPct: 46,
    projectSummary:
      'Vertically integrated European neocloud GPU trust pairing zero-carbon Nordic/UK power campuses with Nvidia Blackwell clusters.',
    volatility: 1.44,
  },
  // =========================================================================
  // 8. LAYER 3 — BEIGNET (META HYPERION SPV) & EQUINIX
  // =========================================================================
  {
    id: 'hypr-blueowl-765-35',
    ticker: 'HYPR',
    issuer: 'Beignet Investor LLC (Meta Hyperion SPV)',
    cusip: '076912AA2',
    coupon: 6.581,
    pricingDate: '2025-10-16',
    maturityYear: 2049,
    maturityDate: '2049-05-30',
    nextCallDate: '2034-05-30',
    subSector: 'AI Data Centers',
    structureType: 'SPV / Project-Backed',
    rating: 'A+',
    ratingBucket: 'IG',
    seniority: 'Contract-Backed SPV',
    issueSizeM: 27300,
    basePrice: 102.25,
    baseYtw: 6.39,
    baseOas: 225,
    duration: 12.45,
    netLeverage: 5.4,
    interestCoverage: 3.6,
    collateralType:
      '2GW Richland Parish, LA Hyperion AI Campus (Blue Owl 80% / Meta 20% JV) + Meta Lease & Residual Value Guarantee',
    specialCovenant:
      'Priced Oct 16, 2025 · CUSIP 076912AA2 · Matures May 30, 2049 · Ring-Fenced JV Lockbox + Meta Lease & RVG',
    gpuExposurePct: 12,
    takeOrPayCoveragePct: 100,
    covenantScore: 9.2,
    unrestrictedSubLeakageRisk: 'Low',
    haircutRecoveryBasePct: 92,
    haircutRecoveryStressPct: 79,
    projectSummary:
      'Landmark $27.3B S&P A+ off-balance-sheet project finance SPV (Beignet Investor LLC, CUSIP 076912AA2) priced Oct 16, 2025 and maturing May 30, 2049 under an 80% Blue Owl / 20% Meta JV funding the Richland Parish, LA Hyperion AI campus, backstopped by Meta lease payments and a residual-value guarantee.',
    volatility: 0.68,
  },
  {
    id: 'eqix-575-34',
    ticker: 'EQIX',
    issuer: 'Equinix AI Interconnection Senior Notes',
    cusip: '29444UBW9',
    coupon: 5.75,
    maturityYear: 2034,
    maturityDate: '2034-05-15',
    nextCallDate: '2034-02-15',
    subSector: 'AI Data Centers',
    structureType: 'Senior Unsecured',
    rating: 'BBB',
    ratingBucket: 'IG',
    seniority: 'Senior Unsecured',
    issueSizeM: 2200,
    basePrice: 101.8,
    baseYtw: 5.42,
    baseOas: 128,
    duration: 6.12,
    netLeverage: 3.6,
    interestCoverage: 5.4,
    collateralType: 'Unsecured Corporate Balance Sheet across 260+ Global IBX & xScale Campuses',
    specialCovenant: 'REIT Unencumbered Asset Coverage >= 150% + Total Debt-to-Asset Cap 60%',
    gpuExposurePct: 8,
    takeOrPayCoveragePct: 92,
    covenantScore: 8.6,
    unrestrictedSubLeakageRisk: 'Low',
    haircutRecoveryBasePct: 88,
    haircutRecoveryStressPct: 74,
    projectSummary:
      'Investment-grade global colocation and xScale hyperscaler interconnection notes anchoring Layer 3 on-balance-sheet data center credit.',
    volatility: 0.45,
  },
  // =========================================================================
  // 9. LAYER 2 — INVESTMENT-GRADE CHIPS & EDA (Nvidia, Broadcom, Intel, Synopsys)
  // =========================================================================
  {
    id: 'nvda-495-34',
    ticker: 'NVDA',
    issuer: 'Nvidia Corp Senior Unsecured Notes',
    cusip: '67066GAQ5',
    coupon: 4.95,
    maturityYear: 2034,
    maturityDate: '2034-04-01',
    nextCallDate: '2034-01-01',
    subSector: 'Servers & Optical',
    structureType: 'Senior Unsecured',
    rating: 'AA-',
    ratingBucket: 'IG',
    seniority: 'Senior Unsecured',
    issueSizeM: 3500,
    basePrice: 101.6,
    baseYtw: 4.68,
    baseOas: 54,
    duration: 6.24,
    netLeverage: 0.3,
    interestCoverage: 48.0,
    collateralType: 'Unsecured Fortress Silicon Balance Sheet (Net Cash Position)',
    specialCovenant: 'Standard IG Negative Pledge & Sale-Leaseback Limitation',
    gpuExposurePct: 100,
    takeOrPayCoveragePct: 95,
    covenantScore: 9.6,
    unrestrictedSubLeakageRisk: 'Low',
    haircutRecoveryBasePct: 97,
    haircutRecoveryStressPct: 89,
    projectSummary:
      'Benchmark investment-grade silicon leader senior notes anchored by dominant Blackwell/Rubin accelerator margins and net-cash balance sheet.',
    volatility: 0.32,
  },
  {
    id: 'avgo-565-35',
    ticker: 'AVGO',
    issuer: 'Broadcom AI Silicon Senior Notes',
    cusip: '11135FCD7',
    coupon: 5.65,
    maturityYear: 2035,
    maturityDate: '2035-07-15',
    nextCallDate: '2035-04-15',
    subSector: 'Servers & Optical',
    structureType: 'Senior Unsecured',
    rating: 'BBB+',
    ratingBucket: 'IG',
    seniority: 'Senior Unsecured',
    issueSizeM: 3750,
    basePrice: 102.4,
    baseYtw: 5.26,
    baseOas: 112,
    duration: 6.72,
    netLeverage: 2.4,
    interestCoverage: 11.2,
    collateralType: 'Unsecured Corporate Balance Sheet (Custom XPU ASICs + Ethernet Switching + VMware)',
    specialCovenant: 'Standard IG Change-of-Control Put + Negative Pledge',
    gpuExposurePct: 45,
    takeOrPayCoveragePct: 88,
    covenantScore: 8.8,
    unrestrictedSubLeakageRisk: 'Low',
    haircutRecoveryBasePct: 90,
    haircutRecoveryStressPct: 78,
    projectSummary:
      'Investment-grade senior unsecured notes backed by hyperscaler custom AI ASIC programs, Tomahawk switching fabric, and recurring infrastructure software cash flows.',
    volatility: 0.42,
  },
  {
    id: 'intc-645-33',
    ticker: 'INTC',
    issuer: 'Intel Foundry Senior Unsecured Notes',
    cusip: '458140CL2',
    coupon: 6.45,
    maturityYear: 2033,
    maturityDate: '2033-08-15',
    nextCallDate: '2033-05-15',
    subSector: 'Servers & Optical',
    structureType: 'Senior Unsecured',
    rating: 'BBB-',
    ratingBucket: 'IG',
    seniority: 'Senior Unsecured',
    issueSizeM: 2500,
    basePrice: 101.9,
    baseYtw: 6.09,
    baseOas: 195,
    duration: 5.45,
    netLeverage: 3.8,
    interestCoverage: 3.9,
    collateralType: 'Unsecured Corporate Parent Obligation (18A Foundry + Xeon Server CPU Franchise)',
    specialCovenant: 'IG Coupon Step-Up (+25 bps per notch below BBB-)',
    gpuExposurePct: 24,
    takeOrPayCoveragePct: 62,
    covenantScore: 7.5,
    unrestrictedSubLeakageRisk: 'Moderate',
    haircutRecoveryBasePct: 78,
    haircutRecoveryStressPct: 58,
    projectSummary:
      'Fallen-angel watch crossover semiconductor notes financing domestic 18A fab expansion and AI host-CPU manufacturing.',
    volatility: 0.78,
  },
  {
    id: 'snps-550-33',
    ticker: 'SNPS',
    issuer: 'Synopsys EDA Senior Unsecured Notes',
    cusip: '871607AE7',
    coupon: 5.5,
    maturityYear: 2033,
    maturityDate: '2033-04-01',
    nextCallDate: '2033-01-01',
    subSector: 'Servers & Optical',
    structureType: 'Senior Unsecured',
    rating: 'BBB+',
    ratingBucket: 'IG',
    seniority: 'Senior Unsecured',
    issueSizeM: 1500,
    basePrice: 101.5,
    baseYtw: 5.22,
    baseOas: 108,
    duration: 5.38,
    netLeverage: 2.1,
    interestCoverage: 12.8,
    collateralType: 'Unsecured Corporate Obligation (Mission-Critical Chip Design EDA & IP Suite)',
    specialCovenant: 'Standard IG Negative Pledge + Change-of-Control Trigger',
    gpuExposurePct: 35,
    takeOrPayCoveragePct: 90,
    covenantScore: 8.9,
    unrestrictedSubLeakageRisk: 'Low',
    haircutRecoveryBasePct: 91,
    haircutRecoveryStressPct: 80,
    projectSummary:
      'High-margin electronic design automation and silicon verification notes underpinning every custom AI accelerator tape-out.',
    volatility: 0.38,
  },
  // =========================================================================
  // 10. LAYER 1 — HYPERSCALERS & POWER BASE (MSFT $25B, GOOGL $45B USD, AMZN $42.5B, META $55B, ORCL $35B)
  // =========================================================================
  {
    id: 'msft-frn-28',
    ticker: 'MSFT',
    issuer: 'Microsoft Corp Floating Rate Notes due 2028 (Oct 2026 424B2)',
    cusip: '594918CP7',
    coupon: 4.33,
    couponDisplay: 'Compounded SOFR + 35 bps',
    isFloatingRate: true,
    pricingDate: '2026-10-29',
    maturityYear: 2028,
    maturityDate: '2028-11-03',
    nextCallDate: '2028-10-03',
    subSector: 'AI Data Centers',
    structureType: 'Senior Unsecured',
    rating: 'AAA',
    ratingBucket: 'IG',
    seniority: 'Senior Unsecured',
    issueSizeM: 1000,
    basePrice: 100.0,
    baseYtw: 4.33,
    baseOas: 35,
    duration: 0.25,
    netLeverage: 0.4,
    interestCoverage: 52.0,
    collateralType: 'Aaa / AAA Unsecured Parent Obligation (Oct 29 / Nov 4, 2026 $25.0B Offering · 2Y FRN)',
    specialCovenant: 'Standard AAA Unsecured Indenture · Oct 29, 2026 Form 424B2 Pricing Supplement',
    gpuExposurePct: 30,
    takeOrPayCoveragePct: 98,
    covenantScore: 9.8,
    unrestrictedSubLeakageRisk: 'Low',
    haircutRecoveryBasePct: 98,
    haircutRecoveryStressPct: 95,
    projectSummary:
      '$1,000M 2-year floating-rate tranche (Compounded SOFR + 35 bps due Nov 3, 2028; Aaa / AAA) from Microsoft’s Oct 29 / Nov 4, 2026 $25.0B senior unsecured notes offering.',
    volatility: 0.14,
    sourceUrl: 'https://www.sec.gov/Archives/edgar/data/789019/000119312526442618/d150456d424b2.htm',
  },
  {
    id: 'msft-485-28',
    ticker: 'MSFT',
    issuer: 'Microsoft Corp 4.850% Notes due 2028 (Oct 2026 424B2)',
    cusip: '594918CQ5',
    coupon: 4.85,
    pricingDate: '2026-10-29',
    maturityYear: 2028,
    maturityDate: '2028-11-03',
    nextCallDate: '2028-10-03',
    subSector: 'AI Data Centers',
    structureType: 'Senior Unsecured',
    rating: 'AAA',
    ratingBucket: 'IG',
    seniority: 'Senior Unsecured',
    issueSizeM: 2000,
    basePrice: 100.45,
    baseYtw: 4.6,
    baseOas: 46,
    duration: 1.85,
    netLeverage: 0.4,
    interestCoverage: 52.0,
    collateralType: 'Aaa / AAA Unsecured Parent Obligation (Oct 29 / Nov 4, 2026 $25.0B Offering · 2Y Fixed)',
    specialCovenant: 'Standard AAA Unsecured Indenture · Oct 29, 2026 Form 424B2 Pricing Supplement',
    gpuExposurePct: 30,
    takeOrPayCoveragePct: 98,
    covenantScore: 9.8,
    unrestrictedSubLeakageRisk: 'Low',
    haircutRecoveryBasePct: 98,
    haircutRecoveryStressPct: 95,
    projectSummary:
      '$2,000M 2-year fixed-rate tranche (4.850% due Nov 3, 2028; Aaa / AAA) from Microsoft’s Oct 29 / Nov 4, 2026 $25.0B senior unsecured notes offering.',
    volatility: 0.16,
    sourceUrl: 'https://www.sec.gov/Archives/edgar/data/789019/000119312526442618/d150456d424b2.htm',
  },
  {
    id: 'msft-frn-29',
    ticker: 'MSFT',
    issuer: 'Microsoft Corp Floating Rate Notes due 2029 (Oct 2026 424B2)',
    cusip: '594918CR3',
    coupon: 4.51,
    couponDisplay: 'Compounded SOFR + 53 bps',
    isFloatingRate: true,
    pricingDate: '2026-10-29',
    maturityYear: 2029,
    maturityDate: '2029-11-03',
    nextCallDate: '2029-10-03',
    subSector: 'AI Data Centers',
    structureType: 'Senior Unsecured',
    rating: 'AAA',
    ratingBucket: 'IG',
    seniority: 'Senior Unsecured',
    issueSizeM: 1000,
    basePrice: 100.0,
    baseYtw: 4.51,
    baseOas: 53,
    duration: 0.25,
    netLeverage: 0.4,
    interestCoverage: 52.0,
    collateralType: 'Aaa / AAA Unsecured Parent Obligation (Oct 29 / Nov 4, 2026 $25.0B Offering · 3Y FRN)',
    specialCovenant: 'Standard AAA Unsecured Indenture · Oct 29, 2026 Form 424B2 Pricing Supplement',
    gpuExposurePct: 30,
    takeOrPayCoveragePct: 98,
    covenantScore: 9.8,
    unrestrictedSubLeakageRisk: 'Low',
    haircutRecoveryBasePct: 98,
    haircutRecoveryStressPct: 95,
    projectSummary:
      '$1,000M 3-year floating-rate tranche (Compounded SOFR + 53 bps due Nov 3, 2029; Aaa / AAA) from Microsoft’s Oct 29 / Nov 4, 2026 $25.0B senior unsecured notes offering.',
    volatility: 0.15,
    sourceUrl: 'https://www.sec.gov/Archives/edgar/data/789019/000119312526442618/d150456d424b2.htm',
  },
  {
    id: 'msft-500-29',
    ticker: 'MSFT',
    issuer: 'Microsoft Corp 5.000% Notes due 2029 (Oct 2026 424B2)',
    cusip: '594918CS1',
    coupon: 5.0,
    pricingDate: '2026-10-29',
    maturityYear: 2029,
    maturityDate: '2029-11-03',
    nextCallDate: '2029-10-03',
    subSector: 'AI Data Centers',
    structureType: 'Senior Unsecured',
    rating: 'AAA',
    ratingBucket: 'IG',
    seniority: 'Senior Unsecured',
    issueSizeM: 3250,
    basePrice: 100.8,
    baseYtw: 4.71,
    baseOas: 57,
    duration: 2.75,
    netLeverage: 0.4,
    interestCoverage: 52.0,
    collateralType: 'Aaa / AAA Unsecured Parent Obligation (Oct 29 / Nov 4, 2026 $25.0B Offering · 3Y Fixed)',
    specialCovenant: 'Standard AAA Unsecured Indenture · Oct 29, 2026 Form 424B2 Pricing Supplement',
    gpuExposurePct: 30,
    takeOrPayCoveragePct: 98,
    covenantScore: 9.8,
    unrestrictedSubLeakageRisk: 'Low',
    haircutRecoveryBasePct: 98,
    haircutRecoveryStressPct: 95,
    projectSummary:
      '$3,250M 3-year fixed-rate tranche (5.000% due Nov 3, 2029; Aaa / AAA) from Microsoft’s Oct 29 / Nov 4, 2026 $25.0B senior unsecured notes offering.',
    volatility: 0.18,
    sourceUrl: 'https://www.sec.gov/Archives/edgar/data/789019/000119312526442618/d150456d424b2.htm',
  },
  {
    id: 'msft-520-31',
    ticker: 'MSFT',
    issuer: 'Microsoft Corp 5.200% Notes due 2031 (Oct 2026 424B2)',
    cusip: '594918CT9',
    coupon: 5.2,
    pricingDate: '2026-10-29',
    maturityYear: 2031,
    maturityDate: '2031-11-03',
    nextCallDate: '2031-10-03',
    subSector: 'AI Data Centers',
    structureType: 'Senior Unsecured',
    rating: 'AAA',
    ratingBucket: 'IG',
    seniority: 'Senior Unsecured',
    issueSizeM: 3250,
    basePrice: 101.65,
    baseYtw: 4.82,
    baseOas: 68,
    duration: 4.45,
    netLeverage: 0.4,
    interestCoverage: 52.0,
    collateralType: 'Aaa / AAA Unsecured Parent Obligation (Oct 29 / Nov 4, 2026 $25.0B Offering · 5Y Fixed)',
    specialCovenant: 'Standard AAA Unsecured Indenture · Oct 29, 2026 Form 424B2 Pricing Supplement',
    gpuExposurePct: 30,
    takeOrPayCoveragePct: 98,
    covenantScore: 9.8,
    unrestrictedSubLeakageRisk: 'Low',
    haircutRecoveryBasePct: 98,
    haircutRecoveryStressPct: 94,
    projectSummary:
      '$3,250M 5-year fixed-rate tranche (5.200% due Nov 3, 2031; Aaa / AAA) from Microsoft’s Oct 29 / Nov 4, 2026 $25.0B senior unsecured notes offering.',
    volatility: 0.21,
    sourceUrl: 'https://www.sec.gov/Archives/edgar/data/789019/000119312526442618/d150456d424b2.htm',
  },
  {
    id: 'msft-535-33',
    ticker: 'MSFT',
    issuer: 'Microsoft Corp 5.350% Notes due 2033 (Oct 2026 424B2)',
    cusip: '594918CU6',
    coupon: 5.35,
    pricingDate: '2026-10-29',
    maturityYear: 2033,
    maturityDate: '2033-11-03',
    nextCallDate: '2033-09-03',
    subSector: 'AI Data Centers',
    structureType: 'Senior Unsecured',
    rating: 'AAA',
    ratingBucket: 'IG',
    seniority: 'Senior Unsecured',
    issueSizeM: 2500,
    basePrice: 102.2,
    baseYtw: 4.96,
    baseOas: 82,
    duration: 5.95,
    netLeverage: 0.4,
    interestCoverage: 52.0,
    collateralType: 'Aaa / AAA Unsecured Parent Obligation (Oct 29 / Nov 4, 2026 $25.0B Offering · 7Y Fixed)',
    specialCovenant: 'Standard AAA Unsecured Indenture · Oct 29, 2026 Form 424B2 Pricing Supplement',
    gpuExposurePct: 30,
    takeOrPayCoveragePct: 98,
    covenantScore: 9.8,
    unrestrictedSubLeakageRisk: 'Low',
    haircutRecoveryBasePct: 98,
    haircutRecoveryStressPct: 94,
    projectSummary:
      '$2,500M 7-year fixed-rate tranche (5.350% due Nov 3, 2033; Aaa / AAA) from Microsoft’s Oct 29 / Nov 4, 2026 $25.0B senior unsecured notes offering.',
    volatility: 0.23,
    sourceUrl: 'https://www.sec.gov/Archives/edgar/data/789019/000119312526442618/d150456d424b2.htm',
  },
  {
    id: 'msft-555-36',
    ticker: 'MSFT',
    issuer: 'Microsoft Corp 5.550% Notes due 2036 (Oct 2026 424B2)',
    cusip: '594918CV4',
    coupon: 5.55,
    pricingDate: '2026-10-29',
    maturityYear: 2036,
    maturityDate: '2036-11-03',
    nextCallDate: '2036-08-03',
    subSector: 'AI Data Centers',
    structureType: 'Senior Unsecured',
    rating: 'AAA',
    ratingBucket: 'IG',
    seniority: 'Senior Unsecured',
    issueSizeM: 4000,
    basePrice: 103.35,
    baseYtw: 5.12,
    baseOas: 98,
    duration: 7.9,
    netLeverage: 0.4,
    interestCoverage: 52.0,
    collateralType: 'Aaa / AAA Unsecured Parent Obligation (Oct 29 / Nov 4, 2026 $25.0B Offering · 10Y Benchmark)',
    specialCovenant: 'Standard AAA Unsecured Indenture · Oct 29, 2026 Form 424B2 Pricing Supplement',
    gpuExposurePct: 30,
    takeOrPayCoveragePct: 98,
    covenantScore: 9.8,
    unrestrictedSubLeakageRisk: 'Low',
    haircutRecoveryBasePct: 98,
    haircutRecoveryStressPct: 94,
    projectSummary:
      '$4,000M 10-year benchmark tranche (5.550% due Nov 3, 2036; Aaa / AAA) from Microsoft’s Oct 29 / Nov 4, 2026 $25.0B senior unsecured notes offering.',
    volatility: 0.26,
    sourceUrl: 'https://www.sec.gov/Archives/edgar/data/789019/000119312526442618/d150456d424b2.htm',
  },
  {
    id: 'msft-615-46',
    ticker: 'MSFT',
    issuer: 'Microsoft Corp 6.150% Notes due 2046 (Oct 2026 424B2)',
    cusip: '594918CW2',
    coupon: 6.15,
    pricingDate: '2026-10-29',
    maturityYear: 2046,
    maturityDate: '2046-11-03',
    nextCallDate: '2046-05-03',
    subSector: 'AI Data Centers',
    structureType: 'Senior Unsecured',
    rating: 'AAA',
    ratingBucket: 'IG',
    seniority: 'Senior Unsecured',
    issueSizeM: 2000,
    basePrice: 106.4,
    baseYtw: 5.62,
    baseOas: 148,
    duration: 12.15,
    netLeverage: 0.4,
    interestCoverage: 52.0,
    collateralType: 'Aaa / AAA Unsecured Parent Obligation (Oct 29 / Nov 4, 2026 $25.0B Offering · 20Y Fixed)',
    specialCovenant: 'Standard AAA Unsecured Indenture · Oct 29, 2026 Form 424B2 Pricing Supplement',
    gpuExposurePct: 30,
    takeOrPayCoveragePct: 98,
    covenantScore: 9.8,
    unrestrictedSubLeakageRisk: 'Low',
    haircutRecoveryBasePct: 98,
    haircutRecoveryStressPct: 93,
    projectSummary:
      '$2,000M 20-year long-bond tranche (6.150% due Nov 3, 2046; Aaa / AAA) from Microsoft’s Oct 29 / Nov 4, 2026 $25.0B senior unsecured notes offering.',
    volatility: 0.31,
    sourceUrl: 'https://www.sec.gov/Archives/edgar/data/789019/000119312526442618/d150456d424b2.htm',
  },
  {
    id: 'msft-625-56',
    ticker: 'MSFT',
    issuer: 'Microsoft Corp 6.250% Notes due 2056 (Oct 2026 424B2)',
    cusip: '594918CX0',
    coupon: 6.25,
    pricingDate: '2026-10-29',
    maturityYear: 2056,
    maturityDate: '2056-11-03',
    nextCallDate: '2056-05-03',
    subSector: 'AI Data Centers',
    structureType: 'Senior Unsecured',
    rating: 'AAA',
    ratingBucket: 'IG',
    seniority: 'Senior Unsecured',
    issueSizeM: 4000,
    basePrice: 107.1,
    baseYtw: 5.74,
    baseOas: 160,
    duration: 14.3,
    netLeverage: 0.4,
    interestCoverage: 52.0,
    collateralType: 'Aaa / AAA Unsecured Parent Obligation (Oct 29 / Nov 4, 2026 $25.0B Offering · 30Y Fixed)',
    specialCovenant: 'Standard AAA Unsecured Indenture · Oct 29, 2026 Form 424B2 Pricing Supplement',
    gpuExposurePct: 30,
    takeOrPayCoveragePct: 98,
    covenantScore: 9.8,
    unrestrictedSubLeakageRisk: 'Low',
    haircutRecoveryBasePct: 98,
    haircutRecoveryStressPct: 93,
    projectSummary:
      '$4,000M 30-year long-bond tranche (6.250% due Nov 3, 2056; Aaa / AAA) from Microsoft’s Oct 29 / Nov 4, 2026 $25.0B senior unsecured notes offering.',
    volatility: 0.34,
    sourceUrl: 'https://www.sec.gov/Archives/edgar/data/789019/000119312526442618/d150456d424b2.htm',
  },
  {
    id: 'msft-635-66',
    ticker: 'MSFT',
    issuer: 'Microsoft Corp 6.350% Notes due 2066 (Oct 2026 424B2)',
    cusip: '594918CY8',
    coupon: 6.35,
    pricingDate: '2026-10-29',
    maturityYear: 2066,
    maturityDate: '2066-11-03',
    nextCallDate: '2066-05-03',
    subSector: 'AI Data Centers',
    structureType: 'Senior Unsecured',
    rating: 'AAA',
    ratingBucket: 'IG',
    seniority: 'Senior Unsecured',
    issueSizeM: 2000,
    basePrice: 107.5,
    baseYtw: 5.84,
    baseOas: 170,
    duration: 15.6,
    netLeverage: 0.4,
    interestCoverage: 52.0,
    collateralType: 'Aaa / AAA Unsecured Parent Obligation (Oct 29 / Nov 4, 2026 $25.0B Offering · 40Y Fixed)',
    specialCovenant: 'Standard AAA Unsecured Indenture · Oct 29, 2026 Form 424B2 Pricing Supplement',
    gpuExposurePct: 30,
    takeOrPayCoveragePct: 98,
    covenantScore: 9.8,
    unrestrictedSubLeakageRisk: 'Low',
    haircutRecoveryBasePct: 98,
    haircutRecoveryStressPct: 92,
    projectSummary:
      '$2,000M 40-year century-curve tranche (6.350% due Nov 3, 2066; Aaa / AAA) from Microsoft’s Oct 29 / Nov 4, 2026 $25.0B senior unsecured notes offering.',
    volatility: 0.36,
    sourceUrl: 'https://www.sec.gov/Archives/edgar/data/789019/000119312526442618/d150456d424b2.htm',
  },
  // Alphabet Feb 9, 2026 ($20.0B) + Aug 6, 2026 ($25.0B) USD SEC 424B2 Offerings = $45.0B
  {
    id: 'googl-feb26-370-29',
    ticker: 'GOOGL',
    issuer: 'Alphabet Inc 3.700% Notes due 2029 (Feb 2026 424B2)',
    cusip: '02079KBK0',
    coupon: 3.7,
    pricingDate: '2026-02-09',
    maturityYear: 2029,
    maturityDate: '2029-02-15',
    nextCallDate: '2029-01-15',
    subSector: 'AI Data Centers',
    structureType: 'Senior Unsecured',
    rating: 'AA+',
    ratingBucket: 'IG',
    seniority: 'Senior Unsecured',
    issueSizeM: 2500,
    basePrice: 98.15,
    baseYtw: 4.58,
    baseOas: 44,
    duration: 2.15,
    netLeverage: 0.3,
    interestCoverage: 64.0,
    collateralType:
      'Alphabet (Feb & Aug 2026 USD Offerings — $45.0B; excludes Nov 2026 EUR/CAD tranches) · Aa2 / AA+ Feb 9, 2026 3Y Fixed',
    specialCovenant: 'Standard AA+ Unsecured Indenture · Feb 9, 2026 Form 424B2 ($20.0B USD Offering)',
    gpuExposurePct: 26,
    takeOrPayCoveragePct: 97,
    covenantScore: 9.8,
    unrestrictedSubLeakageRisk: 'Low',
    haircutRecoveryBasePct: 98,
    haircutRecoveryStressPct: 95,
    projectSummary:
      '$2,500M 3-year fixed tranche (3.700% due Feb 15, 2029; Aa2 / AA+) from Alphabet’s Feb 9, 2026 $20.0B USD offering. Scope: Alphabet (Feb & Aug 2026 USD Offerings — $45.0B; excludes Nov 2026 EUR/CAD tranches).',
    volatility: 0.18,
    sourceUrl: 'https://www.sec.gov/Archives/edgar/data/1652044/000119312526046846/d108033d424b2.htm',
  },
  {
    id: 'googl-feb26-410-31',
    ticker: 'GOOGL',
    issuer: 'Alphabet Inc 4.100% Notes due 2031 (Feb 2026 424B2)',
    cusip: '02079KBL8',
    coupon: 4.1,
    pricingDate: '2026-02-09',
    maturityYear: 2031,
    maturityDate: '2031-02-15',
    nextCallDate: '2031-01-15',
    subSector: 'AI Data Centers',
    structureType: 'Senior Unsecured',
    rating: 'AA+',
    ratingBucket: 'IG',
    seniority: 'Senior Unsecured',
    issueSizeM: 3000,
    basePrice: 97.65,
    baseYtw: 4.71,
    baseOas: 57,
    duration: 3.85,
    netLeverage: 0.3,
    interestCoverage: 64.0,
    collateralType:
      'Alphabet (Feb & Aug 2026 USD Offerings — $45.0B; excludes Nov 2026 EUR/CAD tranches) · Aa2 / AA+ Feb 9, 2026 5Y Fixed',
    specialCovenant: 'Standard AA+ Unsecured Indenture · Feb 9, 2026 Form 424B2 ($20.0B USD Offering)',
    gpuExposurePct: 26,
    takeOrPayCoveragePct: 97,
    covenantScore: 9.8,
    unrestrictedSubLeakageRisk: 'Low',
    haircutRecoveryBasePct: 98,
    haircutRecoveryStressPct: 94,
    projectSummary:
      '$3,000M 5-year fixed tranche (4.100% due Feb 15, 2031; Aa2 / AA+) from Alphabet’s Feb 9, 2026 $20.0B USD offering. Scope: Alphabet (Feb & Aug 2026 USD Offerings — $45.0B; excludes Nov 2026 EUR/CAD tranches).',
    volatility: 0.21,
    sourceUrl: 'https://www.sec.gov/Archives/edgar/data/1652044/000119312526046846/d108033d424b2.htm',
  },
  {
    id: 'googl-feb26-440-33',
    ticker: 'GOOGL',
    issuer: 'Alphabet Inc 4.400% Notes due 2033 (Feb 2026 424B2)',
    cusip: '02079KBM6',
    coupon: 4.4,
    pricingDate: '2026-02-09',
    maturityYear: 2033,
    maturityDate: '2033-02-15',
    nextCallDate: '2032-12-15',
    subSector: 'AI Data Centers',
    structureType: 'Senior Unsecured',
    rating: 'AA+',
    ratingBucket: 'IG',
    seniority: 'Senior Unsecured',
    issueSizeM: 3000,
    basePrice: 97.45,
    baseYtw: 4.86,
    baseOas: 72,
    duration: 5.45,
    netLeverage: 0.3,
    interestCoverage: 64.0,
    collateralType:
      'Alphabet (Feb & Aug 2026 USD Offerings — $45.0B; excludes Nov 2026 EUR/CAD tranches) · Aa2 / AA+ Feb 9, 2026 7Y Fixed',
    specialCovenant: 'Standard AA+ Unsecured Indenture · Feb 9, 2026 Form 424B2 ($20.0B USD Offering)',
    gpuExposurePct: 27,
    takeOrPayCoveragePct: 97,
    covenantScore: 9.8,
    unrestrictedSubLeakageRisk: 'Low',
    haircutRecoveryBasePct: 98,
    haircutRecoveryStressPct: 94,
    projectSummary:
      '$3,000M 7-year fixed tranche (4.400% due Feb 15, 2033; Aa2 / AA+) from Alphabet’s Feb 9, 2026 $20.0B USD offering. Scope: Alphabet (Feb & Aug 2026 USD Offerings — $45.0B; excludes Nov 2026 EUR/CAD tranches).',
    volatility: 0.23,
    sourceUrl: 'https://www.sec.gov/Archives/edgar/data/1652044/000119312526046846/d108033d424b2.htm',
  },
  {
    id: 'googl-feb26-480-36',
    ticker: 'GOOGL',
    issuer: 'Alphabet Inc 4.800% Notes due 2036 (Feb 2026 424B2)',
    cusip: '02079KBN4',
    coupon: 4.8,
    pricingDate: '2026-02-09',
    maturityYear: 2036,
    maturityDate: '2036-02-15',
    nextCallDate: '2035-11-15',
    subSector: 'AI Data Centers',
    structureType: 'Senior Unsecured',
    rating: 'AA+',
    ratingBucket: 'IG',
    seniority: 'Senior Unsecured',
    issueSizeM: 4250,
    basePrice: 98.1,
    baseYtw: 5.05,
    baseOas: 91,
    duration: 7.45,
    netLeverage: 0.3,
    interestCoverage: 64.0,
    collateralType:
      'Alphabet (Feb & Aug 2026 USD Offerings — $45.0B; excludes Nov 2026 EUR/CAD tranches) · Aa2 / AA+ Feb 9, 2026 10Y Fixed',
    specialCovenant: 'Standard AA+ Unsecured Indenture · Feb 9, 2026 Form 424B2 ($20.0B USD Offering)',
    gpuExposurePct: 28,
    takeOrPayCoveragePct: 97,
    covenantScore: 9.8,
    unrestrictedSubLeakageRisk: 'Low',
    haircutRecoveryBasePct: 98,
    haircutRecoveryStressPct: 93,
    projectSummary:
      '$4,250M 10-year benchmark tranche (4.800% due Feb 15, 2036; Aa2 / AA+) from Alphabet’s Feb 9, 2026 $20.0B USD offering. Scope: Alphabet (Feb & Aug 2026 USD Offerings — $45.0B; excludes Nov 2026 EUR/CAD tranches).',
    volatility: 0.25,
    sourceUrl: 'https://www.sec.gov/Archives/edgar/data/1652044/000119312526046846/d108033d424b2.htm',
  },
  {
    id: 'googl-feb26-550-46',
    ticker: 'GOOGL',
    issuer: 'Alphabet Inc 5.500% Notes due 2046 (Feb 2026 424B2)',
    cusip: '02079KBP9',
    coupon: 5.5,
    pricingDate: '2026-02-09',
    maturityYear: 2046,
    maturityDate: '2046-02-15',
    nextCallDate: '2045-08-15',
    subSector: 'AI Data Centers',
    structureType: 'Senior Unsecured',
    rating: 'AA+',
    ratingBucket: 'IG',
    seniority: 'Senior Unsecured',
    issueSizeM: 1500,
    basePrice: 99.1,
    baseYtw: 5.58,
    baseOas: 144,
    duration: 12.1,
    netLeverage: 0.3,
    interestCoverage: 64.0,
    collateralType:
      'Alphabet (Feb & Aug 2026 USD Offerings — $45.0B; excludes Nov 2026 EUR/CAD tranches) · Aa2 / AA+ Feb 9, 2026 20Y Fixed',
    specialCovenant: 'Standard AA+ Unsecured Indenture · Feb 9, 2026 Form 424B2 ($20.0B USD Offering)',
    gpuExposurePct: 28,
    takeOrPayCoveragePct: 97,
    covenantScore: 9.8,
    unrestrictedSubLeakageRisk: 'Low',
    haircutRecoveryBasePct: 98,
    haircutRecoveryStressPct: 93,
    projectSummary:
      '$1,500M 20-year long-bond tranche (5.500% due Feb 15, 2046; Aa2 / AA+) from Alphabet’s Feb 9, 2026 $20.0B USD offering. Scope: Alphabet (Feb & Aug 2026 USD Offerings — $45.0B; excludes Nov 2026 EUR/CAD tranches).',
    volatility: 0.3,
    sourceUrl: 'https://www.sec.gov/Archives/edgar/data/1652044/000119312526046846/d108033d424b2.htm',
  },
  {
    id: 'googl-feb26-565-56',
    ticker: 'GOOGL',
    issuer: 'Alphabet Inc 5.650% Notes due 2056 (Feb 2026 424B2)',
    cusip: '02079KBQ7',
    coupon: 5.65,
    pricingDate: '2026-02-09',
    maturityYear: 2056,
    maturityDate: '2056-02-15',
    nextCallDate: '2055-08-15',
    subSector: 'AI Data Centers',
    structureType: 'Senior Unsecured',
    rating: 'AA+',
    ratingBucket: 'IG',
    seniority: 'Senior Unsecured',
    issueSizeM: 4000,
    basePrice: 99.3,
    baseYtw: 5.7,
    baseOas: 156,
    duration: 14.4,
    netLeverage: 0.3,
    interestCoverage: 64.0,
    collateralType:
      'Alphabet (Feb & Aug 2026 USD Offerings — $45.0B; excludes Nov 2026 EUR/CAD tranches) · Aa2 / AA+ Feb 9, 2026 30Y Fixed',
    specialCovenant: 'Standard AA+ Unsecured Indenture · Feb 9, 2026 Form 424B2 ($20.0B USD Offering)',
    gpuExposurePct: 28,
    takeOrPayCoveragePct: 97,
    covenantScore: 9.8,
    unrestrictedSubLeakageRisk: 'Low',
    haircutRecoveryBasePct: 98,
    haircutRecoveryStressPct: 92,
    projectSummary:
      '$4,000M 30-year long-bond tranche (5.650% due Feb 15, 2056; Aa2 / AA+) from Alphabet’s Feb 9, 2026 $20.0B USD offering. Scope: Alphabet (Feb & Aug 2026 USD Offerings — $45.0B; excludes Nov 2026 EUR/CAD tranches).',
    volatility: 0.33,
    sourceUrl: 'https://www.sec.gov/Archives/edgar/data/1652044/000119312526046846/d108033d424b2.htm',
  },
  {
    id: 'googl-feb26-575-66',
    ticker: 'GOOGL',
    issuer: 'Alphabet Inc 5.750% Notes due 2066 (Feb 2026 424B2)',
    cusip: '02079KBR5',
    coupon: 5.75,
    pricingDate: '2026-02-09',
    maturityYear: 2066,
    maturityDate: '2066-02-15',
    nextCallDate: '2065-08-15',
    subSector: 'AI Data Centers',
    structureType: 'Senior Unsecured',
    rating: 'AA+',
    ratingBucket: 'IG',
    seniority: 'Senior Unsecured',
    issueSizeM: 1750,
    basePrice: 99.15,
    baseYtw: 5.81,
    baseOas: 167,
    duration: 15.8,
    netLeverage: 0.3,
    interestCoverage: 64.0,
    collateralType:
      'Alphabet (Feb & Aug 2026 USD Offerings — $45.0B; excludes Nov 2026 EUR/CAD tranches) · Aa2 / AA+ Feb 9, 2026 40Y Fixed',
    specialCovenant: 'Standard AA+ Unsecured Indenture · Feb 9, 2026 Form 424B2 ($20.0B USD Offering)',
    gpuExposurePct: 28,
    takeOrPayCoveragePct: 97,
    covenantScore: 9.8,
    unrestrictedSubLeakageRisk: 'Low',
    haircutRecoveryBasePct: 98,
    haircutRecoveryStressPct: 92,
    projectSummary:
      '$1,750M 40-year century-curve tranche (5.750% due Feb 15, 2066; Aa2 / AA+) from Alphabet’s Feb 9, 2026 $20.0B USD offering. Scope: Alphabet (Feb & Aug 2026 USD Offerings — $45.0B; excludes Nov 2026 EUR/CAD tranches).',
    volatility: 0.35,
    sourceUrl: 'https://www.sec.gov/Archives/edgar/data/1652044/000119312526046846/d108033d424b2.htm',
  },
  {
    id: 'googl-aug26-frn-28',
    ticker: 'GOOGL',
    issuer: 'Alphabet Inc Floating Rate Notes due 2028 (Aug 2026 424B2)',
    cusip: '02079KBS3',
    coupon: 4.42,
    couponDisplay: 'Compounded SOFR + 44 bps',
    isFloatingRate: true,
    pricingDate: '2026-08-06',
    maturityYear: 2028,
    maturityDate: '2028-08-10',
    nextCallDate: '2028-07-10',
    subSector: 'AI Data Centers',
    structureType: 'Senior Unsecured',
    rating: 'AA+',
    ratingBucket: 'IG',
    seniority: 'Senior Unsecured',
    issueSizeM: 750,
    basePrice: 100.0,
    baseYtw: 4.42,
    baseOas: 44,
    duration: 0.25,
    netLeverage: 0.3,
    interestCoverage: 64.0,
    collateralType:
      'Alphabet (Feb & Aug 2026 USD Offerings — $45.0B; excludes Nov 2026 EUR/CAD tranches) · Aa2 / AA+ Aug 6, 2026 2Y FRN',
    specialCovenant: 'Standard AA+ Unsecured Indenture · Aug 6, 2026 Form 424B2 ($25.0B USD Offering)',
    gpuExposurePct: 26,
    takeOrPayCoveragePct: 97,
    covenantScore: 9.8,
    unrestrictedSubLeakageRisk: 'Low',
    haircutRecoveryBasePct: 98,
    haircutRecoveryStressPct: 95,
    projectSummary:
      '$750M 2-year floating-rate tranche (Compounded SOFR + 44 bps due Aug 10, 2028; Aa2 / AA+) from Alphabet’s Aug 6, 2026 $25.0B USD offering. Scope: Alphabet (Feb & Aug 2026 USD Offerings — $45.0B; excludes Nov 2026 EUR/CAD tranches).',
    volatility: 0.14,
    sourceUrl: 'https://www.sec.gov/Archives/edgar/data/1652044/000119312526340264/d32286d424b2.htm',
  },
  {
    id: 'googl-aug26-450-28',
    ticker: 'GOOGL',
    issuer: 'Alphabet Inc 4.500% Notes due 2028 (Aug 2026 424B2)',
    cusip: '02079KBT1',
    coupon: 4.5,
    pricingDate: '2026-08-06',
    maturityYear: 2028,
    maturityDate: '2028-08-10',
    nextCallDate: '2028-07-10',
    subSector: 'AI Data Centers',
    structureType: 'Senior Unsecured',
    rating: 'AA+',
    ratingBucket: 'IG',
    seniority: 'Senior Unsecured',
    issueSizeM: 1250,
    basePrice: 99.85,
    baseYtw: 4.59,
    baseOas: 45,
    duration: 1.65,
    netLeverage: 0.3,
    interestCoverage: 64.0,
    collateralType:
      'Alphabet (Feb & Aug 2026 USD Offerings — $45.0B; excludes Nov 2026 EUR/CAD tranches) · Aa2 / AA+ Aug 6, 2026 2Y Fixed',
    specialCovenant: 'Standard AA+ Unsecured Indenture · Aug 6, 2026 Form 424B2 ($25.0B USD Offering)',
    gpuExposurePct: 26,
    takeOrPayCoveragePct: 97,
    covenantScore: 9.8,
    unrestrictedSubLeakageRisk: 'Low',
    haircutRecoveryBasePct: 98,
    haircutRecoveryStressPct: 95,
    projectSummary:
      '$1,250M 2-year fixed tranche (4.500% due Aug 10, 2028; Aa2 / AA+) from Alphabet’s Aug 6, 2026 $25.0B USD offering. Scope: Alphabet (Feb & Aug 2026 USD Offerings — $45.0B; excludes Nov 2026 EUR/CAD tranches).',
    volatility: 0.16,
    sourceUrl: 'https://www.sec.gov/Archives/edgar/data/1652044/000119312526340264/d32286d424b2.htm',
  },
  {
    id: 'googl-aug26-frn-29',
    ticker: 'GOOGL',
    issuer: 'Alphabet Inc Floating Rate Notes due 2029 (Aug 2026 424B2)',
    cusip: '02079KBU8',
    coupon: 4.58,
    couponDisplay: 'Compounded SOFR + 60 bps',
    isFloatingRate: true,
    pricingDate: '2026-08-06',
    maturityYear: 2029,
    maturityDate: '2029-08-10',
    nextCallDate: '2029-07-10',
    subSector: 'AI Data Centers',
    structureType: 'Senior Unsecured',
    rating: 'AA+',
    ratingBucket: 'IG',
    seniority: 'Senior Unsecured',
    issueSizeM: 500,
    basePrice: 100.0,
    baseYtw: 4.58,
    baseOas: 60,
    duration: 0.25,
    netLeverage: 0.3,
    interestCoverage: 64.0,
    collateralType:
      'Alphabet (Feb & Aug 2026 USD Offerings — $45.0B; excludes Nov 2026 EUR/CAD tranches) · Aa2 / AA+ Aug 6, 2026 3Y FRN',
    specialCovenant: 'Standard AA+ Unsecured Indenture · Aug 6, 2026 Form 424B2 ($25.0B USD Offering)',
    gpuExposurePct: 26,
    takeOrPayCoveragePct: 97,
    covenantScore: 9.8,
    unrestrictedSubLeakageRisk: 'Low',
    haircutRecoveryBasePct: 98,
    haircutRecoveryStressPct: 95,
    projectSummary:
      '$500M 3-year floating-rate tranche (Compounded SOFR + 60 bps due Aug 10, 2029; Aa2 / AA+) from Alphabet’s Aug 6, 2026 $25.0B USD offering. Scope: Alphabet (Feb & Aug 2026 USD Offerings — $45.0B; excludes Nov 2026 EUR/CAD tranches).',
    volatility: 0.15,
    sourceUrl: 'https://www.sec.gov/Archives/edgar/data/1652044/000119312526340264/d32286d424b2.htm',
  },
  {
    id: 'googl-aug26-4625-29',
    ticker: 'GOOGL',
    issuer: 'Alphabet Inc 4.625% Notes due 2029 (Aug 2026 424B2)',
    cusip: '02079KBV6',
    coupon: 4.625,
    pricingDate: '2026-08-06',
    maturityYear: 2029,
    maturityDate: '2029-08-10',
    nextCallDate: '2029-07-10',
    subSector: 'AI Data Centers',
    structureType: 'Senior Unsecured',
    rating: 'AA+',
    ratingBucket: 'IG',
    seniority: 'Senior Unsecured',
    issueSizeM: 2000,
    basePrice: 99.85,
    baseYtw: 4.69,
    baseOas: 55,
    duration: 2.55,
    netLeverage: 0.3,
    interestCoverage: 64.0,
    collateralType:
      'Alphabet (Feb & Aug 2026 USD Offerings — $45.0B; excludes Nov 2026 EUR/CAD tranches) · Aa2 / AA+ Aug 6, 2026 3Y Fixed',
    specialCovenant: 'Standard AA+ Unsecured Indenture · Aug 6, 2026 Form 424B2 ($25.0B USD Offering)',
    gpuExposurePct: 26,
    takeOrPayCoveragePct: 97,
    covenantScore: 9.8,
    unrestrictedSubLeakageRisk: 'Low',
    haircutRecoveryBasePct: 98,
    haircutRecoveryStressPct: 95,
    projectSummary:
      '$2,000M 3-year fixed tranche (4.625% due Aug 10, 2029; Aa2 / AA+) from Alphabet’s Aug 6, 2026 $25.0B USD offering. Scope: Alphabet (Feb & Aug 2026 USD Offerings — $45.0B; excludes Nov 2026 EUR/CAD tranches).',
    volatility: 0.18,
    sourceUrl: 'https://www.sec.gov/Archives/edgar/data/1652044/000119312526340264/d32286d424b2.htm',
  },
  {
    id: 'googl-aug26-4875-31',
    ticker: 'GOOGL',
    issuer: 'Alphabet Inc 4.875% Notes due 2031 (Aug 2026 424B2)',
    cusip: '02079KBW4',
    coupon: 4.875,
    pricingDate: '2026-08-06',
    maturityYear: 2031,
    maturityDate: '2031-08-15',
    nextCallDate: '2031-07-15',
    subSector: 'AI Data Centers',
    structureType: 'Senior Unsecured',
    rating: 'AA+',
    ratingBucket: 'IG',
    seniority: 'Senior Unsecured',
    issueSizeM: 3500,
    basePrice: 100.3,
    baseYtw: 4.8,
    baseOas: 66,
    duration: 4.25,
    netLeverage: 0.3,
    interestCoverage: 64.0,
    collateralType:
      'Alphabet (Feb & Aug 2026 USD Offerings — $45.0B; excludes Nov 2026 EUR/CAD tranches) · Aa2 / AA+ Aug 6, 2026 5Y Fixed',
    specialCovenant: 'Standard AA+ Unsecured Indenture · Aug 6, 2026 Form 424B2 ($25.0B USD Offering)',
    gpuExposurePct: 26,
    takeOrPayCoveragePct: 97,
    covenantScore: 9.8,
    unrestrictedSubLeakageRisk: 'Low',
    haircutRecoveryBasePct: 98,
    haircutRecoveryStressPct: 94,
    projectSummary:
      '$3,500M 5-year fixed tranche (4.875% due Aug 15, 2031; Aa2 / AA+) from Alphabet’s Aug 6, 2026 $25.0B USD offering. Scope: Alphabet (Feb & Aug 2026 USD Offerings — $45.0B; excludes Nov 2026 EUR/CAD tranches).',
    volatility: 0.21,
    sourceUrl: 'https://www.sec.gov/Archives/edgar/data/1652044/000119312526340264/d32286d424b2.htm',
  },
  {
    id: 'googl-aug26-520-33',
    ticker: 'GOOGL',
    issuer: 'Alphabet Inc 5.200% Notes due 2033 (Aug 2026 424B2)',
    cusip: '02079KBX2',
    coupon: 5.2,
    pricingDate: '2026-08-06',
    maturityYear: 2033,
    maturityDate: '2033-08-15',
    nextCallDate: '2033-06-15',
    subSector: 'AI Data Centers',
    structureType: 'Senior Unsecured',
    rating: 'AA+',
    ratingBucket: 'IG',
    seniority: 'Senior Unsecured',
    issueSizeM: 2500,
    basePrice: 101.4,
    baseYtw: 4.95,
    baseOas: 81,
    duration: 5.75,
    netLeverage: 0.3,
    interestCoverage: 64.0,
    collateralType:
      'Alphabet (Feb & Aug 2026 USD Offerings — $45.0B; excludes Nov 2026 EUR/CAD tranches) · Aa2 / AA+ Aug 6, 2026 7Y Fixed',
    specialCovenant: 'Standard AA+ Unsecured Indenture · Aug 6, 2026 Form 424B2 ($25.0B USD Offering)',
    gpuExposurePct: 27,
    takeOrPayCoveragePct: 97,
    covenantScore: 9.8,
    unrestrictedSubLeakageRisk: 'Low',
    haircutRecoveryBasePct: 98,
    haircutRecoveryStressPct: 94,
    projectSummary:
      '$2,500M 7-year fixed tranche (5.200% due Aug 15, 2033; Aa2 / AA+) from Alphabet’s Aug 6, 2026 $25.0B USD offering. Scope: Alphabet (Feb & Aug 2026 USD Offerings — $45.0B; excludes Nov 2026 EUR/CAD tranches).',
    volatility: 0.23,
    sourceUrl: 'https://www.sec.gov/Archives/edgar/data/1652044/000119312526340264/d32286d424b2.htm',
  },
  {
    id: 'googl-aug26-545-36',
    ticker: 'GOOGL',
    issuer: 'Alphabet Inc 5.450% Notes due 2036 (Aug 2026 424B2)',
    cusip: '02079KBY0',
    coupon: 5.45,
    pricingDate: '2026-08-06',
    maturityYear: 2036,
    maturityDate: '2036-08-15',
    nextCallDate: '2036-05-15',
    subSector: 'AI Data Centers',
    structureType: 'Senior Unsecured',
    rating: 'AA+',
    ratingBucket: 'IG',
    seniority: 'Senior Unsecured',
    issueSizeM: 4500,
    basePrice: 102.6,
    baseYtw: 5.1,
    baseOas: 96,
    duration: 7.75,
    netLeverage: 0.3,
    interestCoverage: 64.0,
    collateralType:
      'Alphabet (Feb & Aug 2026 USD Offerings — $45.0B; excludes Nov 2026 EUR/CAD tranches) · Aa2 / AA+ Aug 6, 2026 10Y Fixed',
    specialCovenant: 'Standard AA+ Unsecured Indenture · Aug 6, 2026 Form 424B2 ($25.0B USD Offering)',
    gpuExposurePct: 28,
    takeOrPayCoveragePct: 97,
    covenantScore: 9.8,
    unrestrictedSubLeakageRisk: 'Low',
    haircutRecoveryBasePct: 98,
    haircutRecoveryStressPct: 93,
    projectSummary:
      '$4,500M 10-year benchmark tranche (5.450% due Aug 15, 2036; Aa2 / AA+) from Alphabet’s Aug 6, 2026 $25.0B USD offering. Scope: Alphabet (Feb & Aug 2026 USD Offerings — $45.0B; excludes Nov 2026 EUR/CAD tranches).',
    volatility: 0.26,
    sourceUrl: 'https://www.sec.gov/Archives/edgar/data/1652044/000119312526340264/d32286d424b2.htm',
  },
  {
    id: 'googl-aug26-625-46',
    ticker: 'GOOGL',
    issuer: 'Alphabet Inc 6.250% Notes due 2046 (Aug 2026 424B2)',
    cusip: '02079KBZ7',
    coupon: 6.25,
    pricingDate: '2026-08-06',
    maturityYear: 2046,
    maturityDate: '2046-08-15',
    nextCallDate: '2046-02-15',
    subSector: 'AI Data Centers',
    structureType: 'Senior Unsecured',
    rating: 'AA+',
    ratingBucket: 'IG',
    seniority: 'Senior Unsecured',
    issueSizeM: 3000,
    basePrice: 107.1,
    baseYtw: 5.65,
    baseOas: 151,
    duration: 12.1,
    netLeverage: 0.3,
    interestCoverage: 64.0,
    collateralType:
      'Alphabet (Feb & Aug 2026 USD Offerings — $45.0B; excludes Nov 2026 EUR/CAD tranches) · Aa2 / AA+ Aug 6, 2026 20Y Fixed',
    specialCovenant: 'Standard AA+ Unsecured Indenture · Aug 6, 2026 Form 424B2 ($25.0B USD Offering)',
    gpuExposurePct: 28,
    takeOrPayCoveragePct: 97,
    covenantScore: 9.8,
    unrestrictedSubLeakageRisk: 'Low',
    haircutRecoveryBasePct: 98,
    haircutRecoveryStressPct: 93,
    projectSummary:
      '$3,000M 20-year long-bond tranche (6.250% due Aug 15, 2046; Aa2 / AA+) from Alphabet’s Aug 6, 2026 $25.0B USD offering. Scope: Alphabet (Feb & Aug 2026 USD Offerings — $45.0B; excludes Nov 2026 EUR/CAD tranches).',
    volatility: 0.31,
    sourceUrl: 'https://www.sec.gov/Archives/edgar/data/1652044/000119312526340264/d32286d424b2.htm',
  },
  {
    id: 'googl-aug26-6375-56',
    ticker: 'GOOGL',
    issuer: 'Alphabet Inc 6.375% Notes due 2056 (Aug 2026 424B2)',
    cusip: '02079KCA1',
    coupon: 6.375,
    pricingDate: '2026-08-06',
    maturityYear: 2056,
    maturityDate: '2056-08-15',
    nextCallDate: '2056-02-15',
    subSector: 'AI Data Centers',
    structureType: 'Senior Unsecured',
    rating: 'AA+',
    ratingBucket: 'IG',
    seniority: 'Senior Unsecured',
    issueSizeM: 4500,
    basePrice: 108.4,
    baseYtw: 5.77,
    baseOas: 163,
    duration: 14.3,
    netLeverage: 0.3,
    interestCoverage: 64.0,
    collateralType:
      'Alphabet (Feb & Aug 2026 USD Offerings — $45.0B; excludes Nov 2026 EUR/CAD tranches) · Aa2 / AA+ Aug 6, 2026 30Y Fixed',
    specialCovenant: 'Standard AA+ Unsecured Indenture · Aug 6, 2026 Form 424B2 ($25.0B USD Offering)',
    gpuExposurePct: 28,
    takeOrPayCoveragePct: 97,
    covenantScore: 9.8,
    unrestrictedSubLeakageRisk: 'Low',
    haircutRecoveryBasePct: 98,
    haircutRecoveryStressPct: 92,
    projectSummary:
      '$4,500M 30-year long-bond tranche (6.375% due Aug 15, 2056; Aa2 / AA+) from Alphabet’s Aug 6, 2026 $25.0B USD offering. Scope: Alphabet (Feb & Aug 2026 USD Offerings — $45.0B; excludes Nov 2026 EUR/CAD tranches).',
    volatility: 0.34,
    sourceUrl: 'https://www.sec.gov/Archives/edgar/data/1652044/000119312526340264/d32286d424b2.htm',
  },
  {
    id: 'googl-aug26-650-66',
    ticker: 'GOOGL',
    issuer: 'Alphabet Inc 6.500% Notes due 2066 (Aug 2026 424B2)',
    cusip: '02079KCB9',
    coupon: 6.5,
    pricingDate: '2026-08-06',
    maturityYear: 2066,
    maturityDate: '2066-08-15',
    nextCallDate: '2066-02-15',
    subSector: 'AI Data Centers',
    structureType: 'Senior Unsecured',
    rating: 'AA+',
    ratingBucket: 'IG',
    seniority: 'Senior Unsecured',
    issueSizeM: 2500,
    basePrice: 109.1,
    baseYtw: 5.88,
    baseOas: 174,
    duration: 15.65,
    netLeverage: 0.3,
    interestCoverage: 64.0,
    collateralType:
      'Alphabet (Feb & Aug 2026 USD Offerings — $45.0B; excludes Nov 2026 EUR/CAD tranches) · Aa2 / AA+ Aug 6, 2026 40Y Fixed',
    specialCovenant: 'Standard AA+ Unsecured Indenture · Aug 6, 2026 Form 424B2 ($25.0B USD Offering)',
    gpuExposurePct: 28,
    takeOrPayCoveragePct: 97,
    covenantScore: 9.8,
    unrestrictedSubLeakageRisk: 'Low',
    haircutRecoveryBasePct: 98,
    haircutRecoveryStressPct: 92,
    projectSummary:
      '$2,500M 40-year century-curve tranche (6.500% due Aug 15, 2066; Aa2 / AA+) from Alphabet’s Aug 6, 2026 $25.0B USD offering. Scope: Alphabet (Feb & Aug 2026 USD Offerings — $45.0B; excludes Nov 2026 EUR/CAD tranches).',
    volatility: 0.36,
    sourceUrl: 'https://www.sec.gov/Archives/edgar/data/1652044/000119312526340264/d32286d424b2.htm',
  },
  {
    id: 'amzn-ddtl-sofr-29',
    ticker: 'AMZN',
    issuer: 'Amazon.com, Inc. Delayed-Draw Term Loan (Citibank Facility)',
    cusip: '023135DD7',
    coupon: 4.605,
    couponDisplay: 'SOFR + 62.5–87.5 bps (AA tier: +62.5 bps)',
    isFloatingRate: true,
    instrumentType: 'Bank Facility',
    pricingDate: '2026-09-30',
    maturityYear: 2029,
    maturityDate: '2029-09-30',
    maturityLabel: 'September 2029',
    nextCallDate: '2027-09-30',
    subSector: 'AI Data Centers',
    structureType: 'Senior Unsecured',
    rating: 'AA',
    ratingBucket: 'IG',
    seniority: 'Senior Unsecured',
    issueSizeM: 17500,
    basePrice: 100.0,
    baseYtw: 4.61,
    baseOas: 62.5,
    duration: 2.8,
    netLeverage: 0.9,
    interestCoverage: 31.5,
    collateralType:
      'Amazon (July 2026 $25B Offering + $17.5B DDTL) · Citibank AA Senior Unsecured DDTL (SOFR + 62.5–87.5 bps, AA tier: +62.5 bps · Due September 2029)',
    specialCovenant: 'Standard IG Unsecured Syndicated Credit Agreement · Multi-Draw AWS & General Corporate Liquidity',
    gpuExposurePct: 40,
    takeOrPayCoveragePct: 96,
    covenantScore: 9.5,
    unrestrictedSubLeakageRisk: 'Low',
    haircutRecoveryBasePct: 96,
    haircutRecoveryStressPct: 91,
    projectSummary:
      '$17,500M senior unsecured delayed-draw term loan arranged with Citibank maturing September 2029 at floating SOFR + 62.5–87.5 bps (AA tier: +62.5 bps) per Amazon’s Q3 2026 Form 10-Q. Coverage scope: Amazon (July 2026 $25B Offering + $17.5B DDTL) = $42.5B tracked total.',
    volatility: 0.18,
    sourceUrl: 'https://www.sec.gov/Archives/edgar/data/1018724/000101872426000040/amzn-20260930.htm',
    aiShareRationale:
      'Desk Estimate (50%): Balances AWS AI data-center and custom-silicon capex against global e-commerce retail, logistics, and media operations.',
  },
  {
    id: 'amzn-frn-29',
    ticker: 'AMZN',
    issuer: 'Amazon.com, Inc. Floating Rate Notes due 2029 (Jul 2026 FWP)',
    cusip: '023135DA3',
    coupon: 4.56,
    couponDisplay: 'Compounded SOFR + 58 bps',
    isFloatingRate: true,
    pricingDate: '2026-07-09',
    maturityYear: 2029,
    maturityDate: '2029-07-09',
    nextCallDate: '2029-06-09',
    subSector: 'AI Data Centers',
    structureType: 'Senior Unsecured',
    rating: 'AA',
    ratingBucket: 'IG',
    seniority: 'Senior Unsecured',
    issueSizeM: 750,
    basePrice: 100.0,
    baseYtw: 4.56,
    baseOas: 58,
    duration: 0.25,
    netLeverage: 0.9,
    interestCoverage: 31.5,
    collateralType:
      'Amazon (July 2026 $25B Offering + $17.5B DDTL) · A1 / AA / AA- Unsecured Parent Balance Sheet (3Y FRN)',
    specialCovenant: 'Standard AA Senior Unsecured Indenture (SEC Form 424B5 / FWP)',
    gpuExposurePct: 30,
    takeOrPayCoveragePct: 96,
    covenantScore: 9.5,
    unrestrictedSubLeakageRisk: 'Low',
    haircutRecoveryBasePct: 96,
    haircutRecoveryStressPct: 91,
    projectSummary:
      '$750M 3-year floating-rate tranche (Compounded SOFR + 58 bps due July 9, 2029; A1 / AA / AA-) from Amazon’s exact $25.0B July 9, 2026 SEC offering. Coverage scope: Amazon (July 2026 $25B Offering + $17.5B DDTL) = $42.5B tracked total.',
    volatility: 0.16,
    sourceUrl: 'https://www.sec.gov/Archives/edgar/data/1018724/000110465926081334/tm2619352d3_fwp.htm',
    aiShareRationale:
      'Desk Estimate (50%): Balances AWS AI data-center and custom-silicon capex against global e-commerce retail, logistics, and media operations.',
  },
  {
    id: 'amzn-460-29',
    ticker: 'AMZN',
    issuer: 'Amazon.com, Inc. 4.600% Senior Notes due 2029 (Jul 2026 FWP)',
    cusip: '023135DB1',
    coupon: 4.6,
    pricingDate: '2026-07-09',
    maturityYear: 2029,
    maturityDate: '2029-07-09',
    nextCallDate: '2029-06-09',
    subSector: 'AI Data Centers',
    structureType: 'Senior Unsecured',
    rating: 'AA',
    ratingBucket: 'IG',
    seniority: 'Senior Unsecured',
    issueSizeM: 3500,
    basePrice: 100.0,
    baseYtw: 4.6,
    baseOas: 46,
    duration: 2.48,
    netLeverage: 0.9,
    interestCoverage: 31.5,
    collateralType:
      'Amazon (July 2026 $25B Offering + $17.5B DDTL) · A1 / AA / AA- Unsecured Parent Balance Sheet (3Y Fixed)',
    specialCovenant: 'Standard AA Senior Unsecured Indenture (SEC Form 424B5 / FWP)',
    gpuExposurePct: 30,
    takeOrPayCoveragePct: 96,
    covenantScore: 9.5,
    unrestrictedSubLeakageRisk: 'Low',
    haircutRecoveryBasePct: 96,
    haircutRecoveryStressPct: 91,
    projectSummary:
      '$3,500M 3-year fixed-rate tranche (4.600% due July 9, 2029; A1 / AA / AA-) from Amazon’s exact $25.0B July 9, 2026 SEC offering. Coverage scope: Amazon (July 2026 $25B Offering + $17.5B DDTL) = $42.5B tracked total.',
    volatility: 0.2,
    sourceUrl: 'https://www.sec.gov/Archives/edgar/data/1018724/000110465926081334/tm2619352d3_fwp.htm',
    aiShareRationale:
      'Desk Estimate (50%): Balances AWS AI data-center and custom-silicon capex against global e-commerce retail, logistics, and media operations.',
  },
  {
    id: 'amzn-480-31',
    ticker: 'AMZN',
    issuer: 'Amazon.com, Inc. 4.800% Senior Notes due 2031 (Jul 2026 FWP)',
    cusip: '023135DC9',
    coupon: 4.8,
    pricingDate: '2026-07-09',
    maturityYear: 2031,
    maturityDate: '2031-07-09',
    nextCallDate: '2031-06-09',
    subSector: 'AI Data Centers',
    structureType: 'Senior Unsecured',
    rating: 'AA',
    ratingBucket: 'IG',
    seniority: 'Senior Unsecured',
    issueSizeM: 4250,
    basePrice: 100.32,
    baseYtw: 4.72,
    baseOas: 58,
    duration: 4.18,
    netLeverage: 0.9,
    interestCoverage: 31.5,
    collateralType:
      'Amazon (July 2026 $25B Offering + $17.5B DDTL) · A1 / AA / AA- Unsecured Parent Balance Sheet (5Y Fixed)',
    specialCovenant: 'Standard AA Senior Unsecured Indenture (SEC Form 424B5 / FWP)',
    gpuExposurePct: 30,
    takeOrPayCoveragePct: 96,
    covenantScore: 9.5,
    unrestrictedSubLeakageRisk: 'Low',
    haircutRecoveryBasePct: 96,
    haircutRecoveryStressPct: 91,
    projectSummary:
      '$4,250M 5-year fixed-rate tranche (4.800% due July 9, 2031; A1 / AA / AA-) from Amazon’s exact $25.0B July 9, 2026 SEC offering. Coverage scope: Amazon (July 2026 $25B Offering + $17.5B DDTL) = $42.5B tracked total.',
    volatility: 0.24,
    sourceUrl: 'https://www.sec.gov/Archives/edgar/data/1018724/000110465926081334/tm2619352d3_fwp.htm',
    aiShareRationale:
      'Desk Estimate (50%): Balances AWS AI data-center and custom-silicon capex against global e-commerce retail, logistics, and media operations.',
  },
  {
    id: 'amzn-510-33',
    ticker: 'AMZN',
    issuer: 'Amazon.com, Inc. 5.100% Senior Notes due 2033 (Jul 2026 FWP)',
    cusip: '023135DE5',
    coupon: 5.1,
    pricingDate: '2026-07-09',
    maturityYear: 2033,
    maturityDate: '2033-07-09',
    nextCallDate: '2033-05-09',
    subSector: 'AI Data Centers',
    structureType: 'Senior Unsecured',
    rating: 'AA',
    ratingBucket: 'IG',
    seniority: 'Senior Unsecured',
    issueSizeM: 3000,
    basePrice: 101.35,
    baseYtw: 4.86,
    baseOas: 72,
    duration: 5.65,
    netLeverage: 0.9,
    interestCoverage: 31.5,
    collateralType:
      'Amazon (July 2026 $25B Offering + $17.5B DDTL) · A1 / AA / AA- Unsecured Parent Balance Sheet (7Y Fixed)',
    specialCovenant: 'Standard AA Senior Unsecured Indenture (SEC Form 424B5 / FWP)',
    gpuExposurePct: 31,
    takeOrPayCoveragePct: 96,
    covenantScore: 9.5,
    unrestrictedSubLeakageRisk: 'Low',
    haircutRecoveryBasePct: 96,
    haircutRecoveryStressPct: 90,
    projectSummary:
      '$3,000M 7-year fixed-rate tranche (5.100% due July 9, 2033; A1 / AA / AA-) from Amazon’s exact $25.0B July 9, 2026 SEC offering. Coverage scope: Amazon (July 2026 $25B Offering + $17.5B DDTL) = $42.5B tracked total.',
    volatility: 0.26,
    sourceUrl: 'https://www.sec.gov/Archives/edgar/data/1018724/000110465926081334/tm2619352d3_fwp.htm',
    aiShareRationale:
      'Desk Estimate (50%): Balances AWS AI data-center and custom-silicon capex against global e-commerce retail, logistics, and media operations.',
  },
  {
    id: 'amzn-530-36',
    ticker: 'AMZN',
    issuer: 'Amazon.com, Inc. 5.300% Senior Notes due 2036 (Jul 2026 FWP)',
    cusip: '023135DF2',
    coupon: 5.3,
    pricingDate: '2026-07-09',
    maturityYear: 2036,
    maturityDate: '2036-07-09',
    nextCallDate: '2036-04-09',
    subSector: 'AI Data Centers',
    structureType: 'Senior Unsecured',
    rating: 'AA',
    ratingBucket: 'IG',
    seniority: 'Senior Unsecured',
    issueSizeM: 4500,
    basePrice: 102.4,
    baseYtw: 4.98,
    baseOas: 84,
    duration: 7.62,
    netLeverage: 0.9,
    interestCoverage: 31.5,
    collateralType:
      'Amazon (July 2026 $25B Offering + $17.5B DDTL) · A1 / AA / AA- Unsecured Parent Balance Sheet (10Y Benchmark)',
    specialCovenant: 'Standard AA Senior Unsecured Indenture (SEC Form 424B5 / FWP)',
    gpuExposurePct: 32,
    takeOrPayCoveragePct: 96,
    covenantScore: 9.5,
    unrestrictedSubLeakageRisk: 'Low',
    haircutRecoveryBasePct: 96,
    haircutRecoveryStressPct: 90,
    projectSummary:
      '$4,500M 10-year benchmark tranche (5.300% due July 9, 2036; A1 / AA / AA-) from Amazon’s exact $25.0B July 9, 2026 SEC offering. Coverage scope: Amazon (July 2026 $25B Offering + $17.5B DDTL) = $42.5B tracked total.',
    volatility: 0.28,
    sourceUrl: 'https://www.sec.gov/Archives/edgar/data/1018724/000110465926081334/tm2619352d3_fwp.htm',
    aiShareRationale:
      'Desk Estimate (50%): Balances AWS AI data-center and custom-silicon capex against global e-commerce retail, logistics, and media operations.',
  },
  {
    id: 'amzn-600-46',
    ticker: 'AMZN',
    issuer: 'Amazon.com, Inc. 6.000% Senior Notes due 2046 (Jul 2026 FWP)',
    cusip: '023135DG0',
    coupon: 6.0,
    pricingDate: '2026-07-09',
    maturityYear: 2046,
    maturityDate: '2046-07-09',
    nextCallDate: '2046-01-09',
    subSector: 'AI Data Centers',
    structureType: 'Senior Unsecured',
    rating: 'AA',
    ratingBucket: 'IG',
    seniority: 'Senior Unsecured',
    issueSizeM: 2750,
    basePrice: 109.2,
    baseYtw: 5.18,
    baseOas: 104,
    duration: 12.15,
    netLeverage: 0.9,
    interestCoverage: 31.5,
    collateralType:
      'Amazon (July 2026 $25B Offering + $17.5B DDTL) · A1 / AA / AA- Unsecured Parent Balance Sheet (20Y Fixed)',
    specialCovenant: 'Standard AA Senior Unsecured Indenture (SEC Form 424B5 / FWP)',
    gpuExposurePct: 32,
    takeOrPayCoveragePct: 96,
    covenantScore: 9.5,
    unrestrictedSubLeakageRisk: 'Low',
    haircutRecoveryBasePct: 96,
    haircutRecoveryStressPct: 89,
    projectSummary:
      '$2,750M 20-year tranche (6.000% due July 9, 2046; A1 / AA / AA-) from Amazon’s exact $25.0B July 9, 2026 SEC offering. Coverage scope: Amazon (July 2026 $25B Offering + $17.5B DDTL) = $42.5B tracked total.',
    volatility: 0.34,
    sourceUrl: 'https://www.sec.gov/Archives/edgar/data/1018724/000110465926081334/tm2619352d3_fwp.htm',
    aiShareRationale:
      'Desk Estimate (50%): Balances AWS AI data-center and custom-silicon capex against global e-commerce retail, logistics, and media operations.',
  },
  {
    id: 'amzn-610-56',
    ticker: 'AMZN',
    issuer: 'Amazon.com, Inc. 6.100% Senior Notes due 2056 (Jul 2026 FWP)',
    cusip: '023135DH8',
    coupon: 6.1,
    pricingDate: '2026-07-09',
    maturityYear: 2056,
    maturityDate: '2056-07-09',
    nextCallDate: '2056-01-09',
    subSector: 'AI Data Centers',
    structureType: 'Senior Unsecured',
    rating: 'AA',
    ratingBucket: 'IG',
    seniority: 'Senior Unsecured',
    issueSizeM: 4000,
    basePrice: 110.8,
    baseYtw: 5.26,
    baseOas: 112,
    duration: 14.85,
    netLeverage: 0.9,
    interestCoverage: 31.5,
    collateralType:
      'Amazon (July 2026 $25B Offering + $17.5B DDTL) · A1 / AA / AA- Unsecured Parent Balance Sheet (30Y Fixed)',
    specialCovenant: 'Standard AA Senior Unsecured Indenture (SEC Form 424B5 / FWP)',
    gpuExposurePct: 32,
    takeOrPayCoveragePct: 96,
    covenantScore: 9.5,
    unrestrictedSubLeakageRisk: 'Low',
    haircutRecoveryBasePct: 96,
    haircutRecoveryStressPct: 88,
    projectSummary:
      '$4,000M 30-year long-bond tranche (6.100% due July 9, 2056; A1 / AA / AA-) from Amazon’s exact $25.0B July 9, 2026 SEC offering. Coverage scope: Amazon (July 2026 $25B Offering + $17.5B DDTL) = $42.5B tracked total.',
    volatility: 0.36,
    sourceUrl: 'https://www.sec.gov/Archives/edgar/data/1018724/000110465926081334/tm2619352d3_fwp.htm',
    aiShareRationale:
      'Desk Estimate (50%): Balances AWS AI data-center and custom-silicon capex against global e-commerce retail, logistics, and media operations.',
  },
  {
    id: 'amzn-625-66',
    ticker: 'AMZN',
    issuer: 'Amazon.com, Inc. 6.250% Senior Notes due 2066 (Jul 2026 FWP)',
    cusip: '023135DJ4',
    coupon: 6.25,
    pricingDate: '2026-07-09',
    maturityYear: 2066,
    maturityDate: '2066-07-09',
    nextCallDate: '2066-01-09',
    subSector: 'AI Data Centers',
    structureType: 'Senior Unsecured',
    rating: 'AA',
    ratingBucket: 'IG',
    seniority: 'Senior Unsecured',
    issueSizeM: 2250,
    basePrice: 112.1,
    baseYtw: 5.36,
    baseOas: 122,
    duration: 16.4,
    netLeverage: 0.9,
    interestCoverage: 31.5,
    collateralType:
      'Amazon (July 2026 $25B Offering + $17.5B DDTL) · A1 / AA / AA- Unsecured Parent Balance Sheet (40Y Fixed)',
    specialCovenant: 'Standard AA Senior Unsecured Indenture (SEC Form 424B5 / FWP)',
    gpuExposurePct: 32,
    takeOrPayCoveragePct: 96,
    covenantScore: 9.5,
    unrestrictedSubLeakageRisk: 'Low',
    haircutRecoveryBasePct: 96,
    haircutRecoveryStressPct: 87,
    projectSummary:
      '$2,250M 40-year ultra-long tranche (6.250% due July 9, 2066; A1 / AA / AA-) from Amazon’s exact $25.0B July 9, 2026 SEC offering. Coverage scope: Amazon (July 2026 $25B Offering + $17.5B DDTL) = $42.5B tracked total.',
    volatility: 0.39,
    sourceUrl: 'https://www.sec.gov/Archives/edgar/data/1018724/000110465926081334/tm2619352d3_fwp.htm',
    aiShareRationale:
      'Desk Estimate (50%): Balances AWS AI data-center and custom-silicon capex against global e-commerce retail, logistics, and media operations.',
  },
  {
    id: 'meta-555-36',
    ticker: 'META',
    issuer: 'Meta Platforms Senior Unsecured Notes (Oct 2025)',
    cusip: '30303M8R6',
    coupon: 5.55,
    pricingDate: '2025-10-30',
    maturityYear: 2036,
    maturityDate: '2036-10-15',
    nextCallDate: '2036-07-15',
    subSector: 'AI Data Centers',
    structureType: 'Senior Unsecured',
    rating: 'AA-',
    ratingBucket: 'IG',
    seniority: 'Senior Unsecured',
    issueSizeM: 30000,
    basePrice: 104.2,
    baseYtw: 4.92,
    baseOas: 78,
    duration: 7.55,
    netLeverage: 0.8,
    interestCoverage: 38.0,
    collateralType: 'AA- Unsecured Parent Balance Sheet (Oct 2025 $30B Multi-Tranche AI CapEx Offering)',
    specialCovenant: 'Standard AA- Negative Pledge (excludes ring-fenced Beignet & Sopaipilla JV SPVs)',
    gpuExposurePct: 36,
    takeOrPayCoveragePct: 95,
    covenantScore: 9.4,
    unrestrictedSubLeakageRisk: 'Low',
    haircutRecoveryBasePct: 96,
    haircutRecoveryStressPct: 88,
    projectSummary:
      'Meta Platforms $30.0B October 2025 multi-tranche AA- senior unsecured offering funding on-balance-sheet AI infrastructure alongside Meta’s off-balance-sheet Beignet and Sopaipilla campus JVs.',
    volatility: 0.31,
    sourceUrl: 'https://www.sec.gov/Archives/edgar/data/1326801/000119312525261217/d762778d424b2.htm',
  },
  {
    id: 'meta-455-31',
    ticker: 'META',
    issuer: 'Meta Platforms 4.550% Senior Notes (Apr 2026)',
    cusip: '30303MAF9',
    coupon: 4.55,
    pricingDate: '2026-04-30',
    maturityYear: 2031,
    maturityDate: '2031-05-15',
    nextCallDate: '2031-04-15',
    subSector: 'AI Data Centers',
    structureType: 'Senior Unsecured',
    rating: 'AA-',
    ratingBucket: 'IG',
    seniority: 'Senior Unsecured',
    issueSizeM: 3000,
    basePrice: 99.65,
    baseYtw: 4.66,
    baseOas: 52,
    duration: 4.12,
    netLeverage: 0.9,
    interestCoverage: 35.0,
    collateralType: 'AA- Unsecured Parent Balance Sheet (Apr 30 / May 4, 2026 $25B Offering · 5Y Tranche)',
    specialCovenant: 'Standard AA- Negative Pledge (excludes ring-fenced campus JV SPVs)',
    gpuExposurePct: 38,
    takeOrPayCoveragePct: 95,
    covenantScore: 9.4,
    unrestrictedSubLeakageRisk: 'Low',
    haircutRecoveryBasePct: 96,
    haircutRecoveryStressPct: 89,
    projectSummary:
      '$3.0B 5-year tranche (4.550% due May 15, 2031) of Meta Platforms’ $25.0B April 30 / May 4, 2026 6-tranche AA- senior unsecured bond offering.',
    volatility: 0.24,
  },
  {
    id: 'meta-4875-33',
    ticker: 'META',
    issuer: 'Meta Platforms 4.875% Senior Notes (Apr 2026)',
    cusip: '30303MAG7',
    coupon: 4.875,
    pricingDate: '2026-04-30',
    maturityYear: 2033,
    maturityDate: '2033-05-15',
    nextCallDate: '2033-03-15',
    subSector: 'AI Data Centers',
    structureType: 'Senior Unsecured',
    rating: 'AA-',
    ratingBucket: 'IG',
    seniority: 'Senior Unsecured',
    issueSizeM: 2000,
    basePrice: 100.45,
    baseYtw: 4.78,
    baseOas: 64,
    duration: 5.78,
    netLeverage: 0.9,
    interestCoverage: 35.0,
    collateralType: 'AA- Unsecured Parent Balance Sheet (Apr 30 / May 4, 2026 $25B Offering · 7Y Tranche)',
    specialCovenant: 'Standard AA- Negative Pledge (excludes ring-fenced campus JV SPVs)',
    gpuExposurePct: 38,
    takeOrPayCoveragePct: 95,
    covenantScore: 9.4,
    unrestrictedSubLeakageRisk: 'Low',
    haircutRecoveryBasePct: 96,
    haircutRecoveryStressPct: 89,
    projectSummary:
      '$2.0B 7-year tranche (4.875% due May 15, 2033) of Meta Platforms’ $25.0B April 30 / May 4, 2026 6-tranche AA- senior unsecured bond offering.',
    volatility: 0.27,
  },
  {
    id: 'meta-525-36',
    ticker: 'META',
    issuer: 'Meta Platforms 5.250% Senior Notes (Apr 2026)',
    cusip: '30303MAH5',
    coupon: 5.25,
    pricingDate: '2026-04-30',
    maturityYear: 2036,
    maturityDate: '2036-05-15',
    nextCallDate: '2036-02-15',
    subSector: 'AI Data Centers',
    structureType: 'Senior Unsecured',
    rating: 'AA-',
    ratingBucket: 'IG',
    seniority: 'Senior Unsecured',
    issueSizeM: 6000,
    basePrice: 102.6,
    baseYtw: 4.9,
    baseOas: 76,
    duration: 7.68,
    netLeverage: 0.9,
    interestCoverage: 35.0,
    collateralType: 'AA- Unsecured Parent Balance Sheet (Apr 30 / May 4, 2026 $25B Offering · 10Y Tranche)',
    specialCovenant: 'Standard AA- Negative Pledge (excludes ring-fenced campus JV SPVs)',
    gpuExposurePct: 38,
    takeOrPayCoveragePct: 95,
    covenantScore: 9.4,
    unrestrictedSubLeakageRisk: 'Low',
    haircutRecoveryBasePct: 96,
    haircutRecoveryStressPct: 88,
    projectSummary:
      '$6.0B 10-year benchmark tranche (5.250% due May 15, 2036) of Meta Platforms’ $25.0B April 30 / May 4, 2026 6-tranche AA- senior unsecured bond offering.',
    volatility: 0.3,
  },
  {
    id: 'meta-620-46',
    ticker: 'META',
    issuer: 'Meta Platforms 6.200% Senior Notes (Apr 2026)',
    cusip: '30303MAJ1',
    coupon: 6.2,
    pricingDate: '2026-04-30',
    maturityYear: 2046,
    maturityDate: '2046-05-15',
    nextCallDate: '2045-11-15',
    subSector: 'AI Data Centers',
    structureType: 'Senior Unsecured',
    rating: 'AA-',
    ratingBucket: 'IG',
    seniority: 'Senior Unsecured',
    issueSizeM: 4000,
    basePrice: 108.4,
    baseYtw: 5.1,
    baseOas: 96,
    duration: 12.28,
    netLeverage: 0.9,
    interestCoverage: 35.0,
    collateralType: 'AA- Unsecured Parent Balance Sheet (Apr 30 / May 4, 2026 $25B Offering · 20Y Tranche)',
    specialCovenant: 'Standard AA- Negative Pledge (excludes ring-fenced campus JV SPVs)',
    gpuExposurePct: 38,
    takeOrPayCoveragePct: 95,
    covenantScore: 9.4,
    unrestrictedSubLeakageRisk: 'Low',
    haircutRecoveryBasePct: 96,
    haircutRecoveryStressPct: 88,
    projectSummary:
      '$4.0B 20-year tranche (6.200% due May 15, 2046) of Meta Platforms’ $25.0B April 30 / May 4, 2026 6-tranche AA- senior unsecured bond offering.',
    volatility: 0.35,
  },
  {
    id: 'meta-630-56',
    ticker: 'META',
    issuer: 'Meta Platforms 6.300% Senior Notes (Apr 2026)',
    cusip: '30303MAK8',
    coupon: 6.3,
    pricingDate: '2026-04-30',
    maturityYear: 2056,
    maturityDate: '2056-05-15',
    nextCallDate: '2055-11-15',
    subSector: 'AI Data Centers',
    structureType: 'Senior Unsecured',
    rating: 'AA-',
    ratingBucket: 'IG',
    seniority: 'Senior Unsecured',
    issueSizeM: 6000,
    basePrice: 109.1,
    baseYtw: 5.24,
    baseOas: 110,
    duration: 14.9,
    netLeverage: 0.9,
    interestCoverage: 35.0,
    collateralType: 'AA- Unsecured Parent Balance Sheet (Apr 30 / May 4, 2026 $25B Offering · 30Y Tranche)',
    specialCovenant: 'Standard AA- Negative Pledge (excludes ring-fenced campus JV SPVs)',
    gpuExposurePct: 38,
    takeOrPayCoveragePct: 95,
    covenantScore: 9.4,
    unrestrictedSubLeakageRisk: 'Low',
    haircutRecoveryBasePct: 96,
    haircutRecoveryStressPct: 87,
    projectSummary:
      '$6.0B 30-year long-bond tranche (6.300% due May 15, 2056, CUSIP 30303MAK8) of Meta Platforms’ $25.0B April 30 / May 4, 2026 6-tranche AA- senior unsecured offering.',
    volatility: 0.38,
  },
  {
    id: 'meta-645-66',
    ticker: 'META',
    issuer: 'Meta Platforms 6.450% Senior Notes (Apr 2026)',
    cusip: '30303MAL6',
    coupon: 6.45,
    pricingDate: '2026-04-30',
    maturityYear: 2066,
    maturityDate: '2066-05-15',
    nextCallDate: '2065-11-15',
    subSector: 'AI Data Centers',
    structureType: 'Senior Unsecured',
    rating: 'AA-',
    ratingBucket: 'IG',
    seniority: 'Senior Unsecured',
    issueSizeM: 4000,
    basePrice: 110.2,
    baseYtw: 5.34,
    baseOas: 120,
    duration: 16.45,
    netLeverage: 0.9,
    interestCoverage: 35.0,
    collateralType: 'AA- Unsecured Parent Balance Sheet (Apr 30 / May 4, 2026 $25B Offering · 40Y Tranche)',
    specialCovenant: 'Standard AA- Negative Pledge (excludes ring-fenced campus JV SPVs)',
    gpuExposurePct: 38,
    takeOrPayCoveragePct: 95,
    covenantScore: 9.4,
    unrestrictedSubLeakageRisk: 'Low',
    haircutRecoveryBasePct: 96,
    haircutRecoveryStressPct: 86,
    projectSummary:
      '$4.0B 40-year ultra-long tranche (6.450% due May 15, 2066, CUSIP 30303MAL6) of Meta Platforms’ $25.0B April 30 / May 4, 2026 6-tranche AA- senior unsecured offering.',
    volatility: 0.4,
  },
  {
    id: 'orcl-700-29',
    ticker: 'ORCL',
    issuer: 'Oracle Corp 7.000% Senior Notes (Nov 2026 Term Sheet)',
    cusip: '68389XDB6',
    coupon: 7.0,
    pricingDate: '2026-11-04',
    maturityYear: 2029,
    maturityDate: '2029-11-04',
    nextCallDate: '2029-10-04',
    subSector: 'AI Data Centers',
    structureType: 'Senior Unsecured',
    rating: 'BBB',
    ratingBucket: 'IG',
    seniority: 'Senior Unsecured',
    issueSizeM: 2000,
    basePrice: 100.2,
    baseYtw: 6.94,
    baseOas: 280,
    duration: 2.7,
    netLeverage: 3.9,
    interestCoverage: 5.7,
    collateralType:
      'Baa2 / BBB- / BBB Unsecured Parent Obligation (Nov 4, 2026 Pricing Term Sheet · 3Y Tranche)',
    specialCovenant: 'Standard IG Negative Pledge · Nov 4, 2026 $10.0B Senior Notes Offering',
    gpuExposurePct: 50,
    takeOrPayCoveragePct: 92,
    covenantScore: 8.1,
    unrestrictedSubLeakageRisk: 'Moderate',
    haircutRecoveryBasePct: 86,
    haircutRecoveryStressPct: 70,
    projectSummary:
      '$2,000M 3-year senior unsecured tranche (7.000% due Nov 4, 2029; Baa2 / BBB- / BBB) from Oracle’s Nov 4, 2026 $10.0B pricing term sheet funding OCI AI data center expansion.',
    volatility: 0.52,
  },
  {
    id: 'orcl-745-31',
    ticker: 'ORCL',
    issuer: 'Oracle Corp 7.450% Senior Notes (Nov 2026 Term Sheet)',
    cusip: '68389XDC4',
    coupon: 7.45,
    pricingDate: '2026-11-04',
    maturityYear: 2031,
    maturityDate: '2031-11-04',
    nextCallDate: '2031-10-04',
    subSector: 'AI Data Centers',
    structureType: 'Senior Unsecured',
    rating: 'BBB',
    ratingBucket: 'IG',
    seniority: 'Senior Unsecured',
    issueSizeM: 1750,
    basePrice: 100.1,
    baseYtw: 7.42,
    baseOas: 328,
    duration: 4.15,
    netLeverage: 3.9,
    interestCoverage: 5.7,
    collateralType:
      'Baa2 / BBB- / BBB Unsecured Parent Obligation (Nov 4, 2026 Pricing Term Sheet · 5Y Tranche)',
    specialCovenant: 'Standard IG Negative Pledge · Nov 4, 2026 $10.0B Senior Notes Offering',
    gpuExposurePct: 50,
    takeOrPayCoveragePct: 92,
    covenantScore: 8.1,
    unrestrictedSubLeakageRisk: 'Moderate',
    haircutRecoveryBasePct: 86,
    haircutRecoveryStressPct: 70,
    projectSummary:
      '$1,750M 5-year senior unsecured tranche (7.450% due Nov 4, 2031; Baa2 / BBB- / BBB) from Oracle’s Nov 4, 2026 $10.0B pricing term sheet.',
    volatility: 0.56,
  },
  {
    id: 'orcl-785-33',
    ticker: 'ORCL',
    issuer: 'Oracle Corp 7.850% Senior Notes (Nov 2026 Term Sheet)',
    cusip: '68389XDD2',
    coupon: 7.85,
    pricingDate: '2026-11-04',
    maturityYear: 2033,
    maturityDate: '2033-11-04',
    nextCallDate: '2033-09-04',
    subSector: 'AI Data Centers',
    structureType: 'Senior Unsecured',
    rating: 'BBB',
    ratingBucket: 'IG',
    seniority: 'Senior Unsecured',
    issueSizeM: 2250,
    basePrice: 99.95,
    baseYtw: 7.86,
    baseOas: 372,
    duration: 5.42,
    netLeverage: 3.9,
    interestCoverage: 5.7,
    collateralType:
      'Baa2 / BBB- / BBB Unsecured Parent Obligation (Nov 4, 2026 Pricing Term Sheet · 7Y Tranche)',
    specialCovenant: 'Standard IG Negative Pledge · Nov 4, 2026 $10.0B Senior Notes Offering',
    gpuExposurePct: 50,
    takeOrPayCoveragePct: 92,
    covenantScore: 8.1,
    unrestrictedSubLeakageRisk: 'Moderate',
    haircutRecoveryBasePct: 85,
    haircutRecoveryStressPct: 69,
    projectSummary:
      '$2,250M 7-year senior unsecured tranche (7.850% due Nov 4, 2033; Baa2 / BBB- / BBB) from Oracle’s Nov 4, 2026 $10.0B pricing term sheet.',
    volatility: 0.6,
  },
  {
    id: 'orcl-800-37',
    ticker: 'ORCL',
    issuer: 'Oracle Corp 8.000% Senior Notes (Nov 2026 Term Sheet)',
    cusip: '68389XDE0',
    coupon: 8.0,
    pricingDate: '2026-11-04',
    maturityYear: 2037,
    maturityDate: '2037-02-04',
    nextCallDate: '2036-11-04',
    subSector: 'AI Data Centers',
    structureType: 'Senior Unsecured',
    rating: 'BBB',
    ratingBucket: 'IG',
    seniority: 'Senior Unsecured',
    issueSizeM: 2500,
    basePrice: 99.85,
    baseYtw: 8.02,
    baseOas: 388,
    duration: 7.35,
    netLeverage: 3.9,
    interestCoverage: 5.7,
    collateralType:
      'Baa2 / BBB- / BBB Unsecured Parent Obligation (Nov 4, 2026 Pricing Term Sheet · Long-10Y Tranche)',
    specialCovenant: 'Standard IG Negative Pledge · Nov 4, 2026 $10.0B Senior Notes Offering',
    gpuExposurePct: 50,
    takeOrPayCoveragePct: 92,
    covenantScore: 8.1,
    unrestrictedSubLeakageRisk: 'Moderate',
    haircutRecoveryBasePct: 85,
    haircutRecoveryStressPct: 68,
    projectSummary:
      '$2,500M benchmark senior unsecured tranche (8.000% due Feb 4, 2037; Baa2 / BBB- / BBB) from Oracle’s Nov 4, 2026 $10.0B pricing term sheet.',
    volatility: 0.64,
  },
  {
    id: 'orcl-865-46',
    ticker: 'ORCL',
    issuer: 'Oracle Corp 8.650% Senior Notes (Nov 2026 Term Sheet)',
    cusip: '68389XDF7',
    coupon: 8.65,
    pricingDate: '2026-11-04',
    maturityYear: 2046,
    maturityDate: '2046-11-04',
    nextCallDate: '2046-05-04',
    subSector: 'AI Data Centers',
    structureType: 'Senior Unsecured',
    rating: 'BBB',
    ratingBucket: 'IG',
    seniority: 'Senior Unsecured',
    issueSizeM: 1500,
    basePrice: 99.65,
    baseYtw: 8.68,
    baseOas: 454,
    duration: 10.82,
    netLeverage: 3.9,
    interestCoverage: 5.7,
    collateralType:
      'Baa2 / BBB- / BBB Unsecured Parent Obligation (Nov 4, 2026 Pricing Term Sheet · 20Y Tranche)',
    specialCovenant: 'Standard IG Negative Pledge · Nov 4, 2026 $10.0B Senior Notes Offering',
    gpuExposurePct: 50,
    takeOrPayCoveragePct: 92,
    covenantScore: 8.1,
    unrestrictedSubLeakageRisk: 'Moderate',
    haircutRecoveryBasePct: 84,
    haircutRecoveryStressPct: 67,
    projectSummary:
      '$1,500M 20-year long-bond tranche (8.650% due Nov 4, 2046; Baa2 / BBB- / BBB) from Oracle’s Nov 4, 2026 $10.0B pricing term sheet funding multi-gigawatt OCI supercluster commitments.',
    volatility: 0.68,
  },
  // Oracle Feb 4, 2026 $25.0B SEC 424B2 Offering (8 Tranches · Baa2 / BBB / BBB)
  {
    id: 'orcl-feb26-frn-29',
    ticker: 'ORCL',
    issuer: 'Oracle Corp Floating Rate Notes due 2029 (Feb 2026 424B2)',
    cusip: '68389XCP6',
    coupon: 5.09,
    couponDisplay: 'Compounded SOFR + 111 bps',
    isFloatingRate: true,
    pricingDate: '2026-02-04',
    maturityYear: 2029,
    maturityDate: '2029-02-04',
    nextCallDate: '2029-01-04',
    subSector: 'AI Data Centers',
    structureType: 'Senior Unsecured',
    rating: 'BBB',
    ratingBucket: 'IG',
    seniority: 'Senior Unsecured',
    issueSizeM: 500,
    basePrice: 100.0,
    baseYtw: 5.09,
    baseOas: 111,
    duration: 0.25,
    netLeverage: 3.9,
    interestCoverage: 5.7,
    collateralType:
      'Baa2 / BBB / BBB Unsecured Parent Obligation (Feb 4, 2026 $25.0B Offering · 3Y FRN)',
    specialCovenant: 'Standard IG Negative Pledge · Feb 4, 2026 Form 424B2 ($25.0B Offering)',
    gpuExposurePct: 48,
    takeOrPayCoveragePct: 92,
    covenantScore: 8.2,
    unrestrictedSubLeakageRisk: 'Moderate',
    haircutRecoveryBasePct: 86,
    haircutRecoveryStressPct: 71,
    projectSummary:
      '$500M 3-year floating-rate tranche (Compounded SOFR + 111 bps due Feb 4, 2029; Baa2 / BBB / BBB) from Oracle’s Feb 4, 2026 $25.0B senior unsecured offering.',
    volatility: 0.34,
    sourceUrl: 'https://www.sec.gov/Archives/edgar/data/1341439/000119312526035603/d33906d424b2.htm',
  },
  {
    id: 'orcl-feb26-455-29',
    ticker: 'ORCL',
    issuer: 'Oracle Corp 4.550% Notes due 2029 (Feb 2026 424B2)',
    cusip: '68389XCQ4',
    coupon: 4.55,
    pricingDate: '2026-02-04',
    maturityYear: 2029,
    maturityDate: '2029-02-04',
    nextCallDate: '2029-01-04',
    subSector: 'AI Data Centers',
    structureType: 'Senior Unsecured',
    rating: 'BBB',
    ratingBucket: 'IG',
    seniority: 'Senior Unsecured',
    issueSizeM: 3000,
    basePrice: 95.3,
    baseYtw: 6.89,
    baseOas: 275,
    duration: 2.05,
    netLeverage: 3.9,
    interestCoverage: 5.7,
    collateralType:
      'Baa2 / BBB / BBB Unsecured Parent Obligation (Feb 4, 2026 $25.0B Offering · 3Y Fixed)',
    specialCovenant: 'Standard IG Negative Pledge · Feb 4, 2026 Form 424B2 ($25.0B Offering)',
    gpuExposurePct: 48,
    takeOrPayCoveragePct: 92,
    covenantScore: 8.2,
    unrestrictedSubLeakageRisk: 'Moderate',
    haircutRecoveryBasePct: 86,
    haircutRecoveryStressPct: 71,
    projectSummary:
      '$3,000M 3-year fixed-rate tranche (4.550% due Feb 4, 2029; Baa2 / BBB / BBB) from Oracle’s Feb 4, 2026 $25.0B senior unsecured offering.',
    volatility: 0.44,
    sourceUrl: 'https://www.sec.gov/Archives/edgar/data/1341439/000119312526035603/d33906d424b2.htm',
  },
  {
    id: 'orcl-feb26-495-31',
    ticker: 'ORCL',
    issuer: 'Oracle Corp 4.950% Notes due 2031 (Feb 2026 424B2)',
    cusip: '68389XCR2',
    coupon: 4.95,
    pricingDate: '2026-02-04',
    maturityYear: 2031,
    maturityDate: '2031-02-04',
    nextCallDate: '2031-01-04',
    subSector: 'AI Data Centers',
    structureType: 'Senior Unsecured',
    rating: 'BBB',
    ratingBucket: 'IG',
    seniority: 'Senior Unsecured',
    issueSizeM: 3500,
    basePrice: 91.6,
    baseYtw: 7.34,
    baseOas: 320,
    duration: 3.7,
    netLeverage: 3.9,
    interestCoverage: 5.7,
    collateralType:
      'Baa2 / BBB / BBB Unsecured Parent Obligation (Feb 4, 2026 $25.0B Offering · 5Y Fixed)',
    specialCovenant: 'Standard IG Negative Pledge · Feb 4, 2026 Form 424B2 ($25.0B Offering)',
    gpuExposurePct: 48,
    takeOrPayCoveragePct: 92,
    covenantScore: 8.2,
    unrestrictedSubLeakageRisk: 'Moderate',
    haircutRecoveryBasePct: 86,
    haircutRecoveryStressPct: 70,
    projectSummary:
      '$3,500M 5-year fixed-rate tranche (4.950% due Feb 4, 2031; Baa2 / BBB / BBB) from Oracle’s Feb 4, 2026 $25.0B senior unsecured offering.',
    volatility: 0.5,
    sourceUrl: 'https://www.sec.gov/Archives/edgar/data/1341439/000119312526035603/d33906d424b2.htm',
  },
  {
    id: 'orcl-feb26-535-33',
    ticker: 'ORCL',
    issuer: 'Oracle Corp 5.350% Notes due 2033 (Feb 2026 424B2)',
    cusip: '68389XCS0',
    coupon: 5.35,
    pricingDate: '2026-02-04',
    maturityYear: 2033,
    maturityDate: '2033-05-04',
    nextCallDate: '2033-03-04',
    subSector: 'AI Data Centers',
    structureType: 'Senior Unsecured',
    rating: 'BBB',
    ratingBucket: 'IG',
    seniority: 'Senior Unsecured',
    issueSizeM: 3000,
    basePrice: 88.25,
    baseYtw: 7.72,
    baseOas: 358,
    duration: 5.4,
    netLeverage: 3.9,
    interestCoverage: 5.7,
    collateralType:
      'Baa2 / BBB / BBB Unsecured Parent Obligation (Feb 4, 2026 $25.0B Offering · 7Y Fixed)',
    specialCovenant: 'Standard IG Negative Pledge · Feb 4, 2026 Form 424B2 ($25.0B Offering)',
    gpuExposurePct: 48,
    takeOrPayCoveragePct: 92,
    covenantScore: 8.2,
    unrestrictedSubLeakageRisk: 'Moderate',
    haircutRecoveryBasePct: 86,
    haircutRecoveryStressPct: 70,
    projectSummary:
      '$3,000M 7-year fixed-rate tranche (5.350% due May 4, 2033; Baa2 / BBB / BBB) from Oracle’s Feb 4, 2026 $25.0B senior unsecured offering.',
    volatility: 0.54,
    sourceUrl: 'https://www.sec.gov/Archives/edgar/data/1341439/000119312526035603/d33906d424b2.htm',
  },
  {
    id: 'orcl-feb26-570-36',
    ticker: 'ORCL',
    issuer: 'Oracle Corp 5.700% Notes due 2036 (Feb 2026 424B2)',
    cusip: '68389XCT8',
    coupon: 5.7,
    pricingDate: '2026-02-04',
    maturityYear: 2036,
    maturityDate: '2036-02-04',
    nextCallDate: '2035-11-04',
    subSector: 'AI Data Centers',
    structureType: 'Senior Unsecured',
    rating: 'BBB',
    ratingBucket: 'IG',
    seniority: 'Senior Unsecured',
    issueSizeM: 5000,
    basePrice: 86.1,
    baseYtw: 7.9,
    baseOas: 376,
    duration: 7.1,
    netLeverage: 3.9,
    interestCoverage: 5.7,
    collateralType:
      'Baa2 / BBB / BBB Unsecured Parent Obligation (Feb 4, 2026 $25.0B Offering · 10Y Benchmark)',
    specialCovenant: 'Standard IG Negative Pledge · Feb 4, 2026 Form 424B2 ($25.0B Offering)',
    gpuExposurePct: 48,
    takeOrPayCoveragePct: 92,
    covenantScore: 8.2,
    unrestrictedSubLeakageRisk: 'Moderate',
    haircutRecoveryBasePct: 86,
    haircutRecoveryStressPct: 69,
    projectSummary:
      '$5,000M 10-year benchmark tranche (5.700% due Feb 4, 2036; Baa2 / BBB / BBB) from Oracle’s Feb 4, 2026 $25.0B senior unsecured offering.',
    volatility: 0.58,
    sourceUrl: 'https://www.sec.gov/Archives/edgar/data/1341439/000119312526035603/d33906d424b2.htm',
  },
  {
    id: 'orcl-feb26-655-46',
    ticker: 'ORCL',
    issuer: 'Oracle Corp 6.550% Notes due 2046 (Feb 2026 424B2)',
    cusip: '68389XCU5',
    coupon: 6.55,
    pricingDate: '2026-02-04',
    maturityYear: 2046,
    maturityDate: '2046-02-04',
    nextCallDate: '2045-08-04',
    subSector: 'AI Data Centers',
    structureType: 'Senior Unsecured',
    rating: 'BBB',
    ratingBucket: 'IG',
    seniority: 'Senior Unsecured',
    issueSizeM: 2250,
    basePrice: 81.4,
    baseYtw: 8.54,
    baseOas: 440,
    duration: 10.65,
    netLeverage: 3.9,
    interestCoverage: 5.7,
    collateralType:
      'Baa2 / BBB / BBB Unsecured Parent Obligation (Feb 4, 2026 $25.0B Offering · 20Y Fixed)',
    specialCovenant: 'Standard IG Negative Pledge · Feb 4, 2026 Form 424B2 ($25.0B Offering)',
    gpuExposurePct: 48,
    takeOrPayCoveragePct: 92,
    covenantScore: 8.2,
    unrestrictedSubLeakageRisk: 'Moderate',
    haircutRecoveryBasePct: 85,
    haircutRecoveryStressPct: 68,
    projectSummary:
      '$2,250M 20-year long-bond tranche (6.550% due Feb 4, 2046; Baa2 / BBB / BBB) from Oracle’s Feb 4, 2026 $25.0B senior unsecured offering.',
    volatility: 0.64,
    sourceUrl: 'https://www.sec.gov/Archives/edgar/data/1341439/000119312526035603/d33906d424b2.htm',
  },
  {
    id: 'orcl-feb26-670-56',
    ticker: 'ORCL',
    issuer: 'Oracle Corp 6.700% Notes due 2056 (Feb 2026 424B2)',
    cusip: '68389XCV3',
    coupon: 6.7,
    pricingDate: '2026-02-04',
    maturityYear: 2056,
    maturityDate: '2056-02-04',
    nextCallDate: '2055-08-04',
    subSector: 'AI Data Centers',
    structureType: 'Senior Unsecured',
    rating: 'BBB',
    ratingBucket: 'IG',
    seniority: 'Senior Unsecured',
    issueSizeM: 5000,
    basePrice: 79.8,
    baseYtw: 8.62,
    baseOas: 448,
    duration: 12.25,
    netLeverage: 3.9,
    interestCoverage: 5.7,
    collateralType:
      'Baa2 / BBB / BBB Unsecured Parent Obligation (Feb 4, 2026 $25.0B Offering · 30Y Fixed)',
    specialCovenant: 'Standard IG Negative Pledge · Feb 4, 2026 Form 424B2 ($25.0B Offering)',
    gpuExposurePct: 48,
    takeOrPayCoveragePct: 92,
    covenantScore: 8.2,
    unrestrictedSubLeakageRisk: 'Moderate',
    haircutRecoveryBasePct: 85,
    haircutRecoveryStressPct: 67,
    projectSummary:
      '$5,000M 30-year long-bond tranche (6.700% due Feb 4, 2056; Baa2 / BBB / BBB) from Oracle’s Feb 4, 2026 $25.0B senior unsecured offering.',
    volatility: 0.66,
    sourceUrl: 'https://www.sec.gov/Archives/edgar/data/1341439/000119312526035603/d33906d424b2.htm',
  },
  {
    id: 'orcl-feb26-685-66',
    ticker: 'ORCL',
    issuer: 'Oracle Corp 6.850% Notes due 2066 (Feb 2026 424B2)',
    cusip: '68389XCW1',
    coupon: 6.85,
    pricingDate: '2026-02-04',
    maturityYear: 2066,
    maturityDate: '2066-02-04',
    nextCallDate: '2065-08-04',
    subSector: 'AI Data Centers',
    structureType: 'Senior Unsecured',
    rating: 'BBB',
    ratingBucket: 'IG',
    seniority: 'Senior Unsecured',
    issueSizeM: 2750,
    basePrice: 79.2,
    baseYtw: 8.74,
    baseOas: 460,
    duration: 13.1,
    netLeverage: 3.9,
    interestCoverage: 5.7,
    collateralType:
      'Baa2 / BBB / BBB Unsecured Parent Obligation (Feb 4, 2026 $25.0B Offering · 40Y Fixed)',
    specialCovenant: 'Standard IG Negative Pledge · Feb 4, 2026 Form 424B2 ($25.0B Offering)',
    gpuExposurePct: 48,
    takeOrPayCoveragePct: 92,
    covenantScore: 8.2,
    unrestrictedSubLeakageRisk: 'Moderate',
    haircutRecoveryBasePct: 84,
    haircutRecoveryStressPct: 66,
    projectSummary:
      '$2,750M 40-year century-curve tranche (6.850% due Feb 4, 2066; Baa2 / BBB / BBB) from Oracle’s Feb 4, 2026 $25.0B senior unsecured offering.',
    volatility: 0.68,
    sourceUrl: 'https://www.sec.gov/Archives/edgar/data/1341439/000119312526035603/d33906d424b2.htm',
  },
];

interface CakeEnrichment {
  cakeLayer: CakeLayer;
  structureBucket: TerminalStructureBucket;
  recourseLabel: string;
  debtToAssetPct: number;
  aiSharePct: number;
}

const CAKE_ENRICHMENT_MAP: Record<string, CakeEnrichment> = {
  // Layer 5 — Model Labs & AI Apps (100% Pure-Play AI)
  'oai-stargate-8875-31': {
    cakeLayer: 5,
    structureBucket: 'SPV / Project-Backed',
    recourseLabel: 'Ring-Fenced SPV / Stargate Capacity Lockbox',
    debtToAssetPct: 84,
    aiSharePct: 100,
  },
  'anth-rainier-850-31': {
    cakeLayer: 5,
    structureBucket: 'SPV / Project-Backed',
    recourseLabel: 'Ring-Fenced Cluster Lease / Cloud Backstop',
    debtToAssetPct: 79,
    aiSharePct: 100,
  },
  'xai-colossus2-950-30': {
    cakeLayer: 5,
    structureBucket: 'GPU-Collateralized',
    recourseLabel: 'Ring-Fenced GPU Trust / xAI Hell-or-High-Water',
    debtToAssetPct: 86,
    aiSharePct: 100,
  },
  'xai-memphis-10875-31': {
    cakeLayer: 5,
    structureBucket: 'GPU-Collateralized',
    recourseLabel: '2L GPU Mezzanine SPV / Memphis Cluster',
    debtToAssetPct: 91,
    aiSharePct: 100,
  },
  'mstr-sovereign-925-30': {
    cakeLayer: 5,
    structureBucket: 'Senior Unsecured',
    recourseLabel: 'Parent Balance Sheet (Unsecured Lab)',
    debtToAssetPct: 58,
    aiSharePct: 100,
  },
  'ssi-compute-1025-30': {
    cakeLayer: 5,
    structureBucket: 'GPU-Collateralized',
    recourseLabel: 'Ring-Fenced GPU SPV / 18M Cash Escrow',
    debtToAssetPct: 89,
    aiSharePct: 100,
  },

  // Layer 4 — Neoclouds & GPU-aaS (100% Pure-Play AI)
  'spcx-saturn-8375-30': {
    cakeLayer: 4,
    structureBucket: 'GPU-Collateralized',
    recourseLabel: 'Ring-Fenced GPU Trust / SpaceX Lease (No-Orbit)',
    debtToAssetPct: 78,
    aiSharePct: 100,
  },
  'spcx-gpu-mezz-9625-31': {
    cakeLayer: 4,
    structureBucket: 'GPU-Collateralized',
    recourseLabel: '2L GPU Mezzanine Trust / SpaceX Lease',
    debtToAssetPct: 86,
    aiSharePct: 100,
  },
  'flds-gpu-10125-29': {
    cakeLayer: 4,
    structureBucket: 'GPU-Collateralized',
    recourseLabel: 'Blackwell GPU ABS Trust / Lease Waterfall',
    debtToAssetPct: 88,
    aiSharePct: 100,
  },
  'crwv-ms-mufg-gpu-32': {
    cakeLayer: 4,
    structureBucket: 'GPU-Collateralized',
    recourseLabel: 'DDTL IV-V GPU Loan · Meta Dalton GA (OID 98.50–99.00)',
    debtToAssetPct: 76,
    aiSharePct: 100,
  },
  'crwv-ddtl-40-flt-32': {
    cakeLayer: 4,
    structureBucket: 'GPU-Collateralized',
    recourseLabel: 'Non-Recourse DDTL 4.0 Float · $2.20B · SOFR + 2.25% (Mar 2032)',
    debtToAssetPct: 78,
    aiSharePct: 100,
  },
  'crwv-ddtl-40-fix-32': {
    cakeLayer: 4,
    structureBucket: 'GPU-Collateralized',
    recourseLabel: 'Non-Recourse DDTL 4.0 Fixed · $2.38B · UST + 2.00% (Mar 2032)',
    debtToAssetPct: 78,
    aiSharePct: 100,
  },
  'crwv-ddtl-50-31': {
    cakeLayer: 4,
    structureBucket: 'GPU-Collateralized',
    recourseLabel: 'DDTL 5.0 · $2.75B / $3.1B Cap · SOFR + 4.50% (Nov 2031)',
    debtToAssetPct: 80,
    aiSharePct: 100,
  },
  'crwv-ddtl-55-31': {
    cakeLayer: 4,
    structureBucket: 'GPU-Collateralized',
    recourseLabel: 'DDTL 5.5 · $1.56B / $2.6B Cap · SOFR + 5.50% (Sep 2031)',
    debtToAssetPct: 81,
    aiSharePct: 100,
  },
  'crwv-ddtl-10-28': {
    cakeLayer: 4,
    structureBucket: 'GPU-Collateralized',
    recourseLabel: 'DDTL 1.0 Facility · 15% Eff. · Due Mar 2028 (10-Q)',
    debtToAssetPct: 83,
    aiSharePct: 100,
  },
  'crwv-ddtl-20-30': {
    cakeLayer: 4,
    structureBucket: 'GPU-Collateralized',
    recourseLabel: 'DDTL 2.0 Facility · 11% Eff. · Due Aug 2030 (10-Q)',
    debtToAssetPct: 82,
    aiSharePct: 100,
  },
  'crwv-ddtl-21-31': {
    cakeLayer: 4,
    structureBucket: 'GPU-Collateralized',
    recourseLabel: 'DDTL 2.1 Facility · 9% Eff. · Due Mar 2031 (10-Q)',
    debtToAssetPct: 81,
    aiSharePct: 100,
  },
  'crwv-ddtl-30-30': {
    cakeLayer: 4,
    structureBucket: 'GPU-Collateralized',
    recourseLabel: 'DDTL 3.0 Facility · 9% Eff. · Due Aug 2030 (10-Q)',
    debtToAssetPct: 81,
    aiSharePct: 100,
  },
  'crwv-sn-925-30': {
    cakeLayer: 4,
    structureBucket: 'Senior Unsecured',
    recourseLabel: 'Parent B/S · 9.250% Senior Notes due Jun 2030 (10-Q)',
    debtToAssetPct: 68,
    aiSharePct: 100,
  },
  'crwv-sn-900-31': {
    cakeLayer: 4,
    structureBucket: 'Senior Unsecured',
    recourseLabel: 'Parent B/S · 9.000% Senior Notes due Feb 2031 (10-Q)',
    debtToAssetPct: 68,
    aiSharePct: 100,
  },
  'crwv-sn-975-31': {
    cakeLayer: 4,
    structureBucket: 'Senior Unsecured',
    recourseLabel: 'Parent B/S · 9.750% Senior Notes due Oct 2031 (10-Q)',
    debtToAssetPct: 68,
    aiSharePct: 100,
  },
  'crwv-sn-9625-32': {
    cakeLayer: 4,
    structureBucket: 'Senior Unsecured',
    recourseLabel: 'Parent B/S · 9.625% Senior Notes due Jul 2032 (10-Q)',
    debtToAssetPct: 68,
    aiSharePct: 100,
  },
  'crwv-sn-eur-32': {
    cakeLayer: 4,
    structureBucket: 'Senior Unsecured',
    recourseLabel: 'Parent B/S · 2032 EUR Senior Notes (€2.0B Swapped)',
    debtToAssetPct: 68,
    aiSharePct: 100,
  },
  'crwv-conv-175-31': {
    cakeLayer: 4,
    structureBucket: 'Senior Unsecured',
    recourseLabel: 'Convertible Notes · Dec 2031 Series (10-Q)',
    debtToAssetPct: 65,
    aiSharePct: 100,
  },
  'crwv-conv-175-32': {
    cakeLayer: 4,
    structureBucket: 'Senior Unsecured',
    recourseLabel: 'Convertible Notes · 1.750% due Oct 2032 (10-Q)',
    debtToAssetPct: 65,
    aiSharePct: 100,
  },
  'crwv-conv-2875-33': {
    cakeLayer: 4,
    structureBucket: 'Senior Unsecured',
    recourseLabel: 'Convertible Notes · 2.875% due Apr 2033 (10-Q)',
    debtToAssetPct: 66,
    aiSharePct: 100,
  },
  'crwv-rcf-29': {
    cakeLayer: 4,
    structureBucket: 'Senior Unsecured',
    recourseLabel: 'Revolving Credit Facility · $1.2B Drawn / $2.5B Cap (Nov 2029)',
    debtToAssetPct: 72,
    aiSharePct: 100,
  },
  'crwv-oem-equip-rec-30': {
    cakeLayer: 4,
    structureBucket: 'GPU-Collateralized',
    recourseLabel: 'OEM & Software Financing (Recourse · Dec 2026–Jul 2030)',
    debtToAssetPct: 80,
    aiSharePct: 100,
  },
  'crwv-oem-equip-nr-28': {
    cakeLayer: 4,
    structureBucket: 'GPU-Collateralized',
    recourseLabel: 'OEM & Software Financing (Non-Recourse · Oct 2026–Aug 2028)',
    debtToAssetPct: 77,
    aiSharePct: 100,
  },
  'crwv-magnetar-29': {
    cakeLayer: 4,
    structureBucket: 'Senior Unsecured',
    recourseLabel: 'Magnetar Loan · MagAI Ventures · Due Jan 2029 (10-Q)',
    debtToAssetPct: 67,
    aiSharePct: 100,
  },
  'hut-cloud-10375-30': {
    cakeLayer: 4,
    structureBucket: 'Senior Unsecured',
    recourseLabel: 'Parent Balance Sheet (HY Unsecured)',
    debtToAssetPct: 63,
    aiSharePct: 100,
  },
  'lmbd-9875-29': {
    cakeLayer: 4,
    structureBucket: 'GPU-Collateralized',
    recourseLabel: '1L Blackwell & H200 GPU Cluster Lien',
    debtToAssetPct: 85,
    aiSharePct: 100,
  },
  'crso-1025-30': {
    cakeLayer: 4,
    structureBucket: 'SPV / Project-Backed',
    recourseLabel: 'Ring-Fenced SPV / Abilene Host Lease',
    debtToAssetPct: 83,
    aiSharePct: 100,
  },
  'nbis-875-28': {
    cakeLayer: 4,
    structureBucket: 'Senior Unsecured',
    recourseLabel: 'Parent Balance Sheet (European Neocloud)',
    debtToAssetPct: 49,
    aiSharePct: 100,
  },
  'nscl-gpu-9625-30': {
    cakeLayer: 4,
    structureBucket: 'GPU-Collateralized',
    recourseLabel: 'Ring-Fenced GPU SPV / Nordic Power Lockbox',
    debtToAssetPct: 84,
    aiSharePct: 100,
  },

  // Layer 3 — Data Center Shells & SPVs
  'hypr-blueowl-765-35': {
    cakeLayer: 3,
    structureBucket: 'SPV / Project-Backed',
    recourseLabel: 'Blue Owl 80% / Meta 20% JV · Lease & RVG',
    debtToAssetPct: 80,
    aiSharePct: 100,
  },
  'eqix-575-34': {
    cakeLayer: 3,
    structureBucket: 'Senior Unsecured',
    recourseLabel: 'Parent Balance Sheet (IG REIT Unsecured)',
    debtToAssetPct: 44,
    aiSharePct: 65,
  },
  'sopp-meta-8125-34': {
    cakeLayer: 3,
    structureBucket: 'SPV / Project-Backed',
    recourseLabel: 'BlackRock GIP/HPS 80% / Meta 20% JV · RVG',
    debtToAssetPct: 81,
    aiSharePct: 100,
  },
  'stgt-abilene-9375-32': {
    cakeLayer: 3,
    structureBucket: 'SPV / Project-Backed',
    recourseLabel: 'Ring-Fenced SPV / 1.2GW Campus Take-or-Pay',
    debtToAssetPct: 86,
    aiSharePct: 100,
  },
  'jptr-nm-10625-31': {
    cakeLayer: 3,
    structureBucket: 'SPV / Project-Backed',
    recourseLabel: 'Ring-Fenced SPV / Behind-the-Meter Power JV',
    debtToAssetPct: 89,
    aiSharePct: 100,
  },
  'marc-indiana-8875-32': {
    cakeLayer: 3,
    structureBucket: 'SPV / Project-Backed',
    recourseLabel: 'Ring-Fenced SPV / 15Y Hyperscaler Rent Lockbox',
    debtToAssetPct: 84,
    aiSharePct: 100,
  },
  'vntg-7875-31': {
    cakeLayer: 3,
    structureBucket: 'SPV / Project-Backed',
    recourseLabel: 'Ring-Fenced Escrow SPV / AA- Tenant Lease',
    debtToAssetPct: 78,
    aiSharePct: 100,
  },
  'corz-9125-29': {
    cakeLayer: 3,
    structureBucket: 'SPV / Project-Backed',
    recourseLabel: 'Project Shell Lien / 12Y HPC Hosting Contract',
    debtToAssetPct: 76,
    aiSharePct: 100,
  },
  'apld-1125-29': {
    cakeLayer: 3,
    structureBucket: 'SPV / Project-Backed',
    recourseLabel: 'Ring-Fenced SPV / Ellendale 400MW Lease',
    debtToAssetPct: 90,
    aiSharePct: 100,
  },
  'cifr-10125-30': {
    cakeLayer: 3,
    structureBucket: 'SPV / Project-Backed',
    recourseLabel: 'Project Substation Lien / ERCOT Hosting',
    debtToAssetPct: 80,
    aiSharePct: 100,
  },
  'wulf-975-29': {
    cakeLayer: 3,
    structureBucket: 'SPV / Project-Backed',
    recourseLabel: 'Project Campus Lien / Zero-Carbon Hosting',
    debtToAssetPct: 77,
    aiSharePct: 100,
  },
  'iren-950-30': {
    cakeLayer: 3,
    structureBucket: 'SPV / Project-Backed',
    recourseLabel: 'Project Campus Lien / West Texas 1.4GW Shell',
    debtToAssetPct: 75,
    aiSharePct: 100,
  },

  // Layer 2 — Chips & Networking Hardware
  'nvda-495-34': {
    cakeLayer: 2,
    structureBucket: 'Senior Unsecured',
    recourseLabel: 'Parent Balance Sheet (AA- Net Cash)',
    debtToAssetPct: 16,
    aiSharePct: 90,
  },
  'avgo-565-35': {
    cakeLayer: 2,
    structureBucket: 'Senior Unsecured',
    recourseLabel: 'Parent Balance Sheet (BBB+ ASIC & Switch)',
    debtToAssetPct: 38,
    aiSharePct: 65,
  },
  'intc-645-33': {
    cakeLayer: 2,
    structureBucket: 'Senior Unsecured',
    recourseLabel: 'Parent Balance Sheet (BBB- Foundry)',
    debtToAssetPct: 46,
    aiSharePct: 55,
  },
  'snps-550-33': {
    cakeLayer: 2,
    structureBucket: 'Senior Unsecured',
    recourseLabel: 'Parent Balance Sheet (BBB+ EDA Software)',
    debtToAssetPct: 31,
    aiSharePct: 60,
  },
  'cohr-775-30': {
    cakeLayer: 2,
    structureBucket: 'Senior Unsecured',
    recourseLabel: 'Parent Balance Sheet (HY Photonics)',
    debtToAssetPct: 48,
    aiSharePct: 75,
  },
  'smci-8625-29': {
    cakeLayer: 2,
    structureBucket: 'Senior Unsecured',
    recourseLabel: 'Parent Balance Sheet (HY Server OEM)',
    debtToAssetPct: 54,
    aiSharePct: 90,
  },
  'lite-825-29': {
    cakeLayer: 2,
    structureBucket: 'Senior Unsecured',
    recourseLabel: 'Parent Balance Sheet (HY Optical)',
    debtToAssetPct: 52,
    aiSharePct: 75,
  },
  'lumn-fiber-1000-32': {
    cakeLayer: 2,
    structureBucket: 'Senior Unsecured',
    recourseLabel: 'Subordinated Corp Unsecured (Dark Fiber)',
    debtToAssetPct: 71,
    aiSharePct: 85,
  },
  'zayo-metro-950-30': {
    cakeLayer: 2,
    structureBucket: 'Senior Unsecured',
    recourseLabel: 'Subordinated Corp Unsecured (Metro Fiber)',
    debtToAssetPct: 76,
    aiSharePct: 80,
  },
  'wolf-1150-29': {
    cakeLayer: 2,
    structureBucket: 'GPU-Collateralized',
    recourseLabel: '1L SiC Fab Equipment Lien (Distressed HY)',
    debtToAssetPct: 87,
    aiSharePct: 65,
  },

  // Layer 1 — Hyperscalers & Power Base (50–65% AI-Capex Attribution for Multi-Purpose Big Tech)
  'msft-frn-28': {
    cakeLayer: 1,
    structureBucket: 'Senior Unsecured',
    recourseLabel: 'Parent Balance Sheet (Aaa/AAA · Oct 2026 2Y FRN)',
    debtToAssetPct: 14,
    aiSharePct: 50,
  },
  'msft-485-28': {
    cakeLayer: 1,
    structureBucket: 'Senior Unsecured',
    recourseLabel: 'Parent Balance Sheet (Aaa/AAA · Oct 2026 2Y Fixed)',
    debtToAssetPct: 14,
    aiSharePct: 50,
  },
  'msft-frn-29': {
    cakeLayer: 1,
    structureBucket: 'Senior Unsecured',
    recourseLabel: 'Parent Balance Sheet (Aaa/AAA · Oct 2026 3Y FRN)',
    debtToAssetPct: 14,
    aiSharePct: 50,
  },
  'msft-500-29': {
    cakeLayer: 1,
    structureBucket: 'Senior Unsecured',
    recourseLabel: 'Parent Balance Sheet (Aaa/AAA · Oct 2026 3Y Fixed)',
    debtToAssetPct: 14,
    aiSharePct: 50,
  },
  'msft-520-31': {
    cakeLayer: 1,
    structureBucket: 'Senior Unsecured',
    recourseLabel: 'Parent Balance Sheet (Aaa/AAA · Oct 2026 5Y Fixed)',
    debtToAssetPct: 14,
    aiSharePct: 50,
  },
  'msft-535-33': {
    cakeLayer: 1,
    structureBucket: 'Senior Unsecured',
    recourseLabel: 'Parent Balance Sheet (Aaa/AAA · Oct 2026 7Y Fixed)',
    debtToAssetPct: 14,
    aiSharePct: 50,
  },
  'msft-555-36': {
    cakeLayer: 1,
    structureBucket: 'Senior Unsecured',
    recourseLabel: 'Parent Balance Sheet (Aaa/AAA · Oct 2026 10Y Fixed)',
    debtToAssetPct: 14,
    aiSharePct: 50,
  },
  'msft-615-46': {
    cakeLayer: 1,
    structureBucket: 'Senior Unsecured',
    recourseLabel: 'Parent Balance Sheet (Aaa/AAA · Oct 2026 20Y Fixed)',
    debtToAssetPct: 14,
    aiSharePct: 50,
  },
  'msft-625-56': {
    cakeLayer: 1,
    structureBucket: 'Senior Unsecured',
    recourseLabel: 'Parent Balance Sheet (Aaa/AAA · Oct 2026 30Y Fixed)',
    debtToAssetPct: 14,
    aiSharePct: 50,
  },
  'msft-635-66': {
    cakeLayer: 1,
    structureBucket: 'Senior Unsecured',
    recourseLabel: 'Parent Balance Sheet (Aaa/AAA · Oct 2026 40Y Fixed)',
    debtToAssetPct: 14,
    aiSharePct: 50,
  },
  'googl-feb26-370-29': {
    cakeLayer: 1,
    structureBucket: 'Senior Unsecured',
    recourseLabel: 'Alphabet (Feb & Aug 2026 USD — $45.0B) · Feb 3Y',
    debtToAssetPct: 12,
    aiSharePct: 50,
  },
  'googl-feb26-410-31': {
    cakeLayer: 1,
    structureBucket: 'Senior Unsecured',
    recourseLabel: 'Alphabet (Feb & Aug 2026 USD — $45.0B) · Feb 5Y',
    debtToAssetPct: 12,
    aiSharePct: 50,
  },
  'googl-feb26-440-33': {
    cakeLayer: 1,
    structureBucket: 'Senior Unsecured',
    recourseLabel: 'Alphabet (Feb & Aug 2026 USD — $45.0B) · Feb 7Y',
    debtToAssetPct: 12,
    aiSharePct: 50,
  },
  'googl-feb26-480-36': {
    cakeLayer: 1,
    structureBucket: 'Senior Unsecured',
    recourseLabel: 'Alphabet (Feb & Aug 2026 USD — $45.0B) · Feb 10Y',
    debtToAssetPct: 12,
    aiSharePct: 50,
  },
  'googl-feb26-550-46': {
    cakeLayer: 1,
    structureBucket: 'Senior Unsecured',
    recourseLabel: 'Alphabet (Feb & Aug 2026 USD — $45.0B) · Feb 20Y',
    debtToAssetPct: 13,
    aiSharePct: 50,
  },
  'googl-feb26-565-56': {
    cakeLayer: 1,
    structureBucket: 'Senior Unsecured',
    recourseLabel: 'Alphabet (Feb & Aug 2026 USD — $45.0B) · Feb 30Y',
    debtToAssetPct: 13,
    aiSharePct: 50,
  },
  'googl-feb26-575-66': {
    cakeLayer: 1,
    structureBucket: 'Senior Unsecured',
    recourseLabel: 'Alphabet (Feb & Aug 2026 USD — $45.0B) · Feb 40Y',
    debtToAssetPct: 13,
    aiSharePct: 50,
  },
  'googl-aug26-frn-28': {
    cakeLayer: 1,
    structureBucket: 'Senior Unsecured',
    recourseLabel: 'Alphabet (Feb & Aug 2026 USD — $45.0B) · Aug 2Y FRN',
    debtToAssetPct: 12,
    aiSharePct: 50,
  },
  'googl-aug26-450-28': {
    cakeLayer: 1,
    structureBucket: 'Senior Unsecured',
    recourseLabel: 'Alphabet (Feb & Aug 2026 USD — $45.0B) · Aug 2Y Fixed',
    debtToAssetPct: 12,
    aiSharePct: 50,
  },
  'googl-aug26-frn-29': {
    cakeLayer: 1,
    structureBucket: 'Senior Unsecured',
    recourseLabel: 'Alphabet (Feb & Aug 2026 USD — $45.0B) · Aug 3Y FRN',
    debtToAssetPct: 12,
    aiSharePct: 50,
  },
  'googl-aug26-4625-29': {
    cakeLayer: 1,
    structureBucket: 'Senior Unsecured',
    recourseLabel: 'Alphabet (Feb & Aug 2026 USD — $45.0B) · Aug 3Y Fixed',
    debtToAssetPct: 12,
    aiSharePct: 50,
  },
  'googl-aug26-4875-31': {
    cakeLayer: 1,
    structureBucket: 'Senior Unsecured',
    recourseLabel: 'Alphabet (Feb & Aug 2026 USD — $45.0B) · Aug 5Y Fixed',
    debtToAssetPct: 12,
    aiSharePct: 50,
  },
  'googl-aug26-520-33': {
    cakeLayer: 1,
    structureBucket: 'Senior Unsecured',
    recourseLabel: 'Alphabet (Feb & Aug 2026 USD — $45.0B) · Aug 7Y Fixed',
    debtToAssetPct: 12,
    aiSharePct: 50,
  },
  'googl-aug26-545-36': {
    cakeLayer: 1,
    structureBucket: 'Senior Unsecured',
    recourseLabel: 'Alphabet (Feb & Aug 2026 USD — $45.0B) · Aug 10Y Fixed',
    debtToAssetPct: 12,
    aiSharePct: 50,
  },
  'googl-aug26-625-46': {
    cakeLayer: 1,
    structureBucket: 'Senior Unsecured',
    recourseLabel: 'Alphabet (Feb & Aug 2026 USD — $45.0B) · Aug 20Y Fixed',
    debtToAssetPct: 13,
    aiSharePct: 50,
  },
  'googl-aug26-6375-56': {
    cakeLayer: 1,
    structureBucket: 'Senior Unsecured',
    recourseLabel: 'Alphabet (Feb & Aug 2026 USD — $45.0B) · Aug 30Y Fixed',
    debtToAssetPct: 13,
    aiSharePct: 50,
  },
  'googl-aug26-650-66': {
    cakeLayer: 1,
    structureBucket: 'Senior Unsecured',
    recourseLabel: 'Alphabet (Feb & Aug 2026 USD — $45.0B) · Aug 40Y Fixed',
    debtToAssetPct: 13,
    aiSharePct: 50,
  },
  'amzn-ddtl-sofr-29': {
    cakeLayer: 1,
    structureBucket: 'Senior Unsecured',
    recourseLabel: 'Amazon (July 2026 $25B Offering + $17.5B DDTL) · Citibank DDTL',
    debtToAssetPct: 22,
    aiSharePct: 50,
  },
  'amzn-frn-29': {
    cakeLayer: 1,
    structureBucket: 'Senior Unsecured',
    recourseLabel: 'Amazon (July 2026 $25B Offering + $17.5B DDTL) · 3Y FRN',
    debtToAssetPct: 21,
    aiSharePct: 50,
  },
  'amzn-460-29': {
    cakeLayer: 1,
    structureBucket: 'Senior Unsecured',
    recourseLabel: 'Amazon (July 2026 $25B Offering + $17.5B DDTL) · 3Y Fixed',
    debtToAssetPct: 21,
    aiSharePct: 50,
  },
  'amzn-480-31': {
    cakeLayer: 1,
    structureBucket: 'Senior Unsecured',
    recourseLabel: 'Amazon (July 2026 $25B Offering + $17.5B DDTL) · 5Y Fixed',
    debtToAssetPct: 21,
    aiSharePct: 50,
  },
  'amzn-510-33': {
    cakeLayer: 1,
    structureBucket: 'Senior Unsecured',
    recourseLabel: 'Amazon (July 2026 $25B Offering + $17.5B DDTL) · 7Y Fixed',
    debtToAssetPct: 22,
    aiSharePct: 50,
  },
  'amzn-530-36': {
    cakeLayer: 1,
    structureBucket: 'Senior Unsecured',
    recourseLabel: 'Amazon (July 2026 $25B Offering + $17.5B DDTL) · 10Y Fixed',
    debtToAssetPct: 22,
    aiSharePct: 50,
  },
  'amzn-600-46': {
    cakeLayer: 1,
    structureBucket: 'Senior Unsecured',
    recourseLabel: 'Amazon (July 2026 $25B Offering + $17.5B DDTL) · 20Y Fixed',
    debtToAssetPct: 22,
    aiSharePct: 50,
  },
  'amzn-610-56': {
    cakeLayer: 1,
    structureBucket: 'Senior Unsecured',
    recourseLabel: 'Amazon (July 2026 $25B Offering + $17.5B DDTL) · 30Y Fixed',
    debtToAssetPct: 23,
    aiSharePct: 50,
  },
  'amzn-625-66': {
    cakeLayer: 1,
    structureBucket: 'Senior Unsecured',
    recourseLabel: 'Amazon (July 2026 $25B Offering + $17.5B DDTL) · 40Y Fixed',
    debtToAssetPct: 23,
    aiSharePct: 50,
  },
  'meta-555-36': {
    cakeLayer: 1,
    structureBucket: 'Senior Unsecured',
    recourseLabel: 'Parent Balance Sheet (AA- · Oct 2025 $30B)',
    debtToAssetPct: 19,
    aiSharePct: 65,
  },
  'meta-455-31': {
    cakeLayer: 1,
    structureBucket: 'Senior Unsecured',
    recourseLabel: 'Parent Balance Sheet (AA- · Apr 2026 5Y)',
    debtToAssetPct: 20,
    aiSharePct: 65,
  },
  'meta-4875-33': {
    cakeLayer: 1,
    structureBucket: 'Senior Unsecured',
    recourseLabel: 'Parent Balance Sheet (AA- · Apr 2026 7Y)',
    debtToAssetPct: 20,
    aiSharePct: 65,
  },
  'meta-525-36': {
    cakeLayer: 1,
    structureBucket: 'Senior Unsecured',
    recourseLabel: 'Parent Balance Sheet (AA- · Apr 2026 10Y)',
    debtToAssetPct: 21,
    aiSharePct: 65,
  },
  'meta-620-46': {
    cakeLayer: 1,
    structureBucket: 'Senior Unsecured',
    recourseLabel: 'Parent Balance Sheet (AA- · Apr 2026 20Y)',
    debtToAssetPct: 21,
    aiSharePct: 65,
  },
  'meta-630-56': {
    cakeLayer: 1,
    structureBucket: 'Senior Unsecured',
    recourseLabel: 'Parent Balance Sheet (AA- · Apr 2026 30Y)',
    debtToAssetPct: 22,
    aiSharePct: 65,
  },
  'meta-645-66': {
    cakeLayer: 1,
    structureBucket: 'Senior Unsecured',
    recourseLabel: 'Parent Balance Sheet (AA- · Apr 2026 40Y)',
    debtToAssetPct: 22,
    aiSharePct: 65,
  },
  'orcl-700-29': {
    cakeLayer: 1,
    structureBucket: 'Senior Unsecured',
    recourseLabel: 'Parent B/S (Baa2/BBB-/BBB · Nov 4 2026 3Y)',
    debtToAssetPct: 52,
    aiSharePct: 65,
  },
  'orcl-745-31': {
    cakeLayer: 1,
    structureBucket: 'Senior Unsecured',
    recourseLabel: 'Parent B/S (Baa2/BBB-/BBB · Nov 4 2026 5Y)',
    debtToAssetPct: 52,
    aiSharePct: 65,
  },
  'orcl-785-33': {
    cakeLayer: 1,
    structureBucket: 'Senior Unsecured',
    recourseLabel: 'Parent B/S (Baa2/BBB-/BBB · Nov 4 2026 7Y)',
    debtToAssetPct: 52,
    aiSharePct: 65,
  },
  'orcl-800-37': {
    cakeLayer: 1,
    structureBucket: 'Senior Unsecured',
    recourseLabel: 'Parent B/S (Baa2/BBB-/BBB · Nov 4 2026 Feb ’37)',
    debtToAssetPct: 53,
    aiSharePct: 65,
  },
  'orcl-865-46': {
    cakeLayer: 1,
    structureBucket: 'Senior Unsecured',
    recourseLabel: 'Parent B/S (Baa2/BBB-/BBB · Nov 4 2026 20Y)',
    debtToAssetPct: 53,
    aiSharePct: 65,
  },
  'orcl-feb26-frn-29': {
    cakeLayer: 1,
    structureBucket: 'Senior Unsecured',
    recourseLabel: 'Parent B/S (Baa2/BBB/BBB · Feb 4 2026 3Y FRN)',
    debtToAssetPct: 52,
    aiSharePct: 65,
  },
  'orcl-feb26-455-29': {
    cakeLayer: 1,
    structureBucket: 'Senior Unsecured',
    recourseLabel: 'Parent B/S (Baa2/BBB/BBB · Feb 4 2026 3Y Fixed)',
    debtToAssetPct: 52,
    aiSharePct: 65,
  },
  'orcl-feb26-495-31': {
    cakeLayer: 1,
    structureBucket: 'Senior Unsecured',
    recourseLabel: 'Parent B/S (Baa2/BBB/BBB · Feb 4 2026 5Y Fixed)',
    debtToAssetPct: 52,
    aiSharePct: 65,
  },
  'orcl-feb26-535-33': {
    cakeLayer: 1,
    structureBucket: 'Senior Unsecured',
    recourseLabel: 'Parent B/S (Baa2/BBB/BBB · Feb 4 2026 7Y Fixed)',
    debtToAssetPct: 52,
    aiSharePct: 65,
  },
  'orcl-feb26-570-36': {
    cakeLayer: 1,
    structureBucket: 'Senior Unsecured',
    recourseLabel: 'Parent B/S (Baa2/BBB/BBB · Feb 4 2026 10Y Fixed)',
    debtToAssetPct: 52,
    aiSharePct: 65,
  },
  'orcl-feb26-655-46': {
    cakeLayer: 1,
    structureBucket: 'Senior Unsecured',
    recourseLabel: 'Parent B/S (Baa2/BBB/BBB · Feb 4 2026 20Y Fixed)',
    debtToAssetPct: 53,
    aiSharePct: 65,
  },
  'orcl-feb26-670-56': {
    cakeLayer: 1,
    structureBucket: 'Senior Unsecured',
    recourseLabel: 'Parent B/S (Baa2/BBB/BBB · Feb 4 2026 30Y Fixed)',
    debtToAssetPct: 53,
    aiSharePct: 65,
  },
  'orcl-feb26-685-66': {
    cakeLayer: 1,
    structureBucket: 'Senior Unsecured',
    recourseLabel: 'Parent B/S (Baa2/BBB/BBB · Feb 4 2026 40Y Fixed)',
    debtToAssetPct: 53,
    aiSharePct: 65,
  },
  'vrt-7125-30': {
    cakeLayer: 1,
    structureBucket: 'Senior Unsecured',
    recourseLabel: 'Parent Balance Sheet (Rising Star Thermal)',
    debtToAssetPct: 43,
    aiSharePct: 80,
  },
  'vst-7375-32': {
    cakeLayer: 1,
    structureBucket: 'Senior Unsecured',
    recourseLabel: 'Parent Utility Balance Sheet (Grid Power)',
    debtToAssetPct: 52,
    aiSharePct: 70,
  },
  'tln-7625-31': {
    cakeLayer: 1,
    structureBucket: 'SPV / Project-Backed',
    recourseLabel: 'Ring-Fenced Nuclear PPA SPV (Susquehanna)',
    debtToAssetPct: 74,
    aiSharePct: 100,
  },
  'hgrd-1075-29': {
    cakeLayer: 1,
    structureBucket: 'SPV / Project-Backed',
    recourseLabel: 'Ring-Fenced Grid Interconnect SPV',
    debtToAssetPct: 85,
    aiSharePct: 100,
  },
};

export const AI_BOND_UNIVERSE: BondStatic[] = RAW_AI_BOND_UNIVERSE.map((bond) => {
  const creditTier: CreditTier = bond.ratingBucket === 'IG' ? 'IG' : 'HY';
  const dealStatus: DealStatus = bond.dealStatus ?? 'Closed';
  const lastVerified = bond.lastVerified ?? '2026-11-30';
  const enrichment = CAKE_ENRICHMENT_MAP[bond.id];
  if (enrichment) {
    const { sourceUrl, aiShareRationale, sourceCitations } = resolveSourceAndRationale(
      bond.ticker,
      enrichment.aiSharePct,
      enrichment.structureBucket,
      bond.sourceUrl,
      bond.aiShareRationale
    );
    const asOf = resolveBondAsOfDate({
      id: bond.id,
      ticker: bond.ticker,
      dealStatus,
      pricingDate: bond.pricingDate,
      asOf: bond.asOf,
      sourceUrl,
    });
    return {
      ...bond,
      ...enrichment,
      creditTier,
      dealStatus,
      lastVerified,
      asOf,
      sourceUrl,
      aiShareRationale,
      ...(sourceCitations ? { sourceCitations } : {}),
    };
  }
  const fallbackBucket: TerminalStructureBucket = bond.structureType;
  const fallbackAiSharePct = fallbackBucket === 'Senior Unsecured' ? 60 : 100;
  const { sourceUrl, aiShareRationale, sourceCitations } = resolveSourceAndRationale(
    bond.ticker,
    fallbackAiSharePct,
    fallbackBucket,
    bond.sourceUrl,
    bond.aiShareRationale
  );
  const asOf = resolveBondAsOfDate({
    id: bond.id,
    ticker: bond.ticker,
    dealStatus,
    pricingDate: bond.pricingDate,
    asOf: bond.asOf,
    sourceUrl,
  });
  return {
    ...bond,
    creditTier,
    dealStatus,
    lastVerified,
    asOf,
    cakeLayer: 3,
    structureBucket: fallbackBucket,
    recourseLabel:
      fallbackBucket === 'Senior Unsecured' ? 'Parent Balance Sheet' : 'Ring-Fenced Project SPV',
    debtToAssetPct: fallbackBucket === 'Senior Unsecured' ? 48 : 82,
    aiSharePct: fallbackAiSharePct,
    sourceUrl,
    aiShareRationale,
    ...(sourceCitations ? { sourceCitations } : {}),
  };
});

// Deterministic seeded pseudo-random helper for repeatable institutional historical time series
function seededNoise(seed: number): number {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return (x - Math.floor(x)) * 2 - 1;
}

export function buildHistoricalSeries(timeframe: TimeframeKey): HistoricalPoint[] {
  const counts: Record<TimeframeKey, number> = {
    '1M': 22,
    '3M': 45,
    '6M': 52,
    '1Y': 52,
    '2Y': 72,
  };
  const stepDays: Record<TimeframeKey, number> = {
    '1M': 1.4,
    '3M': 2,
    '6M': 3.5,
    '1Y': 7,
    '2Y': 10,
  };

  const n = counts[timeframe];
  const step = stepDays[timeframe];
  const endDate = new Date('2026-11-30T12:00:00Z');
  const points: HistoricalPoint[] = [];

  const targetAiOas = 582;
  const targetIceHyOas = 328;
  const targetBbgTechOas = 382;
  const targetIceBbBOas = 286;
  const targetUst = UST_10Y_BASE;

  let aiRet = 100;
  let hyRet = 100;
  let techRet = 100;
  let bbbRet = 100;

  for (let i = 0; i < n; i++) {
    const progress = i / Math.max(1, n - 1);
    const daysBack = Math.round((n - 1 - i) * step);
    const d = new Date(endDate.getTime() - daysBack * 86400000);
    const iso = d.toISOString().slice(0, 10);
    const label = d.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      ...(timeframe === '2Y' || timeframe === '1Y' ? { year: '2-digit' } : {}),
    });

    const macroWave =
      Math.sin(progress * Math.PI * 2.4) * 34 + Math.cos(progress * Math.PI * 5.2) * 14;
    const aiSupplyShock = Math.exp(-Math.pow((progress - 0.62) / 0.14, 2)) * 68;
    const lateTightening = (1 - progress) * 28;
    const n1 = seededNoise(i + n * 3) * 9;
    const n2 = seededNoise(i + n * 7) * 6;
    const n3 = seededNoise(i + n * 11) * 7;

    const damping = 1 - Math.pow(progress, 6);

    const ust10y = Number(
      (targetUst + (Math.sin(progress * 4.1) * 0.24 + n2 * 0.015) * damping).toFixed(2)
    );
    const iceHyOas = Math.round(
      targetIceHyOas + (macroWave * 0.72 + lateTightening * 0.6 + n2) * damping
    );
    const bbgTechOas = Math.round(
      targetBbgTechOas + (macroWave * 0.85 + aiSupplyShock * 0.45 + lateTightening * 0.7 + n3) * damping
    );
    const iceBbBOas = Math.round(
      targetIceBbBOas + (macroWave * 0.62 + lateTightening * 0.5 + n2 * 0.8) * damping
    );
    const aiCompositeOas = Math.round(
      targetAiOas + (macroWave * 1.15 + aiSupplyShock + lateTightening + n1) * damping
    );

    const aiCompositeYtw = Number((ust10y + aiCompositeOas / 100).toFixed(2));
    const iceHyYtw = Number((ust10y + iceHyOas / 100).toFixed(2));
    const bbgTechYtw = Number((ust10y + bbgTechOas / 100).toFixed(2));
    const iceBbBYtw = Number((ust10y + iceBbBOas / 100).toFixed(2));

    if (i > 0) {
      const prev = points[i - 1];
      const dtYears = step / 365;
      aiRet = Number(
        (
          aiRet *
          (1 +
            (aiCompositeYtw / 100) * dtYears -
            ((aiCompositeOas - prev.aiCompositeOas) / 10000) * 3.05)
        ).toFixed(2)
      );
      hyRet = Number(
        (
          hyRet *
          (1 + (iceHyYtw / 100) * dtYears - ((iceHyOas - prev.iceHyOas) / 10000) * 3.24)
        ).toFixed(2)
      );
      techRet = Number(
        (
          techRet *
          (1 + (bbgTechYtw / 100) * dtYears - ((bbgTechOas - prev.bbgTechOas) / 10000) * 3.55)
        ).toFixed(2)
      );
      bbbRet = Number(
        (
          bbbRet *
          (1 + (iceBbBYtw / 100) * dtYears - ((iceBbBOas - prev.iceBbBOas) / 10000) * 3.38)
        ).toFixed(2)
      );
    }

    points.push({
      date: iso,
      label,
      aiCompositeOas,
      aiCompositeYtw,
      aiCompositeReturn: aiRet,
      iceHyOas,
      iceHyYtw,
      iceHyReturn: hyRet,
      bbgTechOas,
      bbgTechYtw,
      bbgTechReturn: techRet,
      iceBbBOas,
      iceBbBYtw,
      iceBbBReturn: bbbRet,
      ust10y,
    });
  }

  return points;
}

export function buildBondHistoricalSeries(
  bond: LiveBond,
  timeframe: TimeframeKey
): Array<{
  date: string;
  label: string;
  bondOas: number;
  bondPrice: number;
  benchmarkOas: number;
  spreadOverBenchmark: number;
}> {
  const baseSeries = buildHistoricalSeries(timeframe);
  const seedOffset = bond.id.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);

  return baseSeries.map((pt, idx) => {
    const progress = idx / Math.max(1, baseSeries.length - 1);
    const damping = 1 - Math.pow(progress, 5);
    const betaRatio = bond.baseOas / 582;
    const idiosyncratic =
      (Math.sin(progress * Math.PI * 3.1 + seedOffset) * 28 * bond.volatility +
        seededNoise(idx + seedOffset) * 11 * bond.volatility) *
      damping;

    const oasOffsetFromLive = (pt.aiCompositeOas - 582) * betaRatio + idiosyncratic;
    const bondOas = Math.max(35, Math.round(bond.oas + oasOffsetFromLive));
    const priceDelta = -((bondOas - bond.oas) / 100) * bond.duration;
    const bondPrice = Number(Math.max(54, Math.min(112, bond.price + priceDelta)).toFixed(2));

    return {
      date: pt.date,
      label: pt.label,
      bondOas,
      bondPrice,
      benchmarkOas: pt.iceHyOas,
      spreadOverBenchmark: bondOas - pt.iceHyOas,
    };
  });
}

export interface ProprietaryBrief {
  id: string;
  publishedDate: string;
  category:
    | 'Structure & Relative Value'
    | 'GPU SPV Structuring'
    | 'Collateral Valuation'
    | 'Covenant Audit'
    | 'Power & PPA Credit';
  title: string;
  leadAnalyst: string;
  horizon: string;
  executiveTakeaway: string;
  keyMetrics: { label: string; value: string }[];
  bodyParagraphs: string[];
  affectedTickers: string[];
}

export const PROPRIETARY_DESK_BRIEFS: ProprietaryBrief[] = [
  {
    id: 'brief-unsecured-vs-spv-2026',
    publishedDate: 'Nov 29, 2026',
    category: 'Structure & Relative Value',
    title: 'Subordinated High-Yield Unsecured vs. Contract-Backed SPV Projects: Where AI Credit Dispersion Widens Most',
    leadAnalyst: 'M. Lindholm & S. Takahashi, Credit Desk Strategy',
    horizon: 'Q4 2026 – 2028 Refinancing Cycle',
    executiveTakeaway:
      'Structurally subordinated high-yield unsecured notes (CRWV 2.875% Conv 2033, LUMN 10.00% 2032, ZAYO 9.50% 2030) now trade 310–600 bps wider than contract-backed project SPVs (Beignet 6.581% 2049, Sopaipilla 7.534% 2048, MARC 8.875% 2032) as investors penalize priority debt leakage and reward ring-fenced hyperscaler lease lockboxes.',
    keyMetrics: [
      { label: 'Beignet / Sopaipilla Par', value: '$39.9B (A+)' },
      { label: 'HY Unsecured Avg OAS', value: '758 bps' },
      { label: 'Stress Recovery Spread', value: '+25 pts to SPVs' },
      { label: 'Core Pair Trade', value: 'Long SPV / Short HoldCo' },
    ],
    bodyParagraphs: [
      'The 2026 AI debt wave has bifurcated cleanly along structural seniority lines. Contract-backed SPV projects led by Meta’s off-balance-sheet joint ventures—Beignet Investor LLC ($27.3B, Blue Owl 80%/Meta 20%) and Sopaipilla Investor LLC ($12.6B, BlackRock GIP/HPS 80%/Meta 20%)—isolate credit risk to contracted campuses with direct rent lockboxes and Residual Value Guarantees.',
      'By contrast, high-yield senior unsecured issuers in neoclouds and dark-fiber backhaul (CoreWeave HoldCo Convertibles, Lumen, Zayo, Hut 8) allow significant priority equipment or super-priority fiber debt to be layered ahead of unsecured noteholders—driving distressed repricing when capex burn or permitting delays emerge.',
      'Watchpoints on Project SPVs: Project Jupiter New Mexico (JPTR 10.625% 2031) demonstrates that even contract-backed SPVs reprice sharply when behind-the-meter natural gas permitting or power-delivery force majeure risks push commercial operation dates beyond the debt service reserve window.',
    ],
    affectedTickers: ['HYPR', 'SOPP', 'STGT', 'JPTR', 'MARC', 'CRWV', 'LUMN', 'ZAYO'],
  },
  {
    id: 'brief-spacex-xai-spv-2026',
    publishedDate: 'Nov 28, 2026',
    category: 'GPU SPV Structuring',
    title: 'CoreWeave Dalton GA, SpaceX Saturn & xAI Colossus 2: Ring-Fenced GPU Financing Structures',
    leadAnalyst: 'M. Lindholm, Head of High-Yield Infrastructure',
    horizon: '2026–2032 GPU Facilities',
    executiveTakeaway:
      'Ring-fenced GPU-collateralized vehicles—from CoreWeave’s $4.3B Morgan Stanley/MUFG standalone loan (SOFR + 325 bps, expected IG) to SpaceX Saturn ($6.7B) and xAI Colossus 2 ($4.5B)—offer materially stronger structural ring-fencing than subordinated neocloud HoldCo paper.',
    keyMetrics: [
      { label: 'CRWV MS/MUFG Loan', value: '$4.30B (IG)' },
      { label: 'SpaceX / xAI SPV Par', value: '$11.20B' },
      { label: 'Terrestrial Collateral', value: '100% Earth-Bound' },
      { label: 'Lease Obligation', value: 'Hell-or-High-Water' },
    ],
    bodyParagraphs: [
      'To finance multi-billion-dollar Nvidia Blackwell and Rubin procurements off-balance-sheet, CoreWeave, SpaceX, and xAI partnered with Morgan Stanley, MUFG, Apollo, and Goldman Sachs to structure ring-fenced equipment facilities and bankruptcy-remote trusts.',
      'Crucially, credit committees insisted on an explicit "No-Orbit" covenant in SpaceX-linked GPU indentures—legally prohibiting collateralized AI processors from being launched into orbital data center experiments so lenders retain enforceable terrestrial repossession and liquidation rights.',
      'Relative Value Call: CoreWeave Dalton GA (SOFR + 325 bps, 98.50–99.00 OID), SpaceX Saturn Senior 8.375% 2030, and xAI Colossus 2 Senior 9.50% 2030 offer superior structural ring-fencing versus structurally subordinated HoldCo paper (CRWV 2.875% Conv 2033) at lower default risk.',
    ],
    affectedTickers: ['CRWV', 'SPCX', 'XAI', 'FLDS'],
  },
  {
    id: 'brief-gpu-haircut-2026',
    publishedDate: 'Nov 24, 2026',
    category: 'Collateral Valuation',
    title: 'GPU Residual Depreciation Curves & 1L Recovery Haircuts Under 24-Month Architecture Cadence',
    leadAnalyst: 'M. Lindholm, Head of High-Yield Infrastructure',
    horizon: 'Q4 2026 – Q4 2028',
    executiveTakeaway:
      'Accelerated silicon refresh cycles compress 36-month secondary market GPU salvage values to 34%–42% of original cost, widening recovery dispersion between hell-or-high-water GPU-collateralized vehicles and high-yield HoldCo unsecured notes by over 350 bps.',
    keyMetrics: [
      { label: 'Base 36m GPU Salvage', value: '48.0%' },
      { label: 'Stress 36m Salvage', value: '31.5%' },
      { label: 'Contracted Coverage Floor', value: '1.35x' },
      { label: 'Preferred Seniority', value: 'Senior GPU SPV / 1L' },
    ],
    bodyParagraphs: [
      'Across tracked GPU-Collateralized facilities and Neocloud credit, senior lenders rely on two pillars: non-cancellable hyperscaler lessee obligations and physical collateral value of Hopper, Blackwell, and Rubin racks.',
      'Our stress-test model applies an accelerated 18-month generational obsolescence curve. Issuers with rapid amortization or investment-grade offtake backstops (CRWV Dalton GA, SPCX Saturn 8.375% 2030, CRWV DDTL 5.5 SOFR+550 2031) sustain 76%–86% base recovery, whereas HoldCo unsecured tranches face 18%–27% stress recovery cliffs.',
    ],
    affectedTickers: ['SPCX', 'XAI', 'CRWV', 'LMBD', 'NBIS'],
  },
  {
    id: 'brief-ercot-nuclear-ppa-2026',
    publishedDate: 'Nov 12, 2026',
    category: 'Power & PPA Credit',
    title: 'Co-Located Nuclear & Thermal Cooling Spreads: Convergence Toward Investment-Grade Crossing',
    leadAnalyst: 'R. Patel, Power & Utility Credit Desk',
    horizon: '12-Month Rating Trajectory',
    executiveTakeaway:
      'VRT 7.125% 2030 and TLN 7.625% 2031 trade 38–106 bps inside the ICE BofA US HY index, reflecting high rising-star probability as contracted AI thermal and nuclear cash flows push net leverage below 3.0x.',
    keyMetrics: [
      { label: 'VRT OAS vs H0A0', value: '-106 bps' },
      { label: 'TLN OAS vs H0A0', value: '-38 bps' },
      { label: 'Avg Take-or-Pay', value: '94.3%' },
      { label: 'Upgrade Probability (12M)', value: '62%' },
    ],
    bodyParagraphs: [
      'Power-and-thermal non-investment-grade bonds have decoupled sharply from speculative compute issuers. With hyperscalers signing 12-to-15-year fixed-price power and thermal infrastructure contracts, cash flow volatility closely mirrors BBB- regulated utilities despite legacy BB credit ratings.',
      'We anticipate formal rating agency positive-outlook revisions in 1H 2027 for Vertiv and Talen SPV paper, creating 25–40 bps of compression upside even from tight current OAS levels.',
    ],
    affectedTickers: ['VRT', 'TLN', 'VST', 'VNTG'],
  },
];
