# Archive · Classic cups

The team retired these sixteen prototype circuits and twelve dog racers on 21 December 2026. This document describes that earlier build. The current game opens on [Crownpaw Kingdom](CROWNPAW.md). Prior records remain intact. See [course retirement checks](../QA/ENAMEL.md#records-and-entry-points).

## The first corner

Choose **Race now** to put Mochi on Sunset Bay in a pool-blue kart. Steer into the first right-hander as the waterfront opens up. Hold the drift control to slide. Straighten or countersteer before releasing it. Blue sparks pay a small boost, gold pays more. The kart straightens, the camera eases back and the twin pipes light up. A missed drift costs time without locking out steering.

This local revision replaces stretching and skating. The driver leans inside a compact chassis. The chase camera follows velocity independently of chassis yaw, stays level on banked turns and limits its sideways motion near a wall. All twelve drivers use the same footprint and pace. Ear shapes, poses, goggles, facial markings and paint identify them.

| Move | Keyboard | Standard pad |
|---|---|---|
| Steer | A and D or arrows | Left stick |
| Drift | Hold Space while turning, release for turbo | A |
| Brake | S or Down | LT |
| Use item | E | X |
| Manual throttle | W or Up | RT |
| Pause | P or Escape | Start |

Auto-acceleration is on by default. The grid has remappable keys and a controls guide. On touch, steer on the left and use Drift, Brake and Item on the right. A cancelled gesture, pause or controller disconnect clears stored drift energy. A brake cancels a drift. Energy builds from slip and steering through curvature. It must exceed 14% to pay out, with gold at 72%. The post-release cooldown lasts 33 fixed ticks. The boost lasts up to 75 ticks.

Draft for 36 ticks behind another kart and pull away for a brief burst. Take a gift for a tennis ball chase, a one-hit bubble, a dropped sock or a short-range squeaky duck. A hit gives recovery protection. Take the ramp on the inside of the second split to skip the slower outside line. Jump through a suspended hoop to chain an air turbo.

## Course book

Each course has its own closed spline, elevation and racing line. Curvature sets banking. The long straight carries a themed gateway, tunnel or open vista. The moving features and ice patches affect the same lateral and longitudinal simulation for all six karts. Rival throttle scales by cup independently of current position.

| Cup | Circuit | Reading the course |
|---|---|---|
| Coast | Sunset Bay | Follow the awnings downhill, then choose a lane around the lighthouse. |
| Coast | Blossom Pass | Catch petals in the mountain gates and avoid the moving lantern. |
| Coast | Northlight Ridge | Start steering early on the icy middle sector. |
| Coast | Midnight Munchies | Read the red lantern against warm market lights. |
| Wild | Coyote Mesa | Stay close to the canyon centre to avoid losing speed in grit. |
| Wild | Glacier Run | Slide between blue spires, then dodge a moving floe. |
| Wild | Canopy Rush | The steeper jumps give a higher arc over the treetops. |
| Wild | Ember Crater | Watch the yellow vent cross the volcanic road. |
| Toybox | Cloud Nine | Longer airborne arcs and rainbow gates. |
| Toybox | Wind-Up Wonderland | Pass the turning cogs and stay clear of the gear on the road. |
| Toybox | Sprinkle Summit | Aim for the inside ramp among the sundaes. |
| Toybox | Block Party | Time the line past the moving toy block. |
| Dream | Lantern Grove | Counter the crosswind near the autumn gate. |
| Dream | Moon Cheese Madness | Aim before takeoff to clear the longer low-gravity gap. |
| Dream | Electric Quay | Chase the moving cyan turbo lane. |
| Dream | The Infinite Dog Park | Four districts. The obstacle changes from lantern to gear to block. |

## Results and storage

Three laps cover 24 ordered intervals. A fixed front-bumper offset and fractional forward crossing time determine placement. Equal times use driver ID. The skippable finish camera samples recorded poses for gaps below half a second. Playback never awards points.

Quick Race awards gold for first, silver for second or third and bronze for fourth through sixth. Grand Prix scores 10, 7, 5, 3, 2 and 1 per race. Ties use wins, elapsed time, final race place and ID. A local checkpoint stores the next round and its incoming table. A retry starts with the original incoming points.

Time Trial has no gifts or opponents. Gold is the ceiling of three course lengths divided by 32.8 metres per second. Silver allows another 12%. Bronze is any slower finish. Only the best local solo ghost is retained. Its key includes the kart rules version, game, profile, reset generation and course. Ghosts sample poses at 15 Hz. They have no collision bodies. Only compact results enter the existing profile book. Retired driving saves and the old database are untouched.

## Reproduction

The fixed simulation is in race.ts. Course definitions, landmarks, lighting and the animated cast are local TypeScript in the same package. The original score *Hot on Your Heels* runs in the shared Web Audio rack. The cover, poses, circuit art and trailer are captured from Three.js. The development playground accepts film, level and dog query parameters. Tools lineup.mjs, circuits.mjs (tsx), cover.mjs, posters.mjs and movie.mjs record the assets. Set ARCADE_BASE to the local Vite origin and ARCADE_STUDIO to the sibling Long-Dog-Grand-Prix folder. Source prompts, art and QA images are outside the web root. No external generation, imported franchise artwork or third-party soundtrack was used.
