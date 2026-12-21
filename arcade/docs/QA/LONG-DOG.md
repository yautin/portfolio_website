# Long Dog Grand Prix · Classic cups review

This page records the earlier kart build. See [Crownpaw Kingdom](CROWNPAW.md) for the featured race, its handling changes and the latest validation.

19 December 2026 · feature/arcade · unpublished

Play [the local game](http://127.0.0.1:4236/fun/long-dog-grand-prix?classic). Restart the static server if needed with `ARCADE_PORT=4236 npm run arcade:preview`. The Vite playground and the public build use separate origins and separate local saves.

## Review passes

| Scene | Observed issue | Change | Retest |
|---|---|---|---|
| First right turn | The earlier pack obscured the road. Stretch timing dominated the steering. | Rebuilt the racers around short open karts, gave the rear wheels slip, moved the camera back and replaced the timer with energy earned by steering. | Keyboard launch and brake, drift interrupted by pause, two-thumb cancellation and rotation passed. |
| Wind-Up Wonderland | A tight bend folded the kerb across the road, obscuring the driver. The road surface also looked identical across several districts. | Smoothed each closed centreline in metres and resampled the arc. Added banking, a constrained chase eye, new colour and UV surface treatments, gates, tunnels and seasonal motion. | Sampled curvature every metre on 16 circuits, including the worst bend. Every measured half-width times curvature is below 0.8. Rechecked the 4 × 4 chase sheet. |
| Selection and silhouettes | Tall ears crossed the title in portrait. Driver thumbnails clipped the front wheels. Similar route outlines made it difficult to pick a setting. | Adjusted portrait framing, captured the cast on plain backgrounds and paired route outlines with in-engine scenes. | Inspected 320 and 390 portrait, 667 and 844 landscape, tablet and desktop. Driver and circuit sheets scroll within the viewport. |
| Coast Cup pace | The opening AI line could beat a clean drift run on the first two courses. | Set rival throttle per cup, with no position-dependent changes. | Sunset Bay input runs placed sixth with no steering, second with steering and items, then first with drift. Verified the full cup through the UI. |
| Exit and return | After GC, detached WebGL canvases grew by 11 DOM nodes per cycle. The heap path led to listeners on the shared Three r184 DFG texture. | Switched the toy finish to a per-studio Phong material. The benchmark now flags sustained growth. | See the fresh six-cycle samples below. |

## Evidence

The studio root is `../Arcade-Studio/Long-Dog-Grand-Prix` relative to the checkout. Captures, raw measurements and masters stay outside the served files.

- The four specialized production workflows informed the rig and silhouette study, local pose timing, procedural UV tiles, and skid and boost cues. See `art/Poses.png`, `art/Lineup.png`, `art/Circuits.png` and `art/Direction.md`. The poses are authored controls of the live rig. There was no supplied motion clip, Blender master or external texture bake.
- See `captures/chrome-kart-foyer.jpg`, `captures/chrome-kart-race-title.jpg`, `captures/first-corner.png`, `captures/drift.png`, `captures/launch.png`, `captures/air.png`, `captures/market.png`, `captures/touch-wide.png` and `captures/photo-kart.png`. The 15.9-second trailer uses the rendered game with its own music and effects.
- The preview campaign uses the real semantic controller path with synthetic Gamepad API samples and accelerated frame scheduling. Its 16 recorded races matched independently computed time, medal and points. It tested navigation, persistence, replay and a solo trial with a separate local ghost. See `logs/campaign-verified` and `logs/campaign-quick.json`. The first cup finished at 40 points. See `logs/standings-final`. A scripted brake input deliberately created a close finish at 97.244 against 97.317 seconds. The UI showed gold, the skip worked and the retry returned to the grid. See `logs/finish-gap` and `logs/photo-retest`.
- The 21-second offline audio probe peaked at 0.580 for the mix. Muting produced zero peak and zero RMS. Keyboard steering and turbo, pause during drift, resume and brake were checked in Chrome. See `logs/keys-final`.
- Local verification covered lint, both TypeScript projects, 73 site tests, 41 arcade tests, the asset scanner and its check mode, a Vite build and a focused Playwright run with 16 passes and two desktop skips for touch-only cases. The two cases passed under mobile emulation. Coverage included audio unavailable, cancelled loading, blur, WebGL loss, remapping, touch cancellation and rotation, direct routes, controller fallback, guest migration and reset with local fixtures. The complete site suite was not repeated for this kart revision.

## Normal-speed measurements


Chrome 159, local static preview, normal animation clock. Each profile records about nine seconds of warm gameplay on Sunset Bay, including the opening drift. Only rendered WebGL frames count. Campaign results above use a separate accelerated run.

| Profile | Frames sampled | FPS | p50 | p95 | Cached restart |
|---|---|---|---|---|---|
| Desktop 1440 × 900, auto | 554 | 60 | 16.7 ms | 16.7 ms | 46–50 ms |
| Emulated 390 × 844, low | 277 | 30 | 33.3 ms | 33.4 ms | 41–50 ms |

- The cold direct route transferred 689,010 bytes by control on both profiles, with 680,310 encoded body bytes and 1,845,574 decoded bytes. The decoded route plus additional racer media and its share image total approximately 7.99 MB. The separate cold hub transferred 906,818 bytes. This measures local server and browser behaviour.
- Six mount, restart and exit cycles on each profile returned to zero game canvases and zero running audio contexts. GC node counts stayed at 238, listeners at 201. The desktop heap ended at 8.96 MB from 8.00 MB after the first cycle, and mobile at 8.85 MB from 7.90 MB. See `logs/bench.json` and `logs/bench-mobile.json` for the exact samples. Long sessions and hardware thermals remain unmeasured.
- Both Chrome arcade checks passed with axe enabled and the existing CSP. Direct entry, Back, focus return, the retired route fallback, the trailer, controls, playing and pause states were checked. Logs are in `logs/chrome-kart-browser.json` and `logs/chrome-mobile-kart-browser.json`.
- Physical phones, a hardware gamepad, long thermal runs, other browser engines and independent players remain untested on this build. Live account writes and external publishing were excluded. The comparison input runs are tuning evidence. Player enjoyment still needs human feedback.

## Reproduce

Use the sibling directory as ARCADE_STUDIO and export ARCADE_PORT=4236 for the preview checks. Use the repository setup guide for local browser prerequisites.

```sh
npm run lint
npm run typecheck
npm test
npm run arcade:test
npm run arcade:assets -- --check
npm run build
ARCADE_PORT=4236 npm run arcade:preview
```

In a separate terminal, run the following serially.

```sh
export ARCADE_PORT=4236 ARCADE_STUDIO="../Arcade-Studio/Long-Dog-Grand-Prix" ARCADE_TAKE=-kart
npm run arcade:campaign -- --quick --race-only --review
npm run arcade:bench -- --race-only
npm run arcade:bench -- --race-only --mobile
npm run arcade:check -- chrome --capture --axe --race-only
npm run arcade:check -- chrome --capture --axe --race-only --mobile
PLAYWRIGHT_CHANNEL=chrome npm run test:e2e -- tests/e2e/arcade.spec.js tests/e2e/arcade-input.spec.js tests/e2e/arcade-account.spec.js -g 'kart|both routes|a drive|the posters|3D context|guest copying|controller handles|two touch controls'
```

## Local recovery

The sibling studio holds the affected pre-replacement originals in `originals` and the earlier skating build in `prototype-1`. Rechecked all 215 and 189 hashes against their respective SHA-256 manifests. The `roller` directory preserves the later pre-kart source and media. Each snapshot is a scoped file copy. Compare paths before restoring files so that later unrelated work is preserved.
