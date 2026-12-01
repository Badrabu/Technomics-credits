import React, { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, RotateCcw, Search, Star } from 'lucide-react';
import {
  CAKE_LAYER_MAP,
  formatAiShareBadgeLabel,
  formatBondCoupon,
  getBondSourceType,
  isBondStale,
  type CakeLayer,
  type LiveBond,
  type ParViewMode,
  type TerminalStructureBucket,
} from '../data/bondUniverse';

interface CapitalStackBlotterProps {
  bonds: LiveBond[];
  parViewMode: ParViewMode;
  selectedLayer: CakeLayer | null;
  selectedStructure: 'All' | TerminalStructureBucket;
  watchlistIds: Set<string>;
  isAuthenticated: boolean;
  onSelectLayer: (layer: CakeLayer | null) => void;
  onSelectStructure: (structure: 'All' | TerminalStructureBucket) => void;
  onToggleWatchlist: (bondId: string) => void;
  onRequestSignIn: () => void;
  onSelectBond: (bond: LiveBond) => void;
}

type SortKey = 'cakeLayer' | 'effectiveParM' | 'coupon' | 'oas' | 'maturityYear';

const STRUCTURE_FILTERS: Array<{
  id: 'All' | TerminalStructureBucket;
  label: string;
}> = [
  { id: 'All', label: 'All Structures' },
  { id: 'Senior Unsecured', label: 'Senior Unsecured' },
  { id: 'SPV / Project-Backed', label: 'SPV / Project-Backed' },
  { id: 'GPU-Collateralized', label: 'GPU-Collateralized' },
];

export function CapitalStackBlotter({
  bonds,
  parViewMode,
  selectedLayer,
  selectedStructure,
  watchlistIds,
  isAuthenticated,
  onSelectLayer,
  onSelectStructure,
  onToggleWatchlist,
  onRequestSignIn,
  onSelectBond,
}: CapitalStackBlotterProps) {
  const [query, setQuery] = useState('');
  const [sortKey, setSortKey] = useState<SortKey>('cakeLayer');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [watchlistOnly, setWatchlistOnly] = useState(false);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((prev) => (prev === 'desc' ? 'asc' : 'desc'));
    } else {
      setSortKey(key);
      setSortDir('desc');
    }
  };

  const structureCounts = useMemo(() => {
    const layerScoped = selectedLayer
      ? bonds.filter((b) => b.cakeLayer === selectedLayer)
      : bonds;
    return {
      All: layerScoped.length,
      'Senior Unsecured': layerScoped.filter((b) => b.structureBucket === 'Senior Unsecured')
        .length,
      'SPV / Project-Backed': layerScoped.filter(
        (b) => b.structureBucket === 'SPV / Project-Backed'
      ).length,
      'GPU-Collateralized': layerScoped.filter((b) => b.structureBucket === 'GPU-Collateralized')
        .length,
    };
  }, [bonds, selectedLayer]);

  const filteredBonds = useMemo(() => {
    const q = query.trim().toLowerCase();
    return bonds
      .filter((b) => {
        if (selectedLayer !== null && b.cakeLayer !== selectedLayer) return false;
        if (selectedStructure !== 'All' && b.structureBucket !== selectedStructure) return false;
        if (watchlistOnly && !watchlistIds.has(b.id)) return false;
        if (q) {
          const hay =
            `${b.issuer} ${b.ticker} ${b.cusip} ${b.recourseLabel} ${b.structureBucket} ${b.instrumentType ?? ''} ${b.rating} ${b.creditTier} L${b.cakeLayer}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const diff = a[sortKey] - b[sortKey];
        if (diff !== 0) return sortDir === 'desc' ? -diff : diff;
        return b.oas - a.oas;
      });
  }, [bonds, selectedLayer, selectedStructure, watchlistOnly, watchlistIds, query, sortKey, sortDir]);

  const renderInstrumentSubTag = (instrumentType?: string) => {
    if (!instrumentType) return null;
    if (instrumentType === 'Convertible Notes') {
      return (
        <span className="text-[10px] font-medium px-1.5 py-0 rounded bg-violet-950/90 text-violet-200 border border-violet-500/60 whitespace-nowrap">
          Convertible Notes
        </span>
      );
    }
    if (instrumentType === 'OEM / Equipment Financing') {
      return (
        <span className="text-[10px] font-medium px-1.5 py-0 rounded bg-teal-950/90 text-teal-200 border border-teal-500/60 whitespace-nowrap">
          OEM / Equipment Financing
        </span>
      );
    }
    return (
      <span className="text-[10px] font-medium px-1.5 py-0 rounded bg-slate-800/90 text-slate-200 border border-slate-600/80 whitespace-nowrap">
        {instrumentType}
      </span>
    );
  };

  const renderBadge = (bucket: TerminalStructureBucket) => {
    if (bucket === 'Senior Unsecured') {
      return (
        <span className="inline-block font-mono text-[10px] font-semibold tracking-wide px-2 py-0.5 rounded bg-[#0F1E2B] text-[#06B6D4] border border-[#06B6D4]/50 whitespace-nowrap">
          UNSECURED
        </span>
      );
    }
    if (bucket === 'SPV / Project-Backed') {
      return (
        <span className="inline-block font-mono text-[10px] font-semibold tracking-wide px-2 py-0.5 rounded bg-[#1A1713] text-[#F59E0B] border border-[#F59E0B]/50 whitespace-nowrap">
          SPV / PROJECT-BACKED
        </span>
      );
    }
    return (
      <span className="inline-block font-mono text-[10px] font-semibold tracking-wide px-2 py-0.5 rounded bg-[#1A1320] text-[#EF4444] border border-[#EF4444]/50 whitespace-nowrap">
        GPU-COLLATERALIZED
      </span>
    );
  };

  const SortArrow = ({ col }: { col: SortKey }) => {
    if (sortKey !== col) return null;
    return sortDir === 'desc' ? (
      <ArrowDown className="w-3 h-3 inline ml-0.5 text-cyan-400" aria-hidden="true" />
    ) : (
      <ArrowUp className="w-3 h-3 inline ml-0.5 text-cyan-400" aria-hidden="true" />
    );
  };

  const hasActiveFilter = selectedLayer !== null || selectedStructure !== 'All';

  const structureTextColor =
    selectedStructure === 'Senior Unsecured'
      ? 'text-[#06B6D4]'
      : selectedStructure === 'SPV / Project-Backed'
      ? 'text-[#F59E0B]'
      : selectedStructure === 'GPU-Collateralized'
      ? 'text-[#EF4444]'
      : 'text-slate-200';

  const handleResetFilters = () => {
    onSelectLayer(null);
    onSelectStructure('All');
  };

  return (
    <div className="space-y-2.5">
      {/* Compact Active-Filter Status Bar Directly Above Blotter */}
      <div
        role="status"
        aria-live="polite"
        className="bg-[#0D1321] border border-[#1F2937] rounded-md px-3.5 py-2 flex flex-wrap items-center justify-between gap-2.5 text-xs"
      >
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="font-mono text-[11px] uppercase tracking-wider text-slate-500">
            Active Blotter Scope
          </span>
          <span className="text-slate-700" aria-hidden="true">
            |
          </span>
          <span className="text-slate-400">
            Cake Layer:{' '}
            <strong
              className={`font-mono ${
                selectedLayer !== null ? 'text-slate-100' : 'text-slate-300'
              }`}
            >
              {selectedLayer !== null
                ? `${CAKE_LAYER_MAP[selectedLayer].code} · ${CAKE_LAYER_MAP[selectedLayer].name}`
                : 'All Layers (L1–L5)'}
            </strong>
          </span>
          <span className="text-slate-700" aria-hidden="true">
            ·
          </span>
          <span className="text-slate-400">
            Structure Bucket:{' '}
            <strong className={`font-mono ${structureTextColor}`}>
              {selectedStructure === 'All' ? 'All Structures' : selectedStructure}
            </strong>
          </span>
        </div>

        <div className="flex items-center gap-3">
          <span className="font-mono tabular-nums text-[11px] text-slate-400">
            {filteredBonds.length} / {bonds.length} issues
          </span>
          {hasActiveFilter && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium text-slate-100 bg-slate-800 hover:bg-slate-700 border border-slate-600 rounded transition-colors whitespace-nowrap"
            >
              <RotateCcw className="w-3 h-3 text-[#06B6D4]" aria-hidden="true" />
              Reset Filters
            </button>
          )}
        </div>
      </div>

      <section className="bg-[#111827] border border-[#1F2937] rounded-lg overflow-hidden">
        {/* Blotter Toolbar */}
        <div className="px-4 sm:px-5 py-3.5 border-b border-[#1F2937] flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-sm font-semibold text-slate-100 mr-1 whitespace-nowrap">
              Live AI Capital Stack Blotter
            </h2>

            {/* Structure Filter Pills */}
            <div
              role="group"
              aria-label="Filter blotter by debt structure"
              className="flex flex-wrap items-center gap-1.5"
            >
              {STRUCTURE_FILTERS.map((f) => {
                const active = selectedStructure === f.id;
                const activeColor =
                  f.id === 'Senior Unsecured'
                    ? 'bg-[#0F1E2B] text-[#06B6D4] border-[#06B6D4] shadow-[0_0_12px_-3px_rgba(6,182,212,0.6)]'
                    : f.id === 'SPV / Project-Backed'
                    ? 'bg-[#1A1713] text-[#F59E0B] border-[#F59E0B] shadow-[0_0_12px_-3px_rgba(245,158,11,0.6)]'
                    : f.id === 'GPU-Collateralized'
                    ? 'bg-[#1A1320] text-[#EF4444] border-[#EF4444] shadow-[0_0_12px_-3px_rgba(239,68,68,0.6)]'
                    : 'bg-slate-800 text-white border-slate-500';
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => onSelectStructure(f.id)}
                    aria-pressed={active}
                    className={`px-2.5 py-1 text-xs font-medium rounded-full border transition-all whitespace-nowrap ${
                      active
                        ? activeColor
                        : 'bg-[#090D16] text-slate-400 border-[#1F2937] hover:text-slate-200 hover:border-slate-600'
                    }`}
                  >
                    {f.label}{' '}
                    <span className="font-mono tabular-nums text-[11px] opacity-80 ml-0.5">
                      {structureCounts[f.id]}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

        {/* Search + Watchlist Filter */}
        <div className="flex items-center gap-2.5">
          <div className="relative flex-1 sm:w-64">
            <Search
              className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search issuer, ticker, recourse, CUSIP..."
              aria-label="Search capital stack blotter"
              className="w-full h-8 pl-8 pr-3 rounded-md bg-[#090D16] border border-[#1F2937] text-xs text-slate-100 placeholder:text-slate-500 focus:border-cyan-500 focus:outline-none"
            />
          </div>

          <button
            type="button"
            onClick={() => {
              if (!isAuthenticated && !watchlistOnly) {
                onRequestSignIn();
                return;
              }
              setWatchlistOnly((prev) => !prev);
            }}
            aria-pressed={watchlistOnly}
            className={`inline-flex items-center gap-1.5 h-8 px-2.5 rounded-md border text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              watchlistOnly
                ? 'bg-amber-950/70 border-amber-500/70 text-amber-200'
                : 'bg-[#090D16] border-[#1F2937] text-slate-400 hover:text-slate-200 hover:border-slate-600'
            }`}
          >
            <Star
              className={`w-3.5 h-3.5 ${watchlistOnly ? 'fill-amber-400 text-amber-400' : ''}`}
              aria-hidden="true"
            />
            Pinned ({watchlistIds.size})
          </button>
        </div>
      </div>

      {/* Full-Width Dense Institutional Blotter Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-[#1F2937] bg-[#0D1321] text-[11px] font-medium text-slate-400">
              <th className="py-2.5 px-4 sm:px-5">Issuer</th>
              <th className="py-2.5 px-3 whitespace-nowrap">
                <button
                  type="button"
                  onClick={() => toggleSort('cakeLayer')}
                  className="hover:text-slate-100 transition-colors"
                >
                  Cake Layer
                  <SortArrow col="cakeLayer" />
                </button>
              </th>
              <th className="py-2.5 px-3 whitespace-nowrap">Debt Structure</th>
              <th className="py-2.5 px-3 whitespace-nowrap">Recourse / Backstop</th>
              <th className="py-2.5 px-3 text-right whitespace-nowrap">
                <button
                  type="button"
                  onClick={() => toggleSort('effectiveParM')}
                  className="hover:text-slate-100 transition-colors"
                >
                  {parViewMode === 'ai_capex' ? 'AI Share ($M)' : 'Size ($M)'}
                  <SortArrow col="effectiveParM" />
                </button>
              </th>
              <th className="py-2.5 px-3 text-right whitespace-nowrap">
                <button
                  type="button"
                  onClick={() => toggleSort('coupon')}
                  className="hover:text-slate-100 transition-colors"
                >
                  Coupon
                  <SortArrow col="coupon" />
                </button>
              </th>
              <th className="py-2.5 px-3 text-right whitespace-nowrap">
                <button
                  type="button"
                  onClick={() => toggleSort('oas')}
                  className="hover:text-slate-100 transition-colors"
                >
                  Live OAS (bps)
                  <SortArrow col="oas" />
                </button>
              </th>
              <th className="py-2.5 px-3 text-right whitespace-nowrap">
                <button
                  type="button"
                  onClick={() => toggleSort('maturityYear')}
                  className="hover:text-slate-100 transition-colors"
                >
                  Maturity
                  <SortArrow col="maturityYear" />
                </button>
              </th>
              <th className="py-2.5 px-4 text-center whitespace-nowrap">Pin</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-[#1F2937]/80 text-xs">
            {filteredBonds.length === 0 ? (
              <tr>
                <td colSpan={9} className="py-10 px-5 text-center text-slate-400">
                  No bonds match the current layer, structure, or search filter.{' '}
                  <button
                    type="button"
                    onClick={() => {
                      onSelectLayer(null);
                      onSelectStructure('All');
                      setQuery('');
                      setWatchlistOnly(false);
                    }}
                    className="text-cyan-400 hover:underline font-medium ml-1"
                  >
                    Reset all filters
                  </button>
                </td>
              </tr>
            ) : (
              filteredBonds.map((bond) => {
                const pinned = watchlistIds.has(bond.id);
                const layerMeta = CAKE_LAYER_MAP[bond.cakeLayer];
                const yearsToMat = Math.max(1, bond.maturityYear - 2026);
                const bondStale = isBondStale(bond);
                const sourceType = getBondSourceType(bond);
                const filingSourceDate = bond.asOf ?? bond.pricingDate ?? bond.lastVerified;
                const oasColor =
                  bond.oasChange1D > 0
                    ? 'text-red-400'
                    : bond.oasChange1D < 0
                    ? 'text-emerald-400'
                    : 'text-slate-400';

                return (
                  <tr
                    key={bond.id}
                    onClick={() => onSelectBond(bond)}
                    className="hover:bg-[#162033] cursor-pointer transition-colors group"
                  >
                    <td className="py-2.5 px-4 sm:px-5 min-w-[230px]">
                      <div className="font-medium text-slate-100 group-hover:text-cyan-300 transition-colors flex flex-wrap items-center gap-1.5">
                        <span>{bond.issuer}</span>
                        {bond.dealStatus === 'Pending Syndication' && (
                          <>
                            <span className="font-mono text-[9.5px] font-bold tracking-wider uppercase px-1.5 py-0.5 rounded bg-amber-950/90 text-amber-300 border border-amber-500/80 whitespace-nowrap">
                              PENDING SYNDICATION
                            </span>
                            <span className="font-mono text-[9.5px] font-semibold px-1.5 py-0.5 rounded-full bg-amber-950/80 text-amber-200 border border-amber-500/70 whitespace-nowrap">
                              {sourceType}
                            </span>
                          </>
                        )}
                        {bondStale && (
                          <span className="font-mono text-[9.5px] font-bold tracking-wider uppercase px-1.5 py-0.5 rounded-full bg-amber-950/90 text-amber-300 border border-amber-500/80 whitespace-nowrap">
                            STALE (&gt;90d)
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] font-mono tabular-nums text-slate-400 mt-0.5 flex flex-wrap items-center gap-1">
                        <span>{bond.ticker}</span>
                        <span className="text-slate-600">·</span>
                        {bond.rating === 'Expected IG' ? (
                          <span className="text-[10px] font-semibold px-1.5 py-0 rounded bg-amber-950/90 text-amber-300 border border-amber-500/70">
                            Expected IG
                          </span>
                        ) : (
                          <>
                            <span className="text-slate-200">{bond.rating}</span>
                            <span
                              className={`text-[10px] font-semibold px-1 py-0 rounded ${
                                bond.creditTier === 'IG'
                                  ? 'bg-cyan-950/80 text-cyan-300 border border-cyan-800/70'
                                  : 'bg-amber-950/70 text-amber-300 border border-amber-800/60'
                              }`}
                            >
                              {bond.creditTier}
                            </span>
                          </>
                        )}
                        <span className="text-slate-600">·</span>
                        <span>{bond.debtToAssetPct}% D/A</span>
                        <span className="text-slate-600">·</span>
                        <span>
                          {bond.oid ? `OID ${bond.oid}` : `Px ${bond.price.toFixed(2)}`}
                        </span>
                        {filingSourceDate && (
                          <>
                            <span className="text-slate-600">·</span>
                            <span className="text-slate-500">
                              Filing / Source Date: {filingSourceDate}
                            </span>
                          </>
                        )}
                        {bond.instrumentType && (
                          <>
                            <span className="text-slate-600">·</span>
                            {renderInstrumentSubTag(bond.instrumentType)}
                          </>
                        )}
                      </div>
                    </td>

                    <td className="py-2.5 px-3 whitespace-nowrap">
                      <span className="font-mono tabular-nums font-semibold text-slate-200">
                        {layerMeta.code}
                      </span>
                      <span className="text-slate-500 mx-1">·</span>
                      <span className="text-slate-300">{layerMeta.shortName}</span>
                    </td>

                    <td className="py-2.5 px-3 whitespace-nowrap">
                      {renderBadge(bond.structureBucket)}
                    </td>

                    <td className="py-2.5 px-3 text-slate-300 max-w-[260px] truncate">
                      {bond.recourseLabel}
                    </td>

                    <td
                      className="py-2.5 px-3 text-right font-mono tabular-nums whitespace-nowrap"
                      title={formatAiShareBadgeLabel(bond.aiSharePct)}
                    >
                      <div
                        className={
                          parViewMode === 'ai_capex'
                            ? 'font-semibold text-cyan-300'
                            : 'text-slate-200'
                        }
                      >
                        ${bond.effectiveParM.toLocaleString()}
                      </div>
                      <div className="text-[10px] text-slate-500">
                        {parViewMode === 'ai_capex'
                          ? `${bond.aiSharePct}% of $${bond.issueSizeM.toLocaleString()}`
                          : `${bond.aiSharePct}% AI`}
                      </div>
                    </td>

                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-200 whitespace-nowrap">
                      {formatBondCoupon(bond)}
                    </td>

                    <td className="py-2.5 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                      <div className="font-semibold text-slate-100">{bond.oas}</div>
                      <div className={`text-[10px] ${oasColor}`}>
                        {bond.oasChange1D > 0 ? '+' : ''}
                        {bond.oasChange1D} bps 1D
                      </div>
                    </td>

                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-300 whitespace-nowrap">
                      <div>{bond.maturityLabel ?? bond.maturityYear}</div>
                      <div
                        className={`text-[10px] ${
                          yearsToMat > 4 && bond.structureBucket !== 'Senior Unsecured'
                            ? 'text-amber-400'
                            : 'text-slate-500'
                        }`}
                      >
                        {bond.maturityLabel
                          ? `${bond.duration.toFixed(1)}y dur`
                          : `${yearsToMat}.0y tenor`}
                      </div>
                    </td>

                    <td
                      className="py-2.5 px-4 text-center"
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
                          pinned
                            ? `Remove ${bond.issuer} from watchlist`
                            : `Pin ${bond.issuer} to watchlist`
                        }
                        aria-pressed={pinned}
                        className="p-1.5 rounded hover:bg-slate-800 transition-colors"
                      >
                        <Star
                          className={`w-3.5 h-3.5 ${
                            pinned
                              ? 'fill-amber-400 text-amber-400'
                              : 'text-slate-500 hover:text-slate-300'
                          }`}
                        />
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Footer count strip */}
      <div className="px-4 sm:px-5 py-2.5 border-t border-[#1F2937] bg-[#0D1321] flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
        <span className="font-mono tabular-nums">
          Showing {filteredBonds.length} of {bonds.length} tracked AI infrastructure bonds
        </span>
        <span>Click any row to open full credit tearsheet, OAS history &amp; covenant audit</span>
      </div>
      </section>
    </div>
  );
}
