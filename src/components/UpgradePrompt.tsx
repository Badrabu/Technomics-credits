import React from 'react';
import { Lock, LogIn, Sparkles } from 'lucide-react';
import { can, type Feature, type Plan } from '../core/entitlements';

interface UpgradePromptProps {
  feature: Feature;
  plan: Plan;
  isSignedIn: boolean;
  onRequestSignIn: () => void;
  title?: string;
  description?: string;
}

const FEATURE_META: Record<Feature, { label: string; summary: string }> = {
  weekly_digest: {
    label: 'Weekly Filing Digest',
    summary: 'Receive a weekly digest of new SEC filings and pending AI debt syndications.',
  },
  alerts: {
    label: 'Alert Rules & Filing Radar Digests',
    summary: 'Save threshold triggers across issues and track watched-issuer SEC filings.',
  },
  watchlist_sync: {
    label: 'Cloud Watchlist Sync',
    summary: 'Sync up to 100–2,000 watched issues across sessions and browsers.',
  },
  custom_scenarios: {
    label: 'Custom Stress Scenarios',
    summary: 'Configure custom rate, spread, and default shocks and share scenario links.',
  },
  portfolio_upload: {
    label: 'Portfolio Stress Upload',
    summary: 'Evaluate CSV bond holdings locally against AI capital-stack stress presets.',
  },
  csv_export: {
    label: 'CSV Data Export',
    summary: 'Export filtered screener tables and scenario results to formula-safe CSV.',
  },
  api_access: {
    label: 'Programmatic JSON API',
    summary: 'Authenticate bearer API keys to pull sourced capital-stack datasets.',
  },
  slack_alerts: {
    label: 'Slack Alert Webhooks',
    summary: 'Route high-severity filing and spread triggers straight to team Slack channels.',
  },
  price_history: {
    label: 'Historical Sourced Pricing',
    summary: 'Inspect issuer-disclosed and licensed time-series pricing once Tier B1 ships.',
  },
  ai_summaries: {
    label: 'Cited Filing Summaries',
    summary: 'Review paragraph-cited SEC filing summaries vetted before publication.',
  },
};

function requiredTierLabel(feature: Feature): string {
  if (can('pro', feature)) return 'Pro';
  if (can('team', feature)) return 'Team';
  return 'Data';
}

export function UpgradePrompt({
  feature,
  plan,
  isSignedIn,
  onRequestSignIn,
  title,
  description,
}: UpgradePromptProps) {
  const meta = FEATURE_META[feature];
  const requiredTier = requiredTierLabel(feature);
  const currentLabel = isSignedIn ? plan.toUpperCase() : 'GUEST';

  return (
    <div className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#111216] p-6 sm:p-8 max-w-2xl mx-auto shadow-xs">
      <div className="flex items-start gap-3.5">
        <div className="w-10 h-10 rounded-lg bg-sky-50 dark:bg-sky-950/60 border border-sky-200 dark:border-sky-800/70 flex items-center justify-center shrink-0">
          <Lock className="w-5 h-5 text-sky-700 dark:text-sky-400" aria-hidden="true" />
        </div>
        <div className="space-y-2 flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-mono font-semibold bg-slate-100 dark:bg-zinc-900 text-slate-700 dark:text-zinc-300 border border-slate-200 dark:border-zinc-700">
              Current: {currentLabel}
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-mono font-semibold bg-sky-50 dark:bg-sky-950/70 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-800">
              <Sparkles className="w-3 h-3" aria-hidden="true" />
              Requires {requiredTier}
            </span>
          </div>

          <h2 className="text-lg font-semibold text-slate-900 dark:text-zinc-100">
            {title ?? meta.label}
          </h2>
          <p className="text-sm text-slate-600 dark:text-zinc-300 leading-relaxed">
            {description ?? meta.summary}
          </p>

          <div className="pt-2 flex flex-wrap items-center gap-3">
            {!isSignedIn && (
              <button
                type="button"
                onClick={onRequestSignIn}
                className="inline-flex items-center gap-1.5 h-9 px-4 rounded-lg bg-sky-600 dark:bg-sky-400 text-white dark:text-zinc-950 text-xs font-semibold hover:bg-sky-700 dark:hover:bg-sky-300 transition-colors"
              >
                <LogIn className="w-3.5 h-3.5" aria-hidden="true" />
                Sign in with Email
              </button>
            )}
            <span className="text-xs text-slate-500 dark:text-zinc-400">
              Early Access Beta: self-serve Stripe checkout activates in Tier A5 after private beta onboarding.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
