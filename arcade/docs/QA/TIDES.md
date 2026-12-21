# CROWN-007 · Kingdom in motion

20 December 2026 · [Play the circuit](http://127.0.0.1:4250/fun/long-dog-grand-prix) · [Compare matched views and watch the short films](http://127.0.0.1:4239/kingdom/) · [Race setup and HUD](MARQUEE.md)

Start in the left lane at Biscuit Market and stay on the street to see the bakery windows. Take the right-hand boost on the next lap to see the other line from the awnings. Look down between the waterfalls for the harbour, then look up at the postal balloon. Both exits take you to Carillon Rise. Follow the rising spiral back over the bay on the way to the home stretch.

## What changed in review

| Scene | Observed | Revision and retest |
| --- | --- | --- |
| Sea, waterfalls and marina | A uniform blue sheet made it hard to judge distance to the rocks. A baked ring stayed fixed as a hull moved. | The water now blends a moving normal field, shoreline depth, reflected scenery, underwater light patterns and foam. A second camera captures the shore at up to 480 pixels on the long side, or 224 on low. Rechecked crossings and reflections in desktop, portrait and landscape captures. |
| Paddle steamer and yachts | The water missed part of the paddle, and the wakes looked detached. | The 16 sailboats and Daffodil write to a shared, distance-filtered wake surface. Both wheels maintained contact over 1,240 samples per wheel. Chrome and WebKit each ran 19 race views at three sizes. Another 36 close-ups checked motion, repeatable seeks and stillness with reduced motion. |
| Biscuit Market | The sign support crossed the street view. Flat panes hid the shops. | Moved the support outside the driving view and hung the arrow overhead. Added recessed merchandise, a textured normal and roughness pattern, Fresnel highlights and reflected colour from eight in-game district views. Matched 36 camera pairs across three sizes. |
| Sky Falls | The delivery balloon read as fixed scenery. The flock approached the masts too closely. | Five balloons now bank, rise, blink, flap, swing their cargo and fire their burners on the race clock. Reviewed 7,144 projected poses over seven vehicles and four viewports. Sampled the padded balloon paths at 10 Hz over 150 seconds. Adjusted the bird paths and repeated the harbour clearance check. |
| Boosts and jumps | A change in brightness alone gave no indication of travel. The hop and glide ramps looked alike. | Continuous moving facets and runner lights point along the launch. Wide orange arrows signal a boost, mint a hop, blue and gold a flight. The 16 decks keep their shape and markings in low quality and reduced motion. Checked the direction and paused phase in both browsers. |
| Item rows | A flat paw was hard to distinguish from the scenery. The first question mark disappeared against saturated surfaces. | A round rainbow shell surrounds a pearl question mark with a dark edge. The shape stays legible during a turn. Checked all ten rows in Chrome and WebKit at 1280 × 720, 390 × 844, 844 × 390 and 320 × 568. All 80 probes passed. See [the two reels](MARQUEE.md) for the final pickup behavior. |

## Sightlines and course data

The old fork sign clipped some part of the driver silhouette in 35 of 376 street views and 192 synthetic poses. After moving it, the sign blocked none of the 48,320 sampled poses across both paths. These tests cover the sign geometry. A separate whole-track sweep logged zero obstructed kart centres across 313,992 poses in each motion setting. A secondary ray near a kart edge hit scenery in 134 standard poses and 144 reduced poses. The intentional recovery after a fall can briefly leave the kart outside the frame.

One comparison render incorrectly followed the upper road while the driver was below the palace. Its test harness imported two copies of the fork definitions. The ordinary game followed the correct surface. With the harness fixed, all 273 sampled poses per profile matched across the three route choices. The comparison includes three Chrome profiles and portrait WebKit.

The full bake placed 3,263 copies of 352 parts, representing 1,707,866 triangles before visibility filtering. The course inspector returned zero kart clearance flags. The subsequent CPD2 encoding reduced the track file from 3,017,326 to 2,403,661 bytes. Rebuilding reproduced the output. Decoding preserved all 20,985,228 bytes of the original payload. The mesh and collision rules stay the same.

## Local evidence

The sibling workspace `../Arcade-Studio/Long-Dog-Grand-Prix/tides/` holds the originals, comparison captures and local scripts. Use the following sets to repeat a check.

| Evidence | Where |
| --- | --- |
| Water and light studies | `qa/old.json`, `qa/now.json`, `wakes/README.md`, `clouds/README.md` |
| Camera and split sign | `lines/README.md`, `shop/split/README.md`, `shop/split/rays-new.log` |
| Courier and harbour | `courier/README.md`, `qa/clearance.log` |
| Arrows and pickups | `boost/README.md`, `orbs/README.md`, `qa/orbs-final.log` |
| Final bake and transfer | `qa/all-bake.log`, `qa/all-inspect.log`, `../marquee/art/map-pack/README.md` |

The comparison gallery is local. Its staged close-ups and offline animation captures show material and motion details. See [current measurements](MARQUEE.md) for normal-speed frame intervals. Phone profiles run in browser emulation on a Mac. Physical hardware review remains open.
