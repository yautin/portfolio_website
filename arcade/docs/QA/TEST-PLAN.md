# Acceptance

## Automated

- Simulate the same input at 30, 60 and 120 Hz render rates. Compare fixed-step outcomes and pauses. Verify resets, loading, score progression, failure, assists, collisions, unlocks and final transitions.
- Use browser tests for guest play, direct links, history, keyboard, controller mapping, touch cancellation, orientation, mute and fullscreen. Exercise all game verbs in real renders. Test loss of focus, graphics context, network, audio context and interrupted loading.
- Use synthetic saves to test account separation, offline recovery, merges, title reset, original claims, and unavailable services. Reject cross-user writes and new token claims. Confirm the portfolio and private-route tests still pass.
- Check accessibility of DOM controls, contrast, focus, reduced effects, visual cues for sound, rebindings and touch targets. Inspect both games at 320, 390, 768, 1024, 1440, 1920 and ultrawide. Compare cold transfers and repeated-mount performance with budgets.

## Creative and release review

Weight gameplay and replay 25, art 20, feel 15, music and sound 15, originality 10, performance 10 and UI/accessibility 5. Target 90/100 overall, minimum 8/10 in every discipline. Record who assessed it. Leave unassessed items blank. Award recognition is an aspiration.

Require three refinement passes on each polished demonstration and release candidate. Each pass links a reproducible scene to an observed weakness, correction and replay. No known P0 blockers or P1 high-severity issues at release. Record physical devices and independent playtests separately. Preserve the previous release and a rollback path. Do not deploy without authorization.
