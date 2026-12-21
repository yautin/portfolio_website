# Cell Sentinels · Capillary Crossing

21 December 2026 · Local review on `feature/arcade` · CELL-001 to CELL-004

[Play](http://127.0.0.1:4365/fun/cell-sentinels) · [Foyer](http://127.0.0.1:4365/fun) · [Rules](../Cell-Sentinels/GAME-DESIGN.md) · [Evolution trees](../Cell-Sentinels/EVOLUTIONS.md) · [Brief](../Cell-Sentinels/Cell-Sentinels-Codex-Prompt.md)

From the portfolio root, run `npm run dev -- --host 127.0.0.1 --port 4365 --strictPort`. Play as a guest. A reload starts a new run. The first opportunity to save a result is a win on wave 15. The previous best remains available in the current profile's local book. No remote save, reward, token or database changes are needed.

## How to try it

Move Gulp along the left edge of the middle island. The pale disc is the required clearance. The large circle shows his reach. Both stretches light up in a narrow band. At (500, 410) Gulp covers only the upper route. At (522, 410) he covers both. Red with a cross blocks a purchase. An amber warning permits a deliberate purchase away from the lane.

| Action | Mouse and touch | Keyboard and standard controller |
| --- | --- | --- |
| Place | Drag a portrait or choose one and press the board. On touch the base sits above the finger. Lift, drag the close-up or nudge with the arrows, then press Place. | Move with arrows, WASD, stick or D-pad. Hold Shift or Y for fine adjustment. Space or A selects. |
| Change orders | Pick a unit to change targeting, aim a sector, choose a patrol or link an ally. | X switches between board and controls. Move focus, then use Space or A. |
| Compare | Hover, focus or tap a path. Check the equipment, new gold stretch and remaining ATP. Evolve accepts one tier. Tree is read-only. | Use the same inspection controls. C, B or Escape cancels. |
| Prepare | Open Forecast for three waves. Choose a captain. Assign a learned Recall to the matching lane. Undo applies until launch. | Select those controls, then Start. The speed control switches between 1× and 2×. |
| Recover | Pause, then retry the wave or restart the run. Right click or Cancel backs out of an order. | Press P or Start. Escape backs out of a decision before it pauses play. |

The first captain action each wave is free. A second after four seconds needs confirmation. Three heat costs the following wave's captain action. Aiming holds time. Cancelling preserves the cast.

## CELL-001 · First playable

The first deterministic waves 1–7 check passed on 20 December at 14:55 UTC. It preceded the final art and browser pass. The no-bank trial finished with 11 hearts. The bank trial finished with 12. Both registered all three counters and at least one real Recall opening.

The [repeatable checkpoint](../../tests/cell-campaigns.test.ts) opens with Gulp, Zip and Mito. Rocco joins before wave 2. Two paid clears leave 140 ATP and two pearls. Withdrawing 50 pays for Pip and Rescue 1 and 2 with 35 left. Atlas covers the lower approach, Raze joins and a second Pip takes Plasma. The first Pip retains 240 reach and extraction. The other retains 200 reach and two targets. Wave 7 ends with 12 hearts. The first three-branch tier 5 checks have since expanded to the entire roster.

The first browser comparison used a Pip exactly 220 units from the lower bend with only 30 ATP left. Place Atlas at (840, 405), Mito at (608, 149) and Pip at (569 − √(220² − 167²), 333). Plasma 1 leaves 5 ATP and the lower bend dark. Rescue 1 lights it and leaves 0. Repeat with Rocco at (580, 230) and a target 270 away. Siege stays at 240, Long Barrel reaches 300, and High Ground touches only the qualifying arc beyond the intervening vessel. These positions are test inputs. The player can build anywhere a footprint fits.

## CELL-002 · Three complete strategies

[The typed catalogue](../../packages/cell-sentinels/content.ts) owns prices and legal builds. [The wave schedule](../../packages/cell-sentinels/waves.ts) lists each lane's arrivals in seconds. All runs start with 360 ATP and 12 hearts, earn 14 grants of 120, and receive no money for kills, retries or the boss. The tests replay each tape at 1× and 2×, landing on odd input ticks with a single substep and comparing the resulting worlds. Assist is off.

| Input log | Commands | Casts | Recall openings | Battle time | Hearts | ATP left | Points |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [No bank](../../tests/sentinels/no-bank.json) | 92 | 19 | 20 | 420.67 s | 3 | 0 | 3,460 |
| [Vault](../../tests/sentinels/vault.json) | 78 | 0 | 14 | 404.83 s | 6 | 115 | 3,860 |
| [Courier](../../tests/sentinels/courier.json) | 82 | 9 | 5 | 389.58 s | 12 | 82 | 4,265 |

- **No bank.** Gulp, Zip and Rocco leave 50. Atlas and Raze leave 70 before wave 3. The six named builds in the brief spend 1,920 by wave 14. The remaining 120 buys a second Raze for the Prince. Atlas uses Wide Scan during the mask act.
- **Vault.** Start with Mito, Gulp and Zip. Finish Vault on wave 2. Wait through 14 paid clears for three automatic payments totalling 510. Two pearls remain unclaimed. Spend the extra capital on overlapping fire and retain six hearts without using a captain action.
- **Courier.** Spend all 360 on Packed Powder Boomi and First Class Mito. Fourteen deposits of 38 fund a team with all ten heroes. Boomi learns Peel, Vesper learns Reveal and Pip learns Extract. On wave 9, Helio tethers Boomi and Vesper at full strength. Nine well-timed Rally casts help the team finish with 12 hearts. Running the exact same commands without those casts loses on wave 14. This comparison isolates the effect of an active captain.
- **Controlled economy comparison.** Starting before wave 3 leaves 12 paid clears. Without early collection or an advance, base and Pulse 5 return 360 gross, Courier 5 returns 456 and Vault 5 returns 510. Other tests cover partial release, spent wells, cancelled moves, a single bank, conversion, launch eligibility, last-wave income and exact retry restoration.

### Timing and pressure

Initially the no-bank team cleared some opening waves in 16–19 seconds. Its early Rocco intercepted the last arrivals almost at the inlet. The final schedule keeps the protected groups together and spreads later arrivals across more of the wave. It preserves the enemy counts, 84-unit vessel, prices, rewards and two input logs. Combat ends as soon as the last invader is gone.

Waves 1–14 take about 25–35 seconds in the first two logs. The Prince takes 32 seconds without Mito and 23 with Vault. Wave 14 alone costs the no-bank team six hearts. The separate Courier team can intercept the last group at the inlet in waves 1, 2, 9 and 10, ending those waves in 21–24 seconds. It reaches the pump fight in 26 seconds on wave 15. Active time excludes manual planning. An 8–12 minute first run remains a target for human review.

## CELL-003 · Character and board review

The supplied [front](../Cell-Sentinels/Sentinels.png), [rear](../Cell-Sentinels/Sentinels-Rear.png) and [invader](../Cell-Sentinels/Invaders.png) sheets guide the cast. The [map study](../Cell-Sentinels/Capillary-Crossing-60.png) guides composition. [Original procedural meshes](../../packages/cell-sentinels/models/index.ts) and joint transforms supply every live turn, preview, attack and evolution. The [poster and roster recipe](../../tools/cell-art.mjs) uses the supplied art for the illustrated UI. The [asset register](../ASSET-REGISTER.json) tracks only distribution files.

The model audit compares 592 legal builds and 1,014 individual purchase transitions at board scale. Every transition changes both front and rear pixels. All 138 transitions into tier 3 and 138 into tier 5 change the silhouette. The smallest measured differences were 20 front pixels and 19 rear pixels. Those counts detect hidden parts, but legibility still requires looking at the cast. The contact sheets show the idle, rear, side, fully evolved and attacking forms, all four wells and the Prince's three separate props.

An edge fixture puts 31 evolved models on exact legal tangencies for each primary branch. A transparent border outside the playable field keeps raised tools, tails and wingtips visible. The caster's ground pivot, footprint, hit test and reach share one transform at every scale. The Prince's health bar sits above his crown. The charge row sits below the Recall plate. Gulp's barricade leaves its centre open so the held enemies remain visible.

## Reproduce the checks

Run these from the portfolio root. The probes use loopback only. Change `CELL_SERVER` if a different port is in use. The default capture directory for the playtest tool is `cell-sentinels-qa` in the operating system's temporary directory. Set `CELL_SHOTS` or `CELL_STUDY` to choose another location.

```sh
npm run typecheck
npm run lint
npm test
npm run arcade:test
npm run build
PLAYWRIGHT_CHANNEL=chrome E2E_PORT=4366 npm run test:e2e
```

With Vite on 4365, the following commands check poses, record actual gameplay and render the audio score offline. The test-only seek helper replays legal commands to the requested tick, then uses the existing development monitor. The production entry has no monitor or fixture commands.

```sh
CELL_SERVER=http://127.0.0.1:4365 node arcade/tools/cell-models.mjs --audit
node arcade/tools/cell-playtest.mjs
node arcade/tools/cell-playtest.mjs audio
```

For the built game, start `ARCADE_PORT=4369 node arcade/tools/preview.mjs` after a local build. In this shared checkout the review used a separate output directory with its own copy of the public headers and rewrites. The optional `axe` flag uses the studio's local axe-core installation.

```sh
node arcade/tools/cell-playtest.mjs built both axe profile
node arcade/tools/cell-playtest.mjs built full axe
node arcade/tools/cell-playtest.mjs built phone full fast axe
```

The full browser runs use only visible controls for the Vault tape. They verify one write to the guest book, all 15 waves, return focus to the correct poster, load both existing titles and check for unexpected network requests, policy errors, page exceptions and console errors.
