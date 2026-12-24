/**
 * When the welcome screen (logo + greeting shown after the phone's own splash) closes.
 * Pure timing rule, kept here so it is unit-tested; src/components/Welcome.tsx only draws it.
 */

/** Shortest time the welcome screen stays up, so the greeting can be read. Set to 0 to show it only while the books load. */
export const WELCOME_MIN_MS = 1200;
/** Longest time it waits for the books. After this it closes anyway, so the shop is never stuck on it. */
export const WELCOME_MAX_MS = 6000;

/**
 * How many more milliseconds the welcome screen should stay up; 0 means close now.
 * @param elapsed ms since the welcome screen appeared
 * @param loaded  the books have finished loading (or failed to load, which shows its own banner)
 * @param skipped the owner tapped the welcome screen
 */
export function welcomeWaitMs(elapsed: number, loaded: boolean, skipped: boolean, minMs = WELCOME_MIN_MS, maxMs = WELCOME_MAX_MS): number {
  if (elapsed >= maxMs) return 0;
  // The greeting is in the owner's language, which comes from the saved books, so always wait for them.
  if (!loaded) return Math.max(0, maxMs - elapsed);
  if (skipped) return 0;
  return Math.max(0, minMs - elapsed);
}

/**
 * Where the logo's drawing sits inside splash-icon.png (1024 canvas, see scripts/brand_mark.py):
 * the fin tip is the top at y=296 and the fish belly the bottom at y=674. The rest is empty canvas.
 */
export const MARK_TOP = 296 / 1024;
export const MARK_BOTTOM = 674 / 1024;
/** Space between the fish and the app name under it. */
export const WELCOME_GAP = 24;

/**
 * How far (dp, negative = up) to move the welcome screen's logo and text together so that what
 * can be seen (fish top to last line of text) sits in the middle of the screen area between the
 * status bar and the navigation bar.
 * The phone's own splash puts the logo in the centre of the whole screen, and the welcome screen
 * starts there too so the hand-over can't be seen; the text then appears and the pair moves to here.
 * @param logo      logo image size (dp)
 * @param textH     height of the text block under the logo (dp)
 * @param insetTop  status bar height (dp)
 * @param insetBottom navigation bar height (dp)
 */
export function welcomeShift(logo: number, textH: number, insetTop: number, insetBottom: number, gap = WELCOME_GAP): number {
  // Measured from the screen centre, where the logo image's centre is before the move.
  const top = -logo / 2 + logo * MARK_TOP;
  const markBottom = -logo / 2 + logo * MARK_BOTTOM;
  const bottom = markBottom + gap + textH;
  const middle = (top + bottom) / 2;
  const safeMiddle = (insetTop - insetBottom) / 2;
  return safeMiddle - middle;
}
