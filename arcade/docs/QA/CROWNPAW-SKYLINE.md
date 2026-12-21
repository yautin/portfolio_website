# Crownpaw Kingdom · the high and low routes

20 December 2026 in Hong Kong · CROWN-004 · Local review on `feature/arcade`

[Drive the course](http://127.0.0.1:4236/fun/long-dog-grand-prix) · [Classic cups](http://127.0.0.1:4236/fun/long-dog-grand-prix?classic) · [Controls, handling and asset recipes](../Long-Dog-Grand-Prix/CROWNPAW.md) · [Previous course](CROWNPAW.md)

## A lap to try

Mochi starts sixth in the Colomba. Turn right from the castle and pick the orange ramp. Look for the shops below you. After the forest hairpin, the short red pad in the daisies can take you straight to the wing ramp. Try the turquoise fork inside the palace. Keep near the left rail beside the fountain, clear of the open right edge. At the waterfall you can land left, above the pier or to its right. Look up after passing the tug. That bridge overhead is your next turn. Climb the spiral, jump left through the bell ring and turn through the gardens to finish.

The new main line measures **1,829.63 m**, about 22% longer than the previous layout. The road climbs from roughly 7 m to 49 m at the harbour. Its banking reaches nearly 26°. The centre of the elevated crossing passes about 42 m above the incoming pier. All six drivers can ride all three chassis. This pass focuses on one featured course, with the sixteen previous circuits available from Classic cups.

The [video reference](https://www.youtube.com/watch?v=4gZBybQjrps&t=554s) informed the sequence of reveals, changing grades and the chance to see other racers on a different road. The actual geometry, art, music, route choices and control code are original to this project.

## Evidence

Local paths in this report are relative to `../Arcade-Studio/Long-Dog-Grand-Prix/skyline` from the repository root. The private gallery, full captures, logs, tests, development routes and rollback files stay outside the public build.

- Open `review/index.html` in a local browser. `review/Routes.png` gives a twelve-frame overview, `review/Touch.png` shows the portrait drive and `review/Landscape.png` covers the wide view. Pick Market or Palace and switch laps. The position marker and height profile follow the same driver on both laps. The distance slider uses main-line stations so comparisons remain aligned across the shorter fork.
- `review/Chase.mp4` follows two consecutive laps from the starting grid, with the HUD hidden. The studio draws all 5,820 frames at 1920 × 1080 and 60 Hz from the same control stream as the chimer run. The score is an offline stereo render from the game mixer. The 97-second file is for review only. The website trailer is a separate 18.7-second edit with WebVTT.
- Three six-second drives show how the edge rules differ. `review/Awning.mp4` follows Pip over the open side of the canopy. `review/Daisies.mp4` shows Sprout crossing the grass, boosting and taking the updraft. `review/Quay.mp4` shows the spill in the close ATV race. The private player starts these clips muted and pauses the other films on play. Each clip covers 360 consecutive ticks from a drive that started on the grid. The bike lands at 156 km/h after 61 ticks in the air. The flower pad, blue jump and air ring register on ticks 937, 1000 and 1038. The harbour rescue restarts 2 m back from the lip. See the same names under `logs/` with the `.json` extension. The last audio and picture ticks matched, including the kart pose and route.
- `captures/chimer-choice.png`, `captures/postal-roof.png` and `captures/postal-street.png` show the first junction. Compare `captures/chimer-palace.png` with `captures/flourish-court.png` for the second. Look at `captures/ghost-flowers.png`, `captures/chimer-updraft.png`, `captures/chimer-spiral.png`, `captures/chimer-crest.png`, `captures/chimer-descent.png` and `captures/closeup-photo.png` for the shortcut, two launches, spiral and finish.
- `captures/chrome-skyline-foyer.jpg` and `captures/chrome-mobile-skyline-race-guide-routes.jpg` show entry and the illustrated route guide. `captures/ghost-choice.png`, `captures/challenger-glide.png` and `captures/assist-crest-flight.png` cover narrow portrait, portrait with opponents and landscape touch.
- `audio/README.md` documents listening checks, channel balance, effects in isolation, quiet listening and the dialogue-free stereo mixes. `logs/album-{off,dev,wk}.log` cover offline playback, keyboard operation, every chapter, route switching, the three clips and seven viewport widths from 320 to 1920. `logs/chase.json` holds the audio statistics, video stream data and position samples. The comparison page matched 970 samples taken every tenth of a second within 0.05 m. FFmpeg checked the timeline for black frames and sustained silence.
- All four private films start muted. The browser controls offer sound and captions. A WebKit instance without an audio device froze after a seek when the full film started with sound. Starting muted allowed chapter selection, switching laps and seeking with captions. The player has 35 sound cues for the full drive and three for each short. Compare `shots/with-sound-captions.png` and `shots/safari-with-sound-captions.png` at the bell. The axe pass at five widths reported no violations. Captions and some contrast checks needed visual inspection. See `logs/viewer-access.log`.

## What changed after driving and looking at frames

| Where the first pass fell short | Change | Repeat check |
| --- | --- | --- |
| On the old course, long stretches between walls offered little reason to learn a second line. | Added a rising market crossover, an S through the wood and pasture, a lower inside road at the palace and a high spiral over the pier. The road, tyre contacts, HUD map and opponents share the same route definitions. | The five full drives below took both sides of each fork. Canopy Run reaches about 13 m above the shops. Sun Court measures 193.6 m against 230.0 m for the outer gallery, sampled every 0.1 m along both surfaces. See `logs/map.log`. |
| An exposed roof could have acted like a hidden rail. The same penalty on grass, over a street and over open water made the edges hard to read. | Extend the grass outside the kerb, model grip and speed loss per chassis, and give the daisies an inside boost. Let a spill off the roof land on the street. Gold and navy stripes warn of water and a short rescue. | The grass line beat the comparison run to 530 m by 28 ticks on the roadster, 27 on the bike and 31 on the ATV. The automated route test recreates the two steering patterns. Results depend on line and timing. `shots/drop2-grid0.png` and `shots/drop2-grid24.png` show the plunge and spray. |
| The inner gallery could hide the kart after a scrape. The side of the windmill ramp and the hedges could also pass between the driver and the lens. | Follow the chosen deck through the split, hold the camera on the driver's side of a tall ramp, and use the actual extent of the verge. Stop a glancing hit from instantly snapping the view. | Compare `shots/proof1.png` and `shots/sunfixPhone.png`, then `shots/phoneVeg.png` and `shots/phoneVeg3.png`. The final ray checks below include the same slow ATV race that found the gallery problem. |
| The coast appeared empty from the top of the loop. Bright seams between vault pieces and a support through the arrow distracted from the route. | Frame the turn with a captain and bells, islands and a sea arch. Bake waterline distance for shallow water and foam. Share vertex rounding at joins and clear the splitter. | Compare `shots/tide-base-grid0.png` and `shots/rider1-grid0.png`, then `shots/seeFork-628.png` and `shots/plates-628.png`. Approach from both road levels and from above on the glider. |
| The phone lens often lost one lane of a fork. The first hint could sit over a physical sign. | Lead the eye towards both entrances before committing. Keep the first-lap hint clear of the item, lap, pause and mini-map. | Thirteen steering traces at 0.46 aspect, 30–40 m before each choice. Both target points were inside 94% of the half-width in 99.8% of sampled views at the market and 97.0% at the palace, up from 45.0% and 81.3%. See `logs/gaze1` and `logs/gaze21`. The two hints cleared the other HUD groups in the live runs. |
| A fast cut through the flowers pulled the camera too close, and the wing ramp initially appeared late on a narrow screen. | Account for the different radii of the centre line and inside verge. Rise with the crest and look into both blue jump approaches. | Compare `shots/approachcheck.png` and `shots/cp7.png`. The shortest horizontal distance to the ATV on the phone trace rose from 5.14 m to 8.69 m. For the windmill ramp, the share of portrait samples with two points 2 m apart in the central 94% of the screen rose from 2.5% to 94.5% at 20–30 m out. Both ramp centres also passed a 29 m approach test at 36 m/s with and without reduced motion. See `logs/width1`, `logs/projection21`, `logs/ramp19`, `logs/rampFinal` and `shots/allw.png`. |

## Play through the controls

The built site received standard gamepad samples in Chrome through the browser input API. The pilot uses a separate copy of the simulation to plan those controls. There are no position writes or artificial clock advances in these runs. Each trace completed 72 ordered gates. The results and stored records survived replay and the return to the grid.

| Capture and log prefix | Driver and machine | Mode | Time | Place | Roof / Court entries | Key observation |
| --- | --- | --- | ---: | --- | --- | --- |
| chimer | Mochi, Colomba | Race | 2:18.49 | First | 2 / 2 | 28 drift boosts, 12 rings, two high landings |
| postal | Pip, Firefly | Race | 2:20.01 | First | 1 / 2 | The broad quay, high skyway and outside mail strip on successive laps |
| ghost | Mallow, Bramble | Trial | 2:18.74 | Gold | 2 / 2 | 320 × 568, flower boost and updraft, no contacts, opponents or item controls |
| flourish | Mochi, Bramble | Race | 2:37.97 | First | 1 / 1 | One fall and rescue, then 0.165 m ahead of Pip at the line. The finish camera and result both show 17 cm |
| challenger | Sprout, Colomba | Expert | 2:18.67 | Second | 2 / 2 | 390 × 844, 0.330 s behind Mallow. Paused, resumed and watched the full replay |

See `logs/<prefix>.json` and `captures/<prefix>-*.png`. The controller cadence and contact counts vary intentionally. These are repeatability checks. Independent first-time players are still needed to judge accessibility of the shortcuts and overall difficulty.

A second engine ran the same bike controls. `logs/coast.json` follows Maple in WebKit 27.2, with a 430 × 932 emulated phone. First in 2:20.01 with the same 30 drift boosts, eight rings and one high landing as Pip. Both hints cleared the other controls. The record survived replay and return to the grid.

The keyboard and multitouch runs used the local development host, normal browser time and real key events or emulated touch contacts. A test driver reads telemetry to choose input. Only input events move the kart. All three runs completed on the final camera. See the earlier `*-final.json` traces for comparison before the windmill change.

| Input | Viewport | Result | Evidence |
| --- | --- | --- | --- |
| Keyboard, Mochi in the roadster | 1392 × 870 | First, 2:26.56, 33 drift boosts | `logs/keys-crest.json` |
| Multitouch, Biscuit on the bike | 390 × 844 | First, 2:24.57, 426 sampled simultaneous button holds | `logs/touch-crest.json` |
| Multitouch with Assist, Maple on the ATV | 844 × 390 | First, 2:21.20, 244 sampled simultaneous button holds | `logs/assist-crest.json` |

The earlier `logs/first-keys` exercise records the first drift, release, climb to 44.6 m/s, brake, restart, pause during a charge and manual recovery. The paused state stayed on tick 174 and resuming cleared the charge with no boost.


## Geometry and visibility

- The editor cross-checks road mesh clearance at intervals of 0.25 m or less. There were no flags on the finished course. It detected all 81 planted obstacles and matched 22,428 synthetic checks on seven kinds of surface. Independent rays measured at least 8.44 m to the underside of the canopy and 35.50 m at the pier. See `logs/planes-{dense,probe,sweep,headroom}.log` and `logs/plates.scan`.
- A separate camera check against the static meshes found no obstruction to the kart centre on 137,330 frames from eight drives at two aspect ratios. Synthetic samples added 214,445 camera poses per aspect on the two edges, including grass, and multiple steering angles. Those also passed. See `logs/sight21`. This checks a point on the kart. It does not guarantee that every tyre and sign stays visible in traffic, in midair or during a fall.
- `logs/motion21` measures a peak of 3.33° of yaw change in a 60 Hz step during normal driving and 2.53° with reduced motion, excluding the deliberate cut back to the road after rescue. With reduced motion the view stays on the empty road briefly as the kart drops below it.
- The asset bake contains 350 parts and 3,242 placements. The 1,585,257 triangles in `logs/plates.bake` count the entire course. The renderer selects visible scenery and reuses mesh data. The finished world pack is 6,095,507 bytes including baked lighting and the sea depth field.

## Regression checks

| Scope | Result and evidence |
| --- | --- |
| Source | Lint and typecheck passed, including a separate check of the mesh tools. See `logs/final0`, `logs/final1`, `logs/final4` and `logs/after-*.log`. |
| Rules and app | 83 arcade and 73 site tests passed. The route tests include forward-only boost pickup, changing grip, rooftop drop, out-of-bounds recovery on three chassis, flight, horn separation, ordered gates, camera and replay. See `logs/final2` and `logs/final3`. |
| Browser tests | 177 passed and 27 skipped in 6.6 minutes. See `logs/e2e-course.log`. An earlier concurrent run timed out on a homepage cursor test. The two subsequent isolated runs passed. |
| Local identity and progress | The test fixtures exercise guest copy and reset, cancellation, reconnect, sign-out, previous saves and the reward ledger. Featured times and ghosts stay on the device. Older Crownpaw records still use their original keys. No live account or wallet was used. |
| Production preview | Chrome and WebKit on desktop and emulated mobile with axe. No violations flagged, page errors or off-site requests across the 20 sampled views on each of four profiles. Includes direct navigation, settings, both grids, controls, the illustrated guide, a short live run, pause, exit and return. See `logs/*-check.log`. The input and failure tests cover keyboard focus, simultaneous presses, rotation, remapping, gamepad disconnect, cancellation, audio denial and graphics loss. |
| Classic | 16 of 16 races completed through the accelerated campaign check with persistence on return and reload. See `logs/legacy-campaign.log`. This checks behaviour only. |
| Packaging | Build and asset register check passed. All 50 registered files match by SHA-256 in source and output. The full arcade asset register totals 29,123,458 bytes, including 16,511,585 for racing, of which 8,990,903 belong to the featured course directory. See `logs/pack2-build.log` and `logs/pack2-check.log`. The build retained the host's existing third-party annotation and chunk-size warnings. See `logs/verify-handoff.log` for distribution, development-hook and snapshot checks. |

The Classic launcher and two control captures timed out under concurrent browser and graphics work. The same campaign and both of those control runs passed separately. While the game was under load the photo tool sometimes sampled too early. It now waits for the actual photo or results overlay, counts controller polls into the hold and checks the margin against the results. The optional `--photo` flag requires a photograph. `logs/closeup.json` and `captures/closeup-photo.png` repeat the 17 cm finish with this check enabled. `logs/plain.json` repeats the 320 × 568 time trial. It went straight to gold results at 2:18.74 with no contacts. The ghost was available after replay and the return to the grid.

## Real-time measurements

The loopback preview served a production build on an Apple M3 Pro, Darwin 25.6.0. Chrome 159.0.8154.108 reported ANGLE Metal. The desktop and phone runs were separate, with the same 60 Hz driving input, no accelerated clock and no simultaneous QA jobs. Power mode was unrecorded.

The measured 75.60 s window covers both exits at the market and palace, the slalom, glider, crossing, helix and descent. Ten 5 s windows around those features are available under `frames.sectors` in `logs/bench.json` and `logs/bench-mobile.json`. The frame intervals use timestamps for animation frames that drew to the race canvas. The separate submission column measures elapsed wall time between the first draw calls of those frames. Neither measure waits for the GPU to complete a frame.

| Profile | Intervals | fps | Frame p50 / p95 / max | Submission p95 | Draw calls mean / peak |
| --- | ---: | ---: | ---: | ---: | ---: |
| 1440 × 900 auto | 4,536 | 60 | 16.7 / 16.7 / 16.8 ms | 18.8 ms | 123.5 / 187 |
| 390 × 844 touch emulation, low tier | 2,268 | 30 | 33.3 / 33.4 / 33.5 ms | 35.6 ms | 55.4 / 88 |

The empty foyer transferred 980,280 bytes. No course pack, trailer or game runtime appeared before selection. With a fresh direct link to Crownpaw, both profiles transferred **9,328,124 bytes** through the first control frame including the host and title. Navigation to that frame took 1,913.5 ms on desktop and 1,870.3 ms under phone emulation. The initial Race now press accounted for 528.8 ms and 496.7 ms respectively. No further bytes crossed the network during either sampled drive or the first retry.

The six warm restarts on each profile ranged from **30.9 to 63.6 ms** on desktop and **29.3 to 60.3 ms** in the phone profile. Each return to the foyer settled to zero game canvases, active WebGL contexts and audio contexts. DOM counts stayed at 331 nodes and 218 listeners, with one host animation callback and two intervals. Post-collection JS heap moved from 10.65 to 11.63 MB on desktop and 10.38 to 11.27 MB with touch emulation. Backing storage stayed within 42 bytes of its first reading in both profiles.

A second check repeated 24 short start, restart and exit cycles. The browser's canvas, WebGL, audio, DOM, timer and listener counts after each exit matched the values above. The JS heap rose 1.71 MB over those cycles, including 0.09 MB over the last six. The snapshots are in `logs/marathon.json`. This finite test can identify resource growth but cannot rule out longer-term leaks.

## Repeating the checks

Use the repository root. A fresh output folder keeps the original evidence intact. The game and preview both run locally. To regenerate the art, follow the [design notes](../Long-Dog-Grand-Prix/CROWNPAW.md) before building.

```sh
npm run lint
npm run typecheck
npm run test
npm run arcade:test
npm run arcade:assets -- --check
npm run build
PLAYWRIGHT_CHANNEL=chrome PORTFOLIO_TEST_TMPDIR="$(mktemp -d)" npm run test:e2e
ARCADE_PORT=4236 npm run arcade:preview
```

In another terminal, run the timings with no other tests in progress. Use the actual port if you start a second preview.

```sh
export ARCADE_PORT=4236
export ARCADE_STUDIO="$(mktemp -d "$PWD/../Arcade-Studio/Long-Dog-Grand-Prix/recheck.XXXXXX")"
npm run arcade:bench -- --race-only --tour
npm run arcade:bench -- --race-only --tour --mobile
for browser in chrome webkit
do
  npm run arcade:check -- "$browser" --race-only --capture --axe
  npm run arcade:check -- "$browser" --race-only --capture --axe --mobile
done
npm run arcade:campaign -- --race-only --quick --review
runCrownpawPilot() {
  node_modules/.bin/tsx arcade/tools/crown-drive.mjs --shots "$@"
}
CAPTURE_NAME=chimer TURN_CADENCE=5 runCrownpawPilot --return
CAPTURE_NAME=postal RIDER=1 TURN_CADENCE=5 runCrownpawPilot --bike --post --return
CAPTURE_NAME=ghost RIDER=2 runCrownpawPilot --atv --trial --narrow --meadow --return
CAPTURE_NAME=flourish TURN_CADENCE=22 TURN_PHASE=8 runCrownpawPilot --atv --photo --return
CAPTURE_NAME=challenger RIDER=4 TURN_CADENCE=8 runCrownpawPilot --expert --mobile --full-replay
```

## Review boundary and rollback

CROWN-004 covers local implementation and repeatable tests of the new layout. No blocking defect reproduced in the final local course checks. QA-002 covers the remaining P0 checks across the whole arcade. P1 checks CROWN-003, KART-004 and QA-003/004 still require independent players, physical mobile hardware and a physical gamepad. The keyboard and touch runs here use browser automation. The gamepad is a virtual standard controller. The footage and timings come from a Mac. These results cannot predict mobile thermal limits or a first-time player's comfort.

The local sibling folder contains `baseline/`, `baseline.json` and `changes.json`. The first two hold the 274 original files and their hashes, including previously untracked sources and art. The change list compares those originals to this handoff. `logs/rollback-check.log` records an isolated reconstruction of the original files and an independent digest check. Preserve any later edits and only restore files individually against that list. The [status record](../STATUS.md) and the private README describe the local review. Nothing was staged, committed, pushed or deployed.

