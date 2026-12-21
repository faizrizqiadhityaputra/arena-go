import { getApp, getApps, initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import {
  Firestore,
  getFirestore,
  initializeFirestore,
} from 'firebase/firestore';

export const firebaseConfig = {
  apiKey: 'AIzaSyB6eEUX0M-k1YEsiLOdU-DWUOfWEqhtU2E',
  authDomain: 'arenago-8cfc7.firebaseapp.com',
  projectId: 'arenago-8cfc7',
  storageBucket: 'arenago-8cfc7.firebasestorage.app',
  messagingSenderId: '238606193276',
  appId: '1:238606193276:web:6dc198da8ac2db4dc4aff9',
  measurementId: 'G-LNZBNMH70H',
};

export const app =
  getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();

export const auth = getAuth(app);

let firestoreInstance: Firestore;
try {
  firestoreInstance = initializeFirestore(app, {
    experimentalForceLongPolling: true,
  });
} catch {
  firestoreInstance = getFirestore(app);
}

export const db = firestoreInstance;

export const FEATURES_COLLECTION = 'arenago_features';
