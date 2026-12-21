# After the flag · CROWN-015

21 December 2026 · [Photo and standings](http://127.0.0.1:4239/kingdom/encore/#flags) · [Choose a driver and watch the podium](http://127.0.0.1:4239/kingdom/encore/)

The [finish reference](https://www.youtube.com/watch?v=nexNiBRpyjk&t=8s) was reviewed from the requested eight-second point before the final camera and performance work. The useful sequence was crossing, recognition, reaction, then a readable classification. The game has its own coast, portrait sheet, camera and seven original performances.

## What is final when you cross?

`AfterFlag` hands the field to the pilots at the interpolated finish. The player’s time, splits, earned medal and recording close first. The five others continue with the existing rules. The camera plays a separate twelve-second strip sampled every three simulation ticks. It can finish showing results while the player is already choosing a rematch. No artificial rival times. Late drivers get up to 60 seconds of simulated racing before DNF. If crossing times tie, the stable seat ID breaks the tie. Pause or loss of focus freezes the presentation. A replay is read-only.

The camera moves from chase to a front quarter as the table replaces the HUD. The top three celebrate with individual expressions and gestures. Silver and bronze start slightly later. A borrowed kart keeps the player’s actual driver and portrait. The six-place sheet has a **Race stats** toggle for lap splits, best lap, drift boosts, air rings and sky landings. Solo Time Trial goes directly to its own stats. The matched [performance list](PERFORMANCES.md) covers all seven celebrations.

## Review and retest

1. **Through the arch.** A paused hero shot hid the run-out. Continued the kart on autopilot, cleared foreground trees from the finish shot and kept the horizon stable. Verified a 2.59 m photo and another finish 0.070 s behind first. Result order, gaps and lap stats matched the original finish.
2. **Close camera.** Refit sleeve and glove reach first. Added a distinct beat for lifting a hand, a blink, an expression change and an open-eyed hold. Checked all seven drivers across borrowed chassis and podium places. The pose sweep sampled 199,038 states. A separate test checks that late projectiles cannot touch a finisher or spend their shield.
3. **Small screens and interruption.** Adjusted the space for standings, stats and actions, then inspected five finish states across eleven sizes. Tested a held input during the transition, blur during the coast and a return from replay. The playhead stayed at 0.367 seconds during an 824 ms absence. Focus returned to the results controls and the save count was unchanged after replay.

## Recorded sessions

These full browser runs verified the finish implementation before the last projectile balance pass. They are historical evidence. Driving the same line after an item change can produce a different race. The [courier runs](DELIVERY.md) cover the newer item behaviour.

| Driver | View | Result | Check |
| --- | --- | --- | --- |
| Bosun | 1440 × 900 | 1st, 2:34.544 | Photo finish and six times |
| Biscuit in Colomba | 1440 × 900 | 2nd, 2:32.259 | Borrowed kart, photo, full replay and return |
| Pip | 390 × 844 | Expert 3rd, 2:19.416 | Mobile table and stats |
| Mallow | 320 × 568 | Trial gold, 2:18.33 | Solo results with no invented rivals |

See the local `overture/Logs/`, `Captures/`, `finish/` and `tools/roll.cjs`. The latter accelerates the approach for layout testing only. Run `npm run arcade:test` for the after-flag and salute checks. [Full review](CROWNPAW-REVIEW.md).
