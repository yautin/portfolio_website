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
