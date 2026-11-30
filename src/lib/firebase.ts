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

const firebaseConfig = {
  apiKey:
    (env.VITE_FIREBASE_API_KEY as string | undefined)?.trim() ||
    localConfig.apiKey?.trim() ||
    '',
  authDomain:
    (env.VITE_FIREBASE_AUTH_DOMAIN as string | undefined)?.trim() ||
    localConfig.authDomain?.trim() ||
    '',
  projectId:
    (env.VITE_FIREBASE_PROJECT_ID as string | undefined)?.trim() ||
    localConfig.projectId?.trim() ||
    '',
  storageBucket:
    (env.VITE_FIREBASE_STORAGE_BUCKET as string | undefined)?.trim() ||
    localConfig.storageBucket?.trim() ||
    '',
  messagingSenderId:
    (env.VITE_FIREBASE_MESSAGING_SENDER_ID as string | undefined)?.trim() ||
    localConfig.messagingSenderId?.trim() ||
    '',
  appId:
    (env.VITE_FIREBASE_APP_ID as string | undefined)?.trim() ||
    localConfig.appId?.trim() ||
    '',
};

const firestoreDatabaseId =
  (env.VITE_FIREBASE_DATABASE_ID as string | undefined)?.trim() ||
  localConfig.firestoreDatabaseId?.trim() ||
  '';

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
