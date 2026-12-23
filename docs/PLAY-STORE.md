# Publishing Profitsh on Google Play

Everything the Play Console asks for is ready in this repo except the parts only the account owner can do: the developer account, the upload key, screenshots from your phone, and pressing submit.

Checked 17 Dec 2026 against Google's own pages:
- New apps must target Android 16 (API 36). Profitsh targets 36; the Play build checks this and fails if it drops. ([Google](https://developer.android.com/google/play/requirements/target-sdk))
- A **personal** developer account made after 13 Nov 2023 must run a **closed test with at least 12 testers, opted in for 14 days in a row**, before it can publish to everyone. An organisation account does not have this rule but needs a D-U-N-S number. ([Google](https://support.google.com/googleplay/android-developer/answer/14151465))

## What is in the repo

| Item | File | Play Console field |
|---|---|---|
| App icon 512×512 | `store/icon-512.png` | Store listing → App icon |
| Feature graphic 1024×500 | `store/feature-graphic.png` | Store listing → Feature graphic |
| Logo source (SVG) | `assets/brand/` | — |
| Launcher icons (adaptive, themed) | `assets/icon.png`, `assets/android-icon-*.png` | built into the app |
| Privacy policy | `docs/PRIVACY.md` | App content → Privacy policy (use the page's GitHub link) |
| Store text, English and Tamil | below | Store listing |
| Signed bundle (AAB) | Actions → **Build Play Store bundle (AAB)** | Testing / Production → Create release |

To change the logo, edit `scripts/brand_mark.py` and run `python3 -m pip install cairosvg && python3 scripts/make_brand_assets.py`.

## Step 1. Make the upload key (once, on your computer)

Google re-signs the app with its own key (Play App Signing). You sign uploads with an **upload key**. Keep the file and passwords safe and private; if lost, Google can reset it, but it takes days.

```sh
keytool -genkeypair -v -keystore profitsh-upload.jks -storetype PKCS12 \
  -alias profitsh-upload -keyalg RSA -keysize 2048 -validity 10000
base64 -w0 profitsh-upload.jks > profitsh-upload.jks.b64     # macOS: base64 -i profitsh-upload.jks
```

In GitHub: repo **Settings → Secrets and variables → Actions → New repository secret**, add four secrets:

| Secret | Value |
|---|---|
| `PROFITSH_UPLOAD_KEYSTORE_BASE64` | contents of `profitsh-upload.jks.b64` |
| `PROFITSH_UPLOAD_STORE_PASSWORD` | the keystore password you typed |
| `PROFITSH_UPLOAD_KEY_ALIAS` | `profitsh-upload` |
| `PROFITSH_UPLOAD_KEY_PASSWORD` | the key password (same as the store password unless you chose another) |

Never commit the `.jks` file or the passwords.

## Step 2. Build the bundle

GitHub → **Actions → Build Play Store bundle (AAB) → Run workflow**, pick the branch, run. When it finishes, download the artifact **profitsh-play-aab-upload-signed** (it contains `app-release.aab`). The run summary shows the version, package and target SDK.

If the secrets are missing, the run still passes but the artifact is called **profitsh-play-aab-test-signed**. That one is only proof that the build works. Do not upload it.

Every new upload needs a higher `android.versionCode` in `app.json` (now 7).

## Step 3. Play Console

1. Create the developer account at play.google.com/console (one-time US$25 fee, identity check). Choose personal or organisation.
2. **Create app**: name `Profitsh`, default language English (India), App, Free.
3. **Testing → Closed testing**: create a track, add at least 12 testers' Gmail addresses (or a Google Group), upload the AAB, roll out. Testers must opt in through the link and stay in for 14 days. Shop owners in the pilot can be testers.
4. After 14 days, **apply for production** from the Dashboard and answer Google's questions about the test.

## Step 4. Store listing (paste these)

**App name** (30 max): `Profitsh: Fish Shop Profit`

**Short description, English** (80 max):
Fish shop accounts on your phone: stock, sales and daily profit. Works offline.

**Full description, English:**

Profitsh keeps a fish shop's books on the phone, from the harbour to the counter.

BUY AT THE HARBOUR
• Record each lot: fish, kg, and price per kg or the lot total
• Add transport, ice and labour. Profitsh spreads them across the fish so you see the real cost per kg

SELL AT THE COUNTER
• Tap the fish, then tap a weight from ¼ kg to 5 kg, or sell by amount ("₹500 worth")
• Add the cleaning or cutting charge
• Mark the sale as Cash or UPI
• A colour price check (good, low, below cost) tells you if the price is right. Customers can't see your cost

STOCK AND FRESHNESS
• Oldest fish is sold first, with "sell first" alerts
• Write off spoiled or unsold fish with a reason

KNOW YOUR PROFIT
• Profit for the day or week after fish cost, wastage and shop expenses (ice, covers, wages, rent, power)
• The cash that should be in your drawer
• Profit for each fish, and a summary to share on WhatsApp

SAFE AND PRIVATE
• Works without internet
• Your books stay on your phone. No account, no sign-up, no ads
• Back up to WhatsApp or Google Drive in one tap, and restore on a new phone

Available in English and Tamil.

**Tamil (ta-IN)**: in the console, Store listing → Manage translations → add Tamil, then paste:

Short description:
மீன் கடை கணக்கு உங்க போன்லயே: ஸ்டாக், விற்பனை, தினசரி லாபம். நெட் தேவையில்ல.

Full description:

Profitsh-ல துறைமுகத்துல வாங்கினதுல இருந்து கடையில விக்கிற வரைக்கும் எல்லா கணக்கும் உங்க போன்லயே.

துறைமுகத்துல வாங்கும்போது
• ஒவ்வொரு லாட்டும் போடுங்க: மீன், கிலோ, கிலோ விலை இல்லன்னா மொத்த விலை
• வண்டி, ஐஸ், கூலி செலவையும் சேருங்க. ஒரு கிலோவுக்கு உண்மையான அடக்க விலை என்னன்னு ஆப்பே கணக்கு போட்டு காட்டும்

கடையில விக்கும்போது
• மீனைத் தொட்டு, ¼ கிலோ முதல் 5 கிலோ வரை எடையைத் தொடுங்க. இல்லன்னா "₹500-க்கு" ன்னு தொகையா விக்கலாம்
• சுத்தம் பண்ற / வெட்டுற கூலியையும் சேர்க்கலாம்
• பணமா, UPI-யான்னு குறிச்சிடுங்க
• விலை சரியா, குறைவா, நஷ்டமான்னு கலர்ல காட்டும். அடக்க விலை வாடிக்கையாளருக்குத் தெரியாது

ஸ்டாக், ஃப்ரெஷ்னஸ்
• பழைய மீன் முதல்ல போகும், "முதல்ல விக்கணும்" ன்னு ஞாபகப்படுத்தும்
• கெட்டுப்போன, விக்காத மீனைக் காரணத்தோட கழிச்சிடலாம்

லாபம் எவ்வளவுன்னு தெரிஞ்சுக்கோங்க
• மீன் விலை, வீணானது, கடை செலவு (ஐஸ், கவர், கூலி, வாடகை, கரண்ட்) எல்லாம் கழிச்சு அன்னைக்கு / அந்த வாரத்து லாபம்
• கல்லாவுல எவ்வளவு பணம் இருக்கணும்னு காட்டும்
• ஒவ்வொரு மீனுக்கும் லாபம், WhatsApp-ல அனுப்ப சுருக்கம்

பாதுகாப்பு
• நெட் இல்லாமலும் வேலை செய்யும்
• கணக்கு உங்க போன்லயே இருக்கும். அக்கவுண்ட், சைன்-அப், விளம்பரம் எதுவும் இல்ல
• ஒரே தொடுதல்ல WhatsApp அல்லது Google Drive-க்கு பேக்கப். புது போன்ல திரும்ப எடுத்துக்கலாம்

தமிழ், ஆங்கிலம் ரெண்டிலும் கிடைக்கும்.

**Graphics**
- App icon: `store/icon-512.png`
- Feature graphic: `store/feature-graphic.png`
- Phone screenshots: at least 2, best 4 to 8, taken on your phone with some real-looking data: **Sell** (fish chosen, weight and price filled), **Stock**, **Buy**, **Accounts** (Day view). Add a Tamil set under the Tamil translation if you like.

**Category:** Business. **Tags:** pick the closest to "Business" / "Productivity".
**Contact email:** abdulbasithn2@gmail.com (Play shows it publicly; the privacy policy gives the same address).

## Step 5. App content answers

| Section | Answer |
|---|---|
| Privacy policy | link to `docs/PRIVACY.md` on GitHub (after merging, use the main-branch link so it never moves) |
| Ads | No ads |
| App access | All functionality is available without special access (no login) |
| Content rating | Questionnaire: utility / business app, no violence, no user chat, no gambling, no location sharing. Expected result: Everyone / 3+ |
| Target audience | 18 and over |
| Data safety | **No data collected, no data shared.** The app sends nothing off the phone. A backup only leaves the phone when the owner shares the file themselves. Answer "No" to data collection. This holds because the Play build has the optional Firebase cloud copy off ([`FIREBASE-SETUP.md`](FIREBASE-SETUP.md)); turning it on there would need new answers here and in the privacy policy |
| Government app | No |
| Financial features | Profitsh is a bookkeeping tool: no loans, payments, banking or investing. Pick the option for an app with no financial services, if the list shows one; otherwise choose the closest and describe it as "shop bookkeeping only" |
| Health | No |

## Step 6. Pilot owners already using the APK

The APKs from GitHub are signed with a different key than the Play version, so Android won't update one into the other. For each pilot shop:
1. In the old app: **Accounts → Back up now**, save to WhatsApp or Drive.
2. Uninstall the old app.
3. Install Profitsh from Play (as a tester link at first).
4. **Accounts → Restore** and pick the backup file.

## Before you submit (checklist)

- [ ] Upload key made, four secrets added, AAB built with the **upload** key
- [ ] `versionCode` higher than the last upload
- [ ] Screenshots taken from the current build
- [ ] Privacy policy link opens without signing in
- [ ] Tamil text read by you or another native speaker
- [ ] Closed test: 12+ testers, 14 days in a row (personal accounts)
