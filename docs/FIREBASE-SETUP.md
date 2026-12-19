# Firebase cloud copy: setup

Profitsh can copy each shop's books to **your** Firebase Realtime Database, so you can see them in the Firebase console.

- The phone stays the source of truth. The app works the same with no internet; changes go up when the phone is online again.
- The copy is one way: phone → Firebase. Editing or deleting data in the console never changes the phone.
- The **Sample shop** (demo) is never sent. Only books that are saved on the phone are sent.
- Builds without Firebase config work exactly as before; the cloud card in Accounts simply doesn't show.

You do steps 1–5 once in the Firebase console, then step 6 on GitHub. Nothing here needs a paid plan; the free (Spark) plan is enough for a pilot.

## 1. Create the Firebase project

1. Open <https://console.firebase.google.com> with your Google account.
2. **Create a project** (any name, e.g. `profitsh`). Google Analytics is not needed; you can turn it off.

## 2. Turn on anonymous sign-in

Each phone signs in on its own, with no login screen, and can only write to its own folder.

1. In the console menu: **Security → Authentication** (older consoles: **Build → Authentication**). Click **Get started** if asked.
2. Tab **Sign-in method** → **Anonymous** → **Enable** → **Save**.
3. If you ever see an option to **automatically clean up anonymous accounts**, leave it **off**. If it deletes a phone's account, that phone starts a new folder in the database.

## 3. Create the Realtime Database

1. Console menu: **Databases & Storage → Realtime Database** (older consoles: **Build → Realtime Database**) → **Create database**.
2. Location: **Singapore (asia-southeast1)** is the closest to India. The privacy policy ([`PRIVACY.md`](PRIVACY.md)) says Singapore; if you pick another location, change that line too.
3. Security rules: choose **Start in locked mode**. (Do not use test mode: it lets anyone read and change the data.)
4. Copy the database URL shown at the top of the **Data** tab. It looks like
   `https://YOUR-PROJECT-default-rtdb.asia-southeast1.firebasedatabase.app`

## 4. Set the security rules

1. Realtime Database → **Rules** tab.
2. Delete everything there and paste the whole of [`database.rules.json`](../database.rules.json) from this repo. (It's long; copy it from GitHub with the **Copy raw file** button.)
3. Click **Publish**. Do this again whenever `database.rules.json` changes.

What the rules do:

- **Each phone sees only its own folder.** A phone can read and write `shops/<its own Shop ID>` and nothing else. It can't list other shops or read them. Nothing outside `shops/` can be read or written from the app. You, signed in to the console, still see everything (the console isn't limited by these rules).
- **Only the app's own records fit.** Every write is checked against the layout the app sends (see "What you'll see in the console" below): only the known folders (`meta`, `settings`, `stockNow`, `days`, `sales`, `batches`, `trips`, `wastes`, `expenses`), day folders named like `2026-12-17`, record IDs up to 40 characters, numbers where the app sends numbers, and text up to 200 characters for fish names and 1,000 for other text such as expense notes. Anything else, such as a big file or a made-up folder, is refused.
- **The server time can't be faked.** `meta/lastSyncAt` must be the server's own clock.

These rules were checked on the Firebase emulator on 18 Dec 2026: the whole sample shop (about 2,500 records) went up, undo and settings changes went through, and another phone's reads and writes, unknown folders, nested data, 2,000-character text, bad day names and a faked server time were all refused.

## 5. Get the config values

The app uses Firebase's JavaScript SDK, so the values come from a **Web app** entry in the project. You don't need to register an Android app or download `google-services.json`, and nothing changes in the Android package or signing. (If you register an Android app in Firebase later for something else, the package name is `com.profitsh.fishledger`.)

1. Console: gear icon → **Project settings** → **General** → **Your apps** → **Add app** → the web icon **`</>`**.
2. Nickname: `Profitsh app`. Leave **Firebase Hosting** unticked. **Register app**.
3. You'll see a `firebaseConfig` block. Note these values:

   | In `firebaseConfig` | GitHub secret name |
   |---|---|
   | `apiKey` | `FIREBASE_API_KEY` |
   | `projectId` | `FIREBASE_PROJECT_ID` |
   | `databaseURL` (if missing, use the URL from step 3) | `FIREBASE_DATABASE_URL` |
   | `appId` (optional) | `FIREBASE_APP_ID` |

These values end up inside the APK (that is normal for Firebase apps); the rules from step 4 are what protect the data. Still, keep them out of the repository: use GitHub secrets, never commit them.

## 6. Add the values to GitHub and build

1. GitHub repo → **Settings → Secrets and variables → Actions → New repository secret**.
2. Add `FIREBASE_API_KEY`, `FIREBASE_PROJECT_ID`, `FIREBASE_DATABASE_URL` and, if you like, `FIREBASE_APP_ID`, one at a time, pasting the value without quotes.
3. **Actions → Build Android APK → Run workflow**, pick the branch, **Run**.
4. Open the finished run. Its summary says **Firebase cloud copy: ON (project …)**. If it says OFF, a secret is missing or misspelt.
5. Download the `fish-shop-ledger-apk` artifact and install it over the old app (books on the phone are kept).

### Play Store builds stay without the cloud copy

Only the **Build Android APK** job reads these secrets. The signed Play Store job (`Play.yml`) doesn't, so the Play build keeps the cloud copy off and its listing stays true ("No data collected", see [`PLAY-STORE.md`](PLAY-STORE.md) and [`PRIVACY.md`](PRIVACY.md)). If you ever want the cloud copy in the Play build, it first needs an in-app opt-in, App Check, and new Play data safety answers and privacy policy wording (today's policy says the Play app sends nothing), because the app would then send shop data off the phone.

### Building on your own computer instead

Copy `.env.example` to `.env.local`, fill in the four values, then build as usual. `.env.local` is git-ignored.

## Before you give a cloud build to a shop

The cloud copy sends the shop's whole books off the phone, so the owner has to know before it is installed. The app itself doesn't ask yet.

1. Tell the owner, in person, what goes up (purchases, sales with cash or UPI, expenses and notes, stock, daily totals, settings, phone model), that you can see it in the console, and that it isn't encrypted on the phone before it's sent. The **Cloud copy** card in **Accounts** says the same in English and Tamil.
2. Give them the privacy policy link ([`PRIVACY.md`](PRIVACY.md)) and your email, **abdulbasithn2@gmail.com**, for questions and deletion.
3. Write down which shop has which **Shop ID**, so you can delete the right folder when asked.
4. **When an owner asks for deletion:** Realtime Database → **Data** → `shops` → their Shop ID → the ⋮ menu → **Delete**. Reply to confirm. If the phone still has a cloud build, its next change sends everything again, so ask them to install a build without the cloud copy first.

## What these rules don't stop yet

- **Someone copying the app's key.** The config values are inside the APK. Anyone who takes them out can sign in anonymously and write their own folder (within the size and shape limits above). **App Check** would block that, but it needs native Firebase modules (React Native Firebase with Play Integrity), not the JavaScript SDK the app uses now; that's a larger change for before a public release.
- **Running up storage.** Many fake folders can still add up. On the free **Spark** plan nothing is ever charged: Firebase just stops accepting writes at 1 GB stored or 100 phones connected at once. If you move to the paid **Blaze** plan, set a budget alert first (Google Cloud console → **Billing → Budgets & alerts**), and check **Usage** in Realtime Database now and then.
- **Reading your own data on the phone.** A phone could read back its own folder. The app never does; it only writes.

## 7. Check it works

1. On the phone: **Accounts** → scroll down to **Cloud copy (Firebase)**. After a few seconds with internet it shows **Up to date** and a **Shop ID**.
2. In the console: **Realtime Database → Data**. You'll see `shops / <Shop ID>`.

## What you'll see in the console

```
shops/
  <Shop ID>/                     one folder per phone
    meta/                        app version, phone model, lastSyncAt
    settings/                    shop settings
    stockNow/                    fish in the cold room right now: kg, value, next expiry
    days/2026-12-17/             that day's close: sales, cash, upi, cost, wasteCost,
                                 expenses (and by type), netProfit, cashInDrawer, kg sold
    sales/2026-12-17/<id>        each sale
    batches/2026-12-17/<id>      each fish bought (by purchase day)
    trips/2026-12-17/<id>        each harbor trip
    wastes/2026-12-17/<id>       each write-off
    expenses/2026-12-17/<id>     each shop expense
```

Dates are the phone's own day. Times inside records (`date`, `purchasedAt`, `lastSyncAt`) are in milliseconds since 1970 (UTC).

## Good to know

- **Undo / delete** on the phone also removes that record in the cloud.
- **Restore from a backup file** replaces the cloud copy with the restored books.
- **New phone or app reinstalled**: it gets a new Shop ID (a new folder). The old folder stays in the console until you delete it. You can put the books back on the phone from a backup file and they go up under the new ID.
- **Deleted something in the console by mistake?** On the phone: Accounts → Cloud copy → **Send everything again**.
- If the card shows **Not sent: Anonymous sign-in is off**, redo step 2. **Firebase refused the data** means the rules from step 4 aren't published.
