import { describe, expect, it } from '@jest/globals';
import { translate } from '../src/lib/i18n';
import { MARK_BOTTOM, MARK_TOP, WELCOME_GAP, WELCOME_MAX_MS, WELCOME_MIN_MS, welcomeShift, welcomeWaitMs } from '../src/lib/welcome';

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

describe('welcome screen position', () => {
  // Visible block, measured from the screen centre after moving by `shift`.
  const block = (logo: number, textH: number, shift: number) => {
    const top = -logo / 2 + logo * MARK_TOP + shift;
    const bottom = -logo / 2 + logo * MARK_BOTTOM + WELCOME_GAP + textH + shift;
    return (top + bottom) / 2;
  };
  it('centres the fish and text together between the status and navigation bars', () => {
    const s = welcomeShift(200, 110, 32, 48);
    expect(block(200, 110, s)).toBeCloseTo((32 - 48) / 2, 6);
  });
  it('moves the block up, since the text hangs under the logo', () => {
    expect(welcomeShift(200, 110, 0, 0)).toBeLessThan(0);
  });
  it('allows for taller text (Tamil, large font) and for bars of any size', () => {
    for (const [h, top, bottom] of [[160, 24, 0], [90, 0, 48], [200, 40, 40]]) {
      expect(block(200, h, welcomeShift(200, h, top, bottom))).toBeCloseTo((top - bottom) / 2, 6);
    }
  });
});
