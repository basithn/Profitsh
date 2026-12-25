import { File, Paths } from 'expo-file-system';
import {
  ApplicationVerifier,
  AuthCredential,
  linkWithCredential,
  PhoneAuthProvider,
  signInWithCredential,
  UserCredential,
} from 'firebase/auth';
import { Account, parseAccount, parsePending, PendingCode } from '../lib/account';
import { FIREBASE_CONFIG, firebase } from './firebase';

/**
 * Sign-up with the owner's mobile number (Firebase phone auth: an SMS with a 6-digit code).
 *
 * The number is linked to the Firebase user the cloud copy already writes as (an anonymous user),
 * so the shop's folder in Firebase stays the same and nothing is lost. If the number was used
 * before (new phone, reinstall), the app signs in to that number's user instead.
 *
 * The saved sign-up lives in profitsh-account.json, next to (not inside) the books folder, so
 * backup, restore and the "move unreadable books aside" step never touch it.
 */

/**
 * Test builds only (the emulator job sets EXPO_PUBLIC_PROFITSH_TEST_SIGNUP=1): no SMS and no
 * Firebase; the code is always 123456. The sign-up screen says so in a banner. Never set for the
 * APK or Play bundle that owners install.
 */
export const TEST_SIGNUP = process.env.EXPO_PUBLIC_PROFITSH_TEST_SIGNUP === '1';
export const TEST_CODE = '123456';

/** This build can send a sign-up code. Without Firebase config (and not a test build) sign-up is skipped. */
export const canSignUp = TEST_SIGNUP || FIREBASE_CONFIG !== null;

/** The web address the reCAPTCHA check page runs on (must be one of Firebase's authorized domains). */
export const authDomain = () => FIREBASE_CONFIG?.authDomain ?? '';

function accountFile() {
  return new File(Paths.document, 'profitsh-account.json');
}

export function readAccount(): Account | null {
  try {
    const f = accountFile();
    return f.exists ? parseAccount(f.textSync()) : null;
  } catch {
    return null;
  }
}

async function writeAccount(a: Account) {
  const tmp = new File(Paths.document, 'profitsh-account.json.tmp');
  await tmp.write(JSON.stringify(a));
  await tmp.move(accountFile(), { overwrite: true });
}

function pendingFile() {
  return new File(Paths.document, 'profitsh-signup-pending.json');
}

/** A code sent earlier and not entered yet, if it is still worth offering. */
export function readPending(): PendingCode | null {
  try {
    const f = pendingFile();
    return f.exists ? parsePending(f.textSync(), Date.now()) : null;
  } catch {
    return null;
  }
}

/** Remember a sent code request, so reopening the app goes straight to the code screen. */
export async function writePending(p: PendingCode) {
  try {
    const tmp = new File(Paths.document, 'profitsh-signup-pending.json.tmp');
    await tmp.write(JSON.stringify(p));
    await tmp.move(pendingFile(), { overwrite: true });
  } catch {
    /* Only a convenience: without it the owner asks for a new code. */
  }
}

export function clearPending() {
  try {
    const f = pendingFile();
    if (f.exists) f.delete();
  } catch {
    /* ignore */
  }
}

/** A failed step, with the Firebase error code if there was one. */
export class SignUpError extends Error {
  constructor(readonly code: string | undefined, message: string) {
    super(message);
  }
}
const wrap = (e: unknown) => {
  const code = (e as { code?: string })?.code;
  return new SignUpError(code, String((e as { message?: string })?.message ?? e));
};

/**
 * Asks Firebase to text a code to `phone` (E.164). `getToken` runs the reCAPTCHA check (a
 * WebView, see src/components/Recaptcha.tsx) and returns its token. Returns the verification id
 * the code is confirmed against.
 */
export async function sendCode(phone: string, getToken: () => Promise<string>): Promise<string> {
  if (TEST_SIGNUP) return `test:${phone}:${Date.now()}`;
  const { auth } = firebase();
  // The React Native build of the Firebase SDK takes any verifier of type 'recaptcha' whose
  // verify() returns a reCAPTCHA v2 token; Firebase checks the token on its side.
  const verifier = { type: 'recaptcha', verify: getToken, _reset: () => {} } as ApplicationVerifier;
  try {
    return await new PhoneAuthProvider(auth).verifyPhoneNumber(phone, verifier);
  } catch (e) {
    throw wrap(e);
  }
}

/** Checks the 6-digit code and saves the sign-up. Returns the saved account. */
export async function confirmCode(verificationId: string, code: string, phone: string): Promise<Account> {
  if (TEST_SIGNUP) {
    if (code !== TEST_CODE) throw new SignUpError('auth/invalid-verification-code', 'Wrong test code');
    const a: Account = { v: 1, phone, uid: `test-${phone.slice(-4)}`, registeredAt: Date.now(), test: true };
    await writeAccount(a);
    clearPending();
    return a;
  }
  const { auth } = firebase();
  const credential = PhoneAuthProvider.credential(verificationId, code);
  let result: UserCredential;
  try {
    // Wait for the saved sign-in (the cloud copy's anonymous user) to be read back first.
    await auth.authStateReady();
    const user = auth.currentUser;
    if (user && user.isAnonymous) {
      try {
        // Same user id: the shop's cloud folder stays the same.
        result = await linkWithCredential(user, credential);
      } catch (e) {
        const c = (e as { code?: string })?.code;
        if (c !== 'auth/credential-already-in-use' && c !== 'auth/account-exists-with-different-credential') throw e;
        // This number already has a user (new phone or reinstall): sign in as that user.
        const again = PhoneAuthProvider.credentialFromError(e as never) as AuthCredential | null;
        if (!again) throw e;
        result = await signInWithCredential(auth, again);
      }
    } else if (user && user.phoneNumber === phone) {
      result = { user } as UserCredential;
    } else {
      result = await signInWithCredential(auth, credential);
    }
  } catch (e) {
    throw wrap(e);
  }
  const a: Account = { v: 1, phone: result.user.phoneNumber ?? phone, uid: result.user.uid, registeredAt: Date.now() };
  await writeAccount(a);
  clearPending();
  return a;
}
