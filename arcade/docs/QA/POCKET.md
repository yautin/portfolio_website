# Pocket Racers · Crownpaw driver verification

20 December 2026 · CROWN-005 · local review on `feature/arcade`

[Play](http://127.0.0.1:4250/fun/long-dog-grand-prix) · [Compare all 21 pairings](http://127.0.0.1:4239/cast/grid/) · [Art sources and controls](../Long-Dog-Grand-Prix/CROWNPAW.md) · [Course verification](CROWNPAW-SKYLINE.md)

## What changed

The first of three GPT Image style studies, Pocket Racers, became the playable Crownpaw cast. The private front and rear sheets guided the proportions and costumes. The editable Three.js character forms, poses, face drawings and Blender chassis supplied all game geometry and paint. The original study images stay in the local gallery. Mochi, Pip and Bosun lead the grid. Mallow, Biscuit, Sprout and Maple use the same smooth finish with individual faces, clothing, movement and silhouettes. The seven drivers can use the mail roadster, record bike and tugboat ATV. A race has six starters. Handling and competition rules still belong to the vehicle and mode.

Bosun occupies the new last slot. The six older driver indices retain their meaning in local recordings. The grid and podium share the same rival order. Classic cups, profile keys, account services and The Last Lantern keep their earlier behaviour.

The private review directory is `../Arcade-Studio/Long-Dog-Grand-Prix/pocket/`, relative to the portfolio root. Paths under `qa/`, `Logs/` and `Captures/` below refer to that directory. No concept sheets, Blender scenes, recordings of user accounts or QA reports ship with the game.

## Visual and handling review

| Scene | Issue observed | Revision and retest |
| --- | --- | --- |
| Three-quarter turntable | The earlier figures had a fuzzy finish. The first smooth faces had repeated expressions and a tongue that separated at side angles. | Rebuilt the profiles, eye shapes, cheeks, muzzle, teeth and mouth interiors. Checked the three lead silhouettes against the chosen study, then all seven around the turntable. See `qa/smiles2.jpg`, `qa/tongue.jpg` and `qa/trio.jpg`. |
| Rear view and hard steering | Fine seams showed through simplified heads. Some scarf and tail poses cut through the rear bodywork. | Welded continuous surfaces before reduction, softened the painted transition and adjusted the trailing joints for each vehicle. Checked the result from behind and probed 350 poses per combination. See `qa/rear3.jpg`, `qa/rig2.json` and `qa/rig-final.json`. |
| Grid, time trial and rotation | Some short windows cut off controls. In a narrow split view the last portrait could leave the screen. A saved time moved the caption without resizing it. | Capped the desktop title and controls by available height, gave compact windows a dedicated portrait row and updated the camera when the best-time badge changes. Rechecked 46 sizes with a local ghost, reduced motion and hit tests. See `qa/breaks.json`, `qa/aligned.json` and the final production check in `qa/release-grid.json`. |
| Start, drift and return | A missing model blocks the 3D preview. The selected vehicle and driver need to survive pause, replay and return. | Forced a failed Bosun load and retried in the UI. Drove and paused every pairing by keyboard, then checked the selected driver, vehicle and remaining canvas on return. See `qa/pairs.json` and the arcade input tests. |

The geometric probe checks animated scarf and tail vertices against the upper rear vehicle geometry. Its final 7,350 poses found no sampled intersections. Grip and boot anchor residuals were below 0.000001 scene units. Other parts and unsampled frames can still intersect. Shading, apparent weight and the readability of a moving opponent also need human judgement.

## Real-time runs

Chrome ran the production build on loopback. The browser pilot supplied normal gamepad readings, held the real clock and compared the visible result with a separately simulated input sequence. The phone rows use viewport and touch emulation. No physical controller was used.

| Driver and vehicle | Test | Result | Drift boosts / rings / high landings |
| --- | --- | --- | --- |
| Mochi · Colomba | 1440 × 900, full replay including pause | 1st in 2:18.49 | 28 / 12 / 2 |
| Pip · Firefly | 390 × 844, postal route in lap three | 1st in 2:20.01 | 30 / 8 / 1 |
| Bosun · Bramble | 1440 × 900, recovery and photo finish | 1st in 2:37.97 by 17 cm | 26 / 5 / 2 |
| Bosun · Bramble | 320 × 568, solo grass cut | Gold in 2:18.74 against 2:22 | 29 / 8 / 2 |

Results and stored records were checked before and after replay. A separate fixture reconstructed the 2,083-sample trial with the same inputs. Its Bosun ghost appeared ahead of Biscuit on the bike. The rotation test toggled the ghost and verified that the recording stayed intact. All 46 viewport checks passed on the production build. The closest measured portrait gap between the saved time and the vehicle caption was 8.9 CSS pixels. The accelerated Classic campaign checked all 16 finishes and persistence after navigation and reload. It supplies functional evidence only.

The stills include the [foyer](../../../../Arcade-Studio/Long-Dog-Grand-Prix/pocket/Captures/chrome-pocket-foyer.jpg), [grid](../../../../Arcade-Studio/Long-Dog-Grand-Prix/pocket/Captures/mochi-grid.jpg), [glide](../../../../Arcade-Studio/Long-Dog-Grand-Prix/pocket/Captures/mochi-glide.jpg), [postal route](../../../../Arcade-Studio/Long-Dog-Grand-Prix/pocket/Captures/pip-mail.jpg), [photo finish](../../../../Arcade-Studio/Long-Dog-Grand-Prix/pocket/Captures/bosun-photo.jpg) and [narrow trial return](../../../../Arcade-Studio/Long-Dog-Grand-Prix/pocket/Captures/ghost-returned.jpg). The [gallery](http://127.0.0.1:4239/cast/grid/) uses 42 actual front and rear renders of the optimized meshes.

## Performance and delivery

The final benchmark used an Apple M3 Pro, ANGLE Metal, Chrome 159.0.8154.108, a fresh browser profile and no clock changes. The Mac reported battery power with low power mode off in a follow-up check. The benchmark did not log power mode per sample. The production preview served the normal policy. Desktop and emulated phone benchmarks ran sequentially with the browser suite stopped. Each sampled the opening sector for about 15 seconds. See `Logs/bench.json` and `Logs/bench-mobile.json`, under the `long-dog-grand-prix` key.

| Measurement | 1440 × 900, auto | 390 × 844, low |
| --- | ---: | ---: |
| Rendered intervals | 909 | 454 |
| Mean frame rate | 60 fps | 30 fps |
| Frame interval p50 / p95 | 16.7 / 16.7 ms | 33.3 / 33.4 ms |
| Slowest rendered interval | 16.8 ms | 33.5 ms |
| Submission interval p50 / p95 | 16.7 / 17.7 ms | 33.4 / 34.4 ms |
| Draw calls, mean / peak | 137.4 / 191 | 64.7 / 92 |
| Direct navigation to control on loopback | 1,927 ms | 1,856 ms |
| First Race now to control | 544 ms | 479 ms |
| Largest cached restart of six | 53.3 ms | 48.2 ms |
| Transfer from cold navigation through control | 9,781,428 B | 9,781,428 B |

The separately loaded foyer transferred 979,847 bytes. A fresh direct visit to the starting grid transferred 9,587,631 bytes. Through control, including that grid, the browser reported 9,762,528 encoded body bytes and 11,241,296 decoded bytes. Transfer also counts response overhead. No additional requests transferred bytes between taking control and restarting during the sample.

Each of six returns per profile left zero active WebGL contexts, game canvases or audio contexts. Retries transferred zero bytes. Local timings exclude internet latency. Neither profile represents sustained play on a physical phone.

A separate 30-cycle test returned from a live race through the grid to the foyer. After garbage collection all 30 returns had 336 DOM nodes, 204 listeners and no game canvas. JavaScript heap grew from 8.51 to 10.18 MB, with 0.14 MB of that increase over the final ten cycles. Backing storage stabilized at 1.69 MB. These measurements cover a short session. An earlier measurement held Playwright element handles open and counted the retained elements. The corrected test uses locator waits. See `qa/returns.json`.

- The ten uncompressed GLBs total 6,146,292 bytes. All ten passed validation without errors or warnings. Rebuilding from source produced byte-identical exports. Seven drivers, three vehicles and the shared face atlas occupy 2,442,854 bytes.
- The racing asset directory totals 16,745,990 bytes, including the 18.7-second trailer. That is 435,082 bytes above the saved baseline. The registration check compared 51 files across both games with the final build. The retired paint atlas and former car preview are absent.
- Chrome and WebKit exercised desktop and mobile layouts. The automated accessibility scans covered 19 states per profile, including the guide, player, paused game and Classic return. The local review grid also passed keyboard focus, view switching, image decoding and automated accessibility checks. This leaves physical touch, controller feel, screen reader review and independent playtesting open.
- Lint, both TypeScript projects, 73 portfolio tests, 86 arcade tests, the asset register and the production build passed. The build retains Vite warnings for the size of the shared Three.js chunk and upstream pure annotations. Account tests used local fixtures. An early Lantern touch timeout passed on isolated rerun and in the full suite. With the new trial and rotation regression included, the final Playwright run finished with 181 passed, 27 skipped and zero failures. See `qa/e2e-final.log`.

## Recheck

Start the production preview after building. The local gallery is optional and runs separately.

```sh
npm run build
ARCADE_PORT=4250 npm run arcade:preview
```

In another shell from the repository root, keep the model check on its default studio path. Use a new output directory for fresh captures if retaining an earlier run.

```sh
unset ARCADE_STUDIO
node arcade/tools/crown-models.mjs --check
npm run arcade:assets -- --check
PLAYWRIGHT_CHANNEL=chrome npm run test:e2e -- --trace=off

P="$PWD/../Arcade-Studio/Long-Dog-Grand-Prix/pocket"
export ARCADE_PORT=4250 ARCADE_STUDIO="$P"
npm run arcade:check -- chrome --race-only --axe
npm run arcade:check -- chrome --mobile --race-only --axe
npm run arcade:check -- webkit --race-only --axe
npm run arcade:check -- webkit --mobile --race-only --axe
npm run arcade:campaign -- --race-only --quick
npm run arcade:bench -- --race-only
npm run arcade:bench -- --race-only --mobile

pilot=arcade/tools/crown-drive.mjs
CAPTURE_NAME=mochi RIDER=0 TURN_CADENCE=5 node_modules/.bin/tsx "$pilot" --full-replay --return --shots --compact
CAPTURE_NAME=pip RIDER=1 TURN_CADENCE=5 node_modules/.bin/tsx "$pilot" --bike --post --mobile --return --shots --compact
CAPTURE_NAME=bosun RIDER=6 TURN_CADENCE=22 TURN_PHASE=8 node_modules/.bin/tsx "$pilot" --atv --photo --return --shots --compact
CAPTURE_NAME=ghost RIDER=6 TURN_CADENCE=1 node_modules/.bin/tsx "$pilot" --atv --trial --narrow --meadow --return --shots --compact
```

## Recovery

The private directory contains `rollback/`, `originals.json` and `changes.json`. The snapshot includes the 141 relevant original files and binaries from this worktree. Use the per-file hashes to preserve any subsequent edits. The [local recovery instructions](../../../../Arcade-Studio/Long-Dog-Grand-Prix/pocket/README.md#preserve-or-undo-this-pass) cover new, retired and modified paths. No publication or remote write was performed.
