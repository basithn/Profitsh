# Tamil pitch deck, phone (portrait 9:16)

Portrait version of the Tamil pitch deck in `../deck-ta`, for reading on a phone.
Same words and numbers; layouts stacked for a 1080×1920 slide.

- Live deck (private): https://claude.ai/artifact/6wwSgJLqSM9EGnuLKwpppT
- `project/` holds the deck files (deck.json has `"size":"9:16"`).
- Images are the same Tamil screenshots as `../deck-ta`, copied into this artifact.
- `../deck/harness/slideprev-tp.mjs` renders each slide at 1080×1920 and reports overflow.

## Scenario screens (Dec 17)

Slides compare, powercut, choices (Friday), clear (Saturday) and sunday show the app's Tamil Accounts > Day screen for each day in the pitch scenarios. The screens are in `shots/scen-*.png`.

How they were made:
1. `../deck/harness/scen-states.ts` is a copy of the scenario builder that also writes each variant's app state as storage chunks. Build with esbuild and run with `TZ=Asia/Kolkata node scen.cjs /tmp/scen`; every variant's result matched the published scenarios.json.
2. `../deck/harness/shoot-scen.mjs` opens the web build with each state, the clock at 9 pm that day, Tamil, target margin 20%, and screenshots the Accounts tab.
3. `../deck/harness/slideprev-tpi.mjs` checks each slide fits 1080x1920 with the screens inlined (reads blob ids from /tmp/blobmap.json).
