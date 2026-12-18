# Production board

One row per unit. Prioritize the first available milestone. Ready means scoped for work once the prerequisite is met. Move through Backlog, Ready, In progress, Review, Verified and Complete. Blocked entries name the reason or link to the defect. Task evidence takes precedence over a phase label.

| ID | Gate | Priority | State | Depends | Deliverable | Acceptance or evidence |
|---|---|---|---|---|---|---|
| SET-001 | M00 | P0 | Complete | - | Verify baseline and create local branch | Git tree 7f00ae5 and preserved stashes |
| SET-002 | M00 | P0 | Review | SET-001 | Isolate production storage | Sibling studio exists, secondary storage pending |
| SET-003 | M00 | P0 | Complete | SET-001 | Install Game Studio | openai-curated b81fd9eb |
| SET-004 | M00 | P0 | Verified | SET-001 | Upgrade Blender add-on and test background export | Blender 5.2 background export, validator and Chrome passed. Live MCP restart pending |
| SET-005 | M00 | P1 | Blocked | - | Resolve Sage compatibility without reducing protections | See QA/BUGS |
| SET-006 | M00 | P0 | Verified | SET-002 | Configure graphics and audio tools | glTF Transform 4.5.1, toktx 4.4.2, FFmpeg |
| SET-007 | M03 | P0 | In progress | SET-001 | Compile strict isolated code | Strict TypeScript packages configured |
| SET-008 | M01 | P0 | Verified | SET-001 | Publish handbook | START-HERE and linked registers |
| SET-009 | M03 | P0 | Ready | SET-007 | Build diagnostics and capture | Replay a seed and capture an input trace |
| SET-010 | M01 | P0 | Complete | SET-003 | Create five review skills | Skill Creator validation passed on five |
| ART-001 | M02 | P0 | Review | SET-008 | Establish quality references | PROJECT-VISION and review notes |
| ART-002 | M02 | P0 | Review | ART-001 | Compare three racing treatments | Studies/after-midnight.webp |
| ART-003 | M02 | P0 | Review | ART-001 | Compare three illustrated treatments | Studies/last-lantern.webp |
| AUD-001 | M02 | P0 | In progress | ART-001 | Compose title identities | Separate original motifs on a shared clock |
| PLT-001 | M03 | P0 | In progress | SET-007 | Define runtime and clock | Fixed tick and standalone entry |
| PLT-002 | M03 | P0 | In progress | PLT-001 | Map controls and assists | Multi-source semantic controls in packages/input |
| PLT-003 | M03 | P0 | In progress | PLT-001 | Design HTML interaction and audio mix | Web Audio graph with three submixes |
| QA-001 | M03 | P0 | Ready | SET-009 | Establish transfer and perf baselines | QA/PLAYTESTS |
| AM-001 | M04 | P0 | Verified | ART-002 | Author vehicle dynamics | Four physics and timing tests passed including opposite lock and a rail impact |
| AM-002 | M04 | P0 | Review | AM-001 | Play one route and tune | Signal found pilot drove 4835m in 85.5s with 8 catches. All 3 unattended cars missed every signal |
| AM-003 | M05 | P0 | Verified | ART-002 | Model hero coupe in Blender | GLB imported on M3 Pro, six rigid groups batched to five calls including steering pivots |
| AM-004 | M05 | P0 | Review | AM-002 | Art direct road lighting and sky | Harbour pass C reviewed on desktop and 390px. Captures road-a, road-b, road-c |
| AUD-002 | M05 | P0 | In progress | AUD-001 | Layer music and engine | Adaptive sector arrangements and engine response |
| AM-005 | M05 | P0 | Ready | AM-004 | Review first fully scored route | Record three revisions and request feedback |
| AM-006 | M06 | P0 | Ready | AM-005 | Build all routes and chassis | Every sector hand-authored and finishable |
| AM-007 | M06 | P0 | Ready | AM-005 | Medal, replay, ghost and customization | Save best results and play back |
| PERF-001 | M07 | P0 | Ready | AM-006 | Tune graphics and release candidate | Frame budget, three passes and resource cleanup |
| LL-001 | M08 | P0 | Ready | ART-003 | Prototype movement | Gravity, coyote, buffered jumps and dash |
| LL-002 | M08 | P0 | Ready | LL-001 | Design flame combat | Light puzzles, dash-through, parry and return |
| LL-003 | M09 | P0 | Ready | LL-002 | Animate keeper and environment | Legibility and landing review |
| AUD-003 | M09 | P0 | Ready | AUD-001 | Compose lantern cues | Positional motif, danger and restoration |
| LL-004 | M09 | P0 | Ready | LL-003 | Review first playable rooftop | Capture and iterate three times |
| LL-005 | M10 | P0 | Ready | LL-004 | Author remaining encounters | All three chapters, four foes, two elites and boss |
| LL-006 | M10 | P0 | Ready | LL-005 | Integrate memories, trials, ending | Save, retry, win and return |
| PERF-002 | M11 | P0 | Ready | LL-006 | Tune illustrations and performance | Frame budget and release candidate review |
| PLT-004 | M12 | P0 | Ready | ART-003 | Design double bill and routes | Deep links, keyboard, imagery and previews |
| PLT-005 | M13 | P0 | Ready | PLT-004 | Preserve history and account boundaries | Synthetic saves and existing claims |
| PLT-006 | M13 | P0 | Ready | PLT-005 | Retire old launchers | No previous game runtime in production |
| QA-002 | M14 | P0 | Ready | PLT-006 | Run full regression | Browser projects, captures, audio and load tests |
| QA-003 | M14 | P1 | Blocked | QA-002 | Observe external players and devices | Tester and device access pending |
| REL-001 | M15 | P0 | Ready | QA-002 | Assemble local release | Build, manifest and rollback |
| REL-002 | M15 | P1 | Blocked | REL-001 | Publish only on explicit instruction | No deployment approved |
