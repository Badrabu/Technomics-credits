import { initializeApp, type FirebaseApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  type Auth,
} from 'firebase/auth';
import {
  doc,
  getDocFromServer,
  getFirestore,
  type Firestore,
} from 'firebase/firestore';

interface LocalFirebaseConfig {
  apiKey?: string;
  authDomain?: string;
  projectId?: string;
  storageBucket?: string;
  messagingSenderId?: string;
  appId?: string;
  firestoreDatabaseId?: string;
}

const localConfigModules = import.meta.glob<{ default?: LocalFirebaseConfig }>(
  '../../firebase-applet-config.json',
  { eager: true }
);
const rawLocalConfig: LocalFirebaseConfig =
  Object.values(localConfigModules)[0]?.default ?? {};
const localConfig: LocalFirebaseConfig =
  rawLocalConfig.projectId && rawLocalConfig.projectId !== 'remixed-project-id'
    ? rawLocalConfig
    : {};

const env = import.meta.env;

const cleanEnv = (val: unknown): string =>
  typeof val === 'string' ? val.trim().replace(/^["']|["']$/g, '') : '';

const envConfig = {
  apiKey: cleanEnv(env.VITE_FIREBASE_API_KEY),
  authDomain: cleanEnv(env.VITE_FIREBASE_AUTH_DOMAIN),
  projectId: cleanEnv(env.VITE_FIREBASE_PROJECT_ID),
  storageBucket: cleanEnv(env.VITE_FIREBASE_STORAGE_BUCKET),
  messagingSenderId: cleanEnv(env.VITE_FIREBASE_MESSAGING_SENDER_ID),
  appId: cleanEnv(env.VITE_FIREBASE_APP_ID),
  databaseId: cleanEnv(env.VITE_FIREBASE_DATABASE_ID),
};

const hasLocalConfig = Boolean(
  localConfig.apiKey?.trim() && localConfig.projectId?.trim() && localConfig.appId?.trim()
);
const hasEnvConfig = Boolean(envConfig.apiKey && envConfig.projectId && envConfig.appId);

// Use the provisioned firebase-applet-config.json when present locally (AI Studio preview; gitignored for GitHub).
// On external deployments (Cloudflare Pages), firebase-applet-config.json is absent, so VITE_FIREBASE_* takes over cleanly.
const firebaseConfig = hasLocalConfig
  ? {
      apiKey: localConfig.apiKey!.trim(),
      authDomain: localConfig.authDomain?.trim() || '',
      projectId: localConfig.projectId!.trim(),
      storageBucket: localConfig.storageBucket?.trim() || '',
      messagingSenderId: localConfig.messagingSenderId?.trim() || '',
      appId: localConfig.appId!.trim(),
    }
  : hasEnvConfig
  ? {
      apiKey: envConfig.apiKey,
      authDomain: envConfig.authDomain,
      projectId: envConfig.projectId,
      storageBucket: envConfig.storageBucket,
      messagingSenderId: envConfig.messagingSenderId,
      appId: envConfig.appId,
    }
  : {
      apiKey: '',
      authDomain: '',
      projectId: '',
      storageBucket: '',
      messagingSenderId: '',
      appId: '',
    };

const rawDatabaseId = hasLocalConfig
  ? localConfig.firestoreDatabaseId?.trim() || ''
  : hasEnvConfig
  ? envConfig.databaseId
  : '';

// Firestore named database IDs must be strictly lowercase (4-63 chars).
// Ignore empty, "(default)", "default", or accidentally pasted GA measurement IDs (e.g. "G-XXXXXXXXXX").
const VALID_NAMED_DB_REGEX = /^[a-z][a-z0-9-]{2,62}[a-z0-9]$/;
const firestoreDatabaseId =
  rawDatabaseId &&
  rawDatabaseId !== '(default)' &&
  rawDatabaseId !== 'default' &&
  VALID_NAMED_DB_REGEX.test(rawDatabaseId)
    ? rawDatabaseId
    : undefined;

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey && firebaseConfig.projectId && firebaseConfig.appId
);

let app: FirebaseApp | null = null;
let db: Firestore | null = null;
let auth: Auth | null = null;
let googleProvider: GoogleAuthProvider | null = null;

if (isFirebaseConfigured) {
  app = initializeApp(firebaseConfig);
  db = firestoreDatabaseId ? getFirestore(app, firestoreDatabaseId) : getFirestore(app);
  auth = getAuth(app);
  googleProvider = new GoogleAuthProvider();
  googleProvider.setCustomParameters({ prompt: 'select_account' });
}

export { app, auth, db, googleProvider };

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const currentUser = auth?.currentUser;
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: currentUser?.uid,
      email: currentUser?.email,
      emailVerified: currentUser?.emailVerified,
      isAnonymous: currentUser?.isAnonymous,
      tenantId: currentUser?.tenantId,
      providerInfo:
        currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Verbatim blueprint constraints synchronized with firebase-blueprint.json & firestore.rules
export const BLUEPRINT_LIMITS = {
  idPattern: /^[a-zA-Z0-9_-]+$/,
  idMaxLength: 128,
  bondIdMaxLength: 64,
  displayNameMaxLength: 100,
  emailMaxLength: 254,
  bondLabelMaxLength: 120,
  bondIssuerMaxLength: 120,
  headlineMaxLength: 200,
  metricLabelMaxLength: 64,
  titleMaxLength: 140,
  thesisMaxLength: 2500,
  thresholdMin: -5000,
  thresholdMax: 10000,
  targetSpreadMin: 0,
  targetSpreadMax: 5000,
} as const;

export function sanitizeString(value: string, maxLength: number): string {
  return value.trim().slice(0, maxLength);
}

export function isValidBlueprintId(
  value: string,
  maxLength: number = BLUEPRINT_LIMITS.idMaxLength
): boolean {
  return (
    value.length >= 1 &&
    value.length <= maxLength &&
    BLUEPRINT_LIMITS.idPattern.test(value)
  );
}

export async function signInWithGoogle() {
  if (!auth || !googleProvider) {
    throw new Error('Firebase authentication is not configured for this deployment.');
  }
  return signInWithPopup(auth, googleProvider);
}

export async function signOutUser() {
  if (!auth) return;
  return signOut(auth);
}

async function testConnection() {
  if (!db) return;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

if (isFirebaseConfigured) {
  void testConnection();
}
