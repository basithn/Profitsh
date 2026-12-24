import AsyncStorage from '@react-native-async-storage/async-storage';
import { FirebaseApp, getApps, initializeApp } from 'firebase/app';
import { Auth, getAuth, getReactNativePersistence, initializeAuth } from 'firebase/auth';
import { Platform } from 'react-native';
import { CloudConfig, readCloudConfig } from '../lib/cloud';

/**
 * The one Firebase app and sign-in for the whole app, shared by the cloud copy (cloud.ts) and
 * sign-up (account.ts), so the phone number is linked to the same user the cloud copy writes as.
 */

// Inlined by Expo at build time. Empty in builds without Firebase config: cloud copy and SMS sign-up stay off.
export const FIREBASE_CONFIG: CloudConfig | null = readCloudConfig({
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  databaseURL: process.env.EXPO_PUBLIC_FIREBASE_DATABASE_URL,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
});

let app: FirebaseApp | null = null;
let auth: Auth | null = null;

/** Starts Firebase on first use. Throws if this build has no Firebase config. */
export function firebase(): { app: FirebaseApp; auth: Auth; config: CloudConfig } {
  if (!FIREBASE_CONFIG) throw new Error('No Firebase config in this build');
  if (!app) app = getApps()[0] ?? initializeApp(FIREBASE_CONFIG);
  if (!auth) {
    auth =
      Platform.OS === 'web' || typeof getReactNativePersistence !== 'function'
        ? getAuth(app)
        : initializeAuth(app, { persistence: getReactNativePersistence(AsyncStorage) });
  }
  return { app, auth, config: FIREBASE_CONFIG };
}
