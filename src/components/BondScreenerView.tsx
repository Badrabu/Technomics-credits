import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Download,
  Layers,
  List,
  Lock,
  Search,
  Shield,
  Star,
} from 'lucide-react';
import { toCsv } from '../core/csv';
import {
  CATEGORY_LIST,
  CATEGORY_MAP,
  formatBondCoupon,
  STRUCTURE_LIST,
  type BondStructure,
  type LiveBenchmark,
  type LiveBond,
  type RatingBucket,
  type SubSector,
} from '../data/bondUniverse';

interface BondScreenerViewProps {
  bonds: LiveBond[];
  activeBenchmark: LiveBenchmark;
  initialCategoryFilter: 'All' | SubSector;
  initialStructureFilter: 'All' | BondStructure;
  initialViewMode: 'by_structure' | 'by_category' | 'flat';
  watchlistIds: Set<string>;
  isAuthenticated: boolean;
  onToggleWatchlist: (bondId: string) => void;
  onRequestSignIn: () => void;
  onSelectBond: (bond: LiveBond) => void;
  canExportCsv?: boolean;
  onUpgradeCsv?: () => void;
}

type SortKey =
  | 'issuer'
  | 'price'
  | 'ytw'
  | 'oas'
  | 'spreadVsBenchmark'
  | 'oasChange1D'
  | 'duration'
  | 'issueSizeM';

const SECTOR_OPTIONS: Array<'All' | SubSector> = [
  'All',
  ...CATEGORY_LIST.map((c) => c.id),
];

const STRUCTURE_OPTIONS: Array<'All' | BondStructure> = [
  'All',
  ...STRUCTURE_LIST.map((s) => s.id),
];

const RATING_OPTIONS: Array<'All' | RatingBucket> = ['All', 'IG', 'BB', 'B', 'CCC'];

export function BondScreenerView({
  bonds,
  activeBenchmark,
  initialCategoryFilter,
  initialStructureFilter,
  initialViewMode,
  watchlistIds,
  isAuthenticated,
  onToggleWatchlist,
  onRequestSignIn,
  onSelectBond,
  canExportCsv = true,
  onUpgradeCsv,
}: BondScreenerViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [sectorFilter, setSectorFilter] = useState<'All' | SubSector>(initialCategoryFilter);
  const [structureFilter, setStructureFilter] = useState<'All' | BondStructure>(
    initialStructureFilter
  );
  const [ratingFilter, setRatingFilter] = useState<'All' | RatingBucket>('All');
  const [watchlistOnly, setWatchlistOnly] = useState(false);
  const [viewMode, setViewMode] = useState<'by_structure' | 'by_category' | 'flat'>(
    initialViewMode
  );
  const [sortKey, setSortKey] = useState<SortKey>('oas');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');

  useEffect(() => {
    setSectorFilter(initialCategoryFilter);
  }, [initialCategoryFilter]);

  useEffect(() => {
    setStructureFilter(initialStructureFilter);
  }, [initialStructureFilter]);

  useEffect(() => {
    setViewMode(initialViewMode);
  }, [initialViewMode]);

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir(key === 'issuer' ? 'asc' : 'desc');
    }
  };

  const filteredBonds = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return bonds
      .filter((b) => {
        if (sectorFilter !== 'All' && b.subSector !== sectorFilter) return false;
        if (structureFilter !== 'All' && b.structureType !== structureFilter) return false;
        if (ratingFilter !== 'All' && b.ratingBucket !== ratingFilter) return false;
        if (watchlistOnly && !watchlistIds.has(b.id)) return false;
        if (!q) return true;
        return (
          b.issuer.toLowerCase().includes(q) ||
          b.ticker.toLowerCase().includes(q) ||
          b.cusip.toLowerCase().includes(q) ||
          b.subSector.toLowerCase().includes(q) ||
          b.structureType.toLowerCase().includes(q) ||
          b.collateralType.toLowerCase().includes(q) ||
          b.specialCovenant.toLowerCase().includes(q) ||
          b.rating.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        const mult = sortDir === 'asc' ? 1 : -1;
        if (sortKey === 'issuer') {
          return a.issuer.localeCompare(b.issuer) * mult;
        }
        return (a[sortKey] - b[sortKey]) * mult;
      });
  }, [
    bonds,
    searchQuery,
    sectorFilter,
    structureFilter,
    ratingFilter,
    watchlistOnly,
    watchlistIds,
    sortKey,
    sortDir,
  ]);

  const groupedSections = useMemo(() => {
    if (viewMode === 'by_structure') {
      return STRUCTURE_LIST.map((meta) => {
        const groupBonds = filteredBonds.filter((b) => b.structureType === meta.id);
        const totalParM = groupBonds.reduce((s, b) => s + b.issueSizeM, 0);
        const weightedOas =
          totalParM > 0
            ? Math.round(groupBonds.reduce((s, b) => s + b.oas * b.issueSizeM, 0) / totalParM)
            : 0;
        const weightedYtw =
          totalParM > 0
            ? Number(
                (groupBonds.reduce((s, b) => s + b.ytw * b.issueSizeM, 0) / totalParM).toFixed(2)
              )
            : 0;
        return {
          id: meta.id,
          title: meta.id,
          description: meta.description,
          bonds: groupBonds,
          parB: Number((totalParM / 1000).toFixed(2)),
          weightedOas,
          weightedYtw,
        };
      }).filter((sec) => sec.bonds.length > 0);
    }

    return CATEGORY_LIST.map((meta) => {
      const groupBonds = filteredBonds.filter((b) => b.subSector === meta.id);
      const totalParM = groupBonds.reduce((s, b) => s + b.issueSizeM, 0);
      const weightedOas =
        totalParM > 0
          ? Math.round(groupBonds.reduce((s, b) => s + b.oas * b.issueSizeM, 0) / totalParM)
          : 0;
      const weightedYtw =
        totalParM > 0
          ? Number(
              (groupBonds.reduce((s, b) => s + b.ytw * b.issueSizeM, 0) / totalParM).toFixed(2)
            )
          : 0;
      return {
        id: meta.id,
        title: meta.id,
        description: meta.description,
        bonds: groupBonds,
        parB: Number((totalParM / 1000).toFixed(2)),
        weightedOas,
        weightedYtw,
      };
    }).filter((sec) => sec.bonds.length > 0);
  }, [filteredBonds, viewMode]);

  const handleExportCsv = () => {
    if (!canExportCsv) {
      onUpgradeCsv?.();
      return;
    }
    const headers = [
      'Ticker',
      'Issuer',
      'CUSIP',
      'Coupon%',
      'Maturity',
      'Rating',
      'Category',
      'Structure',
      'Seniority',
      'IssueSize($M)',
      'Price',
      '1D_Price_Change(pts)',
      'YTW%',
      '1D_YTW_Change(%)',
      'OAS(bps)',
      `SpreadVs_${activeBenchmark.code}(bps)`,
      '1D_OAS_Shift(bps)',
      'EffDuration',
      'SpecialCovenant',
    ];
    const rows = filteredBonds.map((b) => [
      b.ticker,
      b.issuer,
      b.cusip,
      formatBondCoupon(b),
      b.maturityDate,
      b.rating,
      b.subSector,
      b.structureType,
      b.seniority,
      b.issueSizeM,
      b.price.toFixed(2),
      b.priceChange1D.toFixed(2),
      b.ytw.toFixed(2),
      b.ytwChange1D.toFixed(2),
      b.oas,
      b.spreadVsBenchmark,
      b.oasChange1D,
      b.duration.toFixed(2),
      b.specialCovenant,
    ]);
    const csv = toCsv(headers, rows);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `technomics-ai-capital-stack-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const renderSortIcon = (key: SortKey) => {
    if (sortKey !== key) {
      return <ArrowUpDown className="w-3 h-3 text-slate-400" aria-hidden="true" />;
    }
    return sortDir === 'asc' ? (
      <ArrowUp className="w-3 h-3 text-blue-700" aria-hidden="true" />
    ) : (
      <ArrowDown className="w-3 h-3 text-blue-700" aria-hidden="true" />
    );
  };

  const renderDesktopTableRows = (rows: LiveBond[]) =>
    rows.map((bond) => {
      const isPinned = watchlistIds.has(bond.id);
      return (
        <tr
          key={bond.id}
          onClick={() => onSelectBond(bond)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onSelectBond(bond);
            }
          }}
          tabIndex={0}
          className="hover:bg-slate-50 cursor-pointer transition-colors"
        >
          <td
            className="py-2.5 pl-4 pr-2"
            onClick={(e) => {
              e.stopPropagation();
            }}
          >
            <button
              type="button"
              onClick={() => {
                if (!isAuthenticated) {
                  onRequestSignIn();
                  return;
                }
                onToggleWatchlist(bond.id);
              }}
              aria-label={
                isPinned
                  ? `Remove ${bond.issuer} from watchlist`
                  : `Add ${bond.issuer} to watchlist`
              }
              className="p-1.5 rounded text-slate-400 hover:text-blue-700 transition-colors"
            >
              <Star className={`w-4 h-4 ${isPinned ? 'fill-blue-700 text-blue-700' : ''}`} />
            </button>
          </td>
          <td className="py-2.5 px-3">
            <div className="font-medium text-slate-900">{bond.issuer}</div>
            <div className="text-xs text-slate-500 font-mono tabular-nums">
              {bond.ticker} {formatBondCoupon(bond)} {bond.maturityYear} · {bond.cusip}
            </div>
          </td>
          <td className="py-2.5 px-3 text-xs whitespace-nowrap">
            <span className="font-mono font-semibold text-slate-900">{bond.rating}</span>
            <span className="mx-1.5 text-slate-300" aria-hidden="true">
              ·
            </span>
            {viewMode === 'by_structure' ? (
              <span className="text-slate-700">{bond.subSector}</span>
            ) : viewMode === 'by_category' ? (
              <span className="text-slate-700">{bond.structureType}</span>
            ) : (
              <>
                <span className="text-slate-700">{bond.structureType}</span>
                <span className="mx-1.5 text-slate-300" aria-hidden="true">
                  ·
                </span>
                <span className="text-slate-500">{CATEGORY_MAP[bond.subSector].shortLabel}</span>
              </>
            )}
          </td>
          <td
            className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-900"
            title="Rate-adjusted desk mark repriced daily from official US Treasury (FRED) & NY Fed SOFR prints"
          >
            <div>{bond.price.toFixed(2)}</div>
            {bond.priceChange1D !== 0 && (
              <div
                className={`text-[11px] ${
                  bond.priceChange1D > 0 ? 'text-emerald-700' : 'text-red-700'
                }`}
              >
                {bond.priceChange1D > 0 ? '+' : ''}
                {bond.priceChange1D.toFixed(2)} pts
              </div>
            )}
          </td>
          <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-900">
            {bond.ytw.toFixed(2)}%
          </td>
          <td className="py-2.5 px-3 text-right font-mono tabular-nums font-medium text-slate-900">
            {bond.oas}
          </td>
          <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-600">
            {bond.spreadVsBenchmark >= 0 ? '+' : ''}
            {bond.spreadVsBenchmark}
          </td>
          <td className="py-2.5 px-3 text-right font-mono tabular-nums font-medium whitespace-nowrap">
            {bond.oasChange1D !== 0 ? (
              <span
                className={
                  bond.oasChange1D > 0
                    ? 'text-red-700'
                    : 'text-emerald-700'
                }
              >
                {bond.oasChange1D > 0 ? '+' : ''}
                {bond.oasChange1D} bps
              </span>
            ) : bond.ytwChange1D !== 0 ? (
              <span
                title="1D yield change driven by official US Treasury / SOFR rate move"
                className={bond.ytwChange1D > 0 ? 'text-amber-700' : 'text-emerald-700'}
              >
                {bond.ytwChange1D > 0 ? '+' : ''}
                {Math.round(bond.ytwChange1D * 100)} bps YTW
              </span>
            ) : (
              <span className="text-slate-600">0 bps</span>
            )}
          </td>
          <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-600">
            {bond.duration.toFixed(2)}y
          </td>
          <td className="py-2.5 pl-3 pr-4 text-right font-mono tabular-nums text-slate-600">
            {bond.issueSizeM.toLocaleString()}
          </td>
        </tr>
      );
    });

  const renderTableHead = () => (
    <thead>
      <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
        <th className="py-2.5 pl-4 pr-2 w-10">
          <span className="sr-only">Pin to watchlist</span>
        </th>
        <th className="py-2.5 px-3">
          <button
            type="button"
            onClick={() => handleSort('issuer')}
            className="inline-flex items-center gap-1 hover:text-slate-900 whitespace-nowrap"
          >
            Issuer &amp; Issue {renderSortIcon('issuer')}
          </button>
        </th>
        <th className="py-2.5 px-3">
          {viewMode === 'by_structure'
            ? 'Rating · Sector Category'
            : viewMode === 'by_category'
            ? 'Rating · Debt Structure'
            : 'Rating · Structure · Group'}
        </th>
        <th className="py-2.5 px-3 text-right">
          <button
            type="button"
            onClick={() => handleSort('price')}
            className="inline-flex items-center gap-1 hover:text-slate-900 whitespace-nowrap ml-auto"
          >
            Mid Price {renderSortIcon('price')}
          </button>
        </th>
        <th className="py-2.5 px-3 text-right">
          <button
            type="button"
            onClick={() => handleSort('ytw')}
            className="inline-flex items-center gap-1 hover:text-slate-900 whitespace-nowrap ml-auto"
          >
            YTW {renderSortIcon('ytw')}
          </button>
        </th>
        <th className="py-2.5 px-3 text-right">
          <button
            type="button"
            onClick={() => handleSort('oas')}
            className="inline-flex items-center gap-1 hover:text-slate-900 whitespace-nowrap ml-auto"
          >
            OAS {renderSortIcon('oas')}
          </button>
        </th>
        <th className="py-2.5 px-3 text-right">
          <button
            type="button"
            onClick={() => handleSort('spreadVsBenchmark')}
            className="inline-flex items-center gap-1 hover:text-slate-900 whitespace-nowrap ml-auto"
          >
            vs {activeBenchmark.code} {renderSortIcon('spreadVsBenchmark')}
          </button>
        </th>
        <th className="py-2.5 px-3 text-right">
          <button
            type="button"
            onClick={() => handleSort('oasChange1D')}
            className="inline-flex items-center gap-1 hover:text-slate-900 whitespace-nowrap ml-auto"
          >
            1D Shift {renderSortIcon('oasChange1D')}
          </button>
        </th>
        <th className="py-2.5 px-3 text-right">
          <button
            type="button"
            onClick={() => handleSort('duration')}
            className="inline-flex items-center gap-1 hover:text-slate-900 whitespace-nowrap ml-auto"
          >
            Eff Dur {renderSortIcon('duration')}
          </button>
        </th>
        <th className="py-2.5 pl-3 pr-4 text-right">
          <button
            type="button"
            onClick={() => handleSort('issueSizeM')}
            className="inline-flex items-center gap-1 hover:text-slate-900 whitespace-nowrap ml-auto"
          >
            Size ($M) {renderSortIcon('issueSizeM')}
          </button>
        </th>
      </tr>
    </thead>
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            AI &amp; GPU High-Yield Bond Screener
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Showing {filteredBonds.length} of {bonds.length} IG and HY issues across Senior
            Unsecured, SPV / Project-Backed, and GPU-Collateralized Debt.
          </p>
          <p className="mt-0.5 text-xs text-slate-500">
            Dollar marks and 1D moves are rate-adjusted desk marks repriced daily from official US
            Treasury (FRED) &amp; NY Fed SOFR prints (not FINRA TRACE quotes).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <div
            role="group"
            aria-label="Table grouping mode"
            className="inline-flex items-center p-0.5 bg-slate-200/70 rounded-md"
          >
            <button
              type="button"
              onClick={() => setViewMode('by_structure')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                viewMode === 'by_structure'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Shield className="w-3.5 h-3.5" aria-hidden="true" />
              By Structure
            </button>
            <button
              type="button"
              onClick={() => setViewMode('by_category')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                viewMode === 'by_category'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Layers className="w-3.5 h-3.5" aria-hidden="true" />
              By Category
            </button>
            <button
              type="button"
              onClick={() => setViewMode('flat')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                viewMode === 'flat'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <List className="w-3.5 h-3.5" aria-hidden="true" />
              All Issues
            </button>
          </div>

          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-2 h-9 px-3.5 text-xs font-medium text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            {canExportCsv ? (
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <Lock className="w-3.5 h-3.5 text-amber-600" aria-hidden="true" />
            )}
            <span>Download CSV</span>
            {!canExportCsv && (
              <span className="px-1.5 py-0.5 text-[10px] font-mono font-semibold uppercase rounded bg-amber-100 text-amber-800 border border-amber-300">
                Pro
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search issuer (SpaceX, Stargate, Sopaipilla, Lumen, CoreWeave), CUSIP, or covenant..."
              aria-label="Search AI and GPU high-yield bonds"
              className="w-full h-9 pl-9 pr-3 text-sm bg-slate-50 border border-slate-300 rounded-md text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-blue-700"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filter by debt structure"
              value={structureFilter}
              onChange={(e) => setStructureFilter(e.target.value as 'All' | BondStructure)}
              className="h-9 rounded-md border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-800"
            >
              {STRUCTURE_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt === 'All' ? 'All Debt Structures' : opt}
                </option>
              ))}
            </select>

            <div
              role="group"
              aria-label="Filter by credit rating tier"
              className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-md"
            >
              {RATING_OPTIONS.map((rt) => (
                <button
                  key={rt}
                  type="button"
                  onClick={() => setRatingFilter(rt)}
                  className={`px-2.5 py-1 text-xs font-mono font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                    ratingFilter === rt
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {rt}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => {
                if (!isAuthenticated) {
                  onRequestSignIn();
                  return;
                }
                setWatchlistOnly((prev) => !prev);
              }}
              aria-pressed={watchlistOnly}
              className={`inline-flex items-center gap-1.5 h-9 px-3 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                watchlistOnly
                  ? 'bg-blue-50 border-blue-300 text-blue-800'
                  : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Star
                className={`w-3.5 h-3.5 ${watchlistOnly ? 'fill-blue-700 text-blue-700' : ''}`}
                aria-hidden="true"
              />
              Watchlist ({watchlistIds.size})
            </button>
          </div>
        </div>

        {/* Sector Category Filter Tabs */}
        <div
          role="group"
          aria-label="Filter by AI and GPU bond category"
          className="flex items-center gap-1 p-1 bg-slate-100 rounded-md overflow-x-auto"
        >
          {SECTOR_OPTIONS.map((sec) => (
            <button
              key={sec}
              type="button"
              onClick={() => setSectorFilter(sec)}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                sectorFilter === sec
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {sec === 'All' ? `All Categories (${bonds.length})` : sec}
            </button>
          ))}
        </div>
      </div>

      {/* Empty State */}
      {filteredBonds.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-lg p-10 text-center space-y-3">
          <p className="text-sm font-medium text-slate-900">
            No AI or GPU bonds match the active filters.
          </p>
          <p className="text-xs text-slate-500">
            Reset your search query, category, debt structure, or rating filter to view all{' '}
            {bonds.length} tracked non-investment-grade issues.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setSectorFilter('All');
              setStructureFilter('All');
              setRatingFilter('All');
              setWatchlistOnly(false);
            }}
            className="px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md transition-colors"
          >
            Reset Filters
          </button>
        </div>
      ) : viewMode !== 'flat' ? (
        /* Grouped View (By Structure OR By Category) */
        <div className="space-y-6">
          {groupedSections.map((section) => (
            <section
              key={section.id}
              className="bg-white border border-slate-200 rounded-lg overflow-hidden"
            >
              <div className="px-5 py-4 border-b border-slate-200 bg-slate-50/70 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2">
                <div className="space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base font-semibold text-slate-900">{section.title}</h2>
                    <span className="text-xs font-mono tabular-nums text-slate-500">
                      {section.bonds.length} {section.bonds.length === 1 ? 'issue' : 'issues'} · $
                      {section.parB.toFixed(2)}B par
                    </span>
                  </div>
                  <p className="text-xs text-slate-600">{section.description}</p>
                </div>

                <div className="flex items-center gap-4 text-xs font-mono tabular-nums text-slate-700 shrink-0">
                  <span>
                    Group OAS: <strong className="text-slate-900">{section.weightedOas} bps</strong>
                  </span>
                  <span>
                    YTW: <strong className="text-slate-900">{section.weightedYtw.toFixed(2)}%</strong>
                  </span>
                </div>
              </div>

              <div className="hidden lg:block overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  {renderTableHead()}
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {renderDesktopTableRows(section.bonds)}
                  </tbody>
                </table>
              </div>

              <div className="lg:hidden divide-y divide-slate-200">
                {section.bonds.map((bond) => {
                  const isPinned = watchlistIds.has(bond.id);
                  return (
                    <div
                      key={bond.id}
                      onClick={() => onSelectBond(bond)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          onSelectBond(bond);
                        }
                      }}
                      className="p-4 space-y-2.5 active:bg-slate-50"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="text-sm font-semibold text-slate-900">{bond.issuer}</div>
                          <div className="text-xs text-slate-500 font-mono tabular-nums mt-0.5">
                            {bond.ticker} {formatBondCoupon(bond)} {bond.maturityYear} ·{' '}
                            {bond.rating} ·{' '}
                            {viewMode === 'by_structure' ? bond.subSector : bond.structureType}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            if (!isAuthenticated) {
                              onRequestSignIn();
                              return;
                            }
                            onToggleWatchlist(bond.id);
                          }}
                          aria-label={isPinned ? 'Remove from watchlist' : 'Pin to watchlist'}
                          className="min-w-[44px] min-h-[44px] flex items-center justify-center -mr-2 -mt-2 text-slate-400 hover:text-blue-700"
                        >
                          <Star
                            className={`w-4 h-4 ${isPinned ? 'fill-blue-700 text-blue-700' : ''}`}
                          />
                        </button>
                      </div>

                      <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100 text-xs">
                        <div>
                          <div className="text-slate-500">OAS</div>
                          <div className="font-mono tabular-nums font-semibold text-slate-900 mt-0.5">
                            {bond.oas} bps
                          </div>
                        </div>
                        <div>
                          <div className="text-slate-500">YTW / Price</div>
                          <div className="font-mono tabular-nums text-slate-900 mt-0.5">
                            {bond.ytw.toFixed(2)}% / {bond.price.toFixed(1)}
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-slate-500">1D Shift</div>
                          <div
                            className={`font-mono tabular-nums font-semibold mt-0.5 ${
                              bond.oasChange1D > 0
                                ? 'text-red-700'
                                : bond.oasChange1D < 0
                                ? 'text-emerald-700'
                                : 'text-slate-600'
                            }`}
                          >
                            {bond.oasChange1D > 0 ? '+' : ''}
                            {bond.oasChange1D} bps
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      ) : (
        /* Flat All-Issues View */
        <>
          <div className="hidden lg:block bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                {renderTableHead()}
                <tbody className="divide-y divide-slate-100 text-sm">
                  {renderDesktopTableRows(filteredBonds)}
                </tbody>
              </table>
            </div>
          </div>

          <div className="lg:hidden space-y-3">
            {filteredBonds.map((bond) => {
              const isPinned = watchlistIds.has(bond.id);
              return (
                <div
                  key={bond.id}
                  onClick={() => onSelectBond(bond)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectBond(bond);
                    }
                  }}
                  className="bg-white border border-slate-200 rounded-lg p-4 space-y-3 active:bg-slate-50"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="text-sm font-semibold text-slate-900">{bond.issuer}</div>
                      <div className="text-xs text-slate-500 font-mono tabular-nums mt-0.5">
                        {bond.ticker} {formatBondCoupon(bond)} {bond.maturityYear} · {bond.rating} ·{' '}
                        {bond.structureType}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (!isAuthenticated) {
                          onRequestSignIn();
                          return;
                        }
                        onToggleWatchlist(bond.id);
                      }}
                      aria-label={isPinned ? 'Remove from watchlist' : 'Pin to watchlist'}
                      className="min-w-[44px] min-h-[44px] flex items-center justify-center -mr-2 -mt-2 text-slate-400 hover:text-blue-700"
                    >
                      <Star
                        className={`w-4 h-4 ${isPinned ? 'fill-blue-700 text-blue-700' : ''}`}
                      />
                    </button>
                  </div>

                  <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100 text-xs">
                    <div>
                      <div className="text-slate-500">OAS</div>
                      <div className="font-mono tabular-nums font-semibold text-slate-900 mt-0.5">
                        {bond.oas} bps
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-500">YTW / Price</div>
                      <div className="font-mono tabular-nums text-slate-900 mt-0.5">
                        {bond.ytw.toFixed(2)}% / {bond.price.toFixed(1)}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-slate-500">1D Shift</div>
                      <div
                        className={`font-mono tabular-nums font-semibold mt-0.5 ${
                          bond.oasChange1D > 0
                            ? 'text-red-700'
                            : bond.oasChange1D < 0
                            ? 'text-emerald-700'
                            : 'text-slate-600'
                        }`}
                      >
                        {bond.oasChange1D > 0 ? '+' : ''}
                        {bond.oasChange1D} bps
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
