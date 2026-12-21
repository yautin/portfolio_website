---
name: arcade-performance
description: Profile arcade frame time and memory by route in Project Arcade for After Midnight or The Last Lantern. Use for game-specific performance passes, excluding general portfolio changes.
---

# Performance

Read arcade/docs/PERFORMANCE-BUDGETS.md. Use a cold local production build and record the browser and GPU. Split transfer by hub, first playable frame and subsequent content. Repeat the same busy encounter at each tier, separating initialization from p50/p95 timings. Inspect draw calls, shadow cost and texture allocation before reducing detail.

Mount and quit five times. A retained event loop, audio node or renderer is a defect. Keep screenshots and traces outside Git. Mark emulated runs separately from real phones.

Update the related task and QA record in arcade/docs with the input, observations and remaining gaps.
