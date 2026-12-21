# Crownpaw Grand Prix driving controls

21–22 December 2026 · `feature/arcade` · local review

[Race in the built preview](http://127.0.0.1:4250/fun/crownpaw-grand-prix) · [Watch the touch demo and see the keyboard controls](http://127.0.0.1:4239/kingdom/enamel/#controls) · [Driving guide](../Long-Dog-Grand-Prix/CROWNPAW.md#drive)

## Starting, pausing and recovering

22 December · CROWN-023

- A desktop with a secondary touchscreen could accelerate on its own. The default now follows the primary pointer. A saved touch preference still wins. In Chrome and WebKit the desktop kart waited at 0 km/h after Go. In each phone profile it started without keyboard input.
- Holding W while the course loaded could leave the kart waiting for a second key press. The first countdown now keeps pedals still held at launch. Releasing before the grid, cancelling the load or leaving the window clears the input.
- A pause during the countdown could swallow the next press of Brake. The race now recognises a release before Go. Losing a Drift contact cancels its charge without interrupting steering or Brake. A quick keyboard release and press between simulation steps also registers on takeoff and landing.
- Backing up no longer triggers a wrong-way warning. At a rail, the prompt prioritises steering away. Recover stays on the right, separate from the sliding controls. With automatic acceleration it sits above Brake. With Gas visible it sits at the outer edge in portrait and above Gas in landscape.
- Chrome and WebKit checked 18 viewport sizes with each throttle setting. Chrome repeated both sets with simulated cutouts. Across 108 layouts, Recover was reachable, at least 60 CSS pixels in each direction and clear of the map, rank and other buttons. The full Drive page fits at 360 × 740 and 390 × 844. Shorter screens can scroll.

### Production checks on 22 December

The production build, lint, both TypeScript passes and all 79 asset checks passed. The test suites passed 73 site tests and 310 arcade tests. The final browser run passed 260 tests with 36 profile-specific skips and no failures.

Chrome 159 and WebKit 27.2 each visited 20 screens on desktop and 20 with phone emulation. Across the four profiles, 76 axe scans reported no violations. The preview recorded no page errors or off-site requests. The accelerated controller runs finished Race, Expert and Time trial and verified the saved results after navigation and reload.

An additional simulation tested all 49 driver and vehicle pairs in all three modes with desktop, manual touch and automatic touch input. All 441 combinations passed the start, stop and reverse checks. Manual starts kept their grid position for two seconds after Go. Automatic starts accelerated with no steering or pedal input.

Chrome ran the same opening sector for 15 seconds per profile on an Apple M3 Pro using Metal. Each profile completed six launches, restarts and exits. On every return to the foyer, active game canvases, WebGL contexts and audio contexts returned to zero.

| Profile | Frame rate | Frame interval p50 / p95 | Worst interval | Cached restart | Cold transfer to control |
| --- | --- | --- | --- | --- | --- |
| Desktop, 1440 × 900, automatic quality | 60 fps | 16.7 / 16.7 ms | 16.8 ms | 43.5–51.5 ms | 7,317,733 bytes |
| Emulated phone, 390 × 844, low quality | 30 fps | 33.3 / 33.4 ms | 33.5 ms | 41.7–49.7 ms | 9,911,947 bytes |

Chrome Resource Timing measured 1,161,243 bytes for the foyer and 1,676,505 additional bytes after the controls appeared. Cached restarts transferred zero bytes. These are individual local runs. The larger cold transfer leaves little room under the 10 MB target.

### Driving all three laps on 22 December

Two real-time Chrome pilots read development telemetry and sent input through the game controls. Both drove Mochi’s Colomba through all 72 gates, finished first and used no recoveries.

| Input | Time | Drift boosts | Behaviour observed |
| --- | --- | --- | --- |
| Keyboard | 2:16.978 | 27 | Held W for level flight, pressed it again to dive, used S for lift and switched to the arrows for lap three. |
| Emulated touch | 2:19.694 | 32 | Switched from 390 × 844 to 844 × 390 and 667 × 375. Recorded 57 steering holds, 3,604 moves, 12 item presses and no text selection. |

### Local previews

From the repository root, run `npm run build` and then `ARCADE_PORT=4250 npm run arcade:preview`. On the authoring Mac, the separate controls gallery runs in another terminal with `python3 ../Arcade-Studio/Long-Dog-Grand-Prix/tides/tools/serve.py 4239`. Both servers listen on loopback. The demo is a recording from 21 December.

---

The following sections record the original 21 December checks for CROWN-021 and CROWN-022.

## Touch

Start with one finger anywhere on the left half. The ring stays centred on that point until release. A new touch chooses a new position. Dragging past the rim keeps full steering lock. Sliding back to the original point returns the kart to neutral. Only horizontal displacement affects steering. Near the screen edge, the visible ring can extend offscreen so its centre still matches the finger.

The right thumb can slide between Drift, Brake and Item without lifting the steering thumb. The translucent button faces use 59–63% opacity at rest and 72% on press. Gold indicates the active button. Gas appears with manual touch throttle. In flight, Dive and Lift use the left column of the button group. Drift and Item stay in place.

### Measured action targets

Dimensions are rounded CSS pixels from Chrome touch emulation. The former keys were circles. The table shows the outer rectangles. A separate 15 × 15 hit test sampled each shape, including its rounded corners.

| Viewport | Previous Drift | Drift | Brake | Item |
| --- | --- | --- | --- | --- |
| 320 × 568 | 46 × 46 | 77 × 80 | 63 × 80 | 77 × 64 |
| 390 × 844 | 55 × 55 | 95 × 98 | 78 × 98 | 95 × 78 |
| 568 × 320 | 46 × 46 | 92 × 72 | 76 × 72 | 92 × 60 |
| 844 × 390 | 50 × 50 | 103 × 80 | 84 × 80 | 103 × 69 |
| 768 × 1024 | 57 × 57 | 144 × 116 | 117 × 116 | 144 × 94 |

### Findings and retests

- Fast swipes previously moved the base. The input now stores a read-only centre once per contact. The knob stays within the rim even on diagonal swipes. Holding a second control, crossing the screen midpoint and returning to neutral left the origin unchanged.
- A thumb near the middle of the screen could cover the boost gauge in portrait. It now sits between the item reels and Pause. Time trial uses the gap below the top row. The cue stays visible at 320 × 568.
- Simulating 47 px cutouts on both sides of a 480 × 320 display revealed a label collision. The landscape layout now reserves space for the gauge. The smallest action on this test remained at least 60 px in both directions.
- A blocked sound prompt could widen the controls at the top right. At 320 × 568, Chrome and WebKit both kept sound and Pause at 44 × 44 before and after unlocking sound.
- The final Chrome drift matrix covered 13 sizes across eight combinations of race mode, steering, throttle and safe areas. All 104 cases cleared the overlap checks. The smallest measured gap was 4.6 px between the meter and the reserve reel.
- An iPhone 17 Pro simulator used a temporary WKWebView with local traffic only. Native gestures kept centres at (95, 614) and (151, 700) on successive long swipes. Rotating during Drift and rotating back during steering cleared the inputs. The probe was uninstalled and the simulator shut down.

[Small phone in flight](http://127.0.0.1:4239/kingdom/enamel/frames/bike-portrait.jpg) · [Landscape turn](http://127.0.0.1:4239/kingdom/enamel/frames/bike-landscape.jpg) · [Tablet drift](http://127.0.0.1:4239/kingdom/enamel/frames/bike-tablet.jpg)

## Desktop

The automatic throttle preference now applies only with touch controls enabled. An existing desktop save with `derby: true` and `throttle: true` stays on the grid after the countdown. Pausing and changing focus clear held keys. The countdown shows the current bindings.

| Action | Default | Expected behaviour |
| --- | --- | --- |
| Drive | W or ↑ | Start from rest. Release to coast. |
| Reverse | S or ↓ | Brake through zero, then back up. A yellow R appears beside the speed. |
| Stop | H | Stop from either direction and stay stopped even with a direction held. Holding both directions also brakes. |
| Glide | W or ↑ held at takeoff | Keep a level glide. Release and press again to dive. |
| Lift | S or ↓ in flight | Flare. Release before requesting ground reverse. |

The controller uses RT for acceleration, LT to brake then reverse, and Y to stop. The gamepad triggers retain direct pitch control. The browser pilot now sends throttle on every ground tick to keep its reference trace comparable across desktop and touch.

- Chrome and WebKit exercised the grid, acceleration, coasting, stopping in both directions, opposing keys, pause, resume and restart. The remapping test bound drive to I, exchanged S and H, reloaded and used both arrow aliases. Existing remaps of H and R keep separate bindings for Brake and Recover.
- Fixed-step tests covered recovery, stopping on a slope, boost strips, drafting, Crown protection, retained speed items, held directions, flight transitions and touch brake delay. A six-second sequence gave the same result at simulated render rates of 30, 60, 90, 120 and 144 Hz.
- The desktop control guide gained a row for Brake. The original sheet clipped the bottom note at 1366 × 768. The revised sheet fits the full Drive and Glide pages there. Short screens retain vertical scrolling.

## Complete races

These are real-time browser input checks. A local pilot read development telemetry to steer and sent keyboard or multitouch events through the player. It never changed simulation state. All three runs passed 72 gates, finished first and needed no recoveries. These results check operation. They do not measure player skill or physical comfort.

| Run | Inputs | Time | Drift boosts |
| --- | --- | --- | --- |
| Roadster | Touch at 390 × 844, 844 × 390 and 667 × 375 | 2:19.318 | 31 |
| Motorbike | Touch at 320 × 568, 667 × 375 and 1024 × 768 with less frequent steering and 1.6 px variation | 2:19.327 | 30 |
| Roadster | Keyboard, including a held accelerator through takeoff, dive, flare and arrow keys on the last lap | 2:18.014 | 24 |

## Checks

- Lint, both TypeScript checks, the production build and the 79-entry asset register passed. The test suites passed 73 site tests and 304 arcade tests.
- The local fixture suite passed 256 browser tests with 32 profile-specific skips. Chrome and WebKit desktop and phone checks reported no browser or axe issues on the tested states.
- The accelerated campaign matched the expected Race, Expert and Time trial records after navigation and reload. Performance measurements use the separate real-time benchmark.
- Chrome transferred at most 9,964,882 bytes across four cold local starts, including an H.264 fallback and a reduced-data run. This leaves little space under the 10 MB target.

## Real-time opening sector

Chrome on an Apple M3 Pro, six launches and restarts per profile. Each trace covers about 15 seconds of driving after warmup. The benchmark ran with the browser suites closed. Both profiles returned to the foyer six times with zero game canvases, live WebGL contexts or audio contexts remaining.

| Profile | Frame rate | Frame interval p50 / p95 | Cached restart |
| --- | --- | --- | --- |
| Desktop, 1440 × 900 | 60 fps | 16.7 / 16.7 ms | 39.1–45.8 ms |
| Emulated phone, 390 × 844, low quality | 30 fps | 33.3 / 33.4 ms | 38.1–45.1 ms |

## Evidence and limits

The 21 December input traces, source backups and reports are in the sibling `Arcade-Studio/Long-Dog-Grand-Prix/palm` workspace. The review page uses a separate loopback server. Testing used browser emulation, a simulated controller and an iOS simulator. Test thumb reach, sustained heat and gesture conflicts on physical phones before release.
