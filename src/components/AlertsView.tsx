import React, { useState, useMemo, useEffect } from 'react';
import {
  AlertTriangle,
  Bell,
  Check,
  CheckCircle2,
  Info,
  Lock,
  Plus,
  Trash2,
  Zap,
} from 'lucide-react';
import type { LiveBond } from '../data/bondUniverse';
import type {
  AlertDirection,
  AlertEventDoc,
  AlertMetric,
  AlertRuleDoc,
  AlertSeverity,
} from '../contexts/AuthContext';
import type { SessionAlertItem } from '../hooks/useLiveMarketFeed';

interface AlertsViewProps {
  bonds: LiveBond[];
  preselectedBondId: string | null;
  isAuthenticated: boolean;
  userRules: AlertRuleDoc[];
  persistedEvents: AlertEventDoc[];
  sessionAlerts: SessionAlertItem[];
  onRequestSignIn: () => void;
  onCreateRule: (input: {
    bondId: string;
    bondLabel: string;
    metric: AlertMetric;
    direction: AlertDirection;
    threshold: number;
    severity: AlertSeverity;
  }) => Promise<void>;
  onToggleRule: (ruleId: string, nextEnabled: boolean) => Promise<void>;
  onDeleteRule: (ruleId: string) => Promise<void>;
  onUpdatePersistedEvent: (eventId: string, status: 'acknowledged' | 'resolved') => Promise<void>;
  onDeletePersistedEvent: (eventId: string) => Promise<void>;
  onUpdateSessionAlert: (id: string, status: 'acknowledged' | 'resolved') => void;
  onSimulateShock: (bondId?: string) => void;
  onSelectBondById: (bondId: string) => void;
}

const METRIC_OPTIONS: { value: AlertMetric; label: string; unit: string; defaultVal: number }[] = [
  { value: 'oas_bps', label: 'Option-Adjusted Spread (OAS)', unit: 'bps', defaultVal: 650 },
  { value: 'spread_delta_bps', label: '1D OAS Spread Shift', unit: 'bps', defaultVal: 20 },
  { value: 'ytw_pct', label: 'Yield-to-Worst (YTW)', unit: '%', defaultVal: 11.5 },
  { value: 'price_pts', label: 'Mid Dollar Price', unit: 'pts', defaultVal: 92 },
];

export function AlertsView({
  bonds,
  preselectedBondId,
  isAuthenticated,
  userRules,
  persistedEvents,
  sessionAlerts,
  onRequestSignIn,
  onCreateRule,
  onToggleRule,
  onDeleteRule,
  onUpdatePersistedEvent,
  onDeletePersistedEvent,
  onUpdateSessionAlert,
  onSimulateShock,
  onSelectBondById,
}: AlertsViewProps) {
  const [bondId, setBondId] = useState<string>(preselectedBondId || 'ALL_BONDS');
  const [metric, setMetric] = useState<AlertMetric>('oas_bps');
  const [direction, setDirection] = useState<AlertDirection>('above');
  const [threshold, setThreshold] = useState<string>('650');
  const [severity, setSeverity] = useState<AlertSeverity>('critical');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<'all' | 'open' | 'acknowledged' | 'resolved'>(
    'all'
  );

  useEffect(() => {
    if (preselectedBondId) {
      setBondId(preselectedBondId);
      const found = bonds.find((b) => b.id === preselectedBondId);
      if (found) {
        setMetric('oas_bps');
        setDirection('above');
        setThreshold(String(found.oas + 20));
      }
    }
  }, [preselectedBondId, bonds]);

  const handleMetricChange = (nextMetric: AlertMetric) => {
    setMetric(nextMetric);
    const spec = METRIC_OPTIONS.find((m) => m.value === nextMetric);
    if (spec) {
      setThreshold(String(spec.defaultVal));
      setDirection(nextMetric === 'price_pts' ? 'below' : 'above');
    }
  };

  const handleCreateRule = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!isAuthenticated) {
      onRequestSignIn();
      return;
    }

    const numericThreshold = Number(threshold);
    if (!Number.isFinite(numericThreshold) || numericThreshold < -5000 || numericThreshold > 10000) {
      setFormError('Enter a numeric threshold between -5,000 and 10,000.');
      return;
    }

    const selectedBond = bonds.find((b) => b.id === bondId);
    const bondLabel = selectedBond
      ? `${selectedBond.ticker} ${selectedBond.coupon}% ${selectedBond.maturityYear} — ${selectedBond.issuer}`
      : 'All AI Infrastructure Bonds';

    setSubmitting(true);
    try {
      await onCreateRule({
        bondId,
        bondLabel,
        metric,
        direction,
        threshold: numericThreshold,
        severity,
      });
    } catch {
      setFormError('Could not save alert rule. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const unifiedFeed = useMemo(() => {
    const items = isAuthenticated
      ? [
          ...persistedEvents.map((ev) => ({
            id: ev.id,
            bondId: ev.bondId,
            bondIssuer: ev.bondIssuer,
            headline: ev.headline,
            metricLabel: ev.metricLabel,
            observedValue: ev.observedValue,
            severity: ev.severity,
            status: ev.status,
            timeLabel: ev.createdAt?.toDate
              ? ev.createdAt.toDate().toLocaleTimeString('en-US', {
                  hour: '2-digit',
                  minute: '2-digit',
                  second: '2-digit',
                })
              : 'Just now',
            isPersisted: true,
          })),
          ...sessionAlerts
            .filter((sa) => !sa.persisted)
            .map((sa) => ({
              id: sa.id,
              bondId: sa.bondId,
              bondIssuer: sa.bondIssuer,
              headline: sa.headline,
              metricLabel: sa.metricLabel,
              observedValue: sa.observedValue,
              severity: sa.severity,
              status: sa.status,
              timeLabel: sa.triggeredAt,
              isPersisted: false,
            })),
        ]
      : sessionAlerts.map((sa) => ({
          id: sa.id,
          bondId: sa.bondId,
          bondIssuer: sa.bondIssuer,
          headline: sa.headline,
          metricLabel: sa.metricLabel,
          observedValue: sa.observedValue,
          severity: sa.severity,
          status: sa.status,
          timeLabel: sa.triggeredAt,
          isPersisted: false,
        }));

    if (statusFilter === 'all') return items;
    return items.filter((item) => item.status === statusFilter);
  }, [isAuthenticated, persistedEvents, sessionAlerts, statusFilter]);

  const severityMeta = (sev: AlertSeverity) => {
    if (sev === 'critical') {
      return {
        icon: AlertTriangle,
        textClass: 'text-red-400',
        label: 'Critical Shift',
      };
    }
    if (sev === 'warning') {
      return {
        icon: Bell,
        textClass: 'text-amber-400',
        label: 'Warning',
      };
    }
    return {
      icon: Info,
      textClass: 'text-cyan-400',
      label: 'Advisory',
    };
  };

  return (
    <div className="space-y-5 text-slate-100">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-slate-400">
          Real-time anomaly detection and custom spread, yield, and price boundary triggers across
          all 5 capital stack layers.
        </p>

        <button
          type="button"
          onClick={() => onSimulateShock(bondId === 'ALL_BONDS' ? 'spcx-gpu-mezz-9625-31' : bondId)}
          className="inline-flex items-center gap-1.5 h-8 px-3 text-xs font-medium text-amber-200 bg-amber-950/60 border border-amber-700/70 hover:bg-amber-900/60 rounded-md transition-colors whitespace-nowrap shrink-0"
        >
          <Zap className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
          Simulate GPU Shock
        </button>
      </div>

      {/* Triggered Shift Log */}
      <section className="bg-[#111827] border border-[#1F2937] rounded-lg overflow-hidden">
        <div className="px-4 py-3 border-b border-[#1F2937] flex flex-wrap items-center justify-between gap-2.5">
          <div>
            <h3 className="text-sm font-semibold text-slate-100">Triggered Shift Log</h3>
            <p className="text-[11px] text-slate-400">
              {isAuthenticated
                ? 'Live ticks and custom rule breaches sync to your account.'
                : 'Live session detections. Sign in to save rules and history.'}
            </p>
          </div>

          <div
            role="group"
            aria-label="Filter alert status"
            className="inline-flex items-center p-0.5 bg-[#090D16] border border-[#1F2937] rounded-md"
          >
            {(['all', 'open', 'acknowledged', 'resolved'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-2 py-1 text-[11px] font-medium capitalize rounded transition-colors whitespace-nowrap ${
                  statusFilter === st
                    ? 'bg-slate-800 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        {unifiedFeed.length === 0 ? (
          <div className="p-8 text-center space-y-1.5">
            <p className="text-sm font-medium text-slate-200">No alerts in this status view.</p>
            <p className="text-xs text-slate-400">
              Click &ldquo;Simulate GPU Shock&rdquo; or configure a custom rule below.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-[#1F2937]">
            {unifiedFeed.map((item) => {
              const meta = severityMeta(item.severity);
              const SevIcon = meta.icon;
              return (
                <li key={item.id} className="p-4 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`inline-flex items-center gap-1 font-semibold whitespace-nowrap ${meta.textClass}`}
                      >
                        <SevIcon className="w-3.5 h-3.5" aria-hidden="true" />
                        {meta.label}
                      </span>
                      <span className="text-slate-600" aria-hidden="true">
                        ·
                      </span>
                      <button
                        type="button"
                        onClick={() => onSelectBondById(item.bondId)}
                        className="font-medium text-slate-100 hover:text-cyan-400 underline-offset-2 hover:underline truncate"
                      >
                        {item.bondIssuer}
                      </button>
                    </div>

                    <div className="flex items-center gap-2 font-mono tabular-nums text-[11px] text-slate-400">
                      <span>{item.timeLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span className="capitalize font-sans font-medium text-slate-300">
                        {item.status}
                      </span>
                    </div>
                  </div>

                  <p className="text-xs text-slate-300 leading-relaxed">{item.headline}</p>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                    <span className="text-[11px] font-mono tabular-nums text-slate-400">
                      {item.metricLabel}: {item.observedValue}
                      {item.isPersisted ? ' · Saved' : ' · Live session'}
                    </span>

                    <div className="flex items-center gap-2">
                      {item.status === 'open' && (
                        <button
                          type="button"
                          onClick={() => {
                            if (item.isPersisted) {
                              void onUpdatePersistedEvent(item.id, 'acknowledged');
                            } else {
                              onUpdateSessionAlert(item.id, 'acknowledged');
                            }
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-slate-200 bg-[#090D16] border border-[#1F2937] hover:border-slate-600 rounded"
                        >
                          <Check className="w-3 h-3" aria-hidden="true" />
                          Acknowledge
                        </button>
                      )}
                      {item.status !== 'resolved' && (
                        <button
                          type="button"
                          onClick={() => {
                            if (item.isPersisted) {
                              void onUpdatePersistedEvent(item.id, 'resolved');
                            } else {
                              onUpdateSessionAlert(item.id, 'resolved');
                            }
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-emerald-300 bg-emerald-950/50 border border-emerald-800/70 hover:bg-emerald-900/50 rounded"
                        >
                          <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                          Resolve
                        </button>
                      )}
                      {item.isPersisted && (
                        <button
                          type="button"
                          onClick={() => void onDeletePersistedEvent(item.id)}
                          aria-label="Delete saved alert event"
                          className="p-1 text-slate-500 hover:text-red-400 rounded transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Custom Alert Rule Builder */}
      <section className="bg-[#111827] border border-[#1F2937] rounded-lg p-4">
        <h3 className="text-sm font-semibold text-slate-100">Create Automated Alert Rule</h3>
        <p className="text-xs text-slate-400 mt-0.5">
          Monitor live spread, yield, or price boundaries continuously against incoming ticks.
        </p>

        {!isAuthenticated ? (
          <div className="mt-3 p-3.5 bg-[#090D16] border border-[#1F2937] rounded-md space-y-3">
            <div className="flex items-start gap-2.5">
              <Lock className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" aria-hidden="true" />
              <p className="text-xs text-slate-300 leading-relaxed">
                Sign in with Google to persist custom market-shift alert rules and audit history
                across sessions.
              </p>
            </div>
            <button
              type="button"
              onClick={onRequestSignIn}
              className="px-3.5 py-2 text-xs font-medium text-slate-950 bg-cyan-400 hover:bg-cyan-300 rounded-md transition-colors"
            >
              Sign In to Configure Rules
            </button>
          </div>
        ) : (
          <form onSubmit={handleCreateRule} className="mt-3.5 space-y-3">
            <div>
              <label htmlFor="alert-bond" className="block text-xs font-medium text-slate-300 mb-1">
                Target Scope
              </label>
              <select
                id="alert-bond"
                value={bondId}
                onChange={(e) => setBondId(e.target.value)}
                className="w-full h-9 rounded-md border border-[#1F2937] bg-[#090D16] px-3 text-xs text-slate-100"
              >
                <option value="ALL_BONDS">
                  All AI Infrastructure Bonds ({bonds.length} issues)
                </option>
                {bonds.map((b) => (
                  <option key={b.id} value={b.id}>
                    L{b.cakeLayer} · {b.ticker} {b.coupon}% {b.maturityYear} — {b.issuer} ({b.oas}{' '}
                    bps)
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="alert-metric"
                  className="block text-xs font-medium text-slate-300 mb-1"
                >
                  Monitored Metric
                </label>
                <select
                  id="alert-metric"
                  value={metric}
                  onChange={(e) => handleMetricChange(e.target.value as AlertMetric)}
                  className="w-full h-9 rounded-md border border-[#1F2937] bg-[#090D16] px-3 text-xs text-slate-100"
                >
                  {METRIC_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="alert-severity"
                  className="block text-xs font-medium text-slate-300 mb-1"
                >
                  Severity
                </label>
                <select
                  id="alert-severity"
                  value={severity}
                  onChange={(e) => setSeverity(e.target.value as AlertSeverity)}
                  className="w-full h-9 rounded-md border border-[#1F2937] bg-[#090D16] px-3 text-xs text-slate-100"
                >
                  <option value="critical">Critical Shift</option>
                  <option value="warning">Warning</option>
                  <option value="info">Advisory</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="alert-dir"
                  className="block text-xs font-medium text-slate-300 mb-1"
                >
                  Trigger Condition
                </label>
                <select
                  id="alert-dir"
                  value={direction}
                  onChange={(e) => setDirection(e.target.value as AlertDirection)}
                  className="w-full h-9 rounded-md border border-[#1F2937] bg-[#090D16] px-3 text-xs text-slate-100"
                >
                  <option value="above">Crosses Above (&ge;)</option>
                  <option value="below">Drops Below (&le;)</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="alert-threshold"
                  className="block text-xs font-medium text-slate-300 mb-1"
                >
                  Threshold ({METRIC_OPTIONS.find((m) => m.value === metric)?.unit})
                </label>
                <input
                  id="alert-threshold"
                  type="number"
                  step="any"
                  value={threshold}
                  onChange={(e) => setThreshold(e.target.value)}
                  required
                  className="w-full h-9 rounded-md border border-[#1F2937] bg-[#090D16] px-3 text-xs font-mono tabular-nums text-slate-100"
                />
              </div>
            </div>

            {formError && (
              <p role="alert" className="text-xs text-red-400">
                {formError}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-1.5 h-9 px-4 text-xs font-medium text-slate-950 bg-cyan-400 hover:bg-cyan-300 disabled:opacity-60 rounded-md transition-colors"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              {submitting ? 'Saving Rule...' : 'Save Alert Rule'}
            </button>
          </form>
        )}
      </section>

      {/* Saved Rules List */}
      {isAuthenticated && (
        <section className="bg-[#111827] border border-[#1F2937] rounded-lg overflow-hidden">
          <div className="px-4 py-3 border-b border-[#1F2937]">
            <h3 className="text-sm font-semibold text-slate-100">
              Your Active Rules ({userRules.length})
            </h3>
          </div>
          {userRules.length === 0 ? (
            <div className="p-5 text-center text-xs text-slate-400">
              No custom rules configured yet. Create your first spread or price alert above.
            </div>
          ) : (
            <ul className="divide-y divide-[#1F2937]">
              {userRules.map((rule) => {
                const metricSpec = METRIC_OPTIONS.find((m) => m.value === rule.metric);
                return (
                  <li
                    key={rule.id}
                    className="px-4 py-3 flex items-start justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="font-medium text-slate-100 truncate">{rule.bondLabel}</div>
                      <div className="font-mono tabular-nums text-slate-400">
                        {metricSpec?.label || rule.metric} {rule.direction} {rule.threshold}{' '}
                        {metricSpec?.unit} ·{' '}
                        <span className="capitalize font-sans text-slate-300">{rule.severity}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => void onToggleRule(rule.id, !rule.enabled)}
                        aria-pressed={rule.enabled}
                        className={`px-2.5 py-1 rounded border text-[11px] font-medium transition-colors ${
                          rule.enabled
                            ? 'bg-emerald-950/60 border-emerald-700/70 text-emerald-300'
                            : 'bg-[#090D16] border-[#1F2937] text-slate-400'
                        }`}
                      >
                        {rule.enabled ? 'Active' : 'Paused'}
                      </button>
                      <button
                        type="button"
                        onClick={() => void onDeleteRule(rule.id)}
                        aria-label={`Delete alert rule for ${rule.bondLabel}`}
                        className="p-1 text-slate-500 hover:text-red-400 rounded transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}
