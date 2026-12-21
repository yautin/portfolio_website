# Production board

One row per unit. Prioritize the first available milestone. Ready means scoped for work once the prerequisite is met. Move through Backlog, Ready, In progress, Review, Verified and Complete. Blocked entries name the reason or link to the defect. Task evidence takes precedence over a phase label.

| ID | Gate | Priority | State | Depends | Deliverable | Acceptance or evidence |
|---|---|---|---|---|---|---|
| CELL-001 | M14 | P0 | Verified | PLT-006 | Add Capillary Crossing with free placement, evolution and retry | [First seven waves, two Pips and a 50 ATP draw](QA/CELL-SENTINELS.md) |
| CELL-002 | M14 | P0 | Verified | CELL-001 | Finish ten heroes, 150 upgrades, Recall, captain heat and the Prince | [Three legal 15-wave wins and bank comparisons](QA/CELL-SENTINELS.md) |
| CELL-003 | M14 | P0 | Verified | CELL-002 | Review the figures, board, sound, controls and platform integration | [Equipment audit, responsive captures and local browser tests](QA/CELL-SENTINELS.md) |
| CELL-004 | M14 | P1 | Review | CELL-003 | Observe first-time timing, touch placement and controller comfort | [Independent players and physical devices remain open](QA/CELL-SENTINELS.md) |
| SET-001 | M00 | P0 | Complete | - | Verify baseline and create local branch | Git tree 7f00ae5 and preserved stashes |
| SET-002 | M00 | P0 | Review | SET-001 | Isolate production storage | Sibling studio exists, secondary storage pending |
| SET-003 | M00 | P0 | Complete | SET-001 | Install Game Studio | openai-curated b81fd9eb |
| SET-004 | M00 | P0 | Verified | SET-001 | Upgrade Blender add-on and test background export | Blender 5.2 background export, validator and Chrome passed. Live MCP restart pending |
| SET-005 | M00 | P1 | Blocked | - | Resolve Sage compatibility without reducing protections | See QA/BUGS |
| SET-006 | M00 | P0 | Verified | SET-002 | Configure graphics and audio tools | glTF Transform 4.5.1, toktx 4.4.2, FFmpeg |
| SET-007 | M03 | P0 | Verified | SET-001 | Compile strict isolated code | Strict host and arcade typecheck, Vite dev and studio builds passed |
| SET-008 | M01 | P0 | Verified | SET-001 | Publish handbook | START-HERE and linked registers |
| SET-009 | M03 | P0 | Verified | SET-007 | Build diagnostics and capture | Developer playground draw(seconds), deterministic pilot, OfflineAudioContext and input tape |
| SET-010 | M01 | P0 | Complete | SET-003 | Create five review skills | Skill Creator validation passed on five |
| ART-001 | M02 | P0 | Review | SET-008 | Establish quality references | PROJECT-VISION and review notes |
| ART-002 | M02 | P0 | Verified | ART-001 | Compare three racing treatments | Central animated city applied to the Harbour build |
| ART-003 | M02 | P0 | Verified | ART-001 | Compare three illustrated treatments | Layered cut paper palette selected with a luminous flame |
| AUD-001 | M02 | P0 | Verified | ART-001 | Compose title identities | The Fifth Bell in 6/8 and four-beat Midnight Broadcast. QA/AUDIO.md |
| PLT-001 | M03 | P0 | Verified | SET-007 | Define runtime and clock | Clock tests at 30/60/120 Hz. First route keyboard pause, resume and resize in Chrome |
| PLT-002 | M03 | P0 | Review | PLT-001 | Map controls and assists | Semantic keyboard, touch, controller and key-swap tests. Hardware pending |
| PLT-003 | M03 | P0 | Review | PLT-001 | Design HTML interaction and audio mix | Chrome launch, pause and settings. Verify locked audio on phones |
| QA-001 | M03 | P0 | In progress | SET-009 | Establish transfer and perf baselines | Driving frame baselines in QA/DRIVING. Transfer tests after integration |
| AM-001 | M04 | P0 | Verified | ART-002 | Author vehicle dynamics | Four physics and timing tests passed including opposite lock and a rail impact |
| AM-002 | M04 | P0 | Verified | AM-001 | Play one route and tune | Eight signals in 85.5s with sliding reference driver. Replay input and recovery tests |
| AM-003 | M05 | P0 | Verified | ART-002 | Model hero coupe in Blender | GLB imported on M3 Pro, six rigid groups batched to five calls including steering pivots |
| AM-004 | M05 | P0 | Verified | AM-002 | Art direct road lighting and sky | QA/DRIVING.md captures A–C. Bridge, waterfront, amber tunnel, plate and tail reflections |
| AUD-002 | M05 | P0 | Review | AUD-001 | Layer music and engine | 92s master and isolated 67s music and FX bounces. See QA/AUDIO.md |
| AM-005 | M05 | P0 | Review | AM-004 | Review first fully scored route | Local racing export at port 4198, three passes logged. Optional feedback requested |
| AM-006 | M06 | P0 | Verified | AM-005 | Build all routes and chassis | Three Blender chassis and ten events, wins across all thirty combinations. See QA/DRIVING |
| AM-007 | M06 | P0 | Verified | AM-005 | Medal, replay, ghost and customization | Medals, paint, car selection, replay input tests and IndexedDB ghosts on two reference runs |
| PERF-001 | M07 | P0 | Review | AM-006 | Tune graphics and release candidate | Three candidate passes. Chrome p95 16.7 ms desktop, 33.4 ms capped portrait. Real phones pending |
| LL-001 | M08 | P0 | Verified | ART-003 | Prototype movement | Surface, jump buffer, coyote and full stage at 30, 60 and 120 Hz. QA/LANTERN.md |
| LL-002 | M08 | P0 | Verified | LL-001 | Design flame combat | Recall in both directions, sweep, second air step, blade parry, arrow reflection and checkpoint tests |
| LL-003 | M09 | P0 | Verified | LL-002 | Animate keeper and environment | Articulated keeper, silk chains, woodcuts, lighting and controller path. QA/LANTERN.md |
| AUD-003 | M09 | P0 | Review | AUD-001 | Compose lantern cues | 61 s paired mix, isolated music and effects, silent mute check. QA/AUDIO.md |
| LL-004 | M09 | P0 | Review | LL-003 | Review first playable rooftop | Three visual passes and keyboard smoke test on local export at port 4199. Feedback offered |
| LL-005 | M10 | P0 | Verified | LL-004 | Author remaining encounters | 12 illustrated stages, reachable cranes and three elites. Tested 192 combinations of timing, routes and assists |
| LL-006 | M10 | P0 | Verified | LL-005 | Integrate memories, trials, ending | Memories and best times, trial cost, replay, prologue and ending. QA/LANTERN |
| PERF-002 | M11 | P0 | Review | LL-006 | Tune illustrations and performance | Three candidate passes. 33.4 ms p95 portrait at 30 FPS, physical phones pending |
| PLT-004 | M12 | P0 | Verified | ART-003 | Design double bill and routes | /fun with both direct links, captured previews and keyboard focus. QA/FOYER |
| PLT-005 | M13 | P0 | Verified | PLT-004 | Preserve history and account boundaries | 10 focused automated tests, account fixtures on both browser projects. QA/CONTINUITY |
| PLT-006 | M13 | P0 | Verified | PLT-005 | Retire old launchers | Original game runtimes retired. Build and 22 route, isolation and account checks passed. |
| QA-002 | M14 | P0 | In progress | PLT-006 | Run full regression | Performance, device, access and interaction checks on local builds |
| QA-003 | M14 | P1 | Blocked | QA-002 | Observe external players and devices | Tester and device access pending |
| QA-004 | M14 | P1 | In progress | QA-002 | Player feedback and controller comfort | Refine the results, rewards, portable controls and opening legibility after the campaign run |
| QA-005 | M14 | P2 | Ready | QA-004 | Make game links portable | Title-specific share previews, marketing copy and direct-link checks |
| REL-001 | M15 | P0 | Ready | QA-002 | Assemble local release | Build, manifest and rollback |
| REL-002 | M15 | P1 | Blocked | REL-001 | Publish only on explicit instruction | No deployment approved |
| KART-001 | M14 | P0 | Verified | PLT-006 | Replace skating with a kart chassis, steering and drift | QA/LONG-DOG.md · keyboard, pad simulation, touch and cancellation |
| KART-002 | M14 | P0 | Verified | KART-001 | Author 16 courses and verify cup and trial progression | QA/LONG-DOG.md · preview campaign, Coast standings and replay |
| KART-003 | M14 | P0 | Verified | KART-002 | Check lighting, asset isolation and surface disposal | QA/LONG-DOG.md · six cycles per profile, browser checks and budgets |
| KART-004 | M14 | P1 | Review | KART-003 | Assess cornering and controls with independent players | QA/LONG-DOG.md · physical phones and gamepad remain open |
| CROWN-001 | M14 | P0 | Verified | KART-003 | Direct one Crownpaw Kingdom race on the existing host | [Six drivers, three chassis, eight districts, two glides](Long-Dog-Grand-Prix/CROWNPAW.md) |
| CROWN-002 | M14 | P0 | Verified | CROWN-001 | Compare the playable race with art and handling targets | [Browser playtests, controller traces, lifecycle checks and local captures](QA/CROWNPAW.md) |
| CROWN-003 | M14 | P1 | Review | CROWN-001 | Assess the windmill jump, landing choice and vehicle balance | Independent players, physical gamepad and real mobile hardware remain open |
| CROWN-004 | M14 | P0 | Verified | CROWN-002 | Rebuild the course with elevated alternatives, changing grip, open edges and a banked crossing | [Routes, camera, handling and local evidence](QA/CROWNPAW-SKYLINE.md) |
| CROWN-005 | M14 | P0 | Verified | CROWN-004 | Fit Pocket Racers to the playable field, refresh media and verify saves | [Seven drivers, 21 combinations and local QA](QA/POCKET.md) |
| CROWN-006 | M14 | P0 | Verified | CROWN-005 | Give each driver a signature vehicle and matching glider, then test the grid | [Seven drivers, vehicles and gliders](QA/SIGNATURES.md) |
| CROWN-007 | M14 | P0 | Verified | CROWN-006 | Rebuild the sea, waterfalls and sky, animate the couriers and boost lanes, then retest both quality tiers | [Kingdom in motion](QA/TIDES.md) |
| CROWN-008 | M14 | P0 | Verified | CROWN-006 | Score the race and differentiate the countdown, item and tyre sounds. CROWN-017 supersedes the original mix | [Special Delivery](QA/CROWNPAW-AUDIO.md) |
| CROWN-009 | M14 | P0 | Verified | CROWN-006 | Cut a live race into a looping title film and build the course, driver and kart screens | [Film and setup](QA/MARQUEE.md) |
| CROWN-010 | M14 | P0 | Verified | CROWN-009 | Locate each racer on a course map and give every driver a second timed item slot | [Race display and items](QA/MARQUEE.md) |
| CROWN-011 | M14 | P0 | Verified | CROWN-009 | Score the title and setup, voice seven selections and test clicks, levels and teardown | [Coast Road and the cast](QA/OPENING.md) |
| CROWN-012 | M14 | P0 | Verified | CROWN-009 | Refit arms, give each standing driver a solo and reaction, then keep seated hands on the controls | [Driver performances](QA/PERFORMANCES.md) |
| CROWN-013 | M14 | P0 | Verified | CROWN-010 | Cut the mystery pickups into rainbow crystals and shatter their facets on contact | [Crystal pickups](QA/CRYSTALS.md) |
| CROWN-014 | M14 | P0 | Verified | CROWN-013 | Model eight prizes and three triples, animate launches and test ricochets, homing and rare leader strikes | [Royal delivery](QA/DELIVERY.md) |
| CROWN-015 | M14 | P0 | Verified | CROWN-012 | Continue driving after the line, show final standings and let each driver celebrate the podium | [Victory lap](QA/VICTORY.md) |
| CROWN-016 | M14 | P0 | Verified | CROWN-015 | Rename the racer, refresh the title, trailer and share images and keep bookmarks and saves | [Title, trailer, 308 redirect and replay](QA/CROWNPAW-REVIEW.md) |
| PLT-007 | M14 | P0 | Verified | CROWN-016 | Give the racer the only ticket, label in-progress games and open legacy Rewards beside Account | [Screens, keyboard focus and local wallet checks](QA/CROWNPAW-REVIEW.md) |
| CROWN-017 | M14 | P0 | Verified | CROWN-016 | Play the recorded race music on its own, remove lead and lap changes and rescore the trailer | [Loop, level checks and full race](QA/CROWNPAW-AUDIO.md) |
| CROWN-018 | M14 | P0 | Verified | CROWN-017 | Refine the art, lighting and material finish across Crownpaw Kingdom and review both routes at race speed | [Course comparisons, clearance and frame budget](QA/ENAMEL.md#course-review) |
| CROWN-019 | M14 | P0 | Verified | CROWN-016 | Start a floating analogue stick under the steering thumb, keep arrow controls optional and prevent long-press selection | [Touch pilot, long press and rotation](QA/ENAMEL.md#touch-steering) |
| CROWN-020 | M14 | P0 | Verified | CROWN-019 | Retire the prototype cups and their assets, isolate the active local records and verify direct entry | [Retired circuits, records and active modes](QA/ENAMEL.md#records-and-entry-points) |
| CROWN-021 | M14 | P0 | Verified | CROWN-020 | Anchor the steering thumb until release and enlarge translucent touch buttons in both orientations | [Touch measurements and races](QA/CONTROLS.md#touch) |
| CROWN-022 | M14 | P0 | Verified | CROWN-021 | Separate manual desktop throttle, reverse and brake while retaining mobile acceleration | [Keyboard, controller and flight](QA/CONTROLS.md#desktop) |
| CROWN-023 | M14 | P1 | Verified | CROWN-022 | Check the pedals across loading, pause and landing and keep the steering area free during recovery | [Starting, pausing and recovering](QA/CONTROLS.md#starting-pausing-and-recovering) |
| PLT-008 | M14 | P0 | Verified | PLT-007 | Keep one trailer, return baby kinesin to the footer and verify motion, focus and touch | [Foyer checks](QA/FOYER.md) |
