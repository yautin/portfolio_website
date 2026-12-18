# Driving log

## Handling 01

The fixed-rate controller in tests/drive.ts compares the same input logic across 30, 60 and 120 Hz screens. One second has 60 ticks and each tick integrates two force samples. The 500 ms handbrake test rotates into a drift and 300 ms of opposite steering with 420 ms of release recovers. A following 1.6 s of lock scrapes a rail. Holding the opposite direction again clears it in 700 ms.

At first a silent assist completed 4,835 m in 98.05 s. A hidden steer-count condition forced a loss. We removed that condition, increased the need to carry a line and added visible radio gates. With the first gate layout the unsteered Arc still caught three by chance. Moving the line to the apex produced zero automatic catches across all three chassis. The sliding reference driver earned 8/8 and completed the course in 85.5 s on the Arc. Digital steering finished in 92.1 s. Re-run the driver after each pass. These are simulations. Human time and enjoyment are unmeasured.

## Harbour render passes

Use /arcade/apps/playground/ locally and draw(seconds) at 1280 × 720. The same pilot drives every render. All full-resolution evidence is under the studio Captures directory.

1. At 0, 7, 12 and 19 s, road-a showed a skyline with ungrounded towers, a missing left boost and too much high-frequency noise. Added quay walls, water and moorings, changed tower footprints, opened the right bank, reduced asphalt scatter, and mirrored the jet particles. Verified with road-b and road-phone at 390 × 844.
2. In the road-b drift shot at 19 s the high camera and long rear body concealed the rear tyres. Shortened the overhang, moved the axle, raised the floor, inset the exhaust and lowered the camera with a narrower lens. Added pearl highlights and a wider mist emitter. Checked road-c at 0, 7, 12, 14, 19, 24 and 58 s. The bridge view at 7 s used 28 calls and 57,260 triangles on Chrome ANGLE Metal, M3 Pro.
3. During interactive Chrome testing the hint on a 320 × 568 screen obscured the vanishing point. Moved the instruction into the gap between thumbs and rechecked at 320 px. Tight timer digits were separated. Captures tiny, tiny2, horizontal, run-count, run-4, run-slide, run-pause, run-settings and run-resume. The studio review build starts with ?play. It is separate from the live development server.
