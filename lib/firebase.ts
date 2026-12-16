import { getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import { getAuth, type Auth } from 'firebase/auth';
import {
  getFirestore,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  type Firestore,
} from 'firebase/firestore';
import type { FirebaseConfig } from './types';

let app: FirebaseApp | null = null;
let db: Firestore | null = null;

function getApp(config: FirebaseConfig): FirebaseApp {
  if (!app) app = getApps()[0] ?? initializeApp(config);
  return app;
}

export function getFirebaseAuth(config: FirebaseConfig): Auth {
  return getAuth(getApp(config));
}

export function getDb(config: FirebaseConfig): Firestore {
  if (db) return db;
  try {
    // Cache local: el dashboard abre al instante y funciona sin conexion.
    db = initializeFirestore(getApp(config), {
      localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
    });
  } catch {
    db = getFirestore(getApp(config));
  }
  return db;
}
