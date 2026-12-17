import AsyncStorage from '@react-native-async-storage/async-storage';
import { Directory, File, Paths } from 'expo-file-system';
import { FirebaseApp, getApps, initializeApp } from 'firebase/app';
import {
  Auth,
  getAuth,
  getReactNativePersistence,
  initializeAuth,
  onAuthStateChanged,
  signInAnonymously,
  User,
} from 'firebase/auth';
import { Database, getDatabase, onValue, ref, serverTimestamp, update } from 'firebase/database';
import { useSyncExternalStore } from 'react';
import { AppState, Platform } from 'react-native';
import { applySent, batchChanges, cloudPaths, CloudConfig, diffPaths, readCloudConfig } from '../lib/cloud';
import { State } from '../lib/types';
import appJson from '../../app.json';

/**
 * One-way cloud copy of the books in Firebase Realtime Database.
 * The store hands over a state only after it has been written to the phone's files,
 * so anything that is never saved (the Sample shop, a blocked load) never reaches the cloud.
 */

// Inlined by Expo at build time. Empty in builds without Firebase config: sync stays off.
const CONFIG: CloudConfig | null = readCloudConfig({
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  databaseURL: process.env.EXPO_PUBLIC_FIREBASE_DATABASE_URL,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
});

export type CloudPhase = 'off' | 'connecting' | 'offline' | 'sending' | 'synced' | 'error';
export type CloudStatus = {
  phase: CloudPhase;
  /** Firebase user id = the folder name under shops/ in the console. */
  uid: string | null;
  /** Last time the cloud confirmed it had everything (phone time, ms). */
  lastSyncedAt: number;
  error: string | null;
};

const SENT_FILE = 'cloud-sent.json';
const DEBOUNCE_MS = 3000;
const RETRY_MS = 60_000;
const MAX_RETRY_MS = 10 * 60_000;
const APP_VERSION = appJson.expo.version;

type Sent = { uid: string; lastSyncedAt: number; paths: Record<string, string> };

function sentFile() {
  return new File(new Directory(Paths.document, 'profitsh-data'), SENT_FILE);
}

function readSent(): Sent | null {
  try {
    const f = sentFile();
    if (!f.exists) return null;
    const o = JSON.parse(f.textSync());
    return o && typeof o.uid === 'string' && o.paths && typeof o.paths === 'object' ? o : null;
  } catch {
    return null;
  }
}

async function writeSent(s: Sent) {
  const f = sentFile();
  const dir = new Directory(Paths.document, 'profitsh-data');
  if (!dir.exists) dir.create({ intermediates: true });
  const tmp = new File(dir, `${SENT_FILE}.tmp`);
  await tmp.write(JSON.stringify(s));
  await tmp.move(f, { overwrite: true });
}

function explain(e: unknown): string {
  const code = (e as { code?: string })?.code ?? '';
  const msg = String((e as { message?: string })?.message ?? e);
  if (/admin-restricted|operation-not-allowed/.test(code)) return 'Anonymous sign-in is off in the Firebase console.';
  if (/PERMISSION_DENIED|permission[_ ]denied/i.test(code + msg)) return 'Firebase refused the data. Check the database rules.';
  if (/network/i.test(code + msg)) return 'No internet.';
  if (/api-key|invalid-api-key/i.test(code)) return 'The Firebase API key in this build is wrong.';
  return msg.slice(0, 160);
}

class CloudSync {
  private status: CloudStatus = { phase: CONFIG ? 'connecting' : 'off', uid: null, lastSyncedAt: 0, error: null };
  private listeners = new Set<() => void>();
  private started = false;
  private app: FirebaseApp | null = null;
  private auth: Auth | null = null;
  private db: Database | null = null;
  private user: User | null = null;
  private connected = false;
  private latest: State | null = null;
  private sent: Sent | null = null;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private running = false;
  private again = false;
  private signingIn = false;
  private retryMs = RETRY_MS;

  readonly enabled = CONFIG !== null;

  getStatus = () => this.status;

  subscribe = (fn: () => void) => {
    this.listeners.add(fn);
    return () => {
      this.listeners.delete(fn);
    };
  };

  private set(p: Partial<CloudStatus>) {
    this.status = { ...this.status, ...p };
    this.listeners.forEach((fn) => fn());
  }

  /** Called by the store after a state has been written to the phone. */
  notify(s: State) {
    if (!CONFIG) return;
    this.latest = s;
    this.start();
    this.schedule(DEBOUNCE_MS);
  }

  /** Forget what the cloud has and upload everything again (e.g. after deleting data in the console). */
  resendAll() {
    if (!CONFIG || !this.sent) return;
    this.sent = { ...this.sent, paths: {} };
    this.schedule(0);
  }

  private start() {
    if (this.started || !CONFIG) return;
    this.started = true;
    try {
      this.sent = readSent();
      if (this.sent) this.set({ lastSyncedAt: this.sent.lastSyncedAt });
      this.app = getApps()[0] ?? initializeApp(CONFIG);
      this.auth =
        Platform.OS === 'web' || typeof getReactNativePersistence !== 'function'
          ? getAuth(this.app)
          : initializeAuth(this.app, { persistence: getReactNativePersistence(AsyncStorage) });
      this.db = getDatabase(this.app, CONFIG.databaseURL);
    } catch (e) {
      this.set({ phase: 'error', error: explain(e) });
      return;
    }
    onAuthStateChanged(this.auth, (u) => {
      this.user = u;
      this.set({ uid: u?.uid ?? null });
      if (u) this.schedule(0);
      else this.signIn();
    });
    onValue(ref(this.db, '.info/connected'), (snap) => {
      this.connected = snap.val() === true;
      if (this.connected) {
        if (!this.user) this.signIn();
        this.schedule(500);
      } else if (this.status.phase !== 'error') this.set({ phase: 'offline' });
    });
    AppState.addEventListener('change', (st) => {
      if (st === 'active') this.schedule(0);
    });
  }

  private async signIn() {
    if (!this.auth || this.user || this.signingIn) return;
    this.signingIn = true;
    try {
      await signInAnonymously(this.auth);
    } catch (e) {
      this.set({ phase: this.connected ? 'error' : 'offline', error: explain(e) });
      this.schedule(RETRY_MS);
    } finally {
      this.signingIn = false;
    }
  }

  private schedule(ms: number) {
    if (this.timer) clearTimeout(this.timer);
    this.timer = setTimeout(() => {
      this.timer = null;
      void this.run();
    }, ms);
  }

  private async run() {
    if (this.running) {
      this.again = true;
      return;
    }
    if (!this.db || !this.latest) return;
    if (!this.user) {
      void this.signIn();
      return;
    }
    const uid = this.user.uid;
    this.running = true;
    this.again = false;
    try {
      if (!this.sent || this.sent.uid !== uid) this.sent = { uid, lastSyncedAt: 0, paths: {} };
      const changes = diffPaths(this.sent.paths, cloudPaths(this.latest));
      if (changes.length) {
        this.set({ phase: this.connected ? 'sending' : 'offline', error: null });
        for (const batch of batchChanges(changes)) {
          const body: Record<string, unknown> = {
            'meta/appVersion': APP_VERSION,
            'meta/platform': Platform.OS,
            'meta/model': String((Platform.constants as { Model?: string })?.Model ?? ''),
            'meta/lastSyncAt': serverTimestamp(),
            'meta/lastSyncAtPhone': Date.now(),
          };
          for (const c of batch) body[c.path] = c.value;
          // While offline, Firebase holds this until the connection is back.
          await update(ref(this.db, `shops/${uid}`), body);
          this.sent = { uid, lastSyncedAt: Date.now(), paths: applySent(this.sent.paths, batch) };
          await writeSent(this.sent).catch(() => {});
        }
      }
      this.set({ phase: 'synced', error: null, lastSyncedAt: this.sent.lastSyncedAt || Date.now() });
      this.retryMs = RETRY_MS;
    } catch (e) {
      this.set({ phase: 'error', error: explain(e) });
      // Try again later, waiting longer each time (1, 2, 4 ... up to 10 minutes).
      this.schedule(this.retryMs);
      this.retryMs = Math.min(this.retryMs * 2, MAX_RETRY_MS);
    } finally {
      this.running = false;
      if (this.again) this.schedule(DEBOUNCE_MS);
    }
  }
}

export const cloud = new CloudSync();

export const useCloudStatus = () => useSyncExternalStore(cloud.subscribe, cloud.getStatus);
