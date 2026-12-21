# Crownpaw Grand Prix · race and arcade review

This review predates the removal of the Classic cups. See the [current course, touch and save checks](ENAMEL.md) for the latest build.

21 December 2026 · Hong Kong · `feature/arcade` · local build only

[Portfolio](http://127.0.0.1:4250/) · [For Fun](http://127.0.0.1:4250/fun) · [Start the game](http://127.0.0.1:4250/fun/crownpaw-grand-prix) · [See the captures](http://127.0.0.1:4239/kingdom/encore/#foyer) · [Art and audio credits](../CREDITS.md)

## First run

Choose **For Fun** in the portfolio footer, **Play now**, **Start race**, **Choose driver**, **Choose kart** and **Race now**. Turn with A / D or the arrows. Hold Space while turning and release it when the sparks change. Press E for one charge of the current item. Brake with S, dive with W, flare with S, recover with R and pause with P or Escape.

The roster has seven animals, seven rides and seven gliders. Wings belong to vehicles, so all 49 driver and ride combinations work. **Crownpaw Kingdom** is the one finished destination on the new map screen. It has Race, Expert and Time Trial. The other seven cards preview themes. **Classic cups** still has twelve dog drivers and sixteen circuits.

## What to inspect

| Feature | Where to look |
| --- | --- |
| CROWN-011 · [Opening music, buttons and voices](OPENING.md) | [Hear the cast](http://127.0.0.1:4239/kingdom/encore/roll-call.m4a) and [compare menu music](http://127.0.0.1:4239/kingdom/listen/). *Coast Road* is in the build. |
| CROWN-012 · [Driver performances](PERFORMANCES.md) | [Select all seven drivers](http://127.0.0.1:4239/kingdom/encore/). Look for a standing solo, a reply on confirmation and a steady grip when seated. |
| CROWN-013 · [Crystal pickups](CRYSTALS.md) | [Watch the facets split](http://127.0.0.1:4239/kingdom/encore/#crystals). Both HUD slots spin, then a single prize follows the kart or a triple orbits it. |
| CROWN-014 · [Items and eligibility](DELIVERY.md) | [Skip and Swift](http://127.0.0.1:4239/kingdom/encore/#attacks) feature actual stereo race sound. [Gale](http://127.0.0.1:4239/kingdom/encore/#gale) compares taking a hit with dodging the same strike. The odds are 1 in 240 eligible pickups, capped at one per race across the field. |
| CROWN-015 · [Finish, replay and podium](VICTORY.md) | [Side camera and standings](http://127.0.0.1:4239/kingdom/encore/#flags). The field carries on under the results. Top-three animations are specific to the driver. |
| CROWN-016 · Title and public address | [Review the title](http://127.0.0.1:4239/kingdom/encore/crownpaw-title.jpg). [Old links with settings](http://127.0.0.1:4250/fun/long-dog-grand-prix?driver=sprout&ride=kage&glider=1) open Sprout on Kage with the Shadow Fan deployed. |
| PLT-007 · Foyer and Rewards | [Desktop](http://127.0.0.1:4239/kingdom/encore/crownpaw-foyer.jpg) · [Phone](http://127.0.0.1:4239/kingdom/encore/crownpaw-phone.jpg) · [Guest chest](http://127.0.0.1:4239/kingdom/encore/crownpaw-chest.jpg) |
| CROWN-017 · [Race audio](CROWNPAW-AUDIO.md) | [Hear the band and the combined drive](http://127.0.0.1:4239/kingdom/#sound). The same recording plays in first place and through the final lap. |
| PLT-008 · [Trailer and baby kinesin](FOYER.md) | Poke the walker or tap the left portal in the footer. The racing poster has the sole trailer. |

## Three integration passes

1. **Title.** Longer lettering crowded the old ribbon at phone size. Compared three drawings and set a crown over the paw inside the O. Checked the selected design at 320 and 1440 CSS pixels, on the cover, at the end of the 20-second gameplay trailer and on the share images. The title film underneath the mark has its own 19.2-second edit. Reduced motion keeps the first frame and a manual Play control.
2. **Posters and input.** Horizontal controller input moves between Crownpaw’s Play and Trailer controls and stops at the edge. The other posters have status labels. Returning from either development route restores focus on its article. The footer has room for the interactive baby kinesin and both portals. Tested three columns, stacked landscape tickets on tablets and natural scrolling in portrait.
3. **Rewards.** The wallet was buried in History. The chest beside Account now opens it directly when configured. Guests see the installation or connection control and a sign-in handoff. Device history remains opt-in. The current titles award no tokens. Confirmed failure states for the ledger and wallet download, multiple extensions, connection cancellation, a second connection attempt and the active wallet’s token shortcut. All provider, balance and account data in the tests are local fixtures. No live account, signature, RPC or transaction was used.

## Routing and storage

The canonical address is `/fun/crownpaw-grand-prix`. The preview serves an HTTP 308 for the earlier slug. Vercel has the same rule. Client navigation replaces the old address. The internal game ID, asset path, entry filename, cloud keys, device records, settings and ghost formats remain stable. [Account and reset checks](CONTINUITY.md) cover the separation between local racing times and Classic progression. The Last Lantern and Cell Sentinels keep their existing direct development paths.

## Full race from the portfolio

[View the race](http://127.0.0.1:4239/kingdom/encore/#royal-run) · [Glide](http://127.0.0.1:4239/kingdom/encore/run-glide.jpg) · [Photo](http://127.0.0.1:4239/kingdom/encore/run-photo.jpg) · [Standings](http://127.0.0.1:4239/kingdom/encore/run-coast.jpg) · [Stats](http://127.0.0.1:4239/kingdom/encore/run-stats.jpg)

A real-time, scripted gamepad run started on the portfolio homepage. Bosun took Bramble through the street, palace and roof routes, with 29 drift boosts, eight rings and two sky landings. The game placed Bosun first in 2:34.380 and Maple second in 2:34.419, a 1.32 m margin at the line. The photo, results, lap breakdown and independent fixed-tick pilot agreed. A complete replay took 155.013 seconds including a pause. Standings, times and the stored result were unchanged after playback. Back to grid retained the selection and personal best. Arcade returned focus to the ticket. The home link restored the original portfolio title and canonical URL.

## Measurements

Chrome 159.0.8154.108 on Apple M3 Pro, AC power, ANGLE Metal. The real-time benchmark ran separately from test runners. Each 74.5-second kingdom sample crossed both branches, the palace, the spiral, the glides and the final high road. The camera and game clock ran at normal speed. The mobile row is an emulated viewport and render tier on the same GPU.

| Build profile | Warm samples | FPS | p50 / p95 / worst frame, ms | Slowest cached restart |
| --- | ---: | ---: | ---: | ---: |
| Kingdom · 1440 × 900 · auto | 4,470 | 60 | 16.7 / 16.8 / 16.8 | 46.2 ms |
| Kingdom · 390 × 844 · low | 2,234 | 30 | 33.3 / 33.4 / 33.5 | 43.6 ms |
| Classic · 1440 × 900 · auto | 554 | 60 | 16.7 / 16.8 / 16.8 | 45.9 ms |
| Classic · 390 × 844 · low | 276 | 30 | 33.3 / 33.4 / 33.5 | 44.2 ms |

Six mount, restart and disposal cycles for each row. All 24 exits left zero live game canvases, WebGL contexts and AudioContexts. Listener counts were stable across all six returns per profile. Retained JS heap on the desktop kingdom run rose from 11.19 to 12.44 MB across those returns. Array buffer bytes changed by 19 bytes. This finite sample does not establish long-session memory behaviour.

A separate 30-cycle Crownpaw check included 30 new races and 30 restarts. Every return had 1,796 DOM nodes, 221 listeners, one animation callback and two intervals, with zero live game surfaces or audio contexts. After the test released its frame data and Chrome collected garbage, the JS heap measured 10.17 MB at return 1, 12.28 MB at return 20 and 12.35 MB at return 30. The backing store increased by 25 bytes in all. See `coronation/Logs/soak.json`. This run checked resource retention only.

The benchmarks and soak run above predate the footer and recording changes. After CROWN-017 and PLT-008, Chrome counted **9,847,668 bytes** with AV1, **9,906,939** with AVC and **7,404,316** with the data-saving still from cold direct navigation through the first playable HUD. The full band loop loads after that point. The racer now has 49 registered files totalling 21,442,706 bytes, including the trailer. The arcade register has 81 entries and 29,792,372 bytes, down 4,987,704. No racing code or wallet loaded with the portfolio homepage.

## Checks and evidence

- Repository lint, both TypeScript projects, 73 host tests, 290 arcade tests, the Vite build, asset regeneration and the asset `--check` all passed. The model verifier checked seven drivers, seven vehicles, seven gliders and the shared face atlas. Seat, steering and gesture tests cover all 49 combinations.
- Vite’s 500 kB warning remains for the Three.js module (724 kB) and The Last Lantern (1.28 MB), measured before transport compression. The separate Lantern chunk stays out of the racing session. The production build completed without relaxing the warning threshold.
- The full portfolio suite passed 129 desktop and 129 emulated phone cases. All 143 distinct scenarios ran successfully on at least one profile. The other 28 combinations were skipped by device-specific test conditions. The latest run covers the entire suite in two groups, `unplugged/logs/arcade-host.log` and `unplugged/logs/portfolio.log`.
- Chrome and WebKit at desktop and phone sizes each recorded 25 browser states. The 96 axe checks across those sessions reported zero violations. The CSP-only Chrome run also passed. The configured response headers match the pre-integration snapshot. The trailer played for 20 seconds at 1152 × 648 with eight consecutive English caption cues.
- The separate Rewards exercise checked nine views at 1360, 390 and 320 pixels. All 27 axe checks passed. It covered an unconfigured extension, a synthetic account balance, rejected connections, multi-wallet selection, optional records, offline reads and an unavailable wallet bundle. Guests who sign in from the chest return to the ledger. Six additional settings checks covered accounts or rewards disabled, and both disabled, at 320 and 1440 pixels.
- The accelerated Classic campaign used the actual game controls and completed all 16 courses. Scores survived leaving and reloading the game. These runs contribute no performance measurements.
- In the sibling studio, `coronation/Logs/` contains the unaccelerated benchmark, full race, Classic campaign and browser reports. `coronation/qa/` contains test and transfer logs. `coronation/Captures/` contains the in-engine frames. The latest transfer and browser results are in `unplugged/qa/` and `unplugged/logs/`. The gallery also passed width, link and media checks in desktop and touch-sized Chrome and WebKit.

## Reproducing the checks

Run the [setup checks](../SETUP.md) and preview on port 4250. The fixture-only browser run uses the project Playwright config with a loopback Supabase test endpoint. The local runner disables live editing so parallel edits cannot reload a test. The commands below assume the preview is already running.

```sh
export ARCADE_PORT=4250
npm run arcade:check -- chrome --race-only --axe --capture
npm run arcade:check -- webkit --race-only --axe --mobile
npm run arcade:campaign -- --race-only --quick
npm run arcade:bench -- --race-only --tour
npm run arcade:bench -- --race-only --tour --mobile
npm run arcade:bench -- --soak
VEHICLE=2 TURN_CADENCE=20 TURN_PHASE=4 npx tsx arcade/tools/crown-drive.mjs --portfolio --compact --photo --full-replay
```

This campaign originally covered all Classic finishes. The current command checks Race, Expert and Time trial on Crownpaw Kingdom and verifies persistent results. The separate `--soak` check repeats Crownpaw selection, racing, restart and exit 30 times. It stops the scripted gamepad before navigating menus and releases the probe’s frame samples before each heap reading. It writes `Logs/soak.json` and omits frame statistics. Only the unaccelerated browser benchmark measures frame intervals. Run it without competing browser tests. Both the phone viewport and standard controller input are emulated.

## Local records

Working masters, footage, logs and rollback copies remain outside the served tree under the sibling `Arcade-Studio/Long-Dog-Grand-Prix/` directory. `overture/rollback` predates the performance, audio, item and finish work. `coronation/originals` predates the rename, ticket and Rewards changes. Each has a separate hash inventory. The later `coronation/supplementary` and `coronation/gallery-originals` preserve intermediate wallet and private gallery files. `unplugged/before/` and `unplugged/supplementary/` preserve the files from before CROWN-017 and PLT-008. Check their hash manifests and inspect changes before restoring any overlapping work.

Real phones, a physical controller, live wallet and production services remain untested. The setup guide and audio notes describe the release checks, including licensing for generated music and voices. Nothing in this review publishes the site.
