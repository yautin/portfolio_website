---
name: arcade-game-feel
description: Tune driving input and lantern timing with replays in Project Arcade for After Midnight or The Last Lantern. Use for game-specific game feel passes, excluding general portfolio changes.
---

# Game feel

Record an input sequence and its simulation steps separately from the render cadence. Compare entry, held action, release, recovery and input cancellation. In After Midnight reproduce a full lock drift, countersteer, barrier scrape and restart. Note speed, slip angle, camera delay and the first frame with grip. In The Last Lantern exercise early jump, late jump, last-frame deflection, recall while dashing, and respawn while a button is held.

Change one interacting group of parameters at a time. Verify at multiple refresh rates. Report timing in steps and milliseconds, and keep a failing sequence as a regression case.

Update the related task and QA record in arcade/docs with the input, observations and remaining gaps.
