# Defects

P0 covers data loss, broken launch and irreversible progress loss. P1 covers unfinishable challenges, broken controls, severe visual or audio regressions. P2 is a significant issue with a workaround. P3 is polish. Every entry needs a reproducer and retest.

| ID | Severity | Symptom and reproduction | Status and evidence |
|---|---|---|---|
| SET-005 | Tooling | Sage hook targets plugin:sage:sage while the CLI registers sage. The after-action hook expects a missing duration. | Compatibility review pending. No portfolio code involved. |
