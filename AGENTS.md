This is an Expo/React Native mobile application. Prioritize mobile-first patterns, performance, and cross-platform compatibility.

## Expo has changed — do not trust your training data

Expo ships breaking changes every SDK release. APIs you remember are likely renamed, moved, or removed. Before writing any code that touches an Expo, EAS, or React Native API:

1. Read the major version of the `expo` package in `package.json`.
2. Fetch the matching versioned docs: `https://docs.expo.dev/versions/v<major>.0.0/`
3. For anything else, fetch https://docs.expo.dev/llms.txt — an index of all Expo docs with corrections to common LLM misconceptions. Follow its links to the specific page you need; never answer from memory.

## Commands

Use `bunx` instead of `npx` if the project uses bun (`bun.lock` present).

```bash
npx expo install <package>  # ALWAYS use instead of npm/yarn/pnpm/bun add — resolves SDK-compatible versions
npx expo start              # start the dev server
npx expo lint               # lint
npx tsc --noEmit            # typecheck
npx expo-doctor             # diagnose dependency and config issues
npx expo install --fix      # fix incompatible package versions
```

Run lint and typecheck before declaring any task done.

## Navigation & Routing

- Use **Expo Router** for all navigation. Routes live in `src/app/` — every file there is a screen, `_layout.tsx` files define navigators. Keep non-route code (components, hooks, utils) outside `src/app/`.
- Import `Link`, `router`, and `useLocalSearchParams` from `expo-router`.
- Docs: https://docs.expo.dev/router/introduction.md

## Building with EAS

Use EAS to build, sign, and submit the app in the cloud (`eas build`, `eas submit`) and to ship over-the-air updates (`eas update`) — no local Xcode or Android Studio required. Run EAS CLI as `bunx eas-cli <command>` in Bun projects, or `npx eas-cli@latest <command>` otherwise; substitute that for bare `eas` in docs examples.
Docs: https://docs.expo.dev/eas/index.md

## Rules

- If `ios/` and `android/` directories do not exist, they are generated (Continuous Native Generation). Never create or edit them by hand — configure native behavior in `app.json` and config plugins.
- Expo Go only includes its bundled native modules. After adding a library with native code, the app needs a development build: `npx expo run:ios|android` locally, or `eas build --profile development`.
- Prefer recommended Expo modules over third-party libraries, and check your available skills before adding dependencies. Docs: https://docs.expo.dev/versions/latest/index.md

## Test cases

The manual test suite lives in `testcases/` (see `testcases/README.md`). Keep it current in the same commit as the change:

- Changing a screen, a rule in `src/lib`, a file format or a workflow: update the matching cases (screen file in `testcases/ui/`, rule file in `testcases/functional/`, storage in `testcases/data/`).
- New feature: add cases with new IDs (never reuse or renumber an ID) and a trace key in the README if needed.
- Fixing a known issue: update its row in `testcases/known-issues.md` and the case Notes.
- Merging a branch's feature into the pilot build: change its cases' Build from `demo` or `firebase` to `pilot`.
- Then run `npm run testcases` to check the cases and rebuild `testcases.csv` and `COVERAGE.md`. `npm test` fails if they are stale.

## Branch sync

This repo has two long-lived branches that must always stay identical:

- `ccr-5e067442-8yzxt9` (the repository's default branch)
- `ccr-792448a8-ywcieo`

Every time a change is committed, push it to **both** branches (fast-forward only, no force-push), e.g.:

```bash
git push origin HEAD:ccr-5e067442-8yzxt9
git push origin HEAD:ccr-792448a8-ywcieo
```

Confirm with `git ls-remote --heads origin` that both point to the same commit before finishing a task.
