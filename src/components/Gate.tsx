import * as LocalAuthentication from 'expo-local-authentication';
import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AppState, Image, Linking, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Account, lockMode, needsSignUp, relockAfter, RESEND_AFTER_S, resendWait, showPhone, signUpError, toCode, toIndianMobile, unlockOutcome } from '../lib/account';
import { LANGS, TKey } from '../lib/i18n';
import { canSignUp, clearPending, confirmCode, readAccount, readPending, sendCode, SignUpError, TEST_CODE, TEST_SIGNUP, writePending } from '../state/account';
import { useStore } from '../state/store';
import Recaptcha from './Recaptcha';
import appJson from '../../app.json';
import { Banner, Btn, C, Seg } from './ui';

/**
 * Sign-up and screen lock, in front of the whole app.
 * - First open: sign up once with the mobile number and a 6-digit SMS code (skipped in builds
 *   without Firebase config). "Later" appears if the code can't be sent, so a shop is never stuck.
 * - Every open after that, and on coming back after RELOCK_AFTER_MS in the background: the phone's
 *   own unlock prompt (fingerprint, face, or the phone's PIN / pattern / password).
 * - Phone with no screen lock: the app opens, with a reminder banner to set one.
 * Rules are in src/lib/account.ts.
 */

type GateInfo = { account: Account | null; noLock: boolean; openLockSettings: () => void; startSignUp: () => void };
const GateCtx = createContext<GateInfo>({ account: null, noLock: false, openLockSettings: () => {}, startSignUp: () => {} });
export const useGate = () => useContext(GateCtx);

type Phase = 'checking' | 'locked' | 'open';

const log = (m: string) => console.info(`Profitsh gate: ${m}`);

/** Which build is installed (version, versionCode and commit), so a screenshot shows it. */
const BUILD_LABEL = `Profitsh ${appJson.expo.version} (${appJson.expo.android.versionCode})${process.env.EXPO_PUBLIC_BUILD_SHA ? ` · ${process.env.EXPO_PUBLIC_BUILD_SHA.slice(0, 7)}` : ''}`;

async function lockLevel(): Promise<number | null> {
  try {
    return await LocalAuthentication.getEnrolledLevelAsync();
  } catch {
    return null;
  }
}

function openLockSettings() {
  Linking.sendIntent('android.settings.SECURITY_SETTINGS').catch(() => Linking.openSettings().catch(() => {}));
}

export default function Gate({ children }: { children: React.ReactNode }) {
  const { loaded, t } = useStore();
  const [account, setAccount] = useState<Account | null>(() => readAccount());
  const [later, setLater] = useState(false);
  const [phase, setPhase] = useState<Phase>('checking');
  const [noLock, setNoLock] = useState(false);
  const [wait, setWait] = useState(false);
  /** Sign-up opened from Accounts (after Later): Later goes straight back to the app, no new unlock. */
  const [fromInside, setFromInside] = useState(false);
  const prompting = useRef(false);
  const phaseRef = useRef(phase);
  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);
  const awaySince = useRef<number | null>(null);
  // The prompt's text, read when it is shown, so a re-render never brings up a second prompt.
  const tRef = useRef(t);
  useEffect(() => {
    tRef.current = t;
  }, [t]);

  const signUp = needsSignUp(account, canSignUp, later);

  const unlock = useCallback(async () => {
    if (prompting.current) return;
    prompting.current = true;
    try {
      const r = await LocalAuthentication.authenticateAsync({ promptMessage: tRef.current('lockPrompt'), disableDeviceFallback: false });
      const out = unlockOutcome(r);
      setWait(false);
      log(`unlock ${out}${r.success ? '' : ` (${r.error})`}`);
      if (out === 'open') setPhase('open');
      else if (out === 'noLock') {
        setNoLock(true);
        setPhase('open');
      } else setWait(out === 'wait');
    } catch (e) {
      log(`unlock failed: ${String(e)}`);
    } finally {
      prompting.current = false;
    }
  }, []);

  /** Decide between the unlock prompt and opening with the no-lock reminder. */
  const lockOrOpen = useCallback(async () => {
    const mode = lockMode(await lockLevel());
    log(`screen lock ${mode === 'prompt' ? 'set' : 'not set'}`);
    if (mode === 'noLock') {
      setNoLock(true);
      setPhase('open');
    } else {
      setNoLock(false);
      setPhase('locked');
    }
  }, []);

  // First decision on open, once the books (and with them the owner's language) are loaded:
  // sign-up if needed (drawn straight from `signUp` below), otherwise the lock or open.
  const showSignUp = phase === 'checking' && loaded && signUp;
  useEffect(() => {
    if (phase !== 'checking' || !loaded) return;
    if (signUp) {
      log('sign-up');
      return;
    }
    const id = setTimeout(() => void lockOrOpen(), 0);
    return () => clearTimeout(id);
  }, [phase, loaded, signUp, lockOrOpen]);

  // Show the phone's prompt as soon as the lock screen is up.
  useEffect(() => {
    if (phase !== 'locked') return;
    const id = setTimeout(() => void unlock(), 0);
    return () => clearTimeout(id);
  }, [phase, unlock]);

  // Lock again after a long time away; notice a screen lock set (or removed) in the phone's settings.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (st) => {
      if (st === 'background') awaySince.current = Date.now();
      if (st !== 'active') return;
      const away = awaySince.current === null ? 0 : Date.now() - awaySince.current;
      awaySince.current = null;
      if (phaseRef.current !== 'open' || prompting.current) return;
      void lockLevel().then((level) => {
        const mode = lockMode(level);
        setNoLock(mode === 'noLock');
        if (mode === 'prompt' && relockAfter(away)) {
          log(`locked again after ${Math.round(away / 1000)} s away`);
          setPhase('locked');
        }
      });
    });
    return () => sub.remove();
  }, []);

  const startSignUp = useCallback(() => {
    log('sign-up from Accounts');
    setFromInside(true);
    setLater(false);
    setPhase('checking');
  }, []);
  const info: GateInfo = { account, noLock, openLockSettings, startSignUp };
  return (
    <GateCtx.Provider value={info}>
      {phase === 'open' ? (
        children
      ) : showSignUp ? (
        <SignUp
          onDone={(a) => {
            log('signed up');
            setAccount(a);
            // The owner has just proved who they are; the screen lock applies from the next open.
            void lockLevel().then((l) => setNoLock(lockMode(l) === 'noLock'));
            setPhase('open');
          }}
          onLater={() => {
            log('sign-up later');
            setLater(true);
            if (fromInside) setPhase('open');
          }}
        />
      ) : phase === 'locked' ? (
        <Locked wait={wait} onUnlock={unlock} />
      ) : (
        <View style={s.root} />
      )}
    </GateCtx.Provider>
  );
}

function Locked({ wait, onUnlock }: { wait: boolean; onUnlock: () => void }) {
  const { t } = useStore();
  const insets = useSafeAreaInsets();
  return (
    <View style={[s.root, s.center, { paddingTop: insets.top, paddingBottom: insets.bottom + 16 }]}>
      <Image source={require('../../assets/splash-icon.png')} style={{ width: 160, height: 160 }} resizeMode="contain" />
      <Text style={s.lockTitle}>{t('lockTitle')}</Text>
      <Text style={s.lockHelp}>{t('lockHelp')}</Text>
      {wait && <Text style={[s.lockHelp, { color: '#F5B335' }]}>{t('lockWait')}</Text>}
      <Btn title={t('lockUnlock')} onPress={onUnlock} style={{ marginTop: 24, alignSelf: 'stretch', marginHorizontal: 32, backgroundColor: '#F5B335' }} />
    </View>
  );
}

function SignUp({ onDone, onLater }: { onDone: (a: Account) => void; onLater: () => void }) {
  const { t, state, update } = useStore();
  const insets = useSafeAreaInsets();
  const lang = state.settings.language;
  // A code sent before the app was closed: go straight to the code screen, no second SMS.
  const [pending] = useState(() => {
    const p = readPending();
    if (p) log(`code request remembered (${Math.round((Date.now() - p.sentAt) / 1000)} s old)`);
    return p;
  });
  const [typed, setTyped] = useState(() => (pending ? pending.phone.slice(3) : ''));
  const [phone, setPhone] = useState<string | null>(pending?.phone ?? null);
  const [verificationId, setVerificationId] = useState<string | null>(pending?.verificationId ?? null);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [canLater, setCanLater] = useState(false);
  const [resendIn, setResendIn] = useState(() => (pending ? resendWait(pending.sentAt, Date.now()) : 0));
  const [captcha, setCaptcha] = useState<{ ok: (t: string) => void; fail: (c: string) => void } | null>(null);

  useEffect(() => {
    if (resendIn <= 0) return;
    const timer = setTimeout(() => setResendIn((n) => n - 1), 1000);
    return () => clearTimeout(timer);
  }, [resendIn]);

  const fail = (e: unknown) => {
    const key = signUpError(e instanceof SignUpError ? e.code : (e as { code?: string })?.code);
    log(`sign-up error ${key} (${(e as { code?: string })?.code ?? String(e)})`);
    const code = (e as { code?: string })?.code;
    const msg = String((e as Error)?.message ?? e).slice(0, 160);
    // Show Firebase's own reason under every failure except a mistyped number or code, so the owner
    // can pass it on to the Profitsh team.
    const detail = `(${code ?? '?'}${msg && msg !== code ? `: ${msg}` : ''})`;
    setError(
      key === 'errOther'
        ? t('errOther', { error: code ? `${code}: ${msg}` : msg })
        : key === 'errBadCode' || key === 'errNumber'
          ? t(key as TKey)
          : `${t(key as TKey)}\n${detail}`,
    );
    if (key !== 'errBadCode' && key !== 'errNumber') setCanLater(true);
    // An expired code is no use on the next open either.
    if (key === 'errCodeOld') {
      clearPending();
      setResendIn(0);
    }
  };

  const send = async (to: string) => {
    setBusy(true);
    setError(null);
    try {
      const id = await sendCode(
        to,
        () => new Promise<string>((ok, failCaptcha) => setCaptcha({ ok, fail: (c) => failCaptcha(new SignUpError(c, c)) })),
      );
      setPhone(to);
      setVerificationId(id);
      setCode('');
      setResendIn(RESEND_AFTER_S);
      log('code sent');
      await writePending({ v: 1, phone: to, verificationId: id, sentAt: Date.now() });
    } catch (e) {
      fail(e);
    } finally {
      setCaptcha(null);
      setBusy(false);
    }
  };

  const onSend = () => {
    const to = toIndianMobile(typed);
    if (!to) {
      setError(t('signUpBadNumber'));
      return;
    }
    void send(to);
  };

  const onConfirm = async () => {
    const c = toCode(code);
    if (!c || !phone || !verificationId) {
      setError(t('errBadCode'));
      return;
    }
    setBusy(true);
    setError(null);
    try {
      onDone(await confirmCode(verificationId, c, phone));
    } catch (e) {
      fail(e);
      setBusy(false);
    }
  };

  return (
    <ScrollView style={s.root} contentContainerStyle={[s.form, { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 24 }]} keyboardShouldPersistTaps="handled">
      <Image source={require('../../assets/splash-icon.png')} style={{ width: 120, height: 120, alignSelf: 'center' }} resizeMode="contain" />
      <Seg
        value={lang}
        onChange={(l) => update((st) => ({ ...st, settings: { ...st.settings, language: l } }))}
        options={LANGS.map((l) => ({ key: l.code, label: l.label }))}
        style={{ marginBottom: 20 }}
      />
      {TEST_SIGNUP && <Banner tone="warn" text={t('signUpTest', { code: TEST_CODE })} />}
      {!verificationId ? (
        <>
          <Text style={s.title}>{t('signUpTitle')}</Text>
          <Text style={s.help}>{t('signUpHelp')}</Text>
          <Text style={s.lbl}>{t('signUpPhone')}</Text>
          <View style={s.phoneRow}>
            <Text style={s.prefix}>+91</Text>
            <TextInput
              value={typed}
              onChangeText={setTyped}
              keyboardType="phone-pad"
              autoComplete="tel"
              textContentType="telephoneNumber"
              maxLength={16}
              placeholder="98765 43210"
              placeholderTextColor="#9AABB5"
              style={s.input}
              accessibilityLabel={t('signUpPhoneField')}
            />
          </View>
          {!!error && <Banner tone="bad" text={error} />}
          <Btn title={busy ? t('signUpChecking') : t('signUpSend')} onPress={onSend} disabled={busy} style={{ marginTop: 4 }} />
          <Text style={s.small}>{t('signUpPrivacy')}</Text>
        </>
      ) : (
        <>
          <Text style={s.title}>{t('signUpCodeTitle')}</Text>
          <Text style={s.help}>{t('signUpCodeSent', { phone: showPhone(phone ?? '') })}</Text>
          <Text style={s.lbl}>{t('signUpCode')}</Text>
          <TextInput
            value={code}
            onChangeText={setCode}
            keyboardType="number-pad"
            autoComplete="sms-otp"
            textContentType="oneTimeCode"
            maxLength={6}
            placeholder="••••••"
            placeholderTextColor="#9AABB5"
            style={[s.input, s.code]}
            accessibilityLabel={t('signUpCodeField')}
          />
          {!!error && <Banner tone="bad" text={error} />}
          <Btn title={busy ? t('signUpChecking') : t('signUpConfirm')} onPress={onConfirm} disabled={busy} style={{ marginTop: 4 }} />
          <Btn
            kind="ghost"
            title={resendIn > 0 ? t('signUpResendIn', { s: resendIn }) : t('signUpResend')}
            disabled={busy || resendIn > 0}
            onPress={() => phone && void send(phone)}
            style={{ marginTop: 10 }}
          />
          <Btn
            kind="ghost"
            title={t('signUpChange')}
            disabled={busy}
            onPress={() => {
              clearPending();
              setVerificationId(null);
              setError(null);
            }}
            style={{ marginTop: 10 }}
          />
        </>
      )}
      {canLater && (
        <View style={{ marginTop: 18 }}>
          <Text style={s.small}>{t('signUpLaterHelp')}</Text>
          <Btn kind="ghost" title={t('signUpLater')} onPress={onLater} style={{ marginTop: 8 }} />
        </View>
      )}
      <Text style={[s.small, { textAlign: 'center', marginTop: 24, opacity: 0.7 }]}>{BUILD_LABEL}</Text>
      {captcha && (
        <Recaptcha
          lang={lang}
          waitText={t('signUpChecking')}
          onToken={(tok) => captcha.ok(tok)}
          onError={(c) => captcha.fail(c === 'auth/timeout' || c === 'user-cancelled' ? 'auth/network-request-failed' : c)}
        />
      )}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.brandDark },
  center: { alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24 },
  lockTitle: { color: '#fff', fontSize: 24, fontWeight: '800', marginTop: 12, textAlign: 'center' },
  lockHelp: { color: '#CFE6EE', fontSize: 17, fontWeight: '600', marginTop: 8, textAlign: 'center' },
  form: { paddingHorizontal: 20 },
  title: { color: '#fff', fontSize: 22, fontWeight: '800', marginBottom: 6 },
  help: { color: '#CFE6EE', fontSize: 16, marginBottom: 18 },
  lbl: { color: '#CFE6EE', fontSize: 13, fontWeight: '700', marginBottom: 6 },
  phoneRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
  prefix: { color: '#fff', fontSize: 20, fontWeight: '800' },
  input: { flex: 1, backgroundColor: '#fff', borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, fontSize: 20, color: C.ink, minHeight: 52 },
  code: { flex: 0, letterSpacing: 8, textAlign: 'center', fontSize: 26, marginBottom: 12 },
  small: { color: '#A9D3E0', fontSize: 13, marginTop: 12 },
});
