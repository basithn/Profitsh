import { describe, expect, it } from '@jest/globals';
import { translate } from '../src/lib/i18n';
import { WELCOME_MAX_MS, WELCOME_MIN_MS, welcomeWaitMs } from '../src/lib/welcome';

describe('welcome screen timing', () => {
  it('waits for the books before closing, even when tapped', () => {
    expect(welcomeWaitMs(100, false, false)).toBe(WELCOME_MAX_MS - 100);
    expect(welcomeWaitMs(100, false, true)).toBe(WELCOME_MAX_MS - 100);
  });
  it('stays up for the minimum time once loaded, so the greeting can be read', () => {
    expect(welcomeWaitMs(300, true, false)).toBe(WELCOME_MIN_MS - 300);
    expect(welcomeWaitMs(WELCOME_MIN_MS, true, false)).toBe(0);
    expect(welcomeWaitMs(WELCOME_MIN_MS + 500, true, false)).toBe(0);
  });
  it('closes straight away on a tap once loaded', () => {
    expect(welcomeWaitMs(50, true, true)).toBe(0);
  });
  it('never holds the shop longer than the maximum, even if the books never finish loading', () => {
    expect(welcomeWaitMs(WELCOME_MAX_MS, false, false)).toBe(0);
    expect(welcomeWaitMs(WELCOME_MAX_MS + 1, false, false)).toBe(0);
  });
  it('can be set to show only while loading', () => {
    expect(welcomeWaitMs(10, true, false, 0)).toBe(0);
  });
  it('has the greeting in English and spoken Tamil', () => {
    expect(translate('en', 'welcomeHello')).toBe('Welcome!');
    expect(translate('ta', 'welcomeHello')).toBe('வாங்க!');
    expect(translate('ta', 'welcomeLine')).not.toBe(translate('en', 'welcomeLine'));
  });
});
