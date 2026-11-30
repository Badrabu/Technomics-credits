import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Timestamp,
} from 'firebase/firestore';
import {
  auth,
  BLUEPRINT_LIMITS,
  db,
  handleFirestoreError,
  isFirebaseConfigured,
  isValidBlueprintId,
  OperationType,
  sanitizeString,
  signInWithGoogle,
  signOutUser,
} from '../lib/firebase';

export type DeskFocus =
  | 'All AI Credit'
  | 'GPU Financing SPVs'
  | 'Neocloud Compute'
  | 'AI Data Centers'
  | 'Power & Thermal'
  | 'Servers & Optical';

export type AlertMetric = 'oas_bps' | 'ytw_pct' | 'price_pts' | 'spread_delta_bps';
export type AlertDirection = 'above' | 'below';
export type AlertSeverity = 'critical' | 'warning' | 'info';
export type AlertStatus = 'open' | 'acknowledged' | 'resolved';
export type ConvictionStance = 'Overweight' | 'Market Weight' | 'Underweight' | 'Avoid';

export interface UserProfileDoc {
  uid: string;
  displayName: string;
  email: string;
  deskFocus: DeskFocus;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface AlertRuleDoc {
  id: string;
  ownerId: string;
  bondId: string;
  bondLabel: string;
  metric: AlertMetric;
  direction: AlertDirection;
  threshold: number;
  severity: AlertSeverity;
  enabled: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface AlertEventDoc {
  id: string;
  ownerId: string;
  ruleId: string;
  bondId: string;
  bondIssuer: string;
  headline: string;
  metricLabel: string;
  observedValue: number;
  severity: AlertSeverity;
  status: AlertStatus;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface InsightNoteDoc {
  id: string;
  ownerId: string;
  bondId: string;
  bondIssuer: string;
  title: string;
  conviction: ConvictionStance;
  targetSpreadBps: number;
  thesis: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface WatchlistDoc {
  id: string;
  ownerId: string;
  bondId: string;
  addedAt?: Timestamp;
}

interface AuthContextValue {
  user: User | null;
  profile: UserProfileDoc | null;
  isFirebaseConfigured: boolean;
  authReady: boolean;
  authBusy: boolean;
  authError: string | null;
  clearAuthError: () => void;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
  updateDeskFocus: (focus: DeskFocus) => Promise<void>;
  alertRules: AlertRuleDoc[];
  alertEvents: AlertEventDoc[];
  insightNotes: InsightNoteDoc[];
  watchlistIds: Set<string>;
  dataLoading: boolean;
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
  updateAlertEventStatus: (eventId: string, nextStatus: 'acknowledged' | 'resolved') => Promise<void>;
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

function clampNumber(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.max(min, Math.min(max, val));
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfileDoc | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [dataLoading, setDataLoading] = useState(false);

  const [alertRules, setAlertRules] = useState<AlertRuleDoc[]>([]);
  const [alertEvents, setAlertEvents] = useState<AlertEventDoc[]>([]);
  const [insightNotes, setInsightNotes] = useState<InsightNoteDoc[]>([]);
  const [watchlistDocs, setWatchlistDocs] = useState<WatchlistDoc[]>([]);

  const watchlistIds = React.useMemo(
    () => new Set(watchlistDocs.map((w) => w.bondId)),
    [watchlistDocs]
  );

  // Sync Firebase auth state and ensure private user profile exists
  useEffect(() => {
    if (!isFirebaseConfigured || !auth || !db) {
      setUser(null);
      setProfile(null);
      setAuthReady(true);
      setDataLoading(false);
      return;
    }

    const activeDb = db;
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);

      if (!nextUser) {
        setProfile(null);
        setAlertRules([]);
        setAlertEvents([]);
        setInsightNotes([]);
        setWatchlistDocs([]);
        setDataLoading(false);
        return;
      }

      const profilePath = `users/${nextUser.uid}`;
      try {
        const ref = doc(activeDb, 'users', nextUser.uid);
        const snap = await getDoc(ref);
        if (!snap.exists()) {
          const safeName = sanitizeString(
            nextUser.displayName || nextUser.email?.split('@')[0] || 'Credit Analyst',
            BLUEPRINT_LIMITS.displayNameMaxLength
          );
          const safeEmail = sanitizeString(
            nextUser.email || 'analyst@technomics.local',
            BLUEPRINT_LIMITS.emailMaxLength
          );
          await setDoc(ref, {
            uid: nextUser.uid,
            displayName: safeName,
            email: safeEmail,
            deskFocus: 'All AI Credit' as DeskFocus,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          setProfile({
            uid: nextUser.uid,
            displayName: safeName,
            email: safeEmail,
            deskFocus: 'All AI Credit',
          });
        } else {
          setProfile(snap.data() as UserProfileDoc);
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, profilePath);
      }
    });

    return () => unsubscribe();
  }, []);

  // Attach Firestore real-time listeners strictly when authReady && user authenticated
  useEffect(() => {
    if (!isFirebaseConfigured || !db || !authReady || !user) return;
    const activeDb = db;
    setDataLoading(true);
    let loadedCount = 0;
    const markLoaded = () => {
      loadedCount += 1;
      if (loadedCount >= 4) setDataLoading(false);
    };

    const rulesQ = query(collection(activeDb, 'alertRules'), where('ownerId', '==', user.uid));
    const unsubRules = onSnapshot(
      rulesQ,
      (snap) => {
        const rows = snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<AlertRuleDoc, 'id'>) }))
          .sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
        setAlertRules(rows);
        markLoaded();
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'alertRules');
      }
    );

    const eventsQ = query(collection(activeDb, 'alertEvents'), where('ownerId', '==', user.uid));
    const unsubEvents = onSnapshot(
      eventsQ,
      (snap) => {
        const rows = snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<AlertEventDoc, 'id'>) }))
          .sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
        setAlertEvents(rows);
        markLoaded();
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'alertEvents');
      }
    );

    const notesQ = query(collection(activeDb, 'insightNotes'), where('ownerId', '==', user.uid));
    const unsubNotes = onSnapshot(
      notesQ,
      (snap) => {
        const rows = snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<InsightNoteDoc, 'id'>) }))
          .sort((a, b) => (b.updatedAt?.toMillis?.() ?? 0) - (a.updatedAt?.toMillis?.() ?? 0));
        setInsightNotes(rows);
        markLoaded();
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'insightNotes');
      }
    );

    const watchQ = query(collection(activeDb, 'watchlist'), where('ownerId', '==', user.uid));
    const unsubWatch = onSnapshot(
      watchQ,
      (snap) => {
        const rows = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<WatchlistDoc, 'id'>) }));
        setWatchlistDocs(rows);
        markLoaded();
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'watchlist');
      }
    );

    return () => {
      unsubRules();
      unsubEvents();
      unsubNotes();
      unsubWatch();
    };
  }, [authReady, user]);

  const clearAuthError = useCallback(() => {
    setAuthError(null);
  }, []);

  const signIn = useCallback(async () => {
    if (!isFirebaseConfigured) {
      setAuthError(
        'Read-only guest mode is active. Configure VITE_FIREBASE_* environment variables to enable Google sign-in and cloud sync.'
      );
      return;
    }
    setAuthBusy(true);
    setAuthError(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to complete sign-in.';
      if (!msg.includes('popup-closed-by-user')) {
        setAuthError('Sign-in failed. Please allow popups and try again.');
      }
    } finally {
      setAuthBusy(false);
    }
  }, []);

  const signOut = useCallback(async () => {
    if (!isFirebaseConfigured) return;
    setAuthBusy(true);
    setAuthError(null);
    try {
      await signOutUser();
    } catch {
      setAuthError('Unable to sign out right now.');
    } finally {
      setAuthBusy(false);
    }
  }, []);

  const updateDeskFocus = useCallback(
    async (focus: DeskFocus) => {
      if (!isFirebaseConfigured || !db || !user) return;
      const path = `users/${user.uid}`;
      try {
        await updateDoc(doc(db, 'users', user.uid), {
          deskFocus: focus,
          updatedAt: serverTimestamp(),
        });
        setProfile((prev) => (prev ? { ...prev, deskFocus: focus } : prev));
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, path);
      }
    },
    [user]
  );

  const createAlertRule = useCallback(
    async (input: {
      bondId: string;
      bondLabel: string;
      metric: AlertMetric;
      direction: AlertDirection;
      threshold: number;
      severity: AlertSeverity;
    }) => {
      if (!isFirebaseConfigured || !db || !user) return;
      const safeBondId = isValidBlueprintId(input.bondId, BLUEPRINT_LIMITS.bondIdMaxLength)
        ? input.bondId
        : 'ALL_BONDS';
      const safeLabel = sanitizeString(input.bondLabel, BLUEPRINT_LIMITS.bondLabelMaxLength) || 'All AI Bonds';
      const safeThreshold = clampNumber(
        Number(input.threshold),
        BLUEPRINT_LIMITS.thresholdMin,
        BLUEPRINT_LIMITS.thresholdMax
      );
      try {
        await addDoc(collection(db, 'alertRules'), {
          ownerId: user.uid,
          bondId: safeBondId,
          bondLabel: safeLabel,
          metric: input.metric,
          direction: input.direction,
          threshold: safeThreshold,
          severity: input.severity,
          enabled: true,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, 'alertRules');
      }
    },
    [user]
  );

  const toggleAlertRule = useCallback(
    async (ruleId: string, nextEnabled: boolean) => {
      if (!isFirebaseConfigured || !db || !user || !isValidBlueprintId(ruleId)) return;
      const path = `alertRules/${ruleId}`;
      try {
        await updateDoc(doc(db, 'alertRules', ruleId), {
          enabled: nextEnabled,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, path);
      }
    },
    [user]
  );

  const deleteAlertRule = useCallback(
    async (ruleId: string) => {
      if (!isFirebaseConfigured || !db || !user || !isValidBlueprintId(ruleId)) return;
      const path = `alertRules/${ruleId}`;
      try {
        await deleteDoc(doc(db, 'alertRules', ruleId));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, path);
      }
    },
    [user]
  );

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
      if (!isFirebaseConfigured || !db || !user) return;
      const safeRuleId = isValidBlueprintId(input.ruleId) ? input.ruleId : 'system_auto';
      const safeBondId = isValidBlueprintId(input.bondId, BLUEPRINT_LIMITS.bondIdMaxLength)
        ? input.bondId
        : 'ALL_BONDS';
      try {
        await addDoc(collection(db, 'alertEvents'), {
          ownerId: user.uid,
          ruleId: safeRuleId,
          bondId: safeBondId,
          bondIssuer: sanitizeString(input.bondIssuer, BLUEPRINT_LIMITS.bondIssuerMaxLength) || 'AI HY Universe',
          headline: sanitizeString(input.headline, BLUEPRINT_LIMITS.headlineMaxLength) || 'Market shift detected',
          metricLabel: sanitizeString(input.metricLabel, BLUEPRINT_LIMITS.metricLabelMaxLength) || 'OAS (bps)',
          observedValue: clampNumber(
            Number(input.observedValue),
            BLUEPRINT_LIMITS.thresholdMin,
            BLUEPRINT_LIMITS.thresholdMax
          ),
          severity: input.severity,
          status: 'open' as AlertStatus,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, 'alertEvents');
      }
    },
    [user]
  );

  const updateAlertEventStatus = useCallback(
    async (eventId: string, nextStatus: 'acknowledged' | 'resolved') => {
      if (!isFirebaseConfigured || !db || !user || !isValidBlueprintId(eventId)) return;
      const path = `alertEvents/${eventId}`;
      try {
        await updateDoc(doc(db, 'alertEvents', eventId), {
          status: nextStatus,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, path);
      }
    },
    [user]
  );

  const deleteAlertEvent = useCallback(
    async (eventId: string) => {
      if (!isFirebaseConfigured || !db || !user || !isValidBlueprintId(eventId)) return;
      const path = `alertEvents/${eventId}`;
      try {
        await deleteDoc(doc(db, 'alertEvents', eventId));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, path);
      }
    },
    [user]
  );

  const createInsightNote = useCallback(
    async (input: {
      bondId: string;
      bondIssuer: string;
      title: string;
      conviction: ConvictionStance;
      targetSpreadBps: number;
      thesis: string;
    }) => {
      if (!isFirebaseConfigured || !db || !user) return;
      if (!isValidBlueprintId(input.bondId, BLUEPRINT_LIMITS.bondIdMaxLength)) return;
      const safeTitle = sanitizeString(input.title, BLUEPRINT_LIMITS.titleMaxLength);
      const safeThesis = sanitizeString(input.thesis, BLUEPRINT_LIMITS.thesisMaxLength);
      if (!safeTitle || !safeThesis) return;

      try {
        await addDoc(collection(db, 'insightNotes'), {
          ownerId: user.uid,
          bondId: input.bondId,
          bondIssuer: sanitizeString(input.bondIssuer, BLUEPRINT_LIMITS.bondIssuerMaxLength),
          title: safeTitle,
          conviction: input.conviction,
          targetSpreadBps: clampNumber(
            Math.round(Number(input.targetSpreadBps)),
            BLUEPRINT_LIMITS.targetSpreadMin,
            BLUEPRINT_LIMITS.targetSpreadMax
          ),
          thesis: safeThesis,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, 'insightNotes');
      }
    },
    [user]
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
      if (!isFirebaseConfigured || !db || !user || !isValidBlueprintId(noteId)) return;
      const safeTitle = sanitizeString(input.title, BLUEPRINT_LIMITS.titleMaxLength);
      const safeThesis = sanitizeString(input.thesis, BLUEPRINT_LIMITS.thesisMaxLength);
      if (!safeTitle || !safeThesis) return;

      const path = `insightNotes/${noteId}`;
      try {
        await updateDoc(doc(db, 'insightNotes', noteId), {
          title: safeTitle,
          conviction: input.conviction,
          targetSpreadBps: clampNumber(
            Math.round(Number(input.targetSpreadBps)),
            BLUEPRINT_LIMITS.targetSpreadMin,
            BLUEPRINT_LIMITS.targetSpreadMax
          ),
          thesis: safeThesis,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, path);
      }
    },
    [user]
  );

  const deleteInsightNote = useCallback(
    async (noteId: string) => {
      if (!isFirebaseConfigured || !db || !user || !isValidBlueprintId(noteId)) return;
      const path = `insightNotes/${noteId}`;
      try {
        await deleteDoc(doc(db, 'insightNotes', noteId));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, path);
      }
    },
    [user]
  );

  const toggleWatchlist = useCallback(
    async (bondId: string) => {
      if (!isFirebaseConfigured || !db || !user || !isValidBlueprintId(bondId, BLUEPRINT_LIMITS.bondIdMaxLength)) return;
      const docId = `${user.uid}_${bondId}`;
      if (!isValidBlueprintId(docId)) return;
      const path = `watchlist/${docId}`;
      const existing = watchlistDocs.find((w) => w.bondId === bondId);
      try {
        if (existing) {
          await deleteDoc(doc(db, 'watchlist', existing.id));
        } else {
          await setDoc(doc(db, 'watchlist', docId), {
            ownerId: user.uid,
            bondId,
            addedAt: serverTimestamp(),
          });
        }
      } catch (err) {
        handleFirestoreError(
          err,
          existing ? OperationType.DELETE : OperationType.CREATE,
          path
        );
      }
    },
    [user, watchlistDocs]
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        isFirebaseConfigured,
        authReady,
        authBusy,
        authError,
        clearAuthError,
        signIn,
        signOut,
        updateDeskFocus,
        alertRules,
        alertEvents,
        insightNotes,
        watchlistIds,
        dataLoading,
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
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
