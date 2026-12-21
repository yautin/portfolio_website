# CROWN-009 and CROWN-010 · Race day

> Historical setup and HUD evidence. The new [local review](CROWNPAW-REVIEW.md) covers the 19.2-second title, revised drivers, new music, crystal items and after-flag results.

20 December 2026 · [Play locally](http://127.0.0.1:4250/fun/long-dog-grand-prix) · [Watch the opening](http://127.0.0.1:4239/kingdom/grid/#opening) · [Watch the two reels](http://127.0.0.1:4239/kingdom/grid/) · [Controls and art recipes](../Long-Dog-Grand-Prix/CROWNPAW.md)

## First race

Start race → Crownpaw Kingdom → Choose driver → Choose kart → Race now. For a quick comparison, pick Sprout, inspect the Shadow Fan with G, then borrow Biscuit’s tram. In the race, follow the gold ring on the right. Collect two orbs before pressing E. The first item fires and the spare crosses into the large housing. Press E again to use it.

Crownpaw Kingdom is the only playable course in this selection. Race, Expert and Time trial share the same road. The other seven entries are illustrated previews marked **In progress**. They have no level data, save slots or launch paths. Classic cups still have their own records.

| Driver | Preview | Personal vehicle | Glider |
| --- | --- | --- | --- |
| Mochi | Postmark Peaks | Colomba | Express Post |
| Pip | Vinyl City | Firefly | Side B |
| Mallow | Lunar Relay | Orbit | Moonbeam |
| Biscuit | Lantern Line | Ding Ding | Top Deck |
| Sprout | Shadow Shrine | Kage | Shadow Fan |
| Maple | Sugarcap Summit | Shortcake | Sugar Wings |
| Bosun | Anchor Bay | Bramble | Trade Wind |

## Review passes

| Scene | Observed | Change and retest |
| --- | --- | --- |
| Opening | A long shot of the leader left little room for the cast. The first encode also pushed cold transfer over budget. | Twelve angles follow all seven drivers over 20 seconds. The final turn feeds back into the opening. Replayed both encodes through the loop in Chrome and WebKit with zero reported dropped frames. Reduced motion and data saving start on the poster. |
| Course and kart grids | Small course badges were hard to identify. The divider touched the grid and a saved trial time could cover Race now in a near-square window. | Enlarged the shelf, moved the divider with the grid and shortened the glider controls. Rechecked 90 captures across ten sizes, including 320 × 568 and 568 × 320, and the saved-ghost layout at eight sizes. |
| Driver and vehicle turntables | Wide wings and tall ears needed different framing. Small changes in camera angle could trim a wingtip. | Fit each assembly across rotation and display sizes. Checked 74,004 projected poses, 1,057 Chrome pixel samples across two tiers and 42 WebKit samples. The Chrome checks include 315 reduced-motion views. The grids allow all 49 pairings. |
| Map and race line | Widening the forks on a small map made markers cut inside the illustrated path. A trial prompt also competed with the fork sign. | Applied the same route projection to the artwork, racer and ghost. Kept player heading, steering offsets and the split between upper and lower paths. The centreline test stayed within 0.11 px on an 85 px map. Moved the solo prompt into the vacant left corner and drove Bosun through both forks at 320 px. |
| Reels | Replacing one Bubble with another was hard to see. A premature item press could make an award feel lost. | A glass pop starts the drum on contact. The latch signals readiness. A 12-tick arc follows the spare into the primary housing, preserving the original spin. Checked separate presses, identical items, two occupied slots, paused animation, a spinning reserve, computer drivers and trial mode. |
| Navigation and interruptions | A repeated Enter could activate Cancel during loading. Mode arrows sometimes moved from the selection instead of the focused button. A small residual trigger value blocked controls after pausing. | Reproduced both keyboard failures in Chrome and WebKit and added regression coverage. Ignored repeat activation and tiny trigger noise. Checked print shortcuts while paused and switching to reduced motion during the finish pan. |

The [gameplay recording](http://127.0.0.1:4239/kingdom/grid/reels.mp4) is a local browser capture with the game’s own stereo output. At roughly 6.1 s Bosun collects a Rocket. At 10.5 s he banks a Bubble. The first press fires the Rocket and the second raises the shield. Each award is rolled once at contact. The reel visits all four symbols and settles after 36 simulation ticks, or 0.6 s. A transfer takes 0.2 s and never extends the wait. Reduced motion uses a stationary question mark until the same tick. Time trial omits item slots, rivals and place.

The [touch sequence](http://127.0.0.1:4239/kingdom/grid/#transfer) used Chrome’s native emulated touch events with steering assist on. At 390 × 844 and 844 × 390, Mochi picked up two Bubbles in a single run per orientation. One tap deployed a shield and left exactly one ready item. A second tap emptied the slots. The layout showed the touch binding throughout. Other timed runs missed the second bank, as a driver can pass between orbs. The screenshot shows a successful pass.

## Playthroughs

The production build ran seven complete races through the normal gamepad interface with a simulated controller. These functional runs used real time, with separate isolated runs for frame timing. Each finished and returned to the menu. The captures and results are in `marquee/Captures` and `marquee/Logs/*-final.json` in the sibling studio.

| Driver | Check | Three laps |
| --- | --- | ---: |
| Sprout | Express Mail, desktop | 2:20.17 |
| Pip | Express Mail, portrait | 2:20.17 |
| Mallow | Solo, mobile | 2:18.33 |
| Bosun | Solo, meadow, 320 px | 2:18.74 |
| Mochi | Expert | 2:18.17 |
| Maple | Full replay and return | 2:18.49 |
| Biscuit | One recovery and a [17 cm win](http://127.0.0.1:4239/kingdom/grid/#photo) | 2:37.97 |

## Sources and delivery

The film uses only the project’s drivers, rigs and scenery. The public reference video previews informed the pacing and hierarchy. No footage or icons from those videos are in the build. The title is silent and can be paused or skipped immediately. The [sound review](CROWNPAW-AUDIO.md) covers game audio. The [course review](TIDES.md) covers lighting, water, windows and route changes.

- `arcade/tools/crown/title-film.mjs` captures 600 frames at 1920 × 1080. The browser requests one movie. AV1 at 1280 × 720 is 3,229,113 bytes. The H.264 alternative at 1024 × 576 is 3,124,538 bytes. A poster covers first paint and playback failure.
- The crests, prize symbols and preview art come from `crests.mjs`, `postcard.mjs` and `showroom.mjs` in the same folder. The course artwork and the map share the path definitions in `compass.ts`.
- Lossless packing reduced the 15 model files from 5,260,123 to 2,090,598 bytes. The decoded GLBs matched all 13,572,280 original bytes by SHA-256. The course pack went from 3,017,326 to 2,403,661 bytes with an identical 20,985,228-byte payload.
- Chrome’s network trace from direct navigation to the first race HUD measured 9,838,722 bytes for AV1, 9,734,147 for H.264 and 6,608,578 with data saving. The last run fetched no movie. Timing entries and network totals are separate measurements. The main music and lead percussion load after GO.

## Verification

The working branch is `feature/arcade`. All browser activity used local fixtures and loopback pages. No release or account change was required.

- Lint, typecheck, 73 site tests, 117 arcade tests, asset register verification and the production build passed. The register covers 79 assets and 34,731,081 bytes for the arcade.
- The complete browser suite passed 195 tests with 27 skips. The separate arcade check ran Chrome 159 and WebKit 27.2 at 1440 × 900 and 390 × 844. Across 24 axe scans per profile there were no reported violations, off-site requests or page errors. These automated checks do not establish full accessibility.
- The accelerated Classic campaign confirmed results and persistence on all 16 existing courses. Its times do not measure frame performance.
- On the private review page, both browsers played the movies, loaded both caption tracks and sought to the marked chapters at five widths from 320 to 1440 px.

### Frame intervals and restarts

Chrome 159.0.8154.108 on an Apple M3 Pro, production build served on 127.0.0.1. Each normal-speed tour measured 75.6 seconds of gameplay covering the two branches. Counted only frames with stage WebGL draws. The second timing column records submission to the WebGL API, which can vary within a browser frame. Neither measure establishes physical display latency.

| Profile | Frames | fps | Frame p50 / p95 | Submission p50 / p95 | First Race now to control | Slowest restart |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 1440 × 900, automatic quality | 4,536 | 60 | 16.7 / 16.8 ms | 16.7 / 17.5 ms | 501.4 ms | 46.8 ms |
| 390 × 844, low, emulated phone | 2,268 | 30 | 33.3 / 33.4 ms | 33.3 / 34.2 ms | 476.8 ms | 44.5 ms |

Six start, restart and exit cycles per profile left zero open audio contexts, active WebGL contexts and attached arcade canvases. Pending callbacks returned to the foyer baseline. The Classic racer also passed six cycles in each profile. The idle foyer did not preload either race engine, the track pack, models or opening movie. Physical phone, controller and independent player testing remain open.

### Reproduce locally

Use the setup in [START-HERE](../START-HERE.md). Run from the portfolio checkout and leave the preview open in a separate terminal. Store any new runs in a fresh folder under the sibling studio.

```sh
export ARCADE_PORT=4250
export ARCADE_STUDIO="$PWD/../Arcade-Studio/Long-Dog-Grand-Prix/marquee/recheck"
npm run arcade:assets -- --check
npm run build
npm run arcade:preview
```


In the second terminal, use the same two exports. Run the benchmarks on their own, without concurrent captures or test jobs.

```sh
export ARCADE_PORT=4250
export ARCADE_STUDIO="$PWD/../Arcade-Studio/Long-Dog-Grand-Prix/marquee/recheck"
for browser in chrome webkit
do
  npm run arcade:check -- "$browser" --race-only --axe
  npm run arcade:check -- "$browser" --race-only --axe --mobile
done
npm run arcade:campaign -- --quick --race-only
npm run arcade:bench -- --race-only --tour
npm run arcade:bench -- --race-only --tour --mobile
```

The original run folder is `../Arcade-Studio/Long-Dog-Grand-Prix/marquee/`. The benchmark and browser JSON is under `Logs/`. The studio also holds `qa/wire-production-*.json`, `qa/e2e.log`, `qa/keys-final.json`, `screens/`, `render/hud/capture.json`, `art/showroom/` and the pre-edit checksums in `originals.json`. The local review server reads only selected material from the separate review folder.

### Restoring the previous work

The studio has a `rollback/` tree next to each set of original checksums. The UI snapshot is in `marquee/`, the earlier audio snapshot in `tides/score/`, the map snapshot in `tides/` and the vehicle snapshot in `signatures/`. The UI tree holds 199 original files, including uncommitted work. Run `python3 ../Arcade-Studio/Long-Dog-Grand-Prix/marquee/tools/snapshot.py report` from the checkout to compare the current files and verify the backup. Compare the paths and hashes in `changes.json` before restoring individual files. Preserve any later edits.
