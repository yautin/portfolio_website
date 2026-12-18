# Defects

P0 covers data loss, broken launch and irreversible progress loss. P1 covers unfinishable challenges, broken controls, severe visual or audio regressions. P2 is a significant issue with a workaround. P3 is polish. Every entry needs a reproducer and retest.

| ID | Severity | Symptom and reproduction | Status and evidence |
|---|---|---|---|
| SET-005 | Tooling | Sage hook targets plugin:sage:sage while the CLI registers sage. The after-action hook expects a missing duration. | Compatibility review pending. No portfolio code involved. |
| HUB-01 | P2 | Escape from a dialog left focus on the body. | Fixed before M12. Layout cleanup closes the dialog before unmount. Checked Settings, Credits, Account and previews. |
| PLT-07 | P2 | No WebGL still offered a draggable preview and active start. | Fixed. Static cover, 3D retry and an explanation. Lantern launches with both WebGL and Web Audio absent. |
| PLT-08 | P2 | A failed import could hide navigation behind the portal. | Fixed. Blocked the hub chunk, followed the recovery link to the homepage. |
| PLT-09 | P2 | A controller Start press after keyboard pause resumed and immediately paused. | Fixed by consuming menu input through release. Keyboard, stick, handoff and disconnect replayed in Chrome. |
| AUD-04 | P2 | A pad-only launch left the audio suspended and queued sounds against a stopped clock. | Fixed. Defer the score and offer Enable sound. With user activation false the context stayed suspended, then ran after a real gesture. |
| A11Y-01 | P2 | Axe marked labels on non-semantic status elements and an overridden heading role. | Fixed with labelled groups, meters and a live heading. No violations in the follow-up 390px scan. |
| PLT-10 | Tooling | Deno lint found an unversioned import in claim-rewards. | Aligned the import with the shared verifier and installed viem 2.55.10. No eligibility, deployment or contract changes. All ten files pass Deno checks. |
