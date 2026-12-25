# Sign-up with a mobile number, and the screen lock

Asked by Abdul on 24 Dec 2026: the owner signs up once with their mobile number and a one-time
code (OTP) by SMS; after that, every time the app opens it asks for the phone's own screen lock
(fingerprint, face, or the phone's PIN / pattern / password, whichever the phone has).

Draft on branch `claude/login-lock` (v1.2.4, versionCode 8), built on `claude/splash-welcome`
(v1.2.3). Not merged. If a different base is chosen, this branch needs rebasing onto it.

## What the owner sees

1. **First open:** splash, welcome screen, then **Sign up with your mobile number** (English / தமிழ் switch at the top).
   They type the 10-digit number, tap **Send code**, type the 6-digit code from the SMS, tap **Confirm**. The app opens on Sell.
   If they close the app before typing the code, reopening goes straight back to the code screen for the same number, so the first SMS still works and no second one is sent (the phone keeps Firebase's id for the request, never the code; offered for up to 24 hours).
2. **Every open after that:** splash, welcome screen, then the phone's own **Unlock Profitsh** prompt.
   Fingerprint or face if set up, with the phone's PIN / pattern as the fallback; PIN only if that is all the phone has.
   Cancel leaves a **Profitsh is locked** screen with an **Unlock** button.
3. **Coming back after 5 minutes or more** in the background asks again. Shorter trips (checking a UPI payment) don't.
4. **Phone with no screen lock:** the app opens, with a reminder banner and a **Set lock** button that opens the phone's security settings.
5. **Accounts** shows a **Sign-up and lock** card: the number signed up with, and whether the phone has a screen lock.

## Options considered

### How the SMS code is sent

| Option | What it takes | Verdict |
|---|---|---|
| **A. Firebase phone auth with the Firebase JS SDK the app already uses** (chosen for the draft) | Google's reCAPTCHA check runs in a small web view (`react-native-webview`) on the project's Firebase address; Firebase sends the SMS. No new native Firebase setup, no `google-services.json`. | Smallest change. Links the number to the **same** Firebase user as the cloud copy, so nothing moves. The owner may now and then see a reCAPTCHA picture puzzle. |
| B. React Native Firebase (`@react-native-firebase/auth`, native) | `google-services.json`, SHA-1 / SHA-256 of the debug, upload **and** Play app-signing keys in the Firebase console, Play Integrity. The cloud copy would have to move to the native SDK too, or the two would sign in as different users. | Smoother (no puzzle, Android can read the SMS by itself), but a bigger change: a second Firebase SDK and key fingerprints only Abdul can add. Worth it later, before a public launch. |
| C. Indian SMS provider (MSG91, Twilio Verify and similar) | A small server (for example a Firebase Cloud Function), DLT registration of the sender and the SMS template with an Indian telecom operator, which needs a business identity. | Cheapest per SMS at scale, most setup and paperwork. Not needed for a pilot. |

### The screen lock

`expo-local-authentication` (Expo's own module, SDK 58). On Android it asks for "weak or strong biometrics **or** the
device credential", so one prompt covers fingerprint, face and PIN / pattern / password. If the phone has no lock at
all it reports `not_enrolled`, and the app opens with the reminder. Nothing about the fingerprint or face ever reaches
the app; Android only says yes or no.

## Costs (checked 24 Dec 2026)

- Firebase's free Spark plan doesn't offer SMS sign-up; it needs the **Blaze** (pay as you go) plan, with a billing account and a card ([Firebase pricing](https://firebase.google.com/pricing)).
- SMS to India: **US$0.07 per SMS**; the page also says the first 10 SMS a day aren't billed ([Identity Platform pricing](https://cloud.google.com/identity-platform/pricing)). An owner signs up once, plus resends, so a pilot of a few shops costs cents.
- The Realtime Database cloud copy stays within the free amounts on Blaze at pilot size.
- **Set a budget alert** in Google Cloud billing when Blaze is turned on (for example ₹500 a month). SMS sign-up is a known target for SMS-pumping fraud; the SMS region policy below and a budget alert are the guard.
- Test phone numbers (below) send no SMS and cost nothing.

## Free options looked at (24 Dec 2026, Abdul asked)

| Option | Free? | Fit |
|---|---|---|
| Firebase phone auth on Blaze (this draft) | Google's Identity Platform pricing page says the first 10 SMS a day aren't billed; US$0.07 each after that. Blaze needs a billing account with a card. | No change to the draft. A pilot of a few shops stays inside 10 a day. |
| Firebase test phone numbers | No SMS is sent, so nothing is charged. | Only for trying the flow and for Play reviewers; real owners can't use them. |
| No check: owner types the number, no code | Free. | Smallest. Anyone could type any number, and the number can't be trusted to find the shop's data on a new phone. |
| Own SIM as a gateway: SMS Gateway for Android (sms-gate.app, free, open source) or textbee (free plan 50 SMS a day, 300 a month) | Free apart from the SIM's own SMS pack. | A spare Android phone sends the codes from its SIM. Needs a small server to make and check codes and to sign the owner in to Firebase (Cloud Functions themselves need Blaze), the phone must stay on, and operators can flag a personal number that sends many codes. |
| Truecaller sign-in SDK | Price not stated in the pages read. | Verifies Indian numbers through the Truecaller app, or a missed call for people without it. Native Android code, not ready for Expo; would also need a server to sign in to Firebase. |
| WhatsApp codes (Meta Cloud API) | Not free: Meta charges each delivered authentication message in India; its free tier covers service messages only. | |
| Firebase Phone Number Verification (carrier check, no SMS) | | Not offered in India. |

## Firebase console setup (Abdul's steps; nothing here was changed)

In project `profitsh-dcode`:

1. **Upgrade to Blaze** (Usage and billing). Set a budget alert.
2. **Authentication → Sign-in method → Phone: Enable.** Keep **Anonymous** enabled (the cloud copy still starts as an anonymous user, and sign-up links the number to it).
3. **Authentication → Settings → SMS region policy:** allow **India** only. New projects allow no region, so SMS fails until this is set.
4. **Authentication → Sign-in method → Phone → Phone numbers for testing:** add one, for example +91 99999 00001 with code 123456, to try sign-up without an SMS (also useful for Google Play's reviewers, see below).
5. **Authentication → Settings → Authorized domains:** `profitsh-dcode.firebaseapp.com` must be listed (it is by default). The reCAPTCHA page runs on it.
6. Leave **reCAPTCHA Enterprise / SMS defense** off for now; this draft uses the standard reCAPTCHA check.
7. No new GitHub secrets: the four existing `FIREBASE_*` secrets are enough. If the Firebase API key is ever restricted in Google Cloud, keep `profitsh-dcode.firebaseapp.com` allowed, because the reCAPTCHA page runs there.

## How it fits what's already there

- **Cloud copy and the anonymous user:** sign-up **links** the number to the anonymous Firebase user the cloud copy already writes as (`linkWithCredential`). Same user id, same `shops/{uid}` folder, nothing re-sent, nothing lost. The database rules don't change.
- **Number used before** (new phone, reinstall): Firebase says the number belongs to another user; the app signs in as that user instead, and the cloud copy sends this phone's books into that user's folder. Two phones on one number both write into one folder: fine for moving phones, not for two phones used at the same time.
- **Books on the phone:** untouched. The sign-up is saved in `profitsh-account.json` next to the books folder, so **Back up now** never includes it, **Restore** never changes it, and the "move unreadable books aside" step never moves it.
- **Sample shop:** unchanged. It opens from Accounts after unlocking and is never saved or sent.
- **Pilot owners updating from v1.2.3:** their books stay; they see the sign-up screen once.
- **Builds without Firebase config** (today's **Play bundle**, `Play.yml`): sign-up is skipped and only the screen lock applies. For sign-up in the Play version, `Play.yml` needs the four Firebase secrets as well, and the Play answers below change.
- **Offline:** sign-up needs internet once. Unlocking never does. If the code can't be sent (no internet, Firebase not set up, too many tries) a **Later** button appears, so a shop is never stuck at the counter; sign-up is asked again on the next open.
- **Lockout:** the phone handles it. Too many wrong fingerprints fall back to the phone's PIN; if Android locks out biometrics for a while, the app says to wait and shows Unlock.
- **Lost phone:** the screen lock protects the books on the lost phone. On the new phone the owner signs up with the same number and restores the latest backup file (the cloud copy is one-way, so it can't restore yet).
- **Changed number:** not in this draft. The old number keeps working for unlock (unlock doesn't use the number at all); changing it needs a code to the new number (`updatePhoneNumber`). A later item.
- **Forgot phone PIN:** that's the phone's own recovery (Google account); Profitsh has no separate password to forget.

## What must change before a release

**Google Play**
- **Account deletion (Play policy):** an app that lets people create an account must offer account deletion **inside the app** and through a **web link** listed in Play Console. Needed before a Play release with sign-up: a "Delete my account" button (deletes the Firebase user and its `shops/{uid}` folder) and a web page or form. Not in this draft.
- **Data safety form:** Personal info → **Phone number**: collected, for **App functionality** and **Account management**; not shared (Firebase is a service provider); encrypted in transit; deletion on request. Plus the financial info already sent by the cloud copy if that is turned on in the Play build. "Biometrics" stays **No**: the app gets only a yes or no from Android.
- **App access:** give Play's reviewers the test phone number and code from setup step 4, and say the screen lock is the phone's own.
- **Listing:** add a line such as "Sign up once with your mobile number. Open the app with your phone's fingerprint, face or PIN."

**Privacy policy (`docs/PRIVACY.md`), draft wording to add**
> **Sign-up:** you sign up once with your mobile number. The number is sent to Google Firebase (Authentication) to text you a one-time code and to keep your shop's cloud copy under your number. Google also uses it to stop spam and abuse. The developer can see the number in the Firebase console. It is not sold, shared or used for ads. Email abdulbasithn2@gmail.com to delete it.
> **Screen lock:** Profitsh asks your phone to check your fingerprint, face or PIN. The check happens inside Android; Profitsh only learns whether it passed and never receives your fingerprint, face or PIN.

The "short version" lines that say there is no account or sign-up must change too.

## Testing

- Unit tests: `__tests__/account.test.ts` (number and code checks, saved sign-up, lock rules, error messages in English and Tamil).
- Emulator job (`.github/workflows/Emulator.yml`): builds a **test** APK where the code is always 123456 and no SMS or Firebase is used (`EXPO_PUBLIC_PROFITSH_TEST_SIGNUP=1`, set only in that job; the screen shows a TEST BUILD banner), then steps through sign-up, the no-lock reminder, the PIN prompt, cancel and Unlock. Cases `UI-LOCK-001` to `006` in [`testcases/ui/login-lock.md`](../testcases/ui/login-lock.md).
- Not checkable here: a real SMS, the reCAPTCHA page on a real phone, fingerprint and face. Those need the console setup above and an APK from `Build.yml` on a phone.

## Files

| File | What |
|---|---|
| `src/lib/account.ts` | Pure rules: number and code checks, saved sign-up, when to lock, error messages |
| `src/state/account.ts` | Firebase phone sign-up (send code, confirm, link), the saved sign-up file, test-build mode |
| `src/state/firebase.ts` | One Firebase app and sign-in shared by the cloud copy and sign-up |
| `src/components/Gate.tsx` | Sign-up screen, lock screen, the no-lock reminder, relock after 5 minutes |
| `src/components/Recaptcha.tsx` | The reCAPTCHA check in a web view |
