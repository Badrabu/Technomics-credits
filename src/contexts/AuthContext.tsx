import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { BLUEPRINT_LIMITS } from '../lib/firebase';

export type DeskFocus =
  | 'All AI Credit'
  | 'GPU Financing SPVs'
  | 'Neocloud Compute'
  | 'AI Data Centers'
  | 'Power & Thermal'
  | 'Servers & Optical';

export type AlertMetric = 'oas_bps' | 'ytw_pct' | 'price_pts' | 'spread_delta_bps';
export type AlertDirection = 'above' | 'below';
export type AlertSeverity = 'info' | 'warning' | 'critical';
export type AlertStatus = 'open' | 'acknowledged' | 'resolved';
export type ConvictionStance = 'Overweight' | 'Market Weight' | 'Underweight' | 'Avoid';

export interface LocalTimestamp {
  toDate: () => Date;
}

export interface WorkspaceUser {
  uid: string;
  displayName: string;
  email: string;
}

export interface UserProfileDoc {
  uid: string;
  email: string;
  displayName: string;
  deskFocus: DeskFocus;
  role: 'analyst';
}

export interface AlertRuleDoc {
  id: string;
  ownerUid: string;
  bondId: string;
  bondLabel: string;
  metric: AlertMetric;
  direction: AlertDirection;
  threshold: number;
  severity: AlertSeverity;
  enabled: boolean;
  createdAt?: LocalTimestamp;
}

export interface AlertEventDoc {
  id: string;
  ownerUid: string;
  ruleId: string;
  bondId: string;
  bondIssuer: string;
  headline: string;
  metricLabel: string;
  observedValue: number;
  severity: AlertSeverity;
  status: AlertStatus;
  createdAt?: LocalTimestamp;
}

export interface InsightNoteDoc {
  id: string;
  ownerUid: string;
  bondId: string;
  bondIssuer: string;
  title: string;
  conviction: ConvictionStance;
  targetSpreadBps: number;
  thesis: string;
  createdAt?: LocalTimestamp;
  updatedAt?: LocalTimestamp;
}

interface StoredAlertRule extends Omit<AlertRuleDoc, 'createdAt'> {
  createdAtIso: string;
}

interface StoredAlertEvent extends Omit<AlertEventDoc, 'createdAt'> {
  createdAtIso: string;
}

interface StoredInsightNote extends Omit<InsightNoteDoc, 'createdAt' | 'updatedAt'> {
  createdAtIso: string;
  updatedAtIso: string;
}

const STORAGE_KEYS = {
  profile: 'technomics_profile_v1',
  watchlist: 'technomics_watchlist_v1',
  alertRules: 'technomics_alert_rules_v1',
  alertEvents: 'technomics_alert_events_v1',
  insightNotes: 'technomics_insight_notes_v1',
} as const;

const LOCAL_USER: WorkspaceUser = {
  uid: 'local-desk-analyst',
  displayName: 'Desk Analyst',
  email: 'local@technomics.desk',
};

const DEFAULT_PROFILE: UserProfileDoc = {
  uid: LOCAL_USER.uid,
  email: LOCAL_USER.email,
  displayName: LOCAL_USER.displayName,
  deskFocus: 'All AI Credit',
  role: 'analyst',
};

function makeTimestamp(iso: string): LocalTimestamp {
  const date = new Date(iso);
  return {
    toDate: () => (Number.isNaN(date.getTime()) ? new Date() : date),
  };
}

function readJsonStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJsonStorage<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota or private-mode restrictions
  }
}

function createId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

interface AuthContextValue {
  user: WorkspaceUser | null;
  profile: UserProfileDoc | null;
  authLoading: boolean;
  authBusy: boolean;
  isFirebaseConfigured: boolean;
  authError: string | null;
  clearAuthError: () => void;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
  updateDeskFocus: (focus: DeskFocus) => Promise<void>;
  alertRules: AlertRuleDoc[];
  alertEvents: AlertEventDoc[];
  insightNotes: InsightNoteDoc[];
  watchlistIds: Set<string>;
  createAlertRule: (input: {
    bondId: string;
    bondLabel: string;
    metric: AlertMetric;
    direction: AlertDirection;
    threshold: number;
    severity: AlertSeverity;
  }) => Promise<void>;
  toggleAlertRule: (ruleId: string, nextEnabled: boolean) => Promise<void>;
  deleteAlertRule: (ruleId: string) => Promise<void>;
  recordAlertEvent: (input: {
    ruleId: string;
    bondId: string;
    bondIssuer: string;
    headline: string;
    metricLabel: string;
    observedValue: number;
    severity: AlertSeverity;
  }) => Promise<void>;
  updateAlertEventStatus: (eventId: string, status: AlertStatus) => Promise<void>;
  deleteAlertEvent: (eventId: string) => Promise<void>;
  createInsightNote: (input: {
    bondId: string;
    bondIssuer: string;
    title: string;
    conviction: ConvictionStance;
    targetSpreadBps: number;
    thesis: string;
  }) => Promise<void>;
  updateInsightNote: (
    noteId: string,
    input: {
      title: string;
      conviction: ConvictionStance;
      targetSpreadBps: number;
      thesis: string;
    }
  ) => Promise<void>;
  deleteInsightNote: (noteId: string) => Promise<void>;
  toggleWatchlist: (bondId: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [profile, setProfile] = useState<UserProfileDoc>(() =>
    readJsonStorage<UserProfileDoc>(STORAGE_KEYS.profile, DEFAULT_PROFILE)
  );
  const [storedRules, setStoredRules] = useState<StoredAlertRule[]>(() =>
    readJsonStorage<StoredAlertRule[]>(STORAGE_KEYS.alertRules, [])
  );
  const [storedEvents, setStoredEvents] = useState<StoredAlertEvent[]>(() =>
    readJsonStorage<StoredAlertEvent[]>(STORAGE_KEYS.alertEvents, [])
  );
  const [storedNotes, setStoredNotes] = useState<StoredInsightNote[]>(() =>
    readJsonStorage<StoredInsightNote[]>(STORAGE_KEYS.insightNotes, [])
  );
  const [watchlistArray, setWatchlistArray] = useState<string[]>(() =>
    readJsonStorage<string[]>(STORAGE_KEYS.watchlist, [])
  );

  useEffect(() => {
    writeJsonStorage(STORAGE_KEYS.profile, profile);
  }, [profile]);

  useEffect(() => {
    writeJsonStorage(STORAGE_KEYS.alertRules, storedRules);
  }, [storedRules]);

  useEffect(() => {
    writeJsonStorage(STORAGE_KEYS.alertEvents, storedEvents);
  }, [storedEvents]);

  useEffect(() => {
    writeJsonStorage(STORAGE_KEYS.insightNotes, storedNotes);
  }, [storedNotes]);

  useEffect(() => {
    writeJsonStorage(STORAGE_KEYS.watchlist, watchlistArray);
  }, [watchlistArray]);

  const alertRules = useMemo<AlertRuleDoc[]>(
    () =>
      storedRules.map((r) => ({
        id: r.id,
        ownerUid: r.ownerUid,
        bondId: r.bondId,
        bondLabel: r.bondLabel,
        metric: r.metric,
        direction: r.direction,
        threshold: r.threshold,
        severity: r.severity,
        enabled: r.enabled,
        createdAt: makeTimestamp(r.createdAtIso),
      })),
    [storedRules]
  );

  const alertEvents = useMemo<AlertEventDoc[]>(
    () =>
      storedEvents.map((e) => ({
        id: e.id,
        ownerUid: e.ownerUid,
        ruleId: e.ruleId,
        bondId: e.bondId,
        bondIssuer: e.bondIssuer,
        headline: e.headline,
        metricLabel: e.metricLabel,
        observedValue: e.observedValue,
        severity: e.severity,
        status: e.status,
        createdAt: makeTimestamp(e.createdAtIso),
      })),
    [storedEvents]
  );

  const insightNotes = useMemo<InsightNoteDoc[]>(
    () =>
      storedNotes.map((n) => ({
        id: n.id,
        ownerUid: n.ownerUid,
        bondId: n.bondId,
        bondIssuer: n.bondIssuer,
        title: n.title,
        conviction: n.conviction,
        targetSpreadBps: n.targetSpreadBps,
        thesis: n.thesis,
        createdAt: makeTimestamp(n.createdAtIso),
        updatedAt: makeTimestamp(n.updatedAtIso),
      })),
    [storedNotes]
  );

  const watchlistIds = useMemo(() => new Set(watchlistArray), [watchlistArray]);

  const clearAuthError = useCallback(() => {}, []);
  const signIn = useCallback(async () => {}, []);
  const signOut = useCallback(async () => {}, []);

  const updateDeskFocus = useCallback(async (focus: DeskFocus) => {
    setProfile((prev) => ({ ...prev, deskFocus: focus }));
  }, []);

  const createAlertRule = useCallback(
    async (input: {
      bondId: string;
      bondLabel: string;
      metric: AlertMetric;
      direction: AlertDirection;
      threshold: number;
      severity: AlertSeverity;
    }) => {
      const nextRule: StoredAlertRule = {
        id: createId('rule'),
        ownerUid: LOCAL_USER.uid,
        bondId: input.bondId.slice(0, 64),
        bondLabel: input.bondLabel.trim().slice(0, BLUEPRINT_LIMITS.labelMaxLength),
        metric: input.metric,
        direction: input.direction,
        threshold: Number(input.threshold),
        severity: input.severity,
        enabled: true,
        createdAtIso: new Date().toISOString(),
      };
      setStoredRules((prev) => [nextRule, ...prev].slice(0, 100));
    },
    []
  );

  const toggleAlertRule = useCallback(async (ruleId: string, nextEnabled: boolean) => {
    setStoredRules((prev) =>
      prev.map((rule) => (rule.id === ruleId ? { ...rule, enabled: nextEnabled } : rule))
    );
  }, []);

  const deleteAlertRule = useCallback(async (ruleId: string) => {
    setStoredRules((prev) => prev.filter((rule) => rule.id !== ruleId));
  }, []);

  const recordAlertEvent = useCallback(
    async (input: {
      ruleId: string;
      bondId: string;
      bondIssuer: string;
      headline: string;
      metricLabel: string;
      observedValue: number;
      severity: AlertSeverity;
    }) => {
      const nextEvent: StoredAlertEvent = {
        id: createId('evt'),
        ownerUid: LOCAL_USER.uid,
        ruleId: input.ruleId.slice(0, 64),
        bondId: input.bondId.slice(0, 64),
        bondIssuer: input.bondIssuer.slice(0, 120),
        headline: input.headline.slice(0, 240),
        metricLabel: input.metricLabel.slice(0, 64),
        observedValue: Number(input.observedValue),
        severity: input.severity,
        status: 'open',
        createdAtIso: new Date().toISOString(),
      };
      setStoredEvents((prev) => [nextEvent, ...prev].slice(0, 50));
    },
    []
  );

  const updateAlertEventStatus = useCallback(async (eventId: string, status: AlertStatus) => {
    setStoredEvents((prev) =>
      prev.map((ev) => (ev.id === eventId ? { ...ev, status } : ev))
    );
  }, []);

  const deleteAlertEvent = useCallback(async (eventId: string) => {
    setStoredEvents((prev) => prev.filter((ev) => ev.id !== eventId));
  }, []);

  const createInsightNote = useCallback(
    async (input: {
      bondId: string;
      bondIssuer: string;
      title: string;
      conviction: ConvictionStance;
      targetSpreadBps: number;
      thesis: string;
    }) => {
      const nowIso = new Date().toISOString();
      const nextNote: StoredInsightNote = {
        id: createId('note'),
        ownerUid: LOCAL_USER.uid,
        bondId: input.bondId.slice(0, 64),
        bondIssuer: input.bondIssuer.trim().slice(0, BLUEPRINT_LIMITS.labelMaxLength),
        title: input.title.trim().slice(0, BLUEPRINT_LIMITS.titleMaxLength),
        conviction: input.conviction,
        targetSpreadBps: Number(input.targetSpreadBps),
        thesis: input.thesis.trim().slice(0, BLUEPRINT_LIMITS.thesisMaxLength),
        createdAtIso: nowIso,
        updatedAtIso: nowIso,
      };
      setStoredNotes((prev) => [nextNote, ...prev].slice(0, 200));
    },
    []
  );

  const updateInsightNote = useCallback(
    async (
      noteId: string,
      input: {
        title: string;
        conviction: ConvictionStance;
        targetSpreadBps: number;
        thesis: string;
      }
    ) => {
      const nowIso = new Date().toISOString();
      setStoredNotes((prev) =>
        prev.map((note) =>
          note.id === noteId
            ? {
                ...note,
                title: input.title.trim().slice(0, BLUEPRINT_LIMITS.titleMaxLength),
                conviction: input.conviction,
                targetSpreadBps: Number(input.targetSpreadBps),
                thesis: input.thesis.trim().slice(0, BLUEPRINT_LIMITS.thesisMaxLength),
                updatedAtIso: nowIso,
              }
            : note
        )
      );
    },
    []
  );

  const deleteInsightNote = useCallback(async (noteId: string) => {
    setStoredNotes((prev) => prev.filter((note) => note.id !== noteId));
  }, []);

  const toggleWatchlist = useCallback(async (bondId: string) => {
    setWatchlistArray((prev) =>
      prev.includes(bondId) ? prev.filter((id) => id !== bondId) : [...prev, bondId]
    );
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user: LOCAL_USER,
      profile,
      authLoading: false,
      authBusy: false,
      isFirebaseConfigured: false,
      authError: null,
      clearAuthError,
      signIn,
      signOut,
      updateDeskFocus,
      alertRules,
      alertEvents,
      insightNotes,
      watchlistIds,
      createAlertRule,
      toggleAlertRule,
      deleteAlertRule,
      recordAlertEvent,
      updateAlertEventStatus,
      deleteAlertEvent,
      createInsightNote,
      updateInsightNote,
      deleteInsightNote,
      toggleWatchlist,
    }),
    [
      profile,
      clearAuthError,
      signIn,
      signOut,
      updateDeskFocus,
      alertRules,
      alertEvents,
      insightNotes,
      watchlistIds,
      createAlertRule,
      toggleAlertRule,
      deleteAlertRule,
      recordAlertEvent,
      updateAlertEventStatus,
      deleteAlertEvent,
      createInsightNote,
      updateInsightNote,
      deleteInsightNote,
      toggleWatchlist,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return ctx;
}
