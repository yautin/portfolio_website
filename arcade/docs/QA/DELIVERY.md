# Royal delivery · CROWN-014

21 December 2026 · local playtest · [Race](http://127.0.0.1:4250/fun/crownpaw-grand-prix) · [Inspect the items](http://127.0.0.1:4239/kingdom/encore/#crystals) · [Watch Skip and Swift](http://127.0.0.1:4239/kingdom/encore/#attacks) · [Race the storm](http://127.0.0.1:4239/kingdom/encore/#gale)

## Driving decisions

Collect two crystals to fill both slots. The big slot is live. A single prize follows the kart and a set circles it. Press the item control (E by default) once per charge. The reserve moves up after the final charge. It keeps its original spin time. Each reel turns for 36 ticks and the handoff takes 12 ticks at 60 Hz. A settled prize is usable during promotion. Full inventory leaves the crystal on the road.

| Prize | Read it on the kart | Use |
| --- | --- | --- |
| Rocket | Red rocket | Burst out of a corner. Also comes in threes. |
| Bubble | Translucent sphere | Absorb one hit within ten seconds. |
| Jam | Preserve jar | Leave a seven-second patch on your line. Also comes in threes. |
| Bark | Horn | Shove nearby racers sideways. |
| Skip | Green acorn | Aim along the chassis. Bank off curbs at 48 m/s, with up to four rebounds in 2.6 seconds. A shot can fall away at an open edge. Also comes in threes. |
| Swift | Scarlet winged letter | Seek the next grounded rival within 70 metres on the same route. A paper flutter and visual warning announce the last 20 metres to the target. |
| Crown | Gold crown | Gain speed and protection for 3.5 seconds. |
| Gale | Blue storm cloud, gold bolt | Send the storm over the field to first place. Change lanes when the ring locks, or use Bubble or Crown. |

Eight shapes and eleven awards. The first bank gives only Rocket or Bubble. Time Trial has no draws. The top-left strip illustrates possibilities. The simulation decides the contents on contact, independently of the frame rate. The same rules apply to the computer drivers.

## How rare is Gale?

- A pickup needs all of the following. At least 20 seconds have elapsed, the racer is in fourth to sixth, the leader’s nose is at least 40 metres ahead, and nobody has finished. The opening bank is excluded.
- One in 240 **eligible** draws (about 0.42%). A separate deterministic ticket uses race seed, simulation tick, pickup and driver. The whole field shares a limit of **one award per race**, including the reserve slot. A missed attack never enables another draw.
- A racer who takes first cannot spend Gale on themselves. A held Gale becomes a Rocket at the first finish. A storm in flight expires at the finish. Other drivers can pass under it unharmed.
- The cloud tracks the current nose leader and gives a new leader a fresh warning. It waits for solid road. Once locked, the lane follows the bend for 51 ticks (0.85 s). Drifting out of the marked band avoids the bolt. Leaving the route or going airborne during lock also breaks it.

## Review passes

1. **Wall aim and readability.** A shot could cut across the edge on a glancing hit and a pale envelope disappeared against the harbour. Reflect Skip about the local boundary, preserve travel past contact and give Swift scarlet wings, a trail and an incoming cue. Retested both sides, both forks, upper versus lower lanes, close launches, lapped traffic, a double bank and a chase into Biscuit. A receiver run showed the warning at tick 2930 through 3011, followed by contact at 3012.
2. **Frequency.** An earlier table produced 20 awards in 112 full simulations. With the stricter rule, 112 of 112 finished. Across 7,913 pickups, 2,556 remained eligible. There were nine awards (three standard races, six Expert, eight CPU, one player) and three unprotected hits. This is a controlled pilot sample. Its 8% race incidence depends on the number of eligible pickups. The independent ticket sweep gave about 0.41–0.42%.
3. **Counterplay.** Replaced generic boost text with impact feedback. Ran the same input sequence twice from the grid in Chrome. In the first run Pip took the hit at tick 7730. In the second run a drift 13 ticks into the warning moved Pip 3.91 metres across the road and cleared the strike. Finishes were 2:17.463 and 2:16.986. A separate Expert run drew Gale into reserve, launched at tick 4192 and hit the leader at 4373. The [comparison](http://127.0.0.1:4239/kingdom/encore/gale.mp4) plays at speed and again at half speed. These are real runs with a scripted controller and deterministic pickups. No debug awards in the game.

4. **Contact sound.** The shooter used to hear the release but miss the bounce. Each nearby bank now triggers a short woodblock at the actual point of contact. The left cue starts at 628 Hz, the right at 758 Hz. A 55 ms guard keeps several simultaneous banks from masking the next warning. The [four real-time recordings](http://127.0.0.1:4239/kingdom/encore/#attacks) include two banks, a three-acorn volley, a homing delivery and the receiver’s warning. Their stereo masters and audio measurements are under `overture/foley/couriers/voiced/master/`. Captions identify the direction and warning when muted.

## Reproduction

The original forms and materials are in `prize-models.ts`. Instances, trails, shields and casts are in `cargo.ts`. `reels.ts`, `parcels.ts` and `race.ts` own draw, travel, collision and expiry. Replays read recorded states. `prizes.webp` uses the game models. Open Controls for the illustrated guide.

Run `npm run arcade:test` for the cargo, parcel, courier and Gale suites. Browser feedback and warning regressions run with `npm run test:e2e`. In the private studio, see `overture/foley/leader/survey240.json`, `repro240.log`, `weather/review/summary.json` and `couriers/review/` under the same foley directory. [Full checks](CROWNPAW-REVIEW.md).
