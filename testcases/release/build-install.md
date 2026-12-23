# Release — Build, install, Play

Source: `.github/workflows/CI.yml`, `Build.yml`, `Play.yml`; `app.json`; `plugins/withPlaySigning.js`; `docs/PLAY-STORE.md`.

### REL-CI-001 · Lint, typecheck and tests pass

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P1 | Regression | Unit: __tests__/logic.test.ts | R2-CI | pilot |

**Preconditions:** Clean checkout, `npm ci`.

**Steps:**
1. `npm run lint`, `npm run typecheck`, `npm test`.

**Expected:**
- All pass with no warnings treated as errors. `npm test` includes `__tests__/testcases.test.ts` (this folder's format check).

### REL-CI-002 · Test case folder is valid and exports are current

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P1 | Regression | Unit: __tests__/testcases.test.ts | R2-CI | pilot |

**Preconditions:** Any change under `testcases/`.

**Steps:**
1. `npm run testcases -- --check`.

**Expected:**
- No errors; `testcases.csv` and `COVERAGE.md` match the Markdown files.

### REL-APK-001 · Sideload APK installs and opens

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P1 | Compatibility | Manual | R2-CI, R26-BRAND | pilot |

**Preconditions:** APK artifact from the Build Android APK workflow. Phones on Android 10, 13 and 16.

**Steps:**
1. Install the APK (allow install from this source).
2. Open from the launcher.

**Expected:**
- Installs; launcher shows the Profitsh icon and name "Profitsh"; adaptive and themed (monochrome) icon look right on Android 13+.
- App opens on Sell.

### REL-APK-002 · A new sideload APK installs over the old one and keeps data

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P1 | Data integrity | Manual | R25-STORAGE | pilot |

**Preconditions:** Previous pilot APK with books (see E2E-FLOW-007).

**Steps:**
1. Install the new APK over it.

**Expected:**
- "Update" (not a signature conflict); books kept. Both are signed with the same debug key.

### REL-APK-003 · Version and package

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P2 | Functional | Manual | R26-PLAY | pilot |

**Preconditions:** Installed APK.

**Steps:**
1. Android Settings > Apps > Profitsh > App info (or `adb shell dumpsys package com.profitsh.fishledger | grep version`).

**Expected:**
- Package `com.profitsh.fishledger`, versionName 1.2.3, versionCode 7 on `claude/splash-welcome` (raise both for every release).

### REL-APK-004 · Only needed permissions

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P1 | Security | Manual | R26-PLAY | pilot |

**Preconditions:** Installed APK.

**Steps:**
1. `adb shell dumpsys package com.profitsh.fishledger | grep permission`; App info > Permissions.

**Expected:**
- No SYSTEM_ALERT_WINDOW, no READ/WRITE_EXTERNAL_STORAGE. No runtime permission prompt at any point (file picker and share sheet need none).
- The firebase build asks for no extra permission either.

### REL-PLAY-001 · Play bundle is upload-signed and targets API 36

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P1 | Functional | Unit: __tests__/play-signing.test.ts | R26-PLAY | pilot |

**Preconditions:** Upload key secrets set in GitHub (owner step). Run the Play workflow.

**Steps:**
1. Check the workflow's signature and targetSdk steps; download the AAB.

**Expected:**
- AAB signed with the upload key (not the debug key); targetSdk 36; versionCode matches app.json.
- Without secrets the job builds a test-signed bundle and says so.

### REL-PLAY-002 · Play install replaces a sideloaded app only after uninstall

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P1 | Data integrity | Manual | R26-PLAY, R25-BACKUP | pilot |

**Preconditions:** Pilot phone with a sideloaded APK and books. App available in a Play closed test.

**Steps:**
1. Back up now. 2. Uninstall the sideloaded app. 3. Install from Play. 4. Restore the backup.

**Expected:**
- Play refuses to update over the sideloaded app (different key) until uninstalled.
- After restore all books are back. The owner guide describes these steps.

### REL-PLAY-003 · Store listing and privacy policy match the app

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P2 | Functional | Manual | R26-PLAY | pilot |

**Preconditions:** `docs/PLAY-STORE.md`, `docs/PRIVACY.md`, store graphics in `store/`.

**Steps:**
1. Compare listing text (EN and TA), Data safety answers and privacy policy with what the build does.

**Expected:**
- No feature claimed that the app lacks (no credit, no cloud unless the firebase build is the one published).
- Data safety says no data collected for the offline build; if Firebase ships, it lists the cloud copy.
- Icon 512 × 512 and feature graphic 1024 × 500 present.
