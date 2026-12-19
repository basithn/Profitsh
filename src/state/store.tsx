import AsyncStorage from '@react-native-async-storage/async-storage';
import { Directory, File, Paths } from 'expo-file-system';
import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';
import { demoState } from '../lib/demo';
import { translate, TKey } from '../lib/i18n';
import { fromChunks, isChunkName, normalizeState, toChunks } from '../lib/persist';
import { emptyState, State } from '../lib/types';
import { cloud } from './cloud';

/** v1.0 kept everything under one AsyncStorage key. Read once to migrate, never written again. */
const LEGACY_KEY = 'profitsh:v1';
const DIR = 'profitsh-data';

type Ctx = {
  state: State;
  update: (fn: (s: State) => State) => void;
  /** Replace everything (restore from backup). */
  replace: (s: State) => void;
  loaded: boolean;
  /** A write to the phone failed; the latest change may not survive a restart. */
  saveError: boolean;
  /** Saved books exist but could not be read; writing is blocked so nothing gets overwritten. */
  loadError: boolean;
  t: (key: TKey, vars?: Record<string, string | number>) => string;
  /** Showing the sample shop. Its books live in memory only; nothing is written to the phone. */
  demo: boolean;
  startDemo: () => void;
  endDemo: () => void;
};
const StoreCtx = createContext<Ctx>({
  state: emptyState(),
  update: () => {},
  replace: () => {},
  loaded: false,
  saveError: false,
  loadError: false,
  t: (k, v) => translate('en', k, v),
  demo: false,
  startDemo: () => {},
  endDemo: () => {},
});

const dataDir = () => new Directory(Paths.document, DIR);

function readFiles(): Record<string, string> {
  const dir = dataDir();
  if (!dir.exists) return {};
  const out: Record<string, string> = {};
  for (const f of dir.list()) if (f instanceof File && isChunkName(f.name)) out[f.name] = f.textSync();
  return out;
}

/** Write via a temp file and move it into place, so a crash mid-write can't leave a half-written file. */
async function writeFile(name: string, text: string) {
  const dir = dataDir();
  if (!dir.exists) dir.create({ intermediates: true });
  const tmp = new File(dir, `${name}.tmp`);
  await tmp.write(text);
  await tmp.move(new File(dir, name), { overwrite: true });
}

function removeFile(name: string) {
  const f = new File(dataDir(), name);
  if (f.exists) f.delete();
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<State>(emptyState());
  const [loaded, setLoaded] = useState(false);
  const [saveError, setSaveError] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const ref = useRef(state);
  const blocked = useRef(false);
  const [demo, setDemo] = useState(false);
  const demoRef = useRef(false);
  /** The owner's own books, kept aside while the sample shop is showing. */
  const realRef = useRef(state);
  const written = useRef<Record<string, string>>({});
  const queue = useRef<Promise<void>>(Promise.resolve());

  const persist = useCallback((next: State) => {
    // Sample-shop changes are never saved, so they can't reach the owner's files.
    if (blocked.current || demoRef.current) return;
    // One write at a time, so two quick saves can't interleave.
    queue.current = queue.current.then(async () => {
      try {
        const chunks = toChunks(next);
        for (const [name, text] of Object.entries(chunks))
          if (written.current[name] !== text) {
            await writeFile(name, text);
            written.current[name] = text;
          }
        for (const name of Object.keys(written.current))
          if (!(name in chunks)) {
            removeFile(name);
            delete written.current[name];
          }
        setSaveError(false);
        // Only what is safely on the phone goes to the cloud copy.
        cloud.notify(next);
      } catch {
        setSaveError(true);
      }
    });
  }, []);

  useEffect(() => {
    (async () => {
      let next: State | null = null;
      let files: Record<string, string> = {};
      try {
        files = readFiles();
        next = fromChunks(files);
        if (!next && Object.keys(files).length > 0) throw new Error('core file missing');
        if (next) written.current = files;
      } catch {
        // Files exist but can't be read: show an error and never write over them.
        blocked.current = true;
        setLoadError(true);
        setLoaded(true);
        return;
      }
      if (!next && Object.keys(files).length === 0) {
        // First run of v1.1: bring over v1.0 data if there is any.
        try {
          const raw = await AsyncStorage.getItem(LEGACY_KEY);
          if (raw) next = normalizeState(JSON.parse(raw));
        } catch {
          next = null;
        }
        if (next) persist(next);
      } else if (next) cloud.notify(next);
      if (next) {
        ref.current = next;
        realRef.current = next;
        setState(next);
      }
      setLoaded(true);
      // Web preview only (screenshots, demos): open the sample shop with ?demo=1.
      if (Platform.OS === 'web' && typeof window !== 'undefined' && /[?&]demo=1\b/.test(window.location.search))
        startDemoRef.current();
    })();
  }, [persist]);

  const update = useCallback(
    (fn: (s: State) => State) => {
      const next = fn(ref.current);
      if (next === ref.current) return;
      ref.current = next;
      if (!demoRef.current) realRef.current = next;
      setState(next);
      persist(next);
    },
    [persist],
  );

  const replace = useCallback((s: State) => update(() => s), [update]);

  const startDemo = useCallback(() => {
    if (demoRef.current) return;
    demoRef.current = true;
    // Same language and price settings as the owner's own books.
    const d = demoState(Date.now(), { settings: realRef.current.settings });
    ref.current = d;
    setState(d);
    setDemo(true);
  }, []);
  const startDemoRef = useRef(startDemo);

  const endDemo = useCallback(() => {
    if (!demoRef.current) return;
    ref.current = realRef.current;
    setState(realRef.current);
    demoRef.current = false;
    setDemo(false);
  }, []);

  const lang = state.settings.language;
  const t = useCallback((key: TKey, vars?: Record<string, string | number>) => translate(lang, key, vars), [lang]);

  return (
    <StoreCtx.Provider value={{ state, update, replace, loaded, saveError, loadError, t, demo, startDemo, endDemo }}>{children}</StoreCtx.Provider>
  );
}

export const useStore = () => useContext(StoreCtx);
