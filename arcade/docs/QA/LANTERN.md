# The Last Lantern review

## Motion probe

Run npm run arcade:test or use node_modules/.bin/tsx --test arcade/tests/journey.test.ts. An input-only pilot follows the first roof, places and calls the light through four knots on three bindings, collects the crane and reaches the final bell. First complete reference clear took 55.97 s with no falls. A lower path without the memory also clears. Tested at 30, 60 and 120 Hz with a pause. Repeated failures restore a safe position or the last lit bell. With Assist enabled falls cost no health.

The test range checks an early jump and late edge, short versus full hop, paths in both directions, dash into a recall for a second airborne jump, parry and projectile deflection. The pilot knows the floor plan. It cannot predict whether a visitor will read the cues and enjoy moving.

## Rain District passes

Reproduce with /arcade/apps/playground/?ll and draw(seconds), or use ?ll&play for a human run. Chrome desktop 1280 × 720 unless otherwise indicated. Full evidence stays in Captures in the sibling studio.

1. Roof-a at 0 and 2.51 s had compressed tile details, a ridge highlight over the gap, and distracting near silhouettes. Repeated full bays between caps, confined gold glints to solid roofs and reduced midground contrast. Checked small-a at 390 × 844, play-b at 0, 7.97, 8.18, 11, 23.9, 43.8 and 55.3 s.
2. Duel-a at 16.99 and 17.14 s showed two overlapping bodies during a strike. Increased response distance, added light on impact and a directional cut. Flecks of ink, rain, drifting leaves and a parry fan now distinguish states. Checked roof-c at 16.9 and 17.26 s.
3. Roof-c at 25 s showed a landing blocked by the foreground. Cut branches at the top were also conspicuous. Expanded canopy coverage, changed draw order and limited high-shelf camera travel. Compared roof-d at 0, 16.91, 24 and 25 s. Checked real HUD at 1440 × 900, 390 × 844, 320 × 568 and 667 × 375. Tested a keyboard leap, pause, exit and canvas disposal in the static slice.

## Controller and performance

Use node_modules/.bin/tsx arcade/tools/drive-browser.mjs 0 1440 900 ll with the Vite studio running on 4196. The replay simulates controller reads and collects reported frames through the development session. Real physical controller verification remains open.

Chrome 159, Apple M3 Pro, 1440 × 900. A 57.58 s browser session including the bell flourish supplied 3,430 inputs and recorded 3,425 intervals. The 95th percentile was 16.7 ms, the 99th percentile 16.8 ms. The route completed at tick 3,358, with five opponents cleared, full health, no falls and the memory intact. No browser errors were logged. The wrong-side regression test also confirms that the return path can open the gate backwards.

## Campaign and timing

Run npm run arcade:test to exercise the campaign, or import traverse(stage, assist, seek, margin) from arcade/tests/walker.ts with tsx. Stage numbers in code start at zero. The input probe sees terrain and intent. A human needs to learn the patterns. No speed changes or teleports are applied during a clear.

| Stage | Standard time in seconds, crane route | Gold target in seconds |
|---|---:|---:|
| The first ember | 56.32 | 77 |
| Thread the needles | 71.77 | 81 |
| The city on strings | 84.72 | 95 |
| Heron at the ford | 83.68 | 103 |
| The empty stalls | 81.63 | 95 |
| The paper sea | 89.40 | 98 |
| Arrows in the dark | 100.63 | 112 |
| Curtain call | 105.65 | 116 |
| The updraft | 104.95 | 115 |
| A span of silk | 120.98 | 135 |
| Above the bells | 112.23 | 125 |
| Morning, unbound | 140.28 | 155 |

Standard margin 26. The reference took 19 min 12.25 s in motion, before menus, story, experimentation or retries. Across twelve stages, four jump lead distances (16, 26, 43 and 58 units), two routes and two assist states, 192 clears succeeded. A full campaign with memories can reach 36 stars. Time trials unlock per clear and add three seconds for a checkpoint revival. The camera, trial cost, health reserve on switching assist and early dash across a long recall have regression tests.

## Candidate review passes

1. The three finales used similar silhouettes. Compare ford-a at 79 s to heron-a at 75.5 and 77.4 s, and theatre-a at 87.8 s to dancer-b at 96.7 s. Drew the white heron, dancer with revolving fans and the guardian. Holding strike used to bypass the guardian. It now requires breaking the binding and reading the opening on each of three vows. Lion-a at 124 and 128 s shows both shield and violet knot. Seven parries in the last standard run.
2. Theatre-a had a clipped foreground. The towers over the falls competed with the heron. Added braided tassels, flying birds, ripples, varying foreground depth, stage-specific towers and fewer overlapping chimes. Compared dancer-c at 87.8 s, heron-b at 77.4 s and silk-b at 45.7 s. A very wide screen cropped the keeper at 53.6 s in Above the bells. Changed ascent tracking and capped the descent. Rechecked 320 × 568 to 3440 × 980. The head stays below the top 17% and the feet above the bottom 16% on reference runs.
3. Chap-a and pre-a exposed repetitive locks and a prologue action below the fold. Post-a selected the wrong trial when returning from Memories. Revised the stage links, added an immediate skip and retained the selection on return. Checked 320 × 568, 375 × 667, 390 × 844, 430 × 932, 667 × 375, 768 × 1024, 1024 × 768, 1440 × 900, 1920 × 1080. Compared chap-b and post-b. Opening the epilogue with twelve synthetic records and launching the trial now goes to the final stage. Pausing and returning leaves zero game canvases.

Browser confirmation on Apple M3 Pro, Chrome 159. Use node_modules/.bin/tsx arcade/tools/drive-browser.mjs 11 390 844 ll. The capped portrait session took 141.828 s, accepted 8,489 simulated gamepad samples, with 4,241 frame intervals, 33.3 ms median, 33.4 ms p95, 33.5 ms maximum. Cleared at tick 8417 with memory, full health, no falls and no errors. This is desktop emulation. External playtests and physical mobile performance remain open.
