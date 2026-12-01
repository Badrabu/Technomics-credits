import React, { useState } from 'react';
import { Check, ChevronDown, ChevronUp, ExternalLink, Radar } from 'lucide-react';
import type { PendingDealFiling } from '../hooks/useLiveMarketFeed';
import { getLayerColor, LAYER_PALETTE, type ThemeMode } from '../lib/themeAndPalette';

interface FilingRadarCollapsibleProps {
  pendingDeals: PendingDealFiling[];
  theme: ThemeMode;
  onMarkFilingReviewed: (filingId: string) => void;
}

export function FilingRadarCollapsible({
  pendingDeals,
  theme,
  onMarkFilingReviewed,
}: FilingRadarCollapsibleProps) {
  const [isOpen, setIsOpen] = useState(false);

  const unreviewedCount = pendingDeals.filter((d) => d.status === 'new').length;

  return (
    <section
      aria-label="Filing Radar"
      className="bg-white dark:bg-[#111216] border border-slate-200 dark:border-zinc-800 rounded-xl overflow-hidden"
    >
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        className="w-full px-4 sm:px-5 py-3 flex items-center justify-between gap-3 text-left hover:bg-slate-50 dark:hover:bg-zinc-900/60 transition-colors"
      >
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <Radar className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" aria-hidden="true" />
          <span className="text-sm font-semibold text-slate-900 dark:text-zinc-100">
            Filing Radar
          </span>
          <span className="text-xs font-mono text-slate-500 dark:text-zinc-400">
            · {pendingDeals.length} tracked filings
            {unreviewedCount > 0 ? ` (${unreviewedCount} unreviewed)` : ''}
          </span>
        </div>
        <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 dark:text-zinc-400 shrink-0">
          <span>{isOpen ? 'Hide' : 'Expand'}</span>
          {isOpen ? (
            <ChevronUp className="w-4 h-4" aria-hidden="true" />
          ) : (
            <ChevronDown className="w-4 h-4" aria-hidden="true" />
          )}
        </span>
      </button>

      {isOpen && (
        <div className="border-t border-slate-200 dark:border-zinc-800 divide-y divide-slate-100 dark:divide-zinc-800/80">
          {pendingDeals.length === 0 ? (
            <div className="px-5 py-6 text-xs text-slate-500 dark:text-zinc-400">
              No pending filings currently loaded from the curated radar feed.
            </div>
          ) : (
            pendingDeals.map((deal) => {
              const layerSpec = LAYER_PALETTE[deal.suggestedLayer];
              const layerColor = getLayerColor(deal.suggestedLayer, theme);
              const reviewed = deal.status === 'reviewed';

              return (
                <div
                  key={deal.id}
                  className="px-4 sm:px-5 py-3.5 flex flex-col sm:flex-row sm:items-start justify-between gap-3"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                      <span className="inline-flex items-center gap-1.5 font-mono text-slate-800 dark:text-zinc-200">
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: layerColor }}
                          aria-hidden="true"
                        />
                        {layerSpec.code}
                      </span>
                      <span className="font-semibold text-slate-900 dark:text-zinc-100">
                        {deal.issuer}
                      </span>
                      <span className="text-slate-400 dark:text-zinc-600">·</span>
                      <span className="font-mono text-[11px] text-amber-700 dark:text-amber-300">
                        {deal.filingType}
                      </span>
                      <span className="text-slate-400 dark:text-zinc-600">·</span>
                      <span className="font-mono text-[11px] text-slate-500 dark:text-zinc-400">
                        Filing / Source Date: {deal.filedDate}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-zinc-300 leading-relaxed">
                      {deal.headline}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <a
                      href={deal.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-sky-700 dark:text-sky-400 bg-sky-50 dark:bg-sky-400/10 border border-sky-200 dark:border-sky-400/30 rounded-lg hover:bg-sky-100 dark:hover:bg-sky-400/20 transition-colors whitespace-nowrap"
                    >
                      <span>Source</span>
                      <ExternalLink className="w-3 h-3" aria-hidden="true" />
                    </a>
                    <button
                      type="button"
                      disabled={reviewed}
                      onClick={() => onMarkFilingReviewed(deal.id)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                        reviewed
                          ? 'bg-slate-50 dark:bg-zinc-900 text-slate-400 dark:text-zinc-500 border-slate-200 dark:border-zinc-800 cursor-default'
                          : 'bg-white dark:bg-zinc-900 text-slate-700 dark:text-zinc-200 border-slate-200 dark:border-zinc-700 hover:border-slate-300 dark:hover:border-zinc-600'
                      }`}
                    >
                      {reviewed && <Check className="w-3 h-3 text-emerald-500" aria-hidden="true" />}
                      <span>{reviewed ? 'Reviewed' : 'Mark reviewed'}</span>
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}
    </section>
  );
}
