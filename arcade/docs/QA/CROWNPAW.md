# Crownpaw Kingdom · initial local review

The [1.83 km route review](CROWNPAW-SKYLINE.md) covers the current build. The evidence below describes the earlier version.

20 December 2026, Hong Kong · CROWN-001 and CROWN-002 · `feature/arcade`

[Open the race](http://127.0.0.1:4236/fun/long-dog-grand-prix) · [Controls and art sources](../Long-Dog-Grand-Prix/CROWNPAW.md) · [Classic cups](http://127.0.0.1:4236/fun/long-dog-grand-prix?classic)

## What to try

Start as Mochi in the roadster. On the first right-hand bend, turn and hold Drift. Press against the turn to widen the slide. Release when the sparks turn blue. Try holding through amber or pink on the next lap. Take the blue ramp at the windmill, bank through the updraft and line up with the palace doors. At the waterfall the low quay is the safer route. A dive to the right can catch the gold skyway. Look outside that bridge for the red Express Mail boost.

The vertical slice adds **one** course. Eight districts share a 1.50 km loop, two steerable glides and 24 forward gates per lap. Six drivers can use each of three chassis. Race, Expert and the solo trial have separate bests. The Classic cups option keeps sixteen courses, twelve dog drivers, progression and saves. New volcanic and aquatic worlds remain future directions. The older Ember Crater and Sunset Bay are still in Classic cups.

### Evidence location

Paths below are relative to `../Arcade-Studio/Long-Dog-Grand-Prix/riviera` from the repository root. Open `final/index.html` for the trailer, chapter links, audio and captured screens. `final/Crownpaw.jpg` is a contact sheet. The uncut lap in `final/Chase.mp4` follows the Bramble ATV from the countdown to the start of lap two. The studio draws once per 60 Hz simulation step and hides the HUD. The score and cues follow the same automated race through the existing audio rack. The 44-second review copy stays outside the shipped game. The originals are in `baseline/`. SHA-256 checks against `manifest.json` covered 196 existing files, including the local untracked work and binaries. The initial arcade suite passed 41 tests. `final/changes.json` identifies changed and added paths for this pass. There was no branch change, staging, commit, push, deployment, new reward, migration or live account test.

## Review passes

| Scene and issue | Revision | How it was checked |
| --- | --- | --- |
| **Grid and first corner.** The first mesh buried the strap, put bodywork in front of the lamps and lost detail inside the ATV tyres. | Refit the goggles and lights, rebuild the tyre tread, correct fender faces and map team paint to separate UV islands. | Blender rig, atlas and silhouette checks in `guides/`. The optimized hero retained at least 0.998 silhouette overlap at 72 px. View all 18 pairings in the studio and compare the three different contact widths. |
| **Windmill Heights.** The first practice ramp fell short of the ring. The shield obscured the vehicle and a following rival could cover the phone camera. | Increase vertical takeoff speed, add the windmill gust, soften the shield edges and fade foreground obstructions. | Drive the ground and air paths for all three chassis. Check `input-review/captures/final-touch-air-1.png`, the alternate lower route and the tests of the lip and updraft. |
| **Palace and finish.** The carpet swallowed the tyre contact shadows, and Biscuit’s first bow intersected the controls. | Use one grade-aware contact surface per vehicle, hinge each wing panel and adjust the six celebration poses. | `rider-pass/README.md` includes 50,850 tyre samples, contact references and sampled muzzle clearance above 0.035 world units. The samples cannot rule out every mesh intersection. |
| **Sky Falls.** A countersteer outside the high deck could snap a pilot across the pier. The outside exit was hard to read in portrait. | Separate deck heights in the ground solver, leave a real outside lane, signpost the postal boost, fold the wing near posts and smooth the camera at the merge. | `logs/sweep4` covers 6,075 launch, speed, steering and pitch combinations. No sampled deck intrusion, fall below zero or unassisted horizontal step above 1.06 m. Maximum step 0.905 m rounded up. One extreme case triggered recovery. AI reached Express Mail in all nine targeted approaches in `logs/mail-rank`. |
| **Photo finish.** A foreground rail could hide the front tyre, and a close win offered no margin. | Lock the side camera to the recorded finalists, hide the obstructions for that lens alone and compute the gap at the interpolated crossing. | Compare `shots/optic6.png` with `shots/glass6.png`. Test the ordering of ties, reversals and missed gates at high speed. The live close finish is in `final/Captures/duel-photo.png`. A 0.350 s gap in the Expert run showed a lone driver. Restrict the photo to rivals within 3.2 m and 0.19 s, allow space for both bumpers and reserve headroom for the caption. See `final/first/Captures/expert-photo.png` for the original issue and `logs/shutter2a` and `logs/shutter2b` for the 12 synthetic camera arrangements at four instants each. |
| **Mobile and controls.** The first compact layout clipped the best time and omitted the driver's name. The first guide used dense paragraphs and its interior could not scroll by controller. | Keep the driver name beside the chassis on short layouts, reserve space for the ghost checkbox, show a release cue and split the optional guide into four illustrated topics. | `final/Logs/pairA` covers 18 title sizes from 320 × 568 to 1920 × 1080, including landscape. Tested with a trial record, matching mock ghost, Biscuit and Bramble. `logs/guide-layout2` checks four pages at eleven sizes. The input suite checks D-pad scrolling, remapping, rotation and return. |
| **Sound.** Tyre noise masked the first drift cue. The initial quiet mix was louder after compression. | Rebalance the tyres, separate the charge pitches, align noise envelopes and trim the limiter. Link five musical themes to the route and shift keys on the last lap. | `audio-session/README.md` documents the 130 s render, isolated engines, full mute, WebKit playback and stereo fold-down. The full mix measured −17.5 LUFS and −3.2 dBTP. Quiet listening measured −19.0 LUFS. |

## Driving checks

The keyboard and touch pilots sent discrete browser input events through the control layer. They read the local development monitor to decide when to act. The controller pilot sends a fixed sequence through the browser's standard Gamepad interface in the built game. It cannot reposition a driver or award a result. The input source in each row is automated. No result represents an independent human player.

| Mode | Driver and input | Place | Time | Boosts | Air rings | Gold deck landings |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Race | Maple, Colomba, desktop keyboard | 1 / 6 | 1:58.474 | 24 | 9 | 2 |
| Race | Biscuit, Firefly, emulated multitouch | 1 / 6 | 2:05.993 | 10 | 9 | 0 |
| Race | Pip, Firefly, standard gamepad simulation | 1 / 6 | 1:58.246 | 19 | 7 | 1 |
| Race | Mochi, Firefly, standard gamepad simulation | 1 / 6 | 2:03.176 | 21 | 9 | 2 |
| Time trial | Mallow, Bramble, gamepad simulation, phone layout | Solo | 2:00.799 | 23 | 9 | 2 |
| Expert | Sprout, Colomba, standard gamepad simulation | 4 / 6 | 2:01.112 | 25 | 8 | 2 |
| Expert | Maple, Firefly, gamepad simulation at 320 × 568 | 4 / 6 | 1:59.772 | 20 | 10 | 2 |

- The keyboard and multitouch runs made decisions at about 143 ms and 109 ms intervals respectively. Both crossed all 72 gates without a wall contact or recovery. The phone run saw 90 samples with two controls held together. It won without the harder skyway landing. See `input-review/logs/final-{key,touch}-summary.json` and `input-review/REVIEW.md` for the other runs and the edge cases. These two runs predate the final camera, guide and compact-label pass.
- Pip took the low quay, then the high skyway, then the outside Express Mail route in a single race. The controller changed its aim for the last lap. The test observed both boost messages through the live HUD. A regression starts each of the three chassis on the grid and takes the same sequence of exits with 12 steering decisions per second. Each finished all 72 gates with zero recoveries. See `final/Logs/postal.json` and `final/Captures/postal-{quay,upper,outside,mail}.png`.
- Mochi’s Firefly finish used ten simulation ticks between steering decisions with a three-tick phase offset. The browser reproduced the three lap splits and final time on the clock. The second front sensor was 0.435418 m back. Both the photo and results showed **Won by 44 cm**. A live replay check compares the finishing time, place, splits, counts and local data before and after viewing. See `final/Logs/duel.json` and `final/Captures/duel-*.png`.
- The Expert drivers both placed fourth. Sprout finished 0.350 s behind Mochi and went straight to the result. Maple finished about 0.002 s behind Mallow in a side-by-side sprint. The narrow portrait capture keeps the two bikes in frame and shows the same gap as the result. See `final/Captures/narrow-photo.png`, `final/Captures/narrow-result.png` and `final/Logs/expert.json`. The 320 px pilot paused, resumed and viewed the complete replay. The visible playback times crossed 0:12, 0:28, 0:57 and 1:38. After 120.488 s including the pause, the time, place, medal, splits, counts and stored data matched the first result. The four other pilots used Skip. All five returned to the same setup with their best displayed.
- The phone trial first revealed an inactive Item button left over from racing. The solo view now omits it. A browser test checks target size, hit testing and the absence of items in portrait and landscape. The HUD still has the two steering controls, a brake and Drift. The glider adds Dive and changes Brake to Lift.
- The separate trial and ghost exercise in `qa-ghost/AUDIT.md` verified a slower finish preserved the faster recording and time. The eight replay skips, six restarts, five returns, local quota failure, blocked best write and stale recording tests used fresh contexts. Only a valid recording matching the best is offered. The account checks use local fixtures and leave the former garage store alone.
- Steering and launch tests in `arcade/tests/crown.test.ts` include countersteering, charge tiers, cancellation, brake, throttle, recovery, single-use items, drafting, physical ramps, all three landings, reverse crossings, ties, scoring and profile isolation. The 30, 60 and 144 Hz comparison runs the same 60 Hz physics. Capturing a frame or replay cannot change the result.

## Performance

Fresh loopback build, Chrome 159.0.8154.108, ANGLE Metal on an Apple M3 Pro. The two profiles used the same opening control sequence and real browser clocks. The desktop ran Automatic at 1440 × 900. Phone emulation used 390 × 844 at device scale 2 on Low. These are measurements of this machine. No physical phone or controller was connected.

| Featured race | Desktop | Phone emulation |
| --- | ---: | ---: |
| Navigation through first control, transferred bytes | 7,553,199 | 7,553,199 |
| Navigation to first race frame, including the grid | 2.149 s | 2.100 s |
| First Race now to first race frame | 526.5 ms | 510.7 ms |
| Warm intervals in the opening drive | 950 | 474 |
| Rendered frames per second | 60 | 30 |
| Median / 95th percentile | 16.7 / 16.7 ms | 33.3 / 33.4 ms |
| Worst interval measured | 16.8 ms | 33.5 ms |
| First draw submission interval, 95th percentile | 17.6 ms | 34.4 ms |
| Six cached restarts | 42.5–46.8 ms | 41.0–46.0 ms |
| Transfer during the sampled restart | 0 bytes | 0 bytes |
| Foyer transfer | 980,282 bytes | 980,282 bytes |

See `final/Logs/bench.json` and `bench-mobile.json`. The warm window lasts about 15.8 seconds, through the market, woods and windmill approach. Frame times are from animation timestamps with actual draw calls. Submission intervals are measured separately on the CPU. Neither is a GPU fence. The Classic campaign uses acceleration. The review film renders one frame per simulated tick. Neither is a benchmark.

Six mounts per profile left zero game canvases, live WebGL contexts or audio contexts on every return. Desktop post-collection heap changed from 9.69 to 10.66 MB and emulated phone from 9.61 to 10.45 MB. DOM nodes and listener counts were stable. The six-run check does not establish long-term memory stability. The separate Classic profile completed six more cycles per device and measured 16.7 / 16.7 ms and 33.3 / 33.4 ms respectively.

The extended controller runs with intermittent screenshots provide a second check of race cadence. The three desktop runs measured 60 fps and a 16.7–16.8 ms 95th percentile. The two phone layouts measured 29.69 and 29.92 fps with a 33.4 ms 95th percentile. See the `frames` records in `final/Logs/{duel,postal,expert,mobile-trial,narrow}.json`. These traces count indexed draws and omit the countdown and the last few seconds. The benchmark table uses the separate six-cycle probe.

Crownpaw's public artwork totals 7,119,816 bytes. The racing entries in the register total 14,699,036 bytes including Classic art, the link card, cover, guide, trailer and captions. These are on-disk asset sizes. They exclude application code. The cold transfer above includes runtime code and styles. The 207,896-byte illustrated guide is absent from the cold trace.

## Build, regression and browser coverage

| Check | Local result |
| --- | --- |
| ESLint, both TypeScript projects and whitespace | Passed |
| Site and arcade unit suites | 73 site tests and 66 arcade tests passed, including 21 in `crown.test.ts` |
| Asset register and production build | 50 public arcade assets, 27,310,909 bytes, register check passed. The preview and source track pack hashes match. Vite emitted third-party `ox` pure annotation warnings. |
| Full Playwright suite | 177 passed, 27 skipped across desktop and mobile projects. See `final/Logs/e2e-slice.log`. |
| Public preview | Chrome 159 and WebKit 27.2, desktop and phone emulation. All four profiles passed foyer, controls, settings, race, Classic, route, head tag, loading and return checks. No CSP reports, off-site requests, script errors or automated axe violations in the audited states. |
| Trailer | Each profile decoded 1152 × 648 video and loaded seven caption cues. The last cue ends at 18.700 s. |
| Local review gallery | Chrome and WebKit loaded all 39 captures, the mark, both embedded fonts, both films and three audio files from disk. Verified all eight chapter jumps and 17 caption cues. Ten layouts from 320 to 1920 px had no horizontal overflow. The 320 and 1440 px axe checks passed. For playback the test waited for the media clock to advance. A fixed 240 ms sample proved too early for WebKit. |
| Uncut review film | FFmpeg decoded all 2,640 frames at 1920 × 1080 with 44 s of stereo audio. No black interval of 0.1 s or silent interval of one second was detected. The review copy measured −17.9 LUFS integrated. See `final/Logs/chase.json`, `chase-decode.log`, `gallery.log` and `gallery-axe.json`. |
| Classic campaign | The accelerated public-control runner completed all sixteen courses with 15 gold medals and one silver. Checked persistence after navigation and reload, replay, retry, the saved trial ghost and no leaked Crownpaw score. See `final/Logs/campaign-quick.json`. |

The first full browser pass had one contact globe timeout while other browser checks were running. Two isolated repeats passed, followed by a full clean pass with 174 passing and 26 skipped. The suite now includes the guide and solo touch checks. Skips are configured for unsupported device or fixture combinations. The contact globe code was untouched.

The additional public checks used the production response headers from `vercel.json`. The homepage requested no arcade assets. The foyer used the mark and cover without downloading the track, vehicle meshes, engine, music or preview movie. The guest and account ledger, interruptions during download, graphics loss, rejected audio, disconnect, focus loss, touch cancellation, keyboard remapping, settings and generation changes are covered by `tests/e2e/arcade*.spec.js`. A successful automated audit still needs confirmation with real assistive technology.

## Repeat the checks

Use the existing Node install at the project root. Keep logs and captures outside the public tree. In a fresh terminal run the preview after the build. The preview serves only the public site on loopback. For the dev-only studio, follow the [art recipes](../Long-Dog-Grand-Prix/CROWNPAW.md).

```sh
npm run lint
npm run typecheck
npm test
npm run arcade:test
npm run arcade:assets
npm run arcade:assets -- --check
npm run build
ARCADE_PORT=4236 npm run arcade:preview
```

In another terminal, use a new evidence directory to preserve previous runs. Keep timing runs separate from other browser jobs.

```sh
export ARCADE_STUDIO="$PWD/../Arcade-Studio/Long-Dog-Grand-Prix/riviera/recheck"
export ARCADE_PORT=4236 ARCADE_TAKE=-kingdom
mkdir -p "$ARCADE_STUDIO/fixtures" "$ARCADE_STUDIO/Logs" "$ARCADE_STUDIO/Captures"
export PLAYWRIGHT_CHANNEL=chrome PORTFOLIO_TEST_TMPDIR="$ARCADE_STUDIO/fixtures" npm_config_offline=true
export NO_PROXY=127.0.0.1,localhost no_proxy=127.0.0.1,localhost
export HTTP_PROXY=http://127.0.0.1:9 HTTPS_PROXY=http://127.0.0.1:9
npm run test:e2e -- --output="$ARCADE_STUDIO/e2e"
for browser in chrome webkit
do
  npm run arcade:check -- "$browser" --race-only --capture --axe
  npm run arcade:check -- "$browser" --mobile --race-only --capture --axe
done
npm run arcade:campaign -- --race-only --quick --review
npm run arcade:bench -- --race-only
npm run arcade:bench -- --race-only --mobile
TURN_CADENCE=5 RIDER=1 CAPTURE_NAME=postal node_modules/.bin/tsx arcade/tools/crown-drive.mjs --bike --post --shots --return
TURN_CADENCE=10 TURN_PHASE=3 RIDER=0 CAPTURE_NAME=duel node_modules/.bin/tsx arcade/tools/crown-drive.mjs --bike --shots --return
TURN_CADENCE=1 RIDER=2 CAPTURE_NAME=mobile-trial node_modules/.bin/tsx arcade/tools/crown-drive.mjs --mobile --trial --atv --shots --return
TURN_CADENCE=8 RIDER=4 CAPTURE_NAME=expert node_modules/.bin/tsx arcade/tools/crown-drive.mjs --expert --shots --return
TURN_CADENCE=7 TURN_PHASE=4 RIDER=5 CAPTURE_NAME=narrow node_modules/.bin/tsx arcade/tools/crown-drive.mjs --expert --bike --narrow --shots --full-replay
```

## Open review

- Check touch reach, thermal stability, Web Audio unlock and rotation on physical iOS and Android devices. Check an actual controller, including disconnection.
- Ask first-time players to find the windmill launch, attempt the three exits and compare the vehicle silhouettes at speed. The current evidence uses scripted control decisions.
- Kingdom bests and trial lines are browser-local. The existing account tests use a simulated ledger. No outside services were exercised. The kingdom has no new rewards.
- The preview and private review gallery are local only. The Mac needs to keep the preview process running for the game links to work.
