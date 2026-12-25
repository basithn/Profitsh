import { describe, expect, it } from '@jest/globals';
import {
  lockMode,
  needsSignUp,
  parseAccount,
  parsePending,
  PENDING_KEEP_MS,
  RELOCK_AFTER_MS,
  relockAfter,
  resendWait,
  showPhone,
  signUpError,
  toCode,
  toIndianMobile,
  unlockOutcome,
} from '../src/lib/account';
import { missingKeys, translate } from '../src/lib/i18n';

// Sign-up with a mobile number and the screen lock (Abdul, 24 Dec 2026).

describe('mobile number', () => {
  it('accepts the ways an owner types an Indian mobile number', () => {
    for (const typed of ['9876543210', '98765 43210', '+91 98765 43210', '+919876543210', '919876543210', '09876543210', '98765-43210'])
      expect(toIndianMobile(typed)).toBe('+919876543210');
  });
  it('refuses landlines, short numbers and other countries', () => {
    for (const typed of ['', '12345', '0441234567', '5876543210', '987654321', '98765432101', '+1 650 555 0101', 'abcdefghij'])
      expect(toIndianMobile(typed)).toBeNull();
  });
  it('shows the number back in two groups of five', () => {
    expect(showPhone('+919876543210')).toBe('+91 98765 43210');
    expect(showPhone('+16505550101')).toBe('+16505550101');
  });
});

describe('SMS code', () => {
  it('takes exactly six digits, spaces ignored', () => {
    expect(toCode('123456')).toBe('123456');
    expect(toCode('123 456')).toBe('123456');
    expect(toCode('12345')).toBeNull();
    expect(toCode('1234567')).toBeNull();
    expect(toCode('12a456')).toBeNull();
  });
});

describe('saved sign-up', () => {
  const good = { v: 1, phone: '+919876543210', uid: 'abc', registeredAt: 5 };
  it('reads a good file', () => {
    expect(parseAccount(JSON.stringify(good))).toEqual(good);
    expect(parseAccount(JSON.stringify({ ...good, test: true }))).toEqual({ ...good, test: true });
  });
  it('treats a missing, damaged or partial file as not signed up', () => {
    for (const text of [null, '', '{bad', '[]', JSON.stringify({ ...good, v: 2 }), JSON.stringify({ ...good, uid: '' }), JSON.stringify({ ...good, phone: '12345' })])
      expect(parseAccount(text)).toBeNull();
  });
  it('asks for sign-up only when not signed up, the build can send codes, and the owner has not chosen Later', () => {
    const a = parseAccount(JSON.stringify(good));
    expect(needsSignUp(null, true, false)).toBe(true);
    expect(needsSignUp(a, true, false)).toBe(false);
    expect(needsSignUp(null, false, false)).toBe(false); // build without Firebase: lock only
    expect(needsSignUp(null, true, true)).toBe(false); // Later, for this open
  });
});

describe('screen lock', () => {
  it('prompts when the phone has a PIN, pattern, password or biometrics; opens with a reminder when it has none', () => {
    expect(lockMode(0)).toBe('noLock');
    expect(lockMode(null)).toBe('noLock');
    expect(lockMode(1)).toBe('prompt');
    expect(lockMode(2)).toBe('prompt');
    expect(lockMode(3)).toBe('prompt');
  });
  it('reads the prompt result', () => {
    expect(unlockOutcome({ success: true })).toBe('open');
    expect(unlockOutcome({ success: false, error: 'not_enrolled' })).toBe('noLock');
    expect(unlockOutcome({ success: false, error: 'passcode_not_set' })).toBe('noLock');
    expect(unlockOutcome({ success: false, error: 'lockout' })).toBe('wait');
    expect(unlockOutcome({ success: false, error: 'user_cancel' })).toBe('retry');
    expect(unlockOutcome({ success: false, error: 'authentication_failed' })).toBe('retry');
  });
  it('locks again only after five minutes away, so checking a UPI payment does not lock the shop', () => {
    expect(RELOCK_AFTER_MS).toBe(5 * 60_000);
    expect(relockAfter(30_000)).toBe(false);
    expect(relockAfter(RELOCK_AFTER_MS - 1)).toBe(false);
    expect(relockAfter(RELOCK_AFTER_MS)).toBe(true);
  });
});

describe('sign-up errors', () => {
  it('maps Firebase errors to messages the owner can act on', () => {
    expect(signUpError('auth/network-request-failed')).toBe('errNoNet');
    expect(signUpError('auth/invalid-verification-code')).toBe('errBadCode');
    expect(signUpError('auth/code-expired')).toBe('errCodeOld');
    expect(signUpError('auth/too-many-requests')).toBe('errTooMany');
    expect(signUpError('auth/invalid-phone-number')).toBe('errNumber');
    expect(signUpError('auth/billing-not-enabled')).toBe('errSetup');
    expect(signUpError('auth/operation-not-allowed')).toBe('errSetup');
    expect(signUpError(undefined)).toBe('errOther');
  });
  it('has every message in English and Tamil', () => {
    for (const k of ['errNoNet', 'errBadCode', 'errCodeOld', 'errTooMany', 'errNumber', 'errSetup', 'errOther'] as const) {
      expect(translate('en', k)).not.toBe('');
      expect(missingKeys('ta')).not.toContain(k);
    }
  });
});

describe('a code sent but not entered yet (one SMS, even if the app is closed in between)', () => {
  const now = 1_800_000_000_000;
  const p = { v: 1, phone: '+919876543210', verificationId: 'vid-1', sentAt: now - 60_000 };
  it('is offered again on reopening', () => {
    expect(parsePending(JSON.stringify(p), now)).toEqual(p);
  });
  it('is dropped when damaged, too old or dated in the future', () => {
    for (const text of [null, '', '{bad', JSON.stringify({ ...p, v: 2 }), JSON.stringify({ ...p, verificationId: '' }), JSON.stringify({ ...p, phone: '123' })])
      expect(parsePending(text, now)).toBeNull();
    expect(parsePending(JSON.stringify({ ...p, sentAt: now - PENDING_KEEP_MS }), now)).toBeNull();
    expect(parsePending(JSON.stringify({ ...p, sentAt: now + 10 * 60_000 }), now)).toBeNull();
  });
  it('keeps the Send again wait running across a reopen', () => {
    expect(resendWait(now - 10_000, now)).toBe(20);
    expect(resendWait(now - 30_000, now)).toBe(0);
    expect(resendWait(now - 5 * 60_000, now)).toBe(0);
  });
});
