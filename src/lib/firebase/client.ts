import { initializeApp, getApps, getApp, type FirebaseApp } from "firebase/app";
import {
  getAuth,
  connectAuthEmulator,
  browserLocalPersistence,
  setPersistence,
  type Auth,
} from "firebase/auth";
import {
  getFirestore,
  connectFirestoreEmulator,
  type Firestore,
} from "firebase/firestore";
import {
  getStorage,
  connectStorageEmulator,
  type FirebaseStorage,
} from "firebase/storage";
import {
  getFunctions,
  connectFunctionsEmulator,
  type Functions,
} from "firebase/functions";
import { getFirebaseConfigStatus } from "@/config/college";

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  measurementId: process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID,
};

let appInstance: FirebaseApp | null = null;
let authInstance: Auth | null = null;
let dbInstance: Firestore | null = null;
let storageInstance: FirebaseStorage | null = null;
let functionsInstance: Functions | null = null;
let emulatorsConnected = false;

export function getFirebaseApp(): FirebaseApp | null {
  const status = getFirebaseConfigStatus();
  if (!status.isConfigured && !status.useEmulators) {
    return null;
  }

  if (appInstance) return appInstance;

  if (getApps().length > 0) {
    appInstance = getApp();
    return appInstance;
  }

  const effectiveConfig = status.isConfigured
    ? firebaseConfig
    : {
        apiKey: "demo-emulator-api-key",
        authDomain: "localhost",
        projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "college-web-app-dev",
        storageBucket: "college-web-app-dev.appspot.com",
        messagingSenderId: "000000000000",
        appId: "1:000000000000:web:localemulator",
      };

  appInstance = initializeApp(effectiveConfig);
  return appInstance;
}

function ensureEmulatorsConnected(
  auth: Auth,
  db: Firestore,
  storage: FirebaseStorage,
  functions: Functions
): void {
  if (emulatorsConnected) return;
  const status = getFirebaseConfigStatus();
  if (!status.useEmulators || typeof window === "undefined") return;

  connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
  connectFirestoreEmulator(db, "127.0.0.1", 8080);
  connectStorageEmulator(storage, "127.0.0.1", 9199);
  connectFunctionsEmulator(functions, "127.0.0.1", 5001);
  emulatorsConnected = true;
}

export function getFirebaseServices(): {
  app: FirebaseApp;
  auth: Auth;
  db: Firestore;
  storage: FirebaseStorage;
  functions: Functions;
} | null {
  const app = getFirebaseApp();
  if (!app) return null;

  if (!authInstance) {
    authInstance = getAuth(app);
    if (typeof window !== "undefined") {
      setPersistence(authInstance, browserLocalPersistence).catch(() => {
        // Fallback to default persistence if storage is restricted
      });
    }
  }
  if (!dbInstance) dbInstance = getFirestore(app);
  if (!storageInstance) storageInstance = getStorage(app);
  if (!functionsInstance) functionsInstance = getFunctions(app);

  ensureEmulatorsConnected(authInstance, dbInstance, storageInstance, functionsInstance);

  return {
    app,
    auth: authInstance,
    db: dbInstance,
    storage: storageInstance,
    functions: functionsInstance,
  };
}

export { firebaseConfig };

