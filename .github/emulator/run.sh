#!/usr/bin/env bash
# Runs the test cases touched by the RV-F1 / RV-F2 / RV-F4 fixes, the welcome screen (UI-NAV-008), and sign-up and
# the screen lock (UI-LOCK, in a test build where the sign-up code is always 123456), on an Android emulator.
# Usage: bash .github/emulator/run.sh <path to APK>
# Needs an emulator image where `adb root` works (AOSP "default" target), so the app's private
# files can be damaged and inspected without a debuggable build.
# Writes emulator-results/results.md and screenshots to emulator-results/; exits 1 if any case fails.

APK="$1"
PKG=com.profitsh.fishledger
HERE="$(cd "$(dirname "$0")" && pwd)"
OUT="$PWD/emulator-results"
DATA_DIR="/data/data/$PKG/files/profitsh-data"
mkdir -p "$OUT/shots"
RESULTS="$OUT/results.md"
FAILED=0

echo "| Case | Result | What was seen |" > "$RESULTS"
echo "|---|---|---|" >> "$RESULTS"
record() { echo "| $1 | $2 | $3 |" >> "$RESULTS"; echo "==> $1: $2 — $3"; [ "$2" = FAIL ] && FAILED=1; return 0; }
shot() { adb exec-out screencap -p > "$OUT/shots/$1.png" 2>/dev/null; }

SIZE=$(adb shell wm size | grep -o '[0-9]*x[0-9]*' | tail -1)
W=${SIZE%x*}; H=${SIZE#*x}
echo "Screen ${W}x${H}"

dump() {
  for _ in 1 2 3; do
    adb shell uiautomator dump /sdcard/u.xml >/dev/null 2>&1 && adb shell cat /sdcard/u.xml > /tmp/u.xml 2>/dev/null && grep -q '<node' /tmp/u.xml && return 0
    sleep 1
  done
  return 1
}
# has REGEX: element with that text / description is on screen now
has() { dump; node "$HERE/ui.js" /tmp/u.xml "$1" "$H" >/dev/null; }
# waitfor REGEX [seconds]
waitfor() { local n=${2:-20}; for _ in $(seq "$n"); do has "$1" && return 0; sleep 1; done; return 1; }
# tap REGEX: tap the element, waiting up to 10 s for it
tap() {
  local xy
  for _ in $(seq 10); do
    dump; xy=$(node "$HERE/ui.js" /tmp/u.xml "$1" "$H") && { adb shell input tap $xy; sleep 1; return 0; }
    sleep 1
  done
  echo "   (could not find '$1' to tap)"; explain "tap $1"; return 1
}
# scrolltap REGEX: scroll down the screen until the element shows, then tap it
scrolltap() {
  local xy
  for _ in $(seq 14); do
    dump; xy=$(node "$HERE/ui.js" /tmp/u.xml "$1" "$H") && { adb shell input tap $xy; sleep 1; return 0; }
    adb shell input swipe $((W - 20)) $((H * 7 / 10)) $((W - 20)) $((H * 3 / 10)) 400; sleep 1; nokeyboard
  done
  echo "   (could not find '$1' after scrolling)"; explain "scroll to $1"; return 1
}
# scrollhas REGEX: scroll through the screen looking for the element (does not tap)
scrollhas() {
  for _ in $(seq 10); do
    has "$1" && return 0
    adb shell input swipe $((W - 20)) $((H * 7 / 10)) $((W - 20)) $((H * 3 / 10)) 400; sleep 1; nokeyboard
  done
  return 1
}
# Print what is on screen (for the log) when a step can't find what it wants.
explain() {
  echo "   --- screen at this point ($1) ---"
  adb shell dumpsys window | grep -m1 -E "mCurrentFocus" | sed 's/^/   /'
  adb shell dumpsys input_method | grep -m1 -o "mInputShown=[a-z]*" | sed 's/^/   /'
  echo "   app running: $(alive && echo yes || echo no)"
  dump; node "$HERE/ui.js" /tmp/u.xml --list | head -40
  echo "   --- log ---"
  adb logcat -d 2>/dev/null | grep -E "AndroidRuntime|FATAL|ReactNativeJS|ReactNative|profitsh|ActivityManager: (Process|Killing)|DocumentsUI" | tail -40 | sed 's/^/   /'
}
# The on-screen keyboard hides the tab bar; close it if it is open.
nokeyboard() { adb shell dumpsys input_method | grep -q "mInputShown=true" && { adb shell input keyevent 4; sleep 1; }; return 0; }
alive() { adb shell pidof "$PKG" >/dev/null 2>&1; }
crashed() { adb logcat -d 2>/dev/null | grep -q -E "FATAL EXCEPTION|AndroidRuntime: FATAL|ReactNativeJS: .*(TypeError|Unhandled JS Exception)"; }
launch() { adb logcat -c; adb shell monkey -p "$PKG" -c android.intent.category.LAUNCHER 1 >/dev/null 2>&1; sleep 6; }
stop() { adb shell am force-stop "$PKG"; sleep 1; }
focused() { adb shell dumpsys window | grep -m1 mCurrentFocus | grep -q "$PKG"; }
# tab NAME: tap a tab's label in the bottom bar, the way an owner would.
tab() {
  local xy
  nokeyboard
  focused || { echo "   (app was not in front; bringing it back)"; adb shell monkey -p "$PKG" -c android.intent.category.LAUNCHER 1 >/dev/null 2>&1; sleep 3; }
  for _ in $(seq 10); do
    dump; xy=$(node "$HERE/ui.js" /tmp/u.xml "^$1\$" "$H" any) && {
      adb shell input tap $xy; sleep 2
      focused || echo "   (after tapping the $1 tab the app was no longer in front)"
      return 0
    }
    sleep 1
  done
  echo "   (could not find the $1 tab)"; explain "tab $1"; return 1
}
hastab() { dump; node "$HERE/ui.js" /tmp/u.xml "^$1\$" "$H" any >/dev/null; }
APP_UID=""
# put_file LOCAL NAME: copy a file into the app's books folder, owned by the app
put_file() {
  adb push "$1" /data/local/tmp/put.json >/dev/null
  adb shell "mkdir -p $DATA_DIR && cp /data/local/tmp/put.json $DATA_DIR/$2 && chown -R $APP_UID:$APP_UID /data/data/$PKG/files && restorecon -R /data/data/$PKG/files" >/dev/null 2>&1
}
clear_books() { adb shell "rm -rf /data/data/$PKG/files/profitsh-data*"; }
LOAD_ERR='Saved books could not be read'

# ---------- Setup ----------
adb root >/dev/null 2>&1; sleep 3; adb wait-for-device
adb shell settings put global window_animation_scale 0
adb shell settings put global transition_animation_scale 0
adb shell settings put global animator_duration_scale 0
adb install -r "$APK" || { record "Install" FAIL "APK did not install"; exit 1; }
APP_UID=$(adb shell stat -c %u "/data/data/$PKG" | tr -d '\r')
adb push "$HERE/data/good-backup.json" /sdcard/Download/good-backup.json >/dev/null
adb push "$HERE/data/damaged-backup.json" /sdcard/Download/damaged-backup.json >/dev/null
adb shell content call --uri content://media --method scan_volume --arg external_primary >/dev/null 2>&1

# Pick a file in the system file picker (opens on Recent; go to Downloads if the file isn't shown).
pick() {
  sleep 3
  if ! waitfor "^$1\$" 4; then
    tap "Show roots" || tap "Navigate up"
    tap "^Downloads?\$" || true
  fi
  tap "^$1\$"
}

# ---------- Sign-up with a mobile number (test build: no SMS, the code is always 123456) ----------
gatelog() { adb logcat -d -s ReactNativeJS:I 2>/dev/null | grep -o 'Profitsh gate: .*' | tr -d '\r'; }
# typein REGEX TEXT: tap the field, clear it, type, then close the keyboard so buttons can be tapped.
typein() {
  tap "$1" || return 1
  adb shell input keyevent 123; adb shell input keyevent $(printf '67 %.0s' $(seq 20))
  adb shell input text "$2"; sleep 1; nokeyboard
}
launch; sleep 2
STEP=ok
waitfor 'Sign up with your mobile number' 20 || STEP="no sign-up screen"
SIGNUP_SHOWN=$([ "$STEP" = ok ] && echo yes || echo no)
NOTABS=yes; hastab Sell && NOTABS=no
TESTB=no; has 'TEST BUILD' && TESTB=yes
shot 00s-signup
if [ "$SIGNUP_SHOWN" = yes ] && [ "$NOTABS" = yes ] && alive && ! crashed; then
  record "UI-LOCK-001" PASS "First open: welcome, then the sign-up screen (test-build banner shown=$TESTB); no tabs behind it"
else
  record "UI-LOCK-001" FAIL "sign-up screen=$SIGNUP_SHOWN, tabs hidden=$NOTABS, crash=$(crashed && echo yes || echo no)"; explain "sign-up"
fi
BADNUM=no; WRONG=no; CODESCREEN=no; OPENED=no
[ "$STEP" = ok ] && { typein 'Mobile number, 10 digits' 12345 || STEP="no number field"; }
[ "$STEP" = ok ] && { tap '^Send code$' || STEP="no Send code"; }
[ "$STEP" = ok ] && waitfor 'Enter a 10-digit mobile number' 5 && BADNUM=yes
[ "$STEP" = ok ] && { typein 'Mobile number, 10 digits' 9876543210 || STEP="no number field (2)"; }
[ "$STEP" = ok ] && { tap '^Send code$' || STEP="no Send code (2)"; }
[ "$STEP" = ok ] && waitfor 'sent a 6-digit code to \+91 98765 43210' 10 && CODESCREEN=yes
shot 00t-code
# Close the app before typing the code: reopening goes straight to the code screen, with no new SMS.
REMEMBERED=no
if [ "$CODESCREEN" = yes ]; then
  stop; launch; sleep 2
  waitfor 'sent a 6-digit code to \+91 98765 43210' 15 && gatelog | grep -q 'code request remembered' && ! gatelog | grep -q 'code sent' && REMEMBERED=yes
  shot 00t2-code-after-reopen
  echo "   gate log after reopening: $(gatelog | tr '\n' ';')"
fi
if [ "$REMEMBERED" = yes ]; then
  record "UI-LOCK-011" PASS "Closed before typing the code; reopened straight on the code screen for +91 98765 43210, no new code sent"
else
  record "UI-LOCK-011" FAIL "code screen before closing=$CODESCREEN; after reopening: code screen=$(has 'sent a 6-digit code' && echo yes || echo no); log: $(gatelog | tr '\n' ';')"
fi
[ "$STEP" = ok ] && [ "$CODESCREEN" = yes ] && { typein 'code from the SMS' 111111 && tap '^Confirm$' || STEP="no code field"; }
[ "$STEP" = ok ] && waitfor 'That code is wrong' 5 && WRONG=yes
shot 00u-wrong-code
[ "$STEP" = ok ] && [ "$CODESCREEN" = yes ] && { typein 'code from the SMS' 123456 && tap '^Confirm$' || STEP="no code field (2)"; }
sleep 2
hastab Sell && OPENED=yes
NOLOCK_BANNER=no; has 'no screen lock' && NOLOCK_BANNER=yes
shot 00v-signed-up
ACCT=$(adb shell cat "/data/data/$PKG/files/profitsh-account.json" 2>/dev/null | tr -d '\r')
echo "   gate log: $(gatelog | tr '\n' ';')"
if [ "$STEP" = ok ] && [ "$BADNUM" = yes ] && [ "$CODESCREEN" = yes ] && [ "$WRONG" = yes ] && [ "$OPENED" = yes ] && echo "$ACCT" | grep -q '"phone":"+919876543210"'; then
  record "UI-LOCK-002" PASS "Short number refused; code screen for +91 98765 43210; wrong code refused; right code opened Sell; saved: $ACCT"
else
  record "UI-LOCK-002" FAIL "step=$STEP, short number refused=$BADNUM, code screen=$CODESCREEN, wrong code refused=$WRONG, opened=$OPENED, saved='$ACCT'"
fi
if [ "$OPENED" = yes ] && [ "$NOLOCK_BANNER" = yes ]; then
  record "UI-LOCK-005" PASS "Emulator has no screen lock: app opened with the set-a-screen-lock reminder"
else
  record "UI-LOCK-005" FAIL "opened=$OPENED, reminder banner=$NOLOCK_BANNER"
fi
stop

# ---------- UI-NAV-008 (part): welcome screen after the splash, then Sell ----------
# The welcome screen writes one line to the phone's log when it shows and one when it closes.
launch; sleep 2
WLOG=$(adb logcat -d -s ReactNativeJS:I 2>/dev/null | grep -o 'Profitsh welcome: .*' | tr -d '\r')
echo "$WLOG" | sed 's/^/   /'
CLOSED=$(echo "$WLOG" | grep -o 'closed after [0-9]* ms, greeting=[^,]*' | head -1)
shot 00a-after-welcome
if echo "$WLOG" | grep -q 'welcome: shown' && [ -n "$CLOSED" ] && echo "$CLOSED" | grep -q 'greeting=Welcome!' && hastab Sell && ! has '^Welcome!' && alive && ! crashed; then
  record "UI-NAV-008 (welcome)" PASS "Welcome screen showed, then $CLOSED by itself; Sell is showing"
else
  record "UI-NAV-008 (welcome)" FAIL "log: '$(echo "$WLOG" | tr '\n' ' ')'; Sell tab=$(hastab Sell && echo yes || echo no); crash=$(crashed && echo yes || echo no)"
fi
# Position: logo exactly where the phone's splash had it at the hand-over (within 1 dp), then the
# fish-and-text block in the middle between the status and navigation bars (within 2 dp).
HAND=$(echo "$WLOG" | sed -n 's/.*logo centre off screen centre by \(-\?[0-9.]*\) dp.*/\1/p' | head -1)
CENTRED=$(echo "$WLOG" | grep 'welcome: centred' | tail -1)
MOVES=$(echo "$WLOG" | grep -c 'welcome: centred')
OFF=$(echo "$CENTRED" | sed -n 's/.*off safe-area middle by \(-\?[0-9.]*\) dp.*/\1/p')
if [ -n "$HAND" ] && [ -n "$OFF" ] && [ "$MOVES" -eq 1 ] && awk -v a="$HAND" -v b="$OFF" 'BEGIN { exit !((a < 0 ? -a : a) <= 1 && (b < 0 ? -b : b) <= 2) }'; then
  record "UI-NAV-012" PASS "Hand-over: logo centre ${HAND} dp from the splash logo's place; then ${CENTRED#*welcome: }"
else
  record "UI-NAV-012" FAIL "hand-over offset '${HAND}' dp (want within 1); moved $MOVES times (want 1); last centred line '${CENTRED}' (want within 2 dp)"
fi
record "UI-NAV-008 (logo splash)" "NOT RUN" "The phone's own splash is too quick to check here; look at it on a real phone"
stop

# ---------- Screen lock: the phone's PIN opens the app ----------
adb shell locksettings set-pin 1111 >/dev/null 2>&1
# waitlog REGEX [seconds]: wait for a gate line in the phone's log
waitlog() { local n=${2:-20}; for _ in $(seq "$n"); do gatelog | grep -q "$1" && return 0; sleep 1; done; return 1; }
launch
PROMPT=no; waitlog 'screen lock set' 20 && PROMPT=yes
sleep 3
HIDDEN=yes; hastab Sell && HIDDEN=no
shot 00w-lock-prompt
adb shell input text 1111; adb shell input keyevent 66; sleep 3
UNLOCKED=no; waitlog 'unlock open' 10 && hastab Sell && UNLOCKED=yes
shot 00x-unlocked
echo "   gate log: $(gatelog | tr '\n' ';')"
if [ "$PROMPT" = yes ] && [ "$HIDDEN" = yes ] && [ "$UNLOCKED" = yes ] && ! has 'Sign up with your mobile number' && alive && ! crashed; then
  record "UI-LOCK-003" PASS "PIN set: no sign-up again; books hidden behind the phone's prompt; PIN 1111 opened Sell"
else
  record "UI-LOCK-003" FAIL "prompt=$PROMPT, books hidden=$HIDDEN, unlocked=$UNLOCKED"; explain "screen lock"
fi
# Coming back within 5 minutes does not lock again.
adb shell input keyevent 3; sleep 3
adb shell monkey -p "$PKG" -c android.intent.category.LAUNCHER 1 >/dev/null 2>&1; sleep 4
BACK=no; hastab Sell && ! gatelog | grep -q 'locked again' && BACK=yes
if [ "$BACK" = yes ]; then record "UI-LOCK-006 (part)" PASS "Home and back within seconds: still open, no new prompt"; else record "UI-LOCK-006 (part)" FAIL "after Home and back: Sell showing=$(hastab Sell && echo yes || echo no); log: $(gatelog | tr '\n' ';')"; fi
record "UI-LOCK-006 (after 5 minutes)" "NOT RUN" "Waiting 5 minutes is left to the phone check"
# Cancel the prompt (Back): lock screen with an Unlock button, then unlock with it.
stop; launch
waitlog 'screen lock set' 20; sleep 3
# With only a PIN set, Android 14 shows a full-screen PIN pad: the first Back closes its keyboard,
# the next one cancels the prompt.
for _ in 1 2 3; do
  adb shell dumpsys window | grep -m1 mCurrentFocus | grep -q BiometricPrompt || break
  adb shell input keyevent 4; sleep 1
done
sleep 1
CANCELLED=no; waitlog 'unlock retry' 5 && waitfor '^Unlock$' 5 && ! hastab Sell && CANCELLED=yes
shot 00y-locked-screen
RETRY=no
if [ "$CANCELLED" = yes ]; then
  adb logcat -c; tap '^Unlock$'; sleep 3
  adb shell input text 1111; adb shell input keyevent 66; sleep 3
  waitlog 'unlock open' 10 && hastab Sell && RETRY=yes
fi
if [ "$CANCELLED" = yes ] && [ "$RETRY" = yes ]; then
  record "UI-LOCK-004" PASS "Cancelling the prompt left the 'Profitsh is locked' screen; Unlock brought the prompt back and the PIN opened Sell"
else
  record "UI-LOCK-004" FAIL "lock screen after cancel=$CANCELLED, unlocked with button=$RETRY; log: $(gatelog | tr '\n' ';')"; explain "lock screen"
fi
stop
adb shell locksettings clear --old 1111 >/dev/null 2>&1

# ---------- Smoke: fresh install opens ----------
launch
if alive && hastab Sell && hastab Accounts && ! crashed; then record "Smoke (fresh install)" PASS "App opens on Sell with empty books"; else record "Smoke (fresh install)" FAIL "App did not open cleanly"; fi
shot 00-fresh
# UI-NAV-007 (safe area): header below the status bar, tab bar above the navigation bar, tabs work.
dump
TABB=$(node "$HERE/ui.js" /tmp/u.xml ', Accounts$' "$H" any --bounds)
TITLEB=$(node "$HERE/ui.js" /tmp/u.xml '^Profitsh$' "$H" any --bounds)
NAVMODE=$(adb shell settings get secure navigation_mode | tr -d '\r')
NAVF=$(adb shell dumpsys window | grep -o -m1 'navigationBars frame=\[[0-9,]*\]\[[0-9,]*\]')
STATF=$(adb shell dumpsys window | grep -o -m1 'statusBars frame=\[[0-9,]*\]\[[0-9,]*\]')
NAVTOP=$(echo "$NAVF" | sed -n 's/.*frame=\[[0-9]*,\([0-9]*\)\].*/\1/p')
STATBOTTOM=$(echo "$STATF" | sed -n 's/.*\]\[[0-9]*,\([0-9]*\)\]$/\1/p')
TABBOTTOM=$(echo "$TABB" | awk '{print $4}')
TITLETOP=$(echo "$TITLEB" | awk '{print $2}')
TABS_WORK=yes
for T in Accounts Stock Buy Sell; do tab "$T" >/dev/null; focused || TABS_WORK=no; done
shot 00b-tabs
if [ -n "$NAVTOP" ] && [ -n "$TABBOTTOM" ] && [ -n "$STATBOTTOM" ] && [ -n "$TITLETOP" ]; then
  if [ "$TABBOTTOM" -le "$NAVTOP" ] && [ "$TITLETOP" -ge "$STATBOTTOM" ] && [ "$TABS_WORK" = yes ]; then
    record "UI-NAV-007" PASS "3-button navigation (mode $NAVMODE): tab bar ends at y=$TABBOTTOM, above the navigation bar at y=$NAVTOP; title starts at y=$TITLETOP, below the status bar ending at y=$STATBOTTOM; tapping each tab label stayed in the app"
  else
    record "UI-NAV-007" FAIL "navigation mode $NAVMODE: tab bar ends y=$TABBOTTOM (navigation bar starts y=$NAVTOP); title starts y=$TITLETOP (status bar ends y=$STATBOTTOM); tab taps stayed in the app=$TABS_WORK"
  fi
else
  record "UI-NAV-007" "NOT RUN" "Could not read positions (tab '$TABB', title '$TITLEB', $NAVF, $STATF)"
fi
record "UI-NAV-007 (keyboard, gesture navigation, notch)" "NOT RUN" "Not covered by this emulator check; needs a real phone"

# ---------- NFR-REL-002 (part): broken records on the phone open with the banner, not a crash ----------
stop; clear_books
put_file "$HERE/data/broken-core.json" core.json
put_file "$HERE/data/broken-log.json" log-2026-12.json
launch; sleep 2
if alive && ! crashed && has "$LOAD_ERR"; then
  record "NFR-REL-002 (damaged records on phone)" PASS "Opens with the load-error banner; no crash"
else
  record "NFR-REL-002 (damaged records on phone)" FAIL "alive=$(alive && echo yes || echo no), crash in log=$(crashed && echo yes || echo no), banner=$(has "$LOAD_ERR" && echo yes || echo no)"
fi
shot 01-broken-records
record "NFR-REL-002 (error screen)" "NOT RUN" "Error screen needs a screen that throws; with the fix, damaged books no longer make one throw"

# ---------- UI-NAV-005: unreadable books show the banner and are not changed ----------
stop; clear_books
put_file "$HERE/data/good-backup.json" core.json   # placeholder so the folder exists
adb shell "echo -n '{bad' > $DATA_DIR/core.json"
BEFORE=$(adb shell cat "$DATA_DIR/core.json" | tr -d '\r')
launch
OK1=no; has "$LOAD_ERR" && OK1=yes
shot 02-load-error
stop; launch
OK2=no; has "$LOAD_ERR" && OK2=yes
AFTER=$(adb shell cat "$DATA_DIR/core.json" | tr -d '\r')
if [ "$OK1" = yes ] && [ "$OK2" = yes ] && [ "$BEFORE" = "$AFTER" ] && alive; then
  record "UI-NAV-005" PASS "Banner on open and after reopening; core.json unchanged ('$AFTER')"
else
  record "UI-NAV-005" FAIL "banner first=$OK1, after reopen=$OK2, file before='$BEFORE' after='$AFTER'"
fi

# ---------- UI-ACC-018 + DATA-STO-013: restore while books can't be read ----------
tab Accounts
sleep 2
STEP=ok
if ! alive || crashed; then STEP="app closed after opening Accounts"; explain "after Accounts tab"; fi
shot 02b-accounts
[ "$STEP" = ok ] && { scrolltap '^Restore from file$' || STEP="no Restore button"; }
[ "$STEP" = ok ] && { pick good-backup.json || STEP="file picker"; }
[ "$STEP" = ok ] && { waitfor 'Replace all data on this phone' 10 || STEP="no Replace dialog"; }
DIALOG=no; has '1 sales and 1 stock batches' && DIALOG=yes
shot 03-restore-dialog
[ "$STEP" = ok ] && { tap '^Replace$' || STEP="no Replace button"; }
[ "$STEP" = ok ] && { waitfor '^Restored\.$' 10 || STEP="no Restored message"; }
shot 04-restored
tap '^OK$' >/dev/null 2>&1
BANNER_GONE=no; has "$LOAD_ERR" || BANNER_GONE=yes
FILES=$(adb shell "ls $DATA_DIR" | tr -d '\r' | tr '\n' ' ')
ASIDE_DIR=$(adb shell "ls -d /data/data/$PKG/files/profitsh-data-unreadable-*" 2>/dev/null | tr -d '\r' | head -1)
ASIDE=$( [ -n "$ASIDE_DIR" ] && adb shell cat "$ASIDE_DIR/core.json" | tr -d '\r')
stop; launch
NOBANNER_AFTER=no; has "$LOAD_ERR" || NOBANNER_AFTER=yes
tab Stock
SEER=no; waitfor 'Seer' 8 && SEER=yes
shot 05-after-restart-stock
if [ "$STEP" = ok ] && [ "$DIALOG" = yes ] && [ "$BANNER_GONE" = yes ] && [ "$NOBANNER_AFTER" = yes ] && [ "$SEER" = yes ]; then
  record "UI-ACC-018" PASS "Dialog showed 1 sale / 1 batch; banner gone after Replace; after reopening no banner and Seer in Stock"
else
  record "UI-ACC-018" FAIL "step=$STEP, dialog counts=$DIALOG, banner gone=$BANNER_GONE, no banner after reopen=$NOBANNER_AFTER, Seer in Stock=$SEER"
fi
if echo "$FILES" | grep -q core.json && echo "$FILES" | grep -q 'log-' && [ "$ASIDE" = '{bad' ] && [ "$NOBANNER_AFTER" = yes ]; then
  record "DATA-STO-013" PASS "profitsh-data now: $FILES; unreadable core.json kept in $(basename "$ASIDE_DIR")"
else
  record "DATA-STO-013" FAIL "profitsh-data: '$FILES'; side folder: '$ASIDE_DIR' holds '$ASIDE'"
fi

# ---------- UI-ACC-017: a damaged backup is refused ----------
tab Accounts
STEP=ok
scrolltap '^Restore from file$' || STEP="no Restore button"
[ "$STEP" = ok ] && { pick damaged-backup.json || STEP="file picker"; }
REFUSED=no; waitfor 'backup file is damaged' 10 && REFUSED=yes
NODIALOG=yes; has 'Replace all data on this phone' && NODIALOG=no
shot 06-damaged-refused
tap '^OK$' >/dev/null 2>&1
stop; launch
tab Stock
STILL=no; waitfor 'Seer' 8 && STILL=yes
if [ "$STEP" = ok ] && [ "$REFUSED" = yes ] && [ "$NODIALOG" = yes ] && [ "$STILL" = yes ] && alive && ! crashed; then
  record "UI-ACC-017" PASS "Refused with the damaged-file message, no Replace dialog; after reopening books unchanged, no crash"
else
  record "UI-ACC-017" FAIL "step=$STEP, refused=$REFUSED, no Replace dialog=$NODIALOG, books unchanged=$STILL"
fi

# ---------- UI-DEMO-004 / UI-DEMO-005: the sample shop is never offered as a backup ----------
# Control: the owner's own books (restored above, never backed up) do show the reminder on Stock.
CONTROL=no; has 'No backup in the last 7 days' && CONTROL=yes
shot 07-owner-stock-reminder
tab Accounts
scrolltap '^Open Selvam Fish Stall$'
INDEMO=no; waitfor '^Back to my books$' 8 && INDEMO=yes
adb shell input swipe $((W / 2)) $((H * 3 / 10)) $((W / 2)) $((H * 8 / 10)) 200
NOCARD=yes; scrollhas '^Restore from file$' && NOCARD=no
scrollhas '^Back up now$' && NOCARD=no
shot 08-demo-accounts
if [ "$INDEMO" = yes ] && [ "$NOCARD" = yes ]; then
  record "UI-DEMO-004" PASS "Sample shop open; no Backup card in Accounts"
else
  record "UI-DEMO-004" FAIL "sample shop open=$INDEMO, no backup card=$NOCARD"
fi
# Move the clock 6 days forward: the sample shop's last backup (2 days before it opened) is now 8 days old.
adb shell settings put global auto_time 0
adb shell "date $(date -u -d '+6 days' +%m%d%H%M%Y.%S)" >/dev/null
sleep 2
tab Stock; sleep 2
NOBANNER=yes; has 'No backup in the last 7 days' && NOBANNER=no
has '^Back up now$' && NOBANNER=no
STILLDEMO=no; has '^Back to my books$' && STILLDEMO=yes
shot 09-demo-stock-plus-6-days
if [ "$CONTROL" = yes ] && [ "$STILLDEMO" = yes ] && [ "$NOBANNER" = yes ]; then
  record "UI-DEMO-005" PASS "Owner's Stock shows the reminder (control); sample shop's Stock 6 days later shows none"
else
  record "UI-DEMO-005" FAIL "control reminder on owner's Stock=$CONTROL, still in sample shop=$STILLDEMO, no reminder in sample shop=$NOBANNER"
fi
adb shell settings put global auto_time 1

echo
cat "$RESULTS"
[ -n "$GITHUB_STEP_SUMMARY" ] && { echo "## Emulator test cases"; cat "$RESULTS"; } >> "$GITHUB_STEP_SUMMARY"
exit $FAILED
