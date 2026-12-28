# Sign-up with a mobile number and the screen lock

Branch `claude/login-lock` (v1.2.4, versionCode 9). Screens in `src/components/Gate.tsx`, rules in
`src/lib/account.ts`, Firebase calls in `src/state/account.ts`. Design and setup: [`docs/LOGIN.md`](../../docs/LOGIN.md).
The emulator job runs UI-LOCK-001 to 006 in a test build (`EXPO_PUBLIC_PROFITSH_TEST_SIGNUP=1`: no SMS, the code is always 123456).
A real SMS can only be checked on a phone with an APK built with the Firebase secrets, after the Firebase console setup in `docs/LOGIN.md`.

### UI-LOCK-001 · First open asks for sign-up with the mobile number

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P1 | Functional | Manual + Unit: __tests__/account.test.ts | R26-LOGIN | pilot |

**Preconditions:** Fresh install of an APK built with Firebase config (or the emulator test build).

**Steps:**
1. Open Profitsh.
2. Wait for the welcome screen to close.

**Expected:**
- The sign-up screen shows: logo, English / தமிழ் switch, "Sign up with your mobile number", a +91 number field and Send code.
- No tabs or books show behind it.
- Switching to தமிழ் changes the screen's text to Tamil at once.

### UI-LOCK-002 · Number and code checks, then sign-up opens the app

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P1 | Functional | Manual + Unit: __tests__/account.test.ts | R26-LOGIN | pilot |

**Preconditions:** UI-LOCK-001 done. Real build: the phone has internet and the number can receive SMS.

**Steps:**
1. Type 12345 and tap Send code.
2. Type the shop's 10-digit mobile number and tap Send code.
3. On the code screen, type a wrong 6-digit code and tap Confirm.
4. Type the code from the SMS (test build: 123456) and tap Confirm.

**Expected:**
- Step 1: "Enter a 10-digit mobile number." and no code is sent.
- Step 2: "We sent a 6-digit code to +91 xxxxx xxxxx." Send the code again is greyed with a 30-second count.
- Step 3: "That code is wrong. Check the SMS and try again."
- Step 4: the app opens on Sell. Accounts shows "Signed up with +91 xxxxx xxxxx".
- Real build: the cloud copy's Shop ID in Accounts is the same as before sign-up (the number is linked to the same Firebase user).

**Notes:** Android may offer to fill the code from the SMS (autofill); that is the phone's feature, not the app's.

### UI-LOCK-003 · Every open asks for the phone's screen lock

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P1 | Security | Manual | R26-LOGIN | pilot |

**Preconditions:** Signed up. The phone has a screen lock (PIN, pattern, password, fingerprint or face).

**Steps:**
1. Close Profitsh fully and open it again.
2. Unlock with the fingerprint, face, or the phone's PIN.

**Expected:**
- No sign-up screen. After the welcome screen, the phone's own unlock prompt "Unlock Profitsh" shows; the books are not visible behind it.
- After unlocking, Sell shows.
- With a fingerprint or face set up, the prompt also offers the phone's PIN / pattern.

### UI-LOCK-004 · Cancelling the unlock prompt keeps the app locked

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P1 | Negative | Manual | R26-LOGIN | pilot |

**Preconditions:** As UI-LOCK-003.

**Steps:**
1. Open Profitsh and cancel the unlock prompt (Back, or its Cancel button where the phone shows one).
2. Tap Unlock and unlock.

**Expected:**
- Step 1: "Profitsh is locked" with an Unlock button; no books visible.
- Step 2: the prompt comes back; after unlocking, Sell shows.
- After too many wrong fingerprints the phone offers its PIN; if the phone locks itself out, the app says "Too many tries. Wait a little, then try again."

### UI-LOCK-005 · Phone with no screen lock opens with a reminder

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P2 | Security | Manual | R26-LOGIN | pilot |

**Preconditions:** Signed up. Remove the phone's screen lock in its settings.

**Steps:**
1. Open Profitsh.
2. Tap Set lock on the reminder, set a PIN, and go back to Profitsh.

**Expected:**
- Step 1: the app opens straight to Sell with "This phone has no screen lock, so anyone can open your books. Set a PIN or fingerprint." Accounts shows "No screen lock on this phone".
- Step 2: the phone's security settings open; on coming back the reminder is gone, and the next open asks for the new PIN.

**Notes:** Chosen so a shop without a screen lock is never locked out of its own books. Ask Abdul if he would rather block the app until a lock is set.

### UI-LOCK-006 · Locks again only after 5 minutes away

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P2 | Usability | Manual + Unit: __tests__/account.test.ts | R26-LOGIN | pilot |

**Preconditions:** As UI-LOCK-003, app open.

**Steps:**
1. Press Home, open a UPI app for a few seconds, come back to Profitsh.
2. Press Home, wait 6 minutes, come back to Profitsh.

**Expected:**
- Step 1: Profitsh is still open, no prompt.
- Step 2: the unlock prompt shows before the books.

### UI-LOCK-007 · No internet at sign-up: the shop is never stuck

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P1 | Reliability | Manual + Unit: __tests__/account.test.ts | R26-LOGIN | pilot |

**Preconditions:** Fresh install of a build with Firebase config; phone in airplane mode.

**Steps:**
1. Type a mobile number and tap Send code.
2. Tap Later.
3. Close and reopen the app with internet on.

**Expected:**
- Step 1: "No internet. Connect and try again, or tap Later." and a Later button.
- Step 2: the app opens (after the screen lock if one is set). Accounts shows "Not signed up yet."
- Step 3: the sign-up screen shows again.

### UI-LOCK-008 · Build without Firebase config skips sign-up

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P2 | Functional | Manual + Unit: __tests__/account.test.ts | R26-LOGIN | pilot |

**Preconditions:** An APK or Play bundle built without the FIREBASE_* secrets (today's Play bundle).

**Steps:**
1. Install and open the app.

**Expected:**
- No sign-up screen and no Sign-up card in Accounts; the screen lock still applies.

### UI-LOCK-009 · Restore and the sample shop leave the sign-up alone

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P2 | Data integrity | Manual | R26-LOGIN, R25-BACKUP, R3-DEMO | pilot |

**Preconditions:** Signed up.

**Steps:**
1. Accounts > Restore from file, pick a backup, Replace.
2. Accounts > Try a sample shop > Open Selvam Fish Stall, then Back to my books.
3. Close and reopen the app.

**Expected:**
- Accounts still shows "Signed up with" the same number after each step; no sign-up screen on reopening, only the unlock prompt.

**Notes:** The sign-up is kept in `profitsh-account.json`, next to the books folder, so backups never carry it and restore never changes it.

### UI-LOCK-010 · Same number on a new phone

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P2 | Functional | Manual | R26-LOGIN, R3-CLOUD | pilot |

**Preconditions:** Shop signed up on phone A with the cloud copy on. Phone B with a fresh install.

**Steps:**
1. On phone B, sign up with the same number.
2. Accounts > Cloud copy on phone B.

**Expected:**
- Sign-up works; phone B's Shop ID is the same as phone A's.
- Phone B starts with empty books (the cloud copy is one-way); restore phone A's backup file to bring the books over.

**Notes:** Two phones on one number both write into the same Firebase folder; the newest phone's books win for days both changed. Fine for one shop moving phones, not for two phones used at once.

### UI-LOCK-011 · Closing the app before typing the code costs no second SMS

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P1 | Usability | Manual + Unit: __tests__/account.test.ts | R26-LOGIN | pilot |

**Preconditions:** Fresh install, not signed up.

**Steps:**
1. Type the mobile number and tap Send code; wait for the SMS.
2. Close Profitsh fully without typing the code, then open it again.
3. Type the code from the first SMS and tap Confirm.

**Expected:**
- Step 2: after the welcome screen the app opens straight on "We sent a 6-digit code to +91 xxxxx xxxxx." No new SMS arrives. Send the code again stays greyed until 30 seconds after the first send.
- Step 3: sign-up completes and Sell shows.
- If the code has expired, the app says "That code has expired. Send a new one." and Send the code again sends a fresh one.
- Change number forgets the remembered request.

**Notes:** The phone keeps only Firebase's id for the request and the number (`profitsh-signup-pending.json`), never the code; Firebase checks the code. Offered again for up to 24 hours; deleted once sign-up completes.

### UI-LOCK-012 · Sign up now from Accounts after choosing Later

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P2 | Usability | Manual | R26-LOGIN | pilot |

**Preconditions:** Sign-up skipped with Later during this open (UI-LOCK-007), app open.

**Steps:**
1. Accounts > Sign-up and lock card: tap Sign up now.
2. Tap Later again on the sign-up screen (or complete sign-up).

**Expected:**
- Step 1: the sign-up screen shows at once, without closing the app.
- Step 2 (Later): back in the app straight away, no new unlock prompt. Step 2 (sign-up done): the card shows "Signed up with +91 xxxxx xxxxx" and the button is gone.
- The sign-up screen's message after an error now shows Firebase's own reason in brackets, for example (auth/invalid-app-credential: …), so a failed try can be diagnosed.
