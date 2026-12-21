# Crownpaw Kingdom · Signature rides and gliders

20 December 2026 · Local review on `feature/arcade`

[Play Sprout on Kage](http://127.0.0.1:4250/fun/long-dog-grand-prix?driver=sprout&glider=1) · [View the teams](http://127.0.0.1:4239/cast/teams/) · [View the gliders](http://127.0.0.1:4239/cast/teams/#gliders) · [Watch the comparison reel](http://127.0.0.1:4239/cast/teams/flights.mp4)

## What changed

The seven [Pocket Racers](POCKET.md) retain their original driver indices. Each portrait selects an outfit, vehicle and glider. The arrows change the vehicle and glider together. The **Glider** button or **G** opens the wings on the selection screen. Drag the model to see its moving parts. Automatic deployment in flight uses the same meshes, with independent clearance on the left and right. The [design notes](../Long-Dog-Grand-Prix/CROWNPAW.md) list the seven designs and three handling families. Changing the driver alone leaves that vehicle’s handling unchanged.

The original mail roadster, vinyl bike and tugboat ATV remain the approved Blender assemblies. Orbit, Ding Ding, Kage and Shortcake are new parametric models with their own bodywork, cockpit fittings, steering and wheels. The four new wardrobes use the same joint layout, UV face painting and glossy materials as the original trio. Seven purpose-built flying assemblies share one compressed GLB. There are 21 distinct meshes in that file. Each side mirrors the same geometry and has its own moving wingtip, hinge and ornament.

The course pack now stores the differences between successive vertex values. It fell from 6,095,507 to 2,854,863 bytes. A byte-for-byte comparison against the rollback file verified all 20,187,160 original decoded bytes, including 350 pieces and 3,242 placements. The complete racing directory dropped from 16,745,990 to 16,346,787 bytes, including the recut trailer and its captions. See `qa/circuit.log`, `qa/packing.log` and the [asset register](../ASSET-REGISTER.json).

## Visual and handling reviews

| Review | Observation | Change and retest |
| --- | --- | --- |
| Front, rear and full steering lock | The former shared machines hid the character’s occupation from the chase view. Long tails and scarves could cut through the new rear equipment. | Kept the pilot, DJ and captain silhouettes. Added a ringed rocket pod, route 28 tram, scroll pipes and wafer nozzles. Moved each exhaust to the sprung body and derived tyre marks from the axle. The grip and aft-clearance sweep checked 17,150 poses across 49 pairings. No sampled scarf or tail hit the tested rear surfaces. Glove and shoe anchors matched within 0.00001 m. |
| Glider transition and small displays | Pulling back to see both tips put the camera behind the finish sign on narrow screens. | Moved the display position down the starting straight with the lens. Compared the preview on phones, a tablet, narrow landscape and desktop. A saved-ghost fixture checked 46 layouts, including the 320 × 560 case, for obstructed controls and overlapping labels. |
| Launch, bank and asymmetric fold | Scarves could pierce the biplane canvas and the folded sail could touch a rabbit ear. | Extended the mounting rails, changed the rotation order, adjusted the motion of the near wing and eased the rider upright in flight. A mesh intersection sweep of 14,994 poses found zero driver-to-wing intersections in the final sample. This is sampled geometry coverage. It does not prove clearance in every frame. |
| Racing and replay | A single camera angle obscured some details and made the seven deployments hard to compare. | Added a turntable flight view, recorded the seven jumps, and inspected rear, ring, landing and replay frames. The comparison gallery checks all 147 front, rear and flight views. The seven-jump film is private. The foyer trailer is a separate 18.7-second edit with matching race audio and English captions. |

## Full race checks

The browser pilot used real-time gamepad API input through the built player. It compared the visible finish time, placement where applicable, boosts, rings, high landings, replay result and saved record with the deterministic trace. The two batches ran concurrently for functional coverage. Performance figures below come from separate, isolated runs.

| Driver and ride | Glider | Profile | Time | Boosts / rings / high landings |
| --- | --- | --- | ---: | ---: |
| Sprout · Kage | Shadow Fan | Race, 1440 × 900, all three landing lines | 2:20.01 | 30 / 8 / 1 |
| Pip · Firefly | Side B | Race, 390 × 844, all three landing lines | 2:20.01 | 30 / 8 / 1 |
| Biscuit · Ding Ding | Top Deck | Race, 1440 × 900, recovery and photo | 2:37.97 | 26 / 5 / 2 |
| Bosun · Bramble | Trade Wind | Trial, 320 × 568, grass cut | 2:18.74 | 29 / 8 / 2 |
| Mallow · Orbit | Moonbeam | Trial, 390 × 844 | 2:18.33 | 28 / 9 / 2 |
| Maple · Shortcake | Sugar Wings | Race, 1440 × 900, full replay | 2:18.49 | 28 / 12 / 2 |
| Mochi · Colomba | Express Post | Expert, 1440 × 900 | 2:18.00 | 31 / 9 / 2 |

Biscuit beat Maple by 17 cm. The result and photo agreed. Maple's full replay played for 139.052 seconds, with samples from both flying sections. Every run returned to the grid with the selected driver and record intact. Both solo recordings were available as local ghosts. The earlier-format Bosun test loaded a 2,083-sample ghost and verified that switching vehicles and pausing left both source records intact.

The sibling folder `../Arcade-Studio/Long-Dog-Grand-Prix/signatures/` holds the evidence. See `Logs/<driver>-final.json`, `Captures/<driver>-final-glide.jpg`, `Captures/biscuit-final-photo.jpg`, `Captures/maple-final-replay-28.jpg`, `qa/rig6.json`, `qa/air5.json`, `qa/flycheck.json` and `qa/showroom.json`. The local gallery uses those same runtime models. Its captioned comparison movie has 655 frames at 30 fps. The comparison movie, title stills and staged trailer angles are visual reviews only.


## Verification at the vehicle milestone

The 14-viewport framing test measured actual 3D vertices against the title, pilot strip, start button and vehicle rail. Slow intermediate folds and a side-on view could touch the labels on short phones and wide screens. The lens now considers both horizontal and vertical clearance while moving into flight view. A repeat with all 49 combinations and 47 poses each sampled 32,242 views, with no intersection in the sample. See `qa/angles3.log` and `qa/angles3.json`.

The pre-water benchmark used the built site on an Apple M3 Pro in Chrome, at regular speed with mains power. The phone case used a 390 × 844 emulated viewport and the low tier on this same Mac.

| Profile | Frames | p50 / p95 interval | Sky Falls p50 / p95 | Cold transfer to control | Slowest of six restarts |
| --- | ---: | ---: | ---: | ---: | ---: |
| Desktop 1440 × 900 | 4,536 | 16.7 / 16.8 ms | 16.7 / 16.8 ms | 9,447,963 bytes | 48.2 ms |
| Phone emulation | 2,268 | 33.3 / 33.4 ms | 33.3 / 33.4 ms | 9,447,963 bytes | 50.6 ms |

All twelve returns left zero active game canvases, WebGL contexts or audio contexts. See `tour/Logs/bench*.json`. These are frame intervals for this host. Timing on a physical handset remains unverified.

Lint, typecheck, 73 site tests, 89 arcade tests, the model and asset checks and a production build passed. The local Chrome and WebKit browser checks passed desktop and emulated phone layouts. The first site-wide fixture run passed 181 tests, skipped 27 and timed out in two other flows. Both cases passed on both profiles when rerun in isolation. The next [map review](TIDES.md) records the integrated build checks.

New assets are original local Three.js meshes, vector paint, authored animation and frame captures of this code. No generated third-party game files or client data were used. The studio keeps generation sources and `README.md`. The 145-file starting copy in `signatures/rollback` was checked against `signatures/originals.json`. The next copy in `tides/rollback` includes the new vehicles and flight assets.

