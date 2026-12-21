# Crownpaw Kingdom · course and touch review

21 December 2026 · `feature/arcade` · local build

[Play the race](http://127.0.0.1:4250/fun/crownpaw-grand-prix) · [Compare 22 scenes](http://127.0.0.1:4239/kingdom/enamel/) · [Watch the steering demo](http://127.0.0.1:4239/kingdom/enamel/#controls) · [Controls and art recipes](../Long-Dog-Grand-Prix/CROWNPAW.md)

Crownpaw Kingdom is the only playable circuit. Start a Race, try Expert or chase a local best in Time trial. The seven other badges on the course screen remain labelled **In progress**. The current roster has seven drivers, seven rides and seven matching gliders. There are 49 driver and ride pairings.

## Course review

Use **Split** on a scene, then drag the divider or use the arrow keys on the slider. The comparisons come from the game. The viewpoint changes at the start because the grid camera itself changed.

| Pass | What needed work | Change and retest |
| --- | --- | --- |
| Grid and street | The start banner was cut off. Some shops read as flat panels. The fork dividers had open ends and the edge of the uphill lane was hard to trace. | Widened the opening shot, finished the divider caps and kerbs, added shop interiors, recessed details and reflections. Checked the [starting line](http://127.0.0.1:4239/kingdom/enamel/#grid), street and rooftop approaches in motion. |
| Woodland, windmill and hall | Light patches floated above the road, grass came through the kerbs and the palace shadows showed fine streaks. | Fitted the lamp pools to the road slope, reshaped planting at the shoulders, adjusted shadow bias and painted stone, glass and floor details. Reviewed both routes, the [woodland exit](http://127.0.0.1:4239/kingdom/enamel/#bluebell) and palace at low and desktop quality. |
| Falls, harbour and return | The waterfall had an even edge, some boat wakes missed their hulls and parts of the crowd were behind foliage. Signs on the spiral came too close to the driving line. | Varied the water sheets and spray, aligned the wakes, finished the boats and bell tower, moved signs and cleared the stands. Checked all 17 hulls, the [landing](http://127.0.0.1:4239/kingdom/enamel/#touchdown), spiral and descent. The course inspection reported zero kart clearance flags. |
| Wall contact | A sideways drift could put the rider inside the stone post. The fork snapped straight a tick before the body. | The rendered rider now follows the wall and eases away as the grass opens up. [Compare the same impact](http://127.0.0.1:4239/kingdom/enamel/#guard) on Sprout’s bike. |
| Grass and hedge | At the outer edge of the grass, the bike turned by 42° in a single tick. A shrub threw sparks. | The wheels now follow the slope all the way to the [flowering hedge](http://127.0.0.1:4239/kingdom/enamel/#blossom). The same test peaked at 13° after the change. Hedges scatter leaves and petals. Reduced motion suppresses both impact effects. |

The starting straight check measured 49 driver and ride pairings in eight steering and lean poses at both rails. All 784 cleared the measured wall and post envelopes after the adjustment. In seven paired drives, each vehicle followed the same simulated line at the same speed before and after the rendering change. Comparisons covered 523 fixed ticks per vehicle, including the countdown. The check covers the sampled poses. Spinning and multi-vehicle impacts can produce other angles.

The packed course contains 371 parts with 3,358 placements. The final file measures 2,358,673 bytes, 45,017 fewer than the previous version. Its SHA-256 digest is `230ba37ac63fa7fda159565b6329b0a1a9c77e2b22ececaa1c369efc1ec2994c`. A fresh release build reproduced the installed pack byte for byte. Both the surface and sky generators reproduced their installed textures. The race cover, link cards, guide, course card, reflections, 12-shot title loop and [trailer](http://127.0.0.1:4239/kingdom/enamel/#film) use the revised artwork.

## Touch steering

[Current controls and retest](CONTROLS.md) · The next pass anchored the joystick at touchdown and enlarged the pedals. The [demo](http://127.0.0.1:4239/kingdom/enamel/#controls) and bike links now show the new layout. The measurements below document the earlier course pass.

- **Settings → Touch steering → Arrows** restores the fixed controls. **Stick dead zone** adjusts sensitivity near the centre.
- Separate pointer captures let the second thumb hold Drift, brake, use an item or adjust flight. Cancelling a hold discards the charge. The live surface suppresses selection, dragging and long-press callouts. The rest of the portfolio keeps normal text selection.
- Chrome touch events on the built site covered 320 × 568, 390 × 844, 428 × 926, 667 × 375, 844 × 390 and 1024 × 768. Checks included different origins, light and full deflection, simultaneous holds, a direction change, release, rotation, pause, switching back to arrows and long-press selection. WebKit checked styles, event prevention and a touch tap.
- The iPhone 17 Pro simulator exposed two additional issues in an iOS 26.5 WKWebView. Drift could stay down after rotation and the browser sometimes omitted the click after a Pause tap. Resizing now cancels held controls and lifting a finger over Pause works even if that click never arrives. Repeated native gestures cleared both steering and Drift on rotation. Eight follow-up Pause taps worked on the first try. Dragging off the button cancelled it. Neither the game nor the HUD selected text on a long hold.
- A real-time browser pilot read development telemetry to aim. It drove with Chrome touch events alone. Mochi’s roadster ran one lap each at 390 × 844, 844 × 390 and 667 × 375. The run finished first in **2:20.318** with 72 gates, 27 drift boosts, 61 steering contacts, 16 item presses, four brake presses, no rescues and no text selection.
- A second pilot drove Sprout’s bike with less frequent steering updates and 1.6 pixels of sideways variation. It ran at [320 × 568](http://127.0.0.1:4239/kingdom/enamel/frames/bike-portrait.jpg), [667 × 375](http://127.0.0.1:4239/kingdom/enamel/frames/bike-landscape.jpg) and [1024 × 768](http://127.0.0.1:4239/kingdom/enamel/frames/bike-tablet.jpg). Sprout finished first in **2:17.314** with 72 gates, 34 boosts, 17 item presses, 62 steering holds and 1,891 moves. No recorded barrier contacts, rescues or text selections.

These are functional checks. Physical thumb comfort and phone performance still need review.

## Records and entry points

The Classic grid, its sixteen tracks, previous cast, race engine, artwork and dedicated tools are removed. The public route stays `/fun/crownpaw-grand-prix`. The earlier slug redirects and a stale Classic query cannot open a retired race. The isolated studio export opens on the current title and omits the portfolio exit. Checked the bare entry, `?menu`, `?play&classic=1`, character and kart selection and Back with a temporary export.

Crownpaw keeps the `long-dog-grand-prix` ID. The active course reads the existing local profile generation until the first local reset. Its own reset marker, three mode times and trial ghost then stay separate from the old books. A late race cannot write into a reset generation. Guest and account fixtures covered existing records, quota limits, offline use and stale writes. The retired local books, remote race records and prior claims were left untouched.

| Browser run | Outcome |
| --- | --- |
| Accelerated campaign | Race 2:17.049, Expert 2:19.416, Time trial 2:19.254. All three persisted after navigation and reload. Used for correctness only. |
| Real-time controller input, desktop | Bosun in Bramble finished first in 2:34.380. Maple crossed at 2:34.419. The [photo](http://127.0.0.1:4239/kingdom/enamel/frames/photo.jpg) and [standings](http://127.0.0.1:4239/kingdom/enamel/frames/podium.jpg) agreed on the 1.32 m lead. The full replay took 155.1 seconds including a pause. It reproduced the result, preserved the saved time and returned through the arcade to the portfolio. Controller input was simulated. |
| Browser and accessibility checks | Chrome and WebKit each passed desktop and emulated mobile checks across 20 screens per profile. The 19 axe scans per profile reported no violations. The browser recorded no page errors or unexpected external requests. Loading the homepage made no arcade requests. These are automated checks. |
| Source and build | Lint, both TypeScript projects, 73 site tests, 289 arcade tests, register check and production build passed. The register lists 79 files and 29,770,297 bytes across the arcade. The build still reports large chunks and dependency annotation warnings. |
| Full portfolio fixtures | 253 Playwright tests passed, 29 skipped for profile-specific cases. No failed tests. Local fixtures only. |

## Performance

Chrome 159.0.8154.108 on an Apple M3 Pro Mac with ANGLE Metal. Each tour ran separately at normal speed over both forks. The phone row emulates a smaller screen and low graphics on the same Mac.

| Profile | Intervals | Seconds | FPS | Frame p50 / p95 | Submission p95 | Cached restart |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 1440 × 900 · Auto | 4,470 | 74.50 | 60 | 16.7 / 16.8 ms | 17.7 ms | 44.2–47.1 ms |
| 390 × 844 · Low | 2,234 | 74.46 | 30 | 33.3 / 33.4 ms | 34.1 ms | 37.9–44.8 ms |

Cold direct entry through control measured 9,909,175 transfer bytes via Resource Timing. A separate Chrome network capture measured up to 9,962,460 bytes including the AV1 title film, 9,864,894 with AVC and 7,367,215 with data saving. The separate music loop transferred 1,676,505 bytes after control. The margin to the 10 MB target is small. Recheck after changing the title, code or course. Cached restarts transferred zero bytes. The public racing folder contains 47 files totalling 21,414,472 bytes, including both film formats and the trailer. That folder excludes page scripts and shared libraries.

Six start, restart and exit cycles per profile and a separate 30-cycle desktop run returned to zero live game canvases, WebGL contexts and audio contexts. Listener counts stayed at 222 on return. The 30-cycle run ended at 12.49 MB of observed JS heap, up from 10.25 MB after the first cycle. These counters do not establish long-session memory stability on a phone.

## Reproduction

Use the [local setup](../SETUP.md). Set `ARCADE_STUDIO` to a fresh private output folder for a new take. Run the preview in its own terminal. Run the two timing commands separately, without competing browser tests.

```sh
npm run lint
npm run typecheck
npm test
npm run arcade:test
npm run arcade:assets -- --check
npm run build
ARCADE_PORT=4250 npm run arcade:preview
```

```sh
export ARCADE_PORT=4250
for engine in chrome webkit; do
  npm run arcade:check -- "$engine" --race-only --axe --capture
  npm run arcade:check -- "$engine" --race-only --axe --capture --mobile
done
npm run arcade:campaign -- --race-only --quick --review
VEHICLE=2 TURN_CADENCE=20 TURN_PHASE=4 npx tsx arcade/tools/crown-drive.mjs --portfolio --compact --photo --full-replay
npm run arcade:bench -- --race-only --tour
npm run arcade:bench -- --race-only --tour --mobile
npm run arcade:bench -- --race-only --soak
PLAYWRIGHT_CHANNEL=chrome npm run test:e2e
```

For the recorded site suite the private Playwright config supplied local account fixtures and disabled live editing. On this machine the evidence lives in the sibling `Arcade-Studio/Long-Dog-Grand-Prix/enamel/` directory. Look in `Logs/` for JSON reports, `Captures/` for game shots, `mobile/` for input evidence `ios/` for simulator traces, `rails/` for the rig measurements and `qa/` for test output.

## Recovery

The four private archives in `start/` have checksums in `archives.sha256`. For the state before this entire pass use `before-pass.tar`. Its 128 tracked originals match `bb63254`. The accompanying `changed-paths.txt` lists those paths and `added-files.txt` names the nine new files. The three other snapshots preserve narrower stages for the track, touch controls and Classic removal. Extract into a separate folder and compare before restoring any files. The local build has not been published.
