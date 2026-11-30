import React, { useMemo, useState, useEffect } from 'react';
import {
  FileText,
  Lock,
  Pencil,
  Plus,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import {
  formatBondCoupon,
  PROPRIETARY_DESK_BRIEFS,
  type LiveBond,
} from '../data/bondUniverse';
import type {
  ConvictionStance,
  DeskFocus,
  InsightNoteDoc,
  UserProfileDoc,
} from '../contexts/AuthContext';
import { BLUEPRINT_LIMITS } from '../lib/firebase';

interface ProprietaryInsightsViewProps {
  bonds: LiveBond[];
  preselectedBondId: string | null;
  isAuthenticated: boolean;
  authBusy: boolean;
  profile: UserProfileDoc | null;
  insightNotes: InsightNoteDoc[];
  onSignIn: () => Promise<void>;
  onUpdateDeskFocus: (focus: DeskFocus) => Promise<void>;
  onCreateNote: (input: {
    bondId: string;
    bondIssuer: string;
    title: string;
    conviction: ConvictionStance;
    targetSpreadBps: number;
    thesis: string;
  }) => Promise<void>;
  onUpdateNote: (
    noteId: string,
    input: {
      title: string;
      conviction: ConvictionStance;
      targetSpreadBps: number;
      thesis: string;
    }
  ) => Promise<void>;
  onDeleteNote: (noteId: string) => Promise<void>;
  onSelectBond: (bond: LiveBond) => void;
}

const DESK_FOCUS_OPTIONS: DeskFocus[] = [
  'All AI Credit',
  'GPU Financing SPVs',
  'Neocloud Compute',
  'AI Data Centers',
  'Power & Thermal',
  'Servers & Optical',
];

const CONVICTION_OPTIONS: ConvictionStance[] = [
  'Overweight',
  'Market Weight',
  'Underweight',
  'Avoid',
];

export function ProprietaryInsightsView({
  bonds,
  preselectedBondId,
  isAuthenticated,
  authBusy,
  profile,
  insightNotes,
  onSignIn,
  onUpdateDeskFocus,
  onCreateNote,
  onUpdateNote,
  onDeleteNote,
  onSelectBond,
}: ProprietaryInsightsViewProps) {
  const [activeSubView, setActiveSubView] = useState<'memos' | 'briefs' | 'models'>('memos');
  const [selectedBriefId, setSelectedBriefId] = useState<string>(PROPRIETARY_DESK_BRIEFS[0].id);

  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [noteBondId, setNoteBondId] = useState<string>(
    preselectedBondId || bonds[0]?.id || 'crwv-ddtl-55-31'
  );
  const [noteTitle, setNoteTitle] = useState('');
  const [noteConviction, setNoteConviction] = useState<ConvictionStance>('Overweight');
  const [noteTargetSpread, setNoteTargetSpread] = useState<string>('480');
  const [noteThesis, setNoteThesis] = useState('');
  const [savingNote, setSavingNote] = useState(false);
  const [noteError, setNoteError] = useState<string | null>(null);

  useEffect(() => {
    if (preselectedBondId) {
      setNoteBondId(preselectedBondId);
      setActiveSubView('memos');
    }
  }, [preselectedBondId]);

  const bondById = useMemo(() => {
    const map = new Map<string, LiveBond>();
    bonds.forEach((b) => map.set(b.id, b));
    return map;
  }, [bonds]);

  const activeBrief = useMemo(
    () =>
      PROPRIETARY_DESK_BRIEFS.find((b) => b.id === selectedBriefId) ||
      PROPRIETARY_DESK_BRIEFS[0],
    [selectedBriefId]
  );

  const filteredModelBonds = useMemo(() => {
    const focus = profile?.deskFocus || 'All AI Credit';
    if (!DESK_FOCUS_OPTIONS.includes(focus) || focus === 'All AI Credit') return bonds;
    return bonds.filter((b) => b.subSector === focus);
  }, [bonds, profile?.deskFocus]);

  const resetMemoForm = () => {
    setEditingNoteId(null);
    setNoteTitle('');
    setNoteConviction('Overweight');
    setNoteTargetSpread('480');
    setNoteThesis('');
    setNoteError(null);
  };

  const handleStartEdit = (note: InsightNoteDoc) => {
    setEditingNoteId(note.id);
    setNoteBondId(note.bondId);
    setNoteTitle(note.title);
    setNoteConviction(note.conviction);
    setNoteTargetSpread(String(note.targetSpreadBps));
    setNoteThesis(note.thesis);
    setNoteError(null);
  };

  const handleSubmitNote = async (e: React.FormEvent) => {
    e.preventDefault();
    setNoteError(null);
    const trimmedTitle = noteTitle.trim();
    const trimmedThesis = noteThesis.trim();
    const parsedTarget = Number(noteTargetSpread);

    if (!trimmedTitle || trimmedTitle.length > BLUEPRINT_LIMITS.titleMaxLength) {
      setNoteError(`Title must be 1 to ${BLUEPRINT_LIMITS.titleMaxLength} characters.`);
      return;
    }
    if (!trimmedThesis || trimmedThesis.length > BLUEPRINT_LIMITS.thesisMaxLength) {
      setNoteError(`Credit thesis must be 1 to ${BLUEPRINT_LIMITS.thesisMaxLength} characters.`);
      return;
    }
    if (!Number.isFinite(parsedTarget) || parsedTarget < 0 || parsedTarget > 5000) {
      setNoteError('Target OAS must be between 0 and 5,000 bps.');
      return;
    }

    const bond = bondById.get(noteBondId);
    if (!bond) {
      setNoteError('Select a valid bond issue.');
      return;
    }

    setSavingNote(true);
    try {
      if (editingNoteId) {
        await onUpdateNote(editingNoteId, {
          title: trimmedTitle,
          conviction: noteConviction,
          targetSpreadBps: Math.round(parsedTarget),
          thesis: trimmedThesis,
        });
      } else {
        await onCreateNote({
          bondId: bond.id,
          bondIssuer: `${bond.ticker} ${formatBondCoupon(bond)} ${bond.maturityYear} — ${bond.issuer}`,
          title: trimmedTitle,
          conviction: noteConviction,
          targetSpreadBps: Math.round(parsedTarget),
          thesis: trimmedThesis,
        });
      }
      resetMemoForm();
    } catch {
      setNoteError('Unable to save credit memo. Please try again.');
    } finally {
      setSavingNote(false);
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="bg-[#111827] border border-[#1F2937] rounded-lg p-6 space-y-5 text-slate-100">
        <div className="flex items-start gap-3.5">
          <div className="w-9 h-9 rounded-md bg-[#090D16] border border-[#1F2937] flex items-center justify-center shrink-0">
            <Lock className="w-4 h-4 text-cyan-400" aria-hidden="true" />
          </div>
          <div>
            <h3 className="text-base font-semibold text-slate-100">
              Proprietary Desk Notes &amp; Recovery Vault
            </h3>
            <p className="mt-1 text-xs text-slate-400 leading-relaxed">
              Sign in with Google to access GPU collateral haircut models, indenture leakage
              scorecards, desk research briefs, and private Firestore-persisted credit memos.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 pt-4 border-t border-[#1F2937] text-xs">
          <div className="space-y-1">
            <div className="font-semibold text-slate-200">Collateral Haircut Matrix</div>
            <p className="text-slate-400 leading-relaxed">
              Base vs. stress 36-month GPU depreciation recovery across all {bonds.length} tracked
              issues.
            </p>
          </div>
          <div className="space-y-1">
            <div className="font-semibold text-slate-200">Covenant Leakage Audit</div>
            <p className="text-slate-400 leading-relaxed">
              Take-or-pay coverage floors and unrestricted subsidiary priming exposure.
            </p>
          </div>
          <div className="space-y-1">
            <div className="font-semibold text-slate-200">Private Analyst Memos</div>
            <p className="text-slate-400 leading-relaxed">
              Per-analyst credit theses and target OAS tracked live against real-time spreads.
            </p>
          </div>
        </div>

        <div className="pt-1 flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={authBusy}
            onClick={() => void onSignIn()}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-slate-950 bg-cyan-400 hover:bg-cyan-300 disabled:opacity-60 rounded-md transition-colors whitespace-nowrap"
          >
            <ShieldCheck className="w-4 h-4" aria-hidden="true" />
            {authBusy ? 'Authenticating...' : 'Sign In with Google'}
          </button>
          <span className="text-[11px] text-slate-500">
            Firebase Authentication · Per-analyst isolated storage
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5 text-slate-100">
      {/* Sub-view Bar + Desk Focus */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Proprietary insights sections"
          className="inline-flex items-center p-0.5 bg-[#111827] border border-[#1F2937] rounded-md"
        >
          {(
            [
              { id: 'memos', label: `My Memos (${insightNotes.length})` },
              { id: 'briefs', label: 'Desk Research' },
              { id: 'models', label: 'Recovery Matrix' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              role="tab"
              type="button"
              aria-selected={activeSubView === tab.id}
              onClick={() => setActiveSubView(tab.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                activeSubView === tab.id
                  ? 'bg-slate-800 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="desk-focus-select" className="text-[11px] font-medium text-slate-400">
            Desk Focus
          </label>
          <select
            id="desk-focus-select"
            value={
              profile?.deskFocus && DESK_FOCUS_OPTIONS.includes(profile.deskFocus)
                ? profile.deskFocus
                : 'All AI Credit'
            }
            onChange={(e) => void onUpdateDeskFocus(e.target.value as DeskFocus)}
            className="h-8 rounded-md border border-[#1F2937] bg-[#090D16] px-2.5 text-xs font-medium text-slate-100"
          >
            {DESK_FOCUS_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Sub-view 1: Private Analyst Memos */}
      {activeSubView === 'memos' && (
        <div className="space-y-5">
          <section className="bg-[#111827] border border-[#1F2937] rounded-lg p-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-slate-100">
                {editingNoteId ? 'Edit Credit Memo' : 'Log Proprietary Credit Memo'}
              </h3>
              {editingNoteId && (
                <button
                  type="button"
                  onClick={resetMemoForm}
                  className="text-xs text-slate-400 hover:text-slate-200"
                >
                  Cancel Edit
                </button>
              )}
            </div>

            <form onSubmit={handleSubmitNote} className="mt-3.5 space-y-3">
              <div>
                <label htmlFor="memo-bond" className="block text-xs font-medium text-slate-300 mb-1">
                  Bond Issue
                </label>
                <select
                  id="memo-bond"
                  value={noteBondId}
                  disabled={Boolean(editingNoteId)}
                  onChange={(e) => {
                    setNoteBondId(e.target.value);
                    const b = bondById.get(e.target.value);
                    if (b) setNoteTargetSpread(String(Math.max(40, b.oas - 40)));
                  }}
                  className="w-full h-9 rounded-md border border-[#1F2937] bg-[#090D16] disabled:opacity-60 px-3 text-xs text-slate-100"
                >
                  {bonds.map((b) => (
                    <option key={b.id} value={b.id}>
                      L{b.cakeLayer} · {b.ticker} {formatBondCoupon(b)} {b.maturityYear} —{' '}
                      {b.issuer} (Live {b.oas} bps)
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="memo-title"
                  className="block text-xs font-medium text-slate-300 mb-1"
                >
                  Memo Headline
                </label>
                <input
                  id="memo-title"
                  type="text"
                  maxLength={BLUEPRINT_LIMITS.titleMaxLength}
                  value={noteTitle}
                  onChange={(e) => setNoteTitle(e.target.value)}
                  placeholder="e.g., SPV RVG backstop protects principal vs HoldCo subordination"
                  required
                  className="w-full h-9 rounded-md border border-[#1F2937] bg-[#090D16] px-3 text-xs text-slate-100 placeholder:text-slate-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="memo-conviction"
                    className="block text-xs font-medium text-slate-300 mb-1"
                  >
                    Desk Conviction
                  </label>
                  <select
                    id="memo-conviction"
                    value={noteConviction}
                    onChange={(e) => setNoteConviction(e.target.value as ConvictionStance)}
                    className="w-full h-9 rounded-md border border-[#1F2937] bg-[#090D16] px-3 text-xs text-slate-100"
                  >
                    {CONVICTION_OPTIONS.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="memo-target-oas"
                    className="block text-xs font-medium text-slate-300 mb-1"
                  >
                    Fair-Value Target OAS (bps)
                  </label>
                  <input
                    id="memo-target-oas"
                    type="number"
                    min={0}
                    max={5000}
                    value={noteTargetSpread}
                    onChange={(e) => setNoteTargetSpread(e.target.value)}
                    required
                    className="w-full h-9 rounded-md border border-[#1F2937] bg-[#090D16] px-3 text-xs font-mono tabular-nums text-slate-100"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label htmlFor="memo-thesis" className="text-xs font-medium text-slate-300">
                    Credit Thesis &amp; Covenant Notes
                  </label>
                  <span className="text-[11px] font-mono tabular-nums text-slate-500">
                    {noteThesis.length}/{BLUEPRINT_LIMITS.thesisMaxLength}
                  </span>
                </div>
                <textarea
                  id="memo-thesis"
                  rows={4}
                  maxLength={BLUEPRINT_LIMITS.thesisMaxLength}
                  value={noteThesis}
                  onChange={(e) => setNoteThesis(e.target.value)}
                  placeholder="Document collateral coverage, GPU depreciation mismatch, RVG backstops, or pair-trade rationale..."
                  required
                  className="w-full rounded-md border border-[#1F2937] bg-[#090D16] p-3 text-xs text-slate-100 placeholder:text-slate-500 leading-relaxed"
                />
              </div>

              {noteError && (
                <p role="alert" className="text-xs text-red-400">
                  {noteError}
                </p>
              )}

              <button
                type="submit"
                disabled={savingNote}
                className="w-full inline-flex items-center justify-center gap-1.5 h-9 px-4 text-xs font-medium text-slate-950 bg-cyan-400 hover:bg-cyan-300 disabled:opacity-60 rounded-md transition-colors"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                {savingNote
                  ? 'Saving Memo...'
                  : editingNoteId
                  ? 'Update Credit Memo'
                  : 'Save Proprietary Memo'}
              </button>
            </form>
          </section>

          <section className="bg-[#111827] border border-[#1F2937] rounded-lg overflow-hidden">
            <div className="px-4 py-3 border-b border-[#1F2937]">
              <h3 className="text-sm font-semibold text-slate-100">
                Your Private Credit Memos ({insightNotes.length})
              </h3>
            </div>

            {insightNotes.length === 0 ? (
              <div className="p-8 text-center space-y-1.5">
                <FileText className="w-5 h-5 text-slate-600 mx-auto" aria-hidden="true" />
                <p className="text-xs font-medium text-slate-300">No proprietary memos logged yet.</p>
                <p className="text-xs text-slate-500">
                  Save your first thesis above to compare live OAS vs. your target spread.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-[#1F2937]">
                {insightNotes.map((note) => {
                  const liveBond = bondById.get(note.bondId);
                  const spreadGap = liveBond ? liveBond.oas - note.targetSpreadBps : null;
                  return (
                    <li key={note.id} className="p-4 space-y-2">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="text-[11px] text-slate-400">
                            {liveBond ? (
                              <button
                                type="button"
                                onClick={() => onSelectBond(liveBond)}
                                className="font-mono font-medium text-cyan-400 hover:text-cyan-300 hover:underline"
                              >
                                {note.bondIssuer}
                              </button>
                            ) : (
                              <span className="font-mono">{note.bondIssuer}</span>
                            )}{' '}
                            ·{' '}
                            <span
                              className={`font-semibold ${
                                note.conviction === 'Overweight'
                                  ? 'text-emerald-400'
                                  : note.conviction === 'Avoid' || note.conviction === 'Underweight'
                                  ? 'text-red-400'
                                  : 'text-slate-300'
                              }`}
                            >
                              {note.conviction}
                            </span>
                          </div>
                          <h4 className="text-sm font-semibold text-slate-100 mt-0.5">
                            {note.title}
                          </h4>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleStartEdit(note)}
                            aria-label={`Edit memo ${note.title}`}
                            className="p-1.5 text-slate-400 hover:text-white rounded transition-colors"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void onDeleteNote(note.id)}
                            aria-label={`Delete memo ${note.title}`}
                            className="p-1.5 text-slate-400 hover:text-red-400 rounded transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <p className="text-xs text-slate-300 leading-relaxed whitespace-pre-wrap">
                        {note.thesis}
                      </p>

                      <div className="flex flex-wrap items-center gap-4 pt-1 text-[11px] font-mono tabular-nums text-slate-400">
                        <span>Target: {note.targetSpreadBps} bps</span>
                        {liveBond && (
                          <>
                            <span>Live: {liveBond.oas} bps</span>
                            {spreadGap !== null && (
                              <span
                                className={
                                  spreadGap > 0
                                    ? 'text-emerald-400 font-medium'
                                    : spreadGap < 0
                                    ? 'text-red-400 font-medium'
                                    : 'text-slate-400'
                                }
                              >
                                {spreadGap > 0
                                  ? `${spreadGap} bps cheap to target`
                                  : spreadGap < 0
                                  ? `${Math.abs(spreadGap)} bps rich to target`
                                  : 'At fair value'}
                              </span>
                            )}
                          </>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>
      )}

      {/* Sub-view 2: Desk Research Briefs */}
      {activeSubView === 'briefs' && (
        <div className="space-y-4">
          <div className="bg-[#111827] border border-[#1F2937] rounded-lg divide-y divide-[#1F2937]">
            {PROPRIETARY_DESK_BRIEFS.map((brief) => {
              const selected = brief.id === activeBrief.id;
              return (
                <button
                  key={brief.id}
                  type="button"
                  onClick={() => setSelectedBriefId(brief.id)}
                  className={`w-full text-left p-3.5 transition-colors ${
                    selected ? 'bg-[#162033]' : 'hover:bg-[#131C2E]'
                  }`}
                >
                  <div className="text-[11px] text-slate-400">
                    {brief.category} · {brief.publishedDate}
                  </div>
                  <div
                    className={`mt-0.5 text-xs font-semibold leading-snug ${
                      selected ? 'text-cyan-300' : 'text-slate-100'
                    }`}
                  >
                    {brief.title}
                  </div>
                </button>
              );
            })}
          </div>

          <article className="bg-[#111827] border border-[#1F2937] rounded-lg p-5 space-y-4">
            <div className="space-y-1 pb-3 border-b border-[#1F2937]">
              <div className="text-[11px] text-slate-400">
                {activeBrief.category} · {activeBrief.publishedDate} · {activeBrief.horizon}
              </div>
              <h3 className="text-base font-semibold text-slate-100 leading-snug">
                {activeBrief.title}
              </h3>
              <div className="text-xs text-slate-400">{activeBrief.leadAnalyst}</div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 bg-[#090D16] border border-[#1F2937] rounded-md divide-y sm:divide-y-0 sm:divide-x divide-[#1F2937]">
              {activeBrief.keyMetrics.map((m) => (
                <div key={m.label} className="p-2.5">
                  <div className="text-[10px] text-slate-400">{m.label}</div>
                  <div className="mt-0.5 text-xs font-mono tabular-nums font-semibold text-slate-100">
                    {m.value}
                  </div>
                </div>
              ))}
            </div>

            <div className="p-3.5 bg-[#090D16] border border-[#1F2937] rounded-md">
              <div className="text-xs font-semibold text-cyan-400">Executive Takeaway</div>
              <p className="mt-1 text-xs text-slate-200 leading-relaxed">
                {activeBrief.executiveTakeaway}
              </p>
            </div>

            <div className="space-y-2.5 text-xs text-slate-300 leading-relaxed">
              {activeBrief.bodyParagraphs.map((para, idx) => (
                <p key={idx}>{para}</p>
              ))}
            </div>
          </article>
        </div>
      )}

      {/* Sub-view 3: Recovery & Covenant Matrix */}
      {activeSubView === 'models' && (
        <section className="bg-[#111827] border border-[#1F2937] rounded-lg overflow-hidden">
          <div className="px-4 py-3 border-b border-[#1F2937]">
            <h3 className="text-sm font-semibold text-slate-100">
              GPU Collateral Haircut &amp; Indenture Vulnerability Matrix
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#1F2937] bg-[#0D1321] text-[11px] font-medium text-slate-400">
                  <th className="py-2 px-4">Issuer</th>
                  <th className="py-2 px-3 text-right">OAS</th>
                  <th className="py-2 px-3 text-right">GPU %</th>
                  <th className="py-2 px-3 text-right">Stress Rec.</th>
                  <th className="py-2 px-4 text-right">Leakage</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1F2937]">
                {filteredModelBonds.map((bond) => (
                  <tr
                    key={bond.id}
                    onClick={() => onSelectBond(bond)}
                    className="hover:bg-[#162033] cursor-pointer transition-colors"
                  >
                    <td className="py-2.5 px-4">
                      <div className="font-medium text-slate-100">{bond.issuer}</div>
                      <div className="text-[10px] font-mono text-slate-400">
                        L{bond.cakeLayer} · {bond.ticker} · {bond.rating}
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-200">
                      {bond.oas}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-300">
                      {bond.gpuExposurePct}%
                    </td>
                    <td
                      className={`py-2.5 px-3 text-right font-mono tabular-nums font-medium ${
                        bond.haircutRecoveryStressPct < 45
                          ? 'text-red-400'
                          : bond.haircutRecoveryStressPct < 65
                          ? 'text-amber-400'
                          : 'text-emerald-400'
                      }`}
                    >
                      {bond.haircutRecoveryStressPct}%
                    </td>
                    <td className="py-2.5 px-4 text-right text-[11px] font-medium whitespace-nowrap">
                      <span
                        className={
                          bond.unrestrictedSubLeakageRisk === 'High'
                            ? 'text-red-400'
                            : bond.unrestrictedSubLeakageRisk === 'Elevated'
                            ? 'text-amber-400'
                            : bond.unrestrictedSubLeakageRisk === 'Moderate'
                            ? 'text-slate-300'
                            : 'text-emerald-400'
                        }
                      >
                        {bond.unrestrictedSubLeakageRisk}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
