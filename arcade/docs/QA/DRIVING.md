# Driving log

## Handling 01

The fixed-rate controller in tests/drive.ts compares the same input logic across 30, 60 and 120 Hz screens. One second has 60 ticks and each tick integrates two force samples. The 500 ms handbrake test rotates into a drift and 300 ms of opposite steering with 420 ms of release recovers. A following 1.6 s of lock scrapes a rail. Holding the opposite direction again clears it in 700 ms.

At first a silent assist completed 4,835 m in 98.05 s. A hidden steer-count condition forced a loss. We removed that condition, increased the need to carry a line and added visible radio gates. With the first gate layout the unsteered Arc still caught three by chance. Moving the line to the apex produced zero automatic catches across all three chassis. The sliding reference driver earned 8/8 and completed the course in 85.5 s on the Arc. Digital steering finished in 92.1 s. Re-run the driver after each pass. These are simulations. Human time and enjoyment are unmeasured.

## Harbour render passes

Use /arcade/apps/playground/ locally and draw(seconds) at 1280 × 720. The same pilot drives every render. All full-resolution evidence is under the studio Captures directory.

1. At 0, 7, 12 and 19 s, road-a showed a skyline with ungrounded towers, a missing left boost and too much high-frequency noise. Added quay walls, water and moorings, changed tower footprints, opened the right bank, reduced asphalt scatter, and mirrored the jet particles. Verified with road-b and road-phone at 390 × 844.
2. In the road-b drift shot at 19 s the high camera and long rear body concealed the rear tyres. Shortened the overhang, moved the axle, raised the floor, inset the exhaust and lowered the camera with a narrower lens. Added pearl highlights and a wider mist emitter. Checked road-c at 0, 7, 12, 14, 19, 24 and 58 s. The bridge view at 7 s used 28 calls and 57,260 triangles on Chrome ANGLE Metal, M3 Pro.
3. During interactive Chrome testing the hint on a 320 × 568 screen obscured the vanishing point. Moved the instruction into the gap between thumbs and rechecked at 320 px. Tight timer digits were separated. Captures tiny, tiny2, horizontal, run-count, run-4, run-slide, run-pause, run-settings and run-resume. The studio review build starts with ?play. It is separate from the live development server.

## Campaign review

1. Summit-a at 15 s exposed disconnected cliff edges, overly uniform trees and an invisible train. Reworked rock faces, introduced a pine atlas on intersecting planes, cut back terrain at bridges and lit the express. Revisited summit-b at 0, 15, 28 and 71 s and central-b at 9 and 11 s.
2. A clipped 320 px garage and buried action in short landscape prompted new vehicle framing and control breakpoints. Compared menu-b at 320, 390, 667, 768, 844, 1024, 1440 and 1920 px. The shortest viewports allow scrolling through setup.
3. The elevated replay exposed a detached chevron strip and abrupt camera cuts. Moved the strip to the rail, adjusted replay staging and moved the front camera below hanging signs. At 22 s in revisit-22 a step in the skyline remained behind the car. Corrected angular sampling and mip gradient at the panorama seam. Rechecked rear-b at 0, 7, 22 and 23.5 s.

The deterministic pilot finishes every event with every vehicle. The assisted car with the accelerator held and no other input fails all thirty combinations. The Arc 86 reference completes the ten events in about 19 min 39 s excluding starts. Also probed 120 coarse digital-input runs with reaction delays for timing adjustments. This gives a lower bound on playtime for efficient runs, not a tested human campaign duration.

Run node_modules/.bin/tsx arcade/tools/drive-browser.mjs 0 1440 900 and repeat with 5 390 844 from the repo with Vite on 4196. Logs are stored as drive-0-1440.json and drive-5-390.json in the sibling studio. Chrome 159 headless, Apple M3 Pro Metal, standard gamepad emulated from the pilot.

| Drive | Display | Frames | p50 / p95 / p99 (ms) | Max draw calls / triangles | Result |
|---|---|---:|---|---|---|
| Harbour | 1440 × 900 | 5265 | 16.7 / 16.7 / 16.8 | 31 / 59304 | Won, 8 signals, ghost loaded |
| Central | 390 × 844, capped | 3981 | 33.3 / 33.4 / 33.4 | 36 / 75070 | Won, 10 signals, ghost loaded |

These timings cover the first candidate. The portrait run uses desktop hardware. Browser frame cadence cannot predict sustained performance or heat on a physical phone.
