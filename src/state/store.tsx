import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';
import { demoState } from '../lib/demo';
import { translate, TKey } from '../lib/i18n';
import { normalizeState } from '../lib/persist';
import { emptyState, State } from '../lib/types';
import { Books } from './books';
import { cloud } from './cloud';

/** v1.0 kept everything under one AsyncStorage key. Read once to migrate, never written again. */
const LEGACY_KEY = 'profitsh:v1';

type Ctx = {
  state: State;
  update: (fn: (s: State) => State) => void;
  /**
   * Replace everything (restore from backup). Also the way out of a load error: the unreadable
   * files are moved aside (kept, not deleted) and the restored books are saved in their place.
   * Returns false if nothing was replaced (sample shop open, or the old files couldn't be moved).
   */
  replace: (s: State) => boolean;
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
  replace: () => false,
  loaded: false,
  saveError: false,
  loadError: false,
  t: (k, v) => translate('en', k, v),
  demo: false,
  startDemo: () => {},
  endDemo: () => {},
});

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<State>(emptyState());
  const [loaded, setLoaded] = useState(false);
  const [saveError, setSaveError] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const ref = useRef(state);
  const [books] = useState(() => new Books());
  const [demo, setDemo] = useState(false);
  const demoRef = useRef(false);
  /** The owner's own books, kept aside while the sample shop is showing. */
  const realRef = useRef(state);

  const persist = useCallback(
    (next: State) => {
      // Sample-shop changes are never saved, so they can't reach the owner's files.
      if (books.blocked || demoRef.current) return;
      books.save(next).then((ok) => {
        setSaveError(!ok);
        // Only what is safely on the phone goes to the cloud copy.
        if (ok) cloud.notify(next);
      });
    },
    [books],
  );

  useEffect(() => {
    (async () => {
      const res = books.load();
      if (res.kind === 'unreadable') {
        // Files exist but can't be read: show an error and never write over them.
        setLoadError(true);
        setLoaded(true);
        return;
      }
      let next: State | null = res.kind === 'ok' ? res.state : null;
      if (res.kind === 'empty') {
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
  }, [books, persist]);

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

  const replace = useCallback(
    (s: State) => {
      // Restore is never offered in the sample shop; if it were, it must not land in the owner's files.
      if (demoRef.current) return false;
      if (books.blocked) {
        // Saved books couldn't be read. Keep them in a side folder, then save the restored books.
        if (!books.unblock(Date.now())) return false;
        setLoadError(false);
      }
      ref.current = s;
      realRef.current = s;
      setState(s);
      persist(s);
      return true;
    },
    [books, persist],
  );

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
