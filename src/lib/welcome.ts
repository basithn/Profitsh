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
