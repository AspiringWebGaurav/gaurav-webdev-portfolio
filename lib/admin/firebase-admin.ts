import type { App } from "firebase-admin/app";
import type { Firestore } from "firebase-admin/firestore";
import type { Database } from "firebase-admin/database";
import type { Storage } from "firebase-admin/storage";

interface FirebaseAdminCache {
  app: App | null;
  firestore: Firestore | null;
  db: Database | null;
  storage: Storage | null;
}

const adminGlobal = globalThis as unknown as {
  __gpFirebaseAdminCache?: FirebaseAdminCache;
};

const cache: FirebaseAdminCache = adminGlobal.__gpFirebaseAdminCache ?? {
  app: null,
  firestore: null,
  db: null,
  storage: null,
};
adminGlobal.__gpFirebaseAdminCache = cache;

export function getAdminApp(): App | null {
  if (cache.app) return cache.app;

  // Lazy-require only firebase-admin/app so RTDB-only routes skip loading Firestore gRPC & Storage
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { getApps, initializeApp, cert } = require("firebase-admin/app") as typeof import("firebase-admin/app");

  const existingApps = getApps();
  if (existingApps.length > 0) {
    cache.app = existingApps[0];
    return cache.app;
  }

  const projectId = process.env.FIREBASE_ADMIN_PROJECT_ID || process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_ADMIN_CLIENT_EMAIL;
  let privateKey = process.env.FIREBASE_ADMIN_PRIVATE_KEY;

  if (projectId && clientEmail && privateKey) {
    try {
      privateKey = privateKey.replace(/\\n/g, "\n");
      cache.app = initializeApp({
        credential: cert({
          projectId,
          clientEmail,
          privateKey,
        }),
        databaseURL: process.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL || process.env.FIREBASE_DATABASE_URL,
        storageBucket:
          process.env.FIREBASE_ADMIN_STORAGE_BUCKET ||
          process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET ||
          "gaurav-portfolio-improved.firebasestorage.app",
      });
      return cache.app;
    } catch (err) {
      console.warn("Firebase Admin App Init Note:", err);
      return null;
    }
  }

  return null;
}

export function getAdminFirestore(): Firestore | null {
  if (cache.firestore) return cache.firestore;
  const app = getAdminApp();
  if (!app) return null;

  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { getFirestore } = require("firebase-admin/firestore") as typeof import("firebase-admin/firestore");
  const db = getFirestore(app);
  try {
    db.settings({ ignoreUndefinedProperties: true });
  } catch {
    // ignore if already configured
  }
  cache.firestore = db;
  return cache.firestore;
}

export function getAdminDb(): Database | null {
  if (cache.db) return cache.db;
  const app = getAdminApp();
  if (!app) return null;

  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { getDatabase } = require("firebase-admin/database") as typeof import("firebase-admin/database");
  cache.db = getDatabase(app);
  return cache.db;
}

export function getAdminStorage(): Storage | null {
  if (cache.storage) return cache.storage;
  const app = getAdminApp();
  if (!app) return null;

  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { getStorage } = require("firebase-admin/storage") as typeof import("firebase-admin/storage");
  cache.storage = getStorage(app);
  return cache.storage;
}
