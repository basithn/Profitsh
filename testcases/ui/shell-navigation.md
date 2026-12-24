# UI — App shell and navigation

Source: `App.tsx`, `src/state/store.tsx` (load and save errors).

### UI-NAV-001 · App opens on the Sell tab

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P1 | Functional | Manual | R25-SELL | pilot |

**Preconditions:** App installed. Any data set.

**Steps:**
1. Close the app fully (swipe it away from recent apps).
2. Open Profitsh from the launcher.

**Expected:**
- Header shows "Profitsh" and "Buy · sell · profit".
- Sell tab is selected (brand colour, bold label) and the "Record a sale" card is shown.
- Bottom bar shows four tabs in this order: 🐟 Sell, 🧊 Stock, ⚓ Buy, 📈 Accounts.

### UI-NAV-002 · Each tab opens its screen

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P1 | Functional | Manual | R1-STOCK, R1-BUY, R25-ACCOUNTS | pilot |

**Preconditions:** TD-1.

**Steps:**
1. Tap Stock.
2. Tap Buy.
3. Tap Accounts.
4. Tap Sell.

**Expected:**
- Stock shows "In cold room" and "Stock value (at cost)" chips.
- Buy shows the "Harbor purchase" card.
- Accounts shows the Day / Week switch and the "Net profit" card.
- Sell shows "Record a sale". Only the tapped tab is highlighted each time.

### UI-NAV-003 · Typed values on a screen are cleared when leaving the tab

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P3 | UI | Manual | R25-SELL | pilot |

**Preconditions:** TD-1.

**Steps:**
1. On Sell, pick Seer and type weight 2 (do not save).
2. Tap Stock, then tap Sell again.

**Expected:**
- No fish is selected and the weight field is empty (screen state is not kept between tabs).
- Stock still shows Seer 10 kg: nothing was sold.

**Notes:** Documents current behaviour so a future "keep draft" change is a conscious one.

### UI-NAV-004 · Save failure shows a red banner

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P2 | Negative | Manual | R25-STORAGE | pilot |

**Preconditions:** TD-1. Phone storage nearly full (fill it until less than ~1 MB is free), or a debug build where writes can be made to fail.

**Steps:**
1. Record a sale on Sell.

**Expected:**
- A red banner under the header says "Could not save to the phone. Free up space and try again."
- The sale still shows in "Today's sales" for this session.
- After freeing space and recording another sale, the banner goes away (next good save clears it).

### UI-NAV-005 · Unreadable saved books show the load-error banner and block changes

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P1 | Reliability | Manual | R25-STORAGE, RV-F1 | pilot |

**Preconditions:** TD-1 saved. Debuggable build. Corrupt `files/profitsh-data/core.json` with `adb shell run-as com.profitsh.fishledger` (write `{bad` into it), or delete `core.json` but leave a `log-YYYY-MM.json`.

**Steps:**
1. Open the app.
2. Go to Sell and try to record a sale.
3. Close and reopen the app.

**Expected:**
- Red banner: "Saved books could not be read. Nothing will be changed. Restore from a backup in Accounts."
- Screens open with empty books. The damaged files on the phone are not changed (compare file size and content before and after with `run-as ... ls -l` / `cat`).
- After reopening, the same banner shows again.

**Notes:** The banner text is fixed English and does not follow the Tamil setting (see known-issues O-01). Passed on the emulator run 50770158337 (21 Dec 2026, Android 14 emulator, `Emulator.yml`).

### UI-NAV-006 · Load-error banner text in Tamil mode

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P3 | Localisation | Manual | R25-TAMIL | pilot |

**Preconditions:** Same as UI-NAV-005, with language set to தமிழ் before the files were damaged.

**Steps:**
1. Open the app.

**Expected:**
- Banner text is in Tamil like the rest of the app.

**Notes:** Fails today: the text is hard-coded English in `App.tsx` (known-issues O-01).

### UI-NAV-007 · Tab bar and header fit the screen on gesture and button navigation phones

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P2 | Compatibility | Manual | RV-F6 | pilot |

**Preconditions:** One phone with gesture navigation and one with 3-button navigation (Android 15/16 edge-to-edge), one with a notch or punch-hole camera.

**Steps:**
1. Open each tab and scroll to the bottom.
2. Open the keyboard on Buy (tap Fish name) and on Accounts (tap Amount).

**Expected:**
- Header text is not under the status bar or camera cut-out.
- Tab bar is fully tappable and not hidden behind the system navigation bar.
- The focused field stays visible above the keyboard; the last button on the screen can be reached by scrolling.

**Notes:** RV-F6 fixed on `claude/pilot-data-fixes` for the system bars: the header and tab bar now use the phone's safe-area sizes (`react-native-safe-area-context`). Passed on the emulator run 50795395416 (21 Dec 2026) with 3-button navigation: tab bar ends at y=2258, above the navigation bar at y=2274; title below the status bar; each tab label opens its tab. Before the fix the tab bar went down to y=2384 and a tap on the Accounts label opened Recents. Gesture navigation, a notch and the keyboard part still need a real phone.

### UI-NAV-008 · Opening shows the logo splash, then the welcome screen, then Sell

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P1 | UI | Manual + Unit: __tests__/welcome.test.ts | R26-SPLASH, R25-SELL | pilot |

**Preconditions:** Language English. App closed fully (swiped away from recent apps).

**Steps:**
1. Open Profitsh from the launcher and watch without touching the screen.

**Expected:**
- The phone's splash shows the white fish with the amber back fin on dark teal; no white flash.
- The logo stays in the same place as the welcome screen takes over; then "Profitsh", "Welcome!" and "Wishing you good business today." appear under it and logo and text glide up together so the whole block sits in the middle (UI-NAV-012).
- After about 1 to 2 seconds the welcome screen fades out and the Sell tab is showing.
- Status bar icons stay light (readable) the whole time.

**Notes:** On `claude/login-lock` (v1.2.4) the sign-up screen (first open) or the phone's unlock prompt comes after the welcome screen, before Sell (UI-LOCK-001, UI-LOCK-003). Branch `claude/splash-welcome` (v1.2.3). Welcome wording is a draft. The phone's own splash can only show the logo (Android 12 and later allow no text), so the greeting is on the welcome screen. Expo docs say the splash can't be fully checked in a development build: use a release APK.

### UI-NAV-009 · Tapping the welcome screen goes straight to Sell

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P2 | Usability | Manual + Unit: __tests__/welcome.test.ts | R26-SPLASH | pilot |

**Preconditions:** App closed fully.

**Steps:**
1. Open Profitsh.
2. Tap anywhere as soon as "Welcome!" shows.

**Expected:**
- The welcome screen closes at once and the Sell tab is ready to use.
- The tap does not record anything on the Sell screen underneath.

### UI-NAV-010 · Welcome greeting in Tamil

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P2 | Localisation | Manual + Unit: __tests__/welcome.test.ts | R26-SPLASH, R25-TAMIL | pilot |

**Preconditions:** Accounts > Settings > Language set to தமிழ். App closed fully.

**Steps:**
1. Open Profitsh.

**Expected:**
- Welcome screen shows "வாங்க!" and "இன்னைக்கு நல்ல வியாபாரம் ஆகட்டும்!" under "Profitsh".
- English greeting never flashes first.

**Notes:** Draft spoken-style Tamil for Abdul to confirm.

### UI-NAV-011 · Welcome screen shows once per open and never blocks the shop

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P2 | Reliability | Manual + Unit: __tests__/welcome.test.ts | R26-SPLASH, RV-F2 | pilot |

**Preconditions:** TD-1.

**Steps:**
1. Open Profitsh and wait for Sell.
2. Press Home, then open Profitsh again from Recents.
3. Close the app fully, damage the saved books as in UI-NAV-005, and open it.

**Expected:**
- Step 2: no welcome screen; the app comes back where it was.
- Step 3: the welcome screen closes as usual and the red load-error banner shows; no crash, nothing saved.
- In no case does the welcome screen stay up longer than 6 seconds.

### UI-NAV-012 · Welcome screen sits in the middle, and the logo doesn't jump at the hand-over

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P2 | UI | Manual + Unit: __tests__/welcome.test.ts | R26-SPLASH | pilot |

**Preconditions:** App closed fully. Try English and தமிழ், and a phone with 3-button navigation and one with gesture navigation.

**Steps:**
1. Open Profitsh and watch the logo from the phone's splash into the welcome screen.
2. Look at the welcome screen once the greeting shows.

**Expected:**
- At the hand-over the logo does not jump or flicker; it then glides up a little as the text appears.
- The block from the fish's fin to the last line of text has the same space above it (to the status bar) as below it (to the navigation bar or gesture bar).

**Notes:** Abdul saw the first draft (v1.2.3, 23 Dec 2026) sit slightly below the middle: the logo was centred and the text hung below it. Fixed on `claude/splash-welcome` by moving the logo and text as one block into the middle of the screen area between the bars. The emulator run checks the hand-over within 1 dp and the centring within 2 dp from the app's own measurements.
