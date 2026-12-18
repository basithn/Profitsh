# UI — Cloud copy card (Accounts)

Source: branch `claude/firebase-sync` (`CloudCard` in `src/screens/Accounts.tsx`, `src/state/cloud.ts`).
Rules and data layout: `sync/firebase.md`. Setup: `docs/FIREBASE-SETUP.md` on that branch.

### UI-CLD-001 · No cloud card when Firebase isn't configured

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P1 | Functional | Manual + Unit: __tests__/cloud.test.ts | R3-CLOUD | firebase |

**Preconditions:** APK built without the four `FIREBASE_*` secrets (build summary says cloud copy OFF).

**Steps:**
1. Open Accounts.

**Expected:**
- No "Cloud copy (Firebase)" card. App works fully offline as before.

### UI-CLD-002 · Card shows connecting, then up to date

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P1 | Functional | Manual | R3-CLOUD | firebase |

**Preconditions:** APK built with Firebase config. Internet on. TD-2.

**Steps:**
1. Open Accounts and watch the cloud card.

**Expected:**
- Help text "When the phone has internet, your books are copied to Firebase. The app works the same without internet."
- Status goes "Connecting…" → "Sending…" → "Up to date · <date> HH:MM" in green.
- "Shop ID in Firebase: <id>" shown and selectable (long-press to copy); "Send everything again" button visible.

### UI-CLD-003 · Offline status and catch-up

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P1 | Reliability | Manual | R3-CLOUD | firebase |

**Preconditions:** As UI-CLD-002, synced.

**Steps:**
1. Turn on airplane mode. Record two sales.
2. Open Accounts.
3. Turn airplane mode off and wait.

**Expected:**
- Offline: "No internet. Changes will go up when the phone is back online." Sales save on the phone as usual.
- Back online: status returns to "Up to date" and both sales appear in the console.

### UI-CLD-004 · Error status shows the reason

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P2 | Negative | Manual | R3-CLOUD | firebase |

**Preconditions:** Configured build. In the Firebase console, change the database rules to deny all writes.

**Steps:**
1. Record a sale; open Accounts.

**Expected:**
- Red "Not sent: <reason>" (for example permission denied). The sale is still saved on the phone.
- After restoring the rules, the app retries (within 1 to 10 minutes) and returns to "Up to date".

### UI-CLD-005 · Send everything again

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P2 | Functional | Manual | R3-CLOUD | firebase |

**Preconditions:** Configured build, synced. In the console, delete `shops/<Shop ID>/sales`.

**Steps:**
1. Tap "Send everything again".

**Expected:**
- Status "Sending…" then "Up to date"; deleted sales are back in the console.

### UI-CLD-006 · Cloud card in Tamil

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P3 | Localisation | Manual | R3-CLOUD, R25-TAMIL | firebase |

**Preconditions:** Configured build, language தமிழ்.

**Steps:**
1. Open Accounts.

**Expected:**
- Title "கிளவுட் காப்பி (Firebase)"; status lines in spoken Tamil (for example "எல்லாம் அனுப்பியாச்சு · …").
