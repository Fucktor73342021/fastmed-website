/**
 * Firebase Singleton — client-side, crash-safe initialization.
 *
 * Explicitly imports side-effect modules (`firebase/auth`, `firebase/firestore`)
 * and wraps service resolution in try/catch so no transient browser or bundler
 * quirk ever takes down the entire React error boundary on public routes.
 */
import { initializeApp, getApps, getApp, type FirebaseApp } from 'firebase/app';
import { getFirestore, type Firestore } from 'firebase/firestore';
import { getAuth, type Auth } from 'firebase/auth';

const firebaseConfig = {
  apiKey:            process.env.NEXT_PUBLIC_FIREBASE_API_KEY     || 'AIzaSyCxuP9VVBeMq-9tIgq_fh_PIDNpK6GIoxY',
  authDomain:        process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || 'medicine-app-2673c.firebaseapp.com',
  projectId:         process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID  || 'medicine-app-2673c',
  storageBucket:     process.env.NEXT_PUBLIC_FIREBASE_STORAGE     || 'medicine-app-2673c.firebasestorage.app',
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_SENDER_ID   || '695143432697',
  appId:             process.env.NEXT_PUBLIC_FIREBASE_APP_ID      || '1:695143432697:web:7ab47a0aff1afe77736979',
};

const isClient = typeof window !== 'undefined';

let appInstance: FirebaseApp | null = null;
let dbInstance: Firestore | null = null;
let authInstance: Auth | null = null;

if (isClient) {
  try {
    appInstance = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
  } catch (err) {
    console.warn('[Firebase] App init skipped:', err instanceof Error ? err.message : err);
  }

  if (appInstance) {
    try {
      dbInstance = getFirestore(appInstance);
    } catch (err) {
      console.warn('[Firebase] Firestore unavailable:', err instanceof Error ? err.message : err);
      dbInstance = null;
    }

    try {
      authInstance = getAuth(appInstance);
    } catch (err) {
      console.warn('[Firebase] Auth unavailable:', err instanceof Error ? err.message : err);
      authInstance = null;
    }
  }
}

export const db: Firestore | null = dbInstance;
export const auth: Auth | null = authInstance;

export default appInstance;
