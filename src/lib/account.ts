/**
 * Sign-up with a mobile number and the screen-lock gate: the pure rules, kept here so they are
 * unit-tested (`__tests__/account.test.ts`). The screens are in src/components/Gate.tsx and the
 * Firebase calls in src/state/account.ts.
 */

/** What the phone remembers after sign-up (file profitsh-account.json, outside the books folder). */
export type Account = {
  v: 1;
  /** E.164, e.g. +919876543210. */
  phone: string;
  /** Firebase user id the number is linked to (the cloud copy's shops/{uid} folder). */
  uid: string;
  registeredAt: number;
  /** Signed up in a test build with the fixed test code; never a real number check. */
  test?: boolean;
};

/**
 * An Indian mobile number as typed by the owner (spaces, dashes, +91, 91 or a leading 0 allowed)
 * to E.164 (+91 and 10 digits). Returns null unless it is 10 digits starting with 6, 7, 8 or 9.
 */
export function toIndianMobile(typed: string): string | null {
  let d = typed.replace(/[\s\-().]/g, '');
  if (d.startsWith('+91')) d = d.slice(3);
  else if (d.length === 12 && d.startsWith('91')) d = d.slice(2);
  else if (d.length === 11 && d.startsWith('0')) d = d.slice(1);
  return /^[6-9]\d{9}$/.test(d) ? `+91${d}` : null;
}

/** +919876543210 → "+91 98765 43210" for showing back to the owner. */
export function showPhone(e164: string): string {
  const m = /^\+91(\d{5})(\d{5})$/.exec(e164);
  return m ? `+91 ${m[1]} ${m[2]}` : e164;
}

/** The SMS code: exactly 6 digits (spaces ignored). Returns the digits or null. */
export function toCode(typed: string): string | null {
  const d = typed.replace(/\s/g, '');
  return /^\d{6}$/.test(d) ? d : null;
}

/** Reads the saved account file's text. Anything damaged or partial counts as not signed up. */
export function parseAccount(text: string | null | undefined): Account | null {
  if (!text) return null;
  try {
    const o = JSON.parse(text);
    if (!o || o.v !== 1 || typeof o.phone !== 'string' || typeof o.uid !== 'string' || !o.uid) return null;
    if (!toIndianMobile(o.phone)) return null;
    return { v: 1, phone: o.phone, uid: o.uid, registeredAt: Number(o.registeredAt) || 0, ...(o.test ? { test: true } : {}) };
  } catch {
    return null;
  }
}

/**
 * Whether opening the app first asks for sign-up.
 * @param account     saved sign-up, if any
 * @param canSignUp   this build can send a code (Firebase config present, or a test build)
 * @param laterThisOpen the owner chose "Later" during this app open (offline, or the code could not be sent)
 */
export function needsSignUp(account: Account | null, canSignUp: boolean, laterThisOpen: boolean): boolean {
  return !account && canSignUp && !laterThisOpen;
}

/** How long the app may stay in the background before it asks for the screen lock again. */
export const RELOCK_AFTER_MS = 5 * 60_000;

/** Coming back to the app after `awayMs` in the background: ask for the screen lock again? */
export const relockAfter = (awayMs: number, limit = RELOCK_AFTER_MS) => awayMs >= limit;

/**
 * A code that was sent but not entered yet (file profitsh-signup-pending.json). Kept so that
 * closing the app before typing the code doesn't cost a second SMS: on reopening, the app goes
 * straight to the code screen. Firebase still checks the code; the app never knows it.
 */
export type PendingCode = {
  v: 1;
  /** E.164 number the code was sent to. */
  phone: string;
  /** Firebase's id for this code request (verifyPhoneNumber result), not the code. */
  verificationId: string;
  sentAt: number;
};

/** How long a sent code is offered again on reopening. If Firebase has expired it sooner, it says so and the owner taps Send again. */
export const PENDING_KEEP_MS = 24 * 60 * 60_000;

/** Reads the pending-code file's text. Returns null if missing, damaged, too old or from the future. */
export function parsePending(text: string | null | undefined, now: number, keepMs = PENDING_KEEP_MS): PendingCode | null {
  if (!text) return null;
  try {
    const o = JSON.parse(text);
    if (!o || o.v !== 1 || typeof o.verificationId !== 'string' || !o.verificationId || typeof o.phone !== 'string') return null;
    if (!toIndianMobile(o.phone)) return null;
    const sentAt = Number(o.sentAt);
    if (!Number.isFinite(sentAt) || sentAt > now + 60_000 || now - sentAt >= keepMs) return null;
    return { v: 1, phone: o.phone, verificationId: o.verificationId, sentAt };
  } catch {
    return null;
  }
}

/** Seconds left before "Send the code again" can be pressed, for a code sent at `sentAt`. */
export const resendWait = (sentAt: number, now: number, waitS = RESEND_AFTER_S) =>
  Math.max(0, Math.ceil(waitS - (now - sentAt) / 1000));

/** Seconds before "Send the code again" can be pressed. */
export const RESEND_AFTER_S = 30;

/**
 * Phone's lock level (expo-local-authentication SecurityLevel: 0 none, 1 PIN/pattern/password,
 * 2 weak biometrics, 3 strong biometrics) → what the gate does on open.
 * 'prompt': show the phone's own unlock prompt. 'noLock': open, with a reminder to set a screen lock.
 */
export function lockMode(level: number | null): 'prompt' | 'noLock' {
  return level !== null && level >= 1 ? 'prompt' : 'noLock';
}

/**
 * Result of the phone's unlock prompt → what the lock screen shows.
 * 'open': unlocked. 'noLock': the screen lock was removed meanwhile. 'wait': too many tries, the
 * phone is locked out for a while. 'retry': cancelled or failed; show the Unlock button.
 */
export function unlockOutcome(r: { success: boolean; error?: string }): 'open' | 'noLock' | 'wait' | 'retry' {
  if (r.success) return 'open';
  if (r.error === 'not_enrolled' || r.error === 'passcode_not_set') return 'noLock';
  if (r.error === 'lockout') return 'wait';
  return 'retry';
}

/** Firebase error code from a failed send or confirm → the message key the sign-up screen shows. */
export function signUpError(code: string | undefined): 'errNoNet' | 'errBadCode' | 'errCodeOld' | 'errTooMany' | 'errNumber' | 'errSetup' | 'errOther' {
  switch (code) {
    case 'auth/network-request-failed':
      return 'errNoNet';
    case 'auth/invalid-verification-code':
      return 'errBadCode';
    case 'auth/code-expired':
    case 'auth/invalid-verification-id':
    case 'auth/missing-verification-id':
      return 'errCodeOld';
    case 'auth/too-many-requests':
    case 'auth/quota-exceeded':
      return 'errTooMany';
    case 'auth/invalid-phone-number':
    case 'auth/missing-phone-number':
      return 'errNumber';
    case 'auth/operation-not-allowed':
    case 'auth/billing-not-enabled':
    case 'auth/admin-restricted-operation':
    case 'auth/unauthorized-domain':
    case 'auth/invalid-app-credential':
    case 'auth/captcha-check-failed':
      return 'errSetup';
    default:
      return 'errOther';
  }
}
