# Cell Sentinels

**A tower defence game where the team remembers how it won.** A little axolotl eats the first invader. Ten minutes later, its ghostly jaw snaps shut over one branch of a blood vessel while the real Gulp holds the other.

[Play Capillary Crossing locally](http://127.0.0.1:4365/fun/cell-sentinels) after starting Vite on port 4365. The characters, encounters and numbers are fictional. The [catalogue](../../packages/cell-sentinels/content.ts) defines prices, upgrade names and base stats. The [wave plan](../../packages/cell-sentinels/waves.ts) gives exact spawns and timings. [Playtest notes](../QA/CELL-SENTINELS.md) include three complete campaign input logs.

## What a decision feels like

Three amber pearls glow behind Mito. Four Capsulos are about to enter the upper route. Rocco can strip their jelly helmets but a convoy on the lower route also needs his harpoons. Your wallet is empty.

- **Spend now.** Pop the three pearls for 75 ATP. Buy Bigger Appetite and Accelerated Digestion. Gulp can now strip a helmet and eat the creature underneath in one bite.
- **Trust your earlier win.** If you already cracked a Capsulo, send its memory to the upper gate. It will open three helmets. Make Rocco captain and save Broadside for the fourth, timing the shot as it rounds the top bend.
- **Accept a leak.** Save the captain action for a later rush and let the fourth Capsulo through if the heart can spare a beat. Keeping the bank intact pays 120 when this wave ends. Only 20 of that is the patience bonus.

The memorable moment is seeing the ghost of the hero who solved the problem turn up to help somebody else.

## Capillary Crossing

Keep the map overhead. For the 3D defenders, start with a fixed orthographic view **60° above the ground** (30° from vertical). Anchor each character’s feet or shadow to the deployment spot as it turns to aim. Check that the models leave both lanes readable from every facing before locking the angle.

A warm peach lane splits at the left, curves around a mint island and rejoins at the heart pump on the right. The upper route is a little shorter. The longer lower route gives Rocco a clear shot down the final stretch. Only active enemies and gameplay effects belong in the lane. Leave out red blood cells, floating particles and decorative traffic.

![Preproduction map study showing the lane shape, camera and ten-unit roster](Capillary-Crossing-60.png)

Compare the [character lineup](Sentinels-60.png) and [four camera angles](Camera-Comparison.png) with the [original overhead mockup](Capillary-Crossing.png). The [earlier interactive layout](Top-Down-Study.html) uses flat icons to test placements and 48 px outlines. The wave and ATP values are illustrative.

Pick any position on the 1,200 × 810 field where the entire circular base fits on mint tissue. The vessel is 84 units wide from rim to rim. Its two routes share the inlet and the trunk near the heart. Exact tangency is valid. The base stays the same size as the hero evolves. Wingtips and weapons can cross the rim. Only the vessel, pump, other bases, reserved perches and field boundary block placement.

Drag a portrait, or choose a hero and press the board. On touch, lift to adjust, drag the close-up or use the nudge arrows, then confirm. A solid ring shows reach. Bright strips show the affected route. The dashed comparison and gold strips show the extra coverage an upgrade buys. A legal position with no lane in range is still useful for a bank or a support link. The tray sits beside the map in landscape and below it in portrait.

1. **Read the forecast.** Check branch counts, protections and counters for this wave and the next two. Select an existing answer to inspect its reach. The forecast can offer a cheaper upgrade from its current position or a recruit with the required ability.
2. **Make a squad.** Start with 360 ATP and 12 heartbeats. Recruit multiple copies of a fighter with independent builds, targeting and cooldowns. You may build and upgrade during a wave. Between waves, undo planning actions or sell a fighter for 80% of the amount spent, rounded down. To change a fighter’s position, sell it and recruit again. Mito is unique, stays for the run and can move between waves.
3. **Set the ambush.** Choose a captain and a Recall gate. Preview ranges and shot lines before committing. A wave takes about 25–35 seconds at normal speed. The player can pause, change speed or aim the captain action. An aimed action pauses play while its footprint is visible. A cancelled aim costs nothing.
4. **Protect the pump.** A small leak costs one beat and a large leak costs two. An escaped boss ends the run. A rescued host exits safely. An unresolved protected enemy still costs a beat. At zero, show what escaped and offer a restart from the planning phase of this wave with the original resources.
5. **Collect and adapt.** Bank 120 ATP at each clear from waves 1–14. Keep unspent ATP. No kill income, interest per second or reward for stalling. Win by clearing wave 15 with the pump alive. Target 8–12 minutes including planning.

The victory screen remembers who first solved each defence. A win with 1–4 hearts earns bronze, 5–9 earns silver and 10–12 earns gold. Each defeated invader adds 10 points, each remaining heart adds 100 and each successful Recall adds 25. The active local profile keeps the best time, medal and score independently.

### Recall

The first time a hero successfully **peels, reveals or extracts** a family, save a little portrait of that hero and the broken protection. A Vesper solo takedown counts as a reveal. A leak teaches nothing. Memories are available starting next wave and last for this run.

Place one portrait at the upper or lower gate between waves. Its projection repeats **only the opening move** on the first three matching non-boss enemies to pass that gate. Three lights wink out, one per use. Selling the hero preserves the memory. It never deals damage, never spends a charge on an already exposed target and cannot learn new families. Refill and move it for free each wave. Pip can add a charge and later a second, weaker gate for a different family.

On wave 10, send the Capsulo memory to open three helmets up top while Rocco covers a fourth on the lower route. Next time, use the upper gate for Mimics instead and re-aim Atlas. The choice is which specialist can be spared and where the exposed enemies will actually die.

### Captain and inflammation

Only the chosen combat hero supplies an active button that wave. The first cast is free. A second cast after a 4 s recovery adds one heat, displayed as an orange light beside the button. The player confirms that second cast. At three heat the next wave loses both casts, then heat resets. A normal wave without a second cast cools one heat. Preview the lockout before the player commits. Helio offers a way to manage heat. Mito’s withdrawals are separate.

## Meet the team

| Hero | What the player sees | Where the hero shines | Three possible careers |
| --- | --- | --- | --- |
| Gulp | Strawberry axolotl with suction gauntlets | Eats small packs at bends | Devourer, Fortress, Commander |
| Zip | White ferret with tangerine rocket boots | Pursues runners and nets the twins | Rocket Rush, Net Weaver, Static |
| Pip | Cocoa owl with a Y-shaped launcher | Tags targets, rescues passengers or extends Recall | Plasma, Rescue, Memory |
| Raze | Red lynx with one cyan hook and an open paw until Paired Blades | Cuts invaders free from host cells | Duelist, Lifeline, Ricochet |
| Vesper | Indigo bat with tuning-fork ears | Hunts disguised threats at the exit | Night Watch, Ambush, Wing Guard |
| Atlas | Mint fawn with radar antlers | Exposes masks for the whole team | Lookout, Tactician, Trailblazer |
| Boomi | Coral pufferfish carrying bubble mines | Scrubs slime and detonates clusters | Demolition, Foam, Fireworks |
| Helio | Cream glider under a solar crown | Links allies and manages heat | Chorus, Coolant, Prism |
| Rocco | Cobalt rhinoceros beetle with twin cannons | Peels armour and skewers long targets | Siege, Big Game, Ballista |
| Mito | Honey dormouse in a bean-shaped hover pod | Balances cash flow, savings and local buffs | Courier, Vault, Pulse |

### How evolution works

Combat heroes can invest in **two of three paths**. Only one may pass tier 2. A tier 3 purchase changes the silhouette and commits the hero to that career. A tier 5 purchase gives a new name, form and signature behaviour. The secondary path remains visible as a smaller accessory. Both paths can reach tier 2 before commitment. A second path locks the third. Mito commits to one path on the first upgrade.

These totals include placement. Use the three columns in [the trees](EVOLUTIONS.md) to read each build. The Tree view is read-only. Select a placed instance to compare and buy.

| Build in Devourer / Fortress / Commander order | What it does | Where it struggles |
| --- | --- | --- |
| **5 / 2 / 0 · The World Eater · 670 ATP** | Vacuum up a crowd, peel a helmet per bite and shove big targets back. | Isolated giants give few chances for full bites. |
| **2 / 5 / 0 · The Immovable Titan · 600 ATP** | Anchor a bend with paired shield fists and keep exposed prey under Boomi’s blasts. | Masked enemies slip through without a spotter. |
| **2 / 0 / 5 · The Grand Marshal · 675 ATP** | Scan masks, feed on peeled enemies and direct allied fire onto a distant mark. | Needs damage dealers and frequent meals to sustain the team buff. |

[All 150 upgrades and captain actions](EVOLUTIONS.md) are listed by hero. A mark sets targeting priority for 4 s. A tag grants 20% extra direct damage for 4 s. Neither opens a protected target. Reapplying a status refreshes it. Stacked attack speed bonuses cap at 75%. A 20% bonus divides the cycle by 1.2. Bonus attacks cannot recursively trigger another bonus. Bosses resist displacement and hard control. A slow can still buy time.

## The invaders

Three protections are absolute. More ordinary damage, splash, a stray net or Gulp’s appetite cannot circumvent them. An eligible opening hit removes the protection. The hero needs a follow-up attack unless the ability explicitly includes one. Keep every opened enemy visibly changed until defeat.

| Enemy | What blocks ordinary attacks | Ways through, with total ATP from scratch | Visual payoff |
| --- | --- | --- | --- |
| **Capsulo** | Hard jelly dome. Requires **Peel**. | Rocco 140, Gulp Devourer 2 for 165, Boomi Demolition 2 for 180 | The latch springs, two clear halves flip off and a tiny soft head pops up. |
| **Mimic** | A smiling decoy mask defeats targeting and splash. Requires **Reveal** or private sight. | Atlas 100 for the team, Vesper 110 alone or 185 at Night Watch 2 to share. Gulp Commander 3 costs 245. Helio Prism 3 costs 250 and needs a linked attacker and nearby exposed prey. | The paper smile curls off to show the real eyes. Vesper alone sees an outline until a shared reveal. |
| **Hijack** | A small spiky passenger hides in a friendly courier. Requires **Extract**. | Raze 120, Pip Rescue 2 for 155, Vesper Wing Guard 3 for 275 | The friendly cell waves and floats away. The passenger tumbles onto the lane. |

The forecast should distinguish personal sight from team reveal and flag conditional counters. No compulsory counter requires a tier 3 purchase. Teach one protection at a time. Single-protection enemies are the baseline. Biofilm may sit over a helmet, but is a damage reduction on the exposed body only. A visible film, dome and body can therefore disappear in three distinct stages.

| Enemy | Behaviour | Useful response |
| --- | --- | --- |
| Blip | A bobbing bean with tiny feet. Travels in loose strings. | Let Gulp eat at the bend or use it to teach aim. |
| Dashbug | Tucks its legs and skates out of a bend at twice its usual speed. | Catch it with Zip or station Vesper at the exit. |
| Splitzy | Two joined siblings split into two runners on defeat. Each can leak. | Zip’s Tight Weave holds them together. Delayed blasts catch the children. |
| Sporeball | A drifting puff drops three Blips on the first long straight. | Burst it early or save an area attack for the landing. |
| Sludge | Leaves film that reduces incoming damage to enemies inside it by half. | Boomi scrubs the patch. Zip’s Live Wire makes temporary holes. |
| Wriggles | Four individually hittable segments wind around the island. Each surviving segment costs one beat. | Align Rocco along a straight or focus fire on one segment at a time with Raze. |

## Mito’s four pearls

Mito costs 150 ATP. Deploy before launch to qualify for a paid clear. A failed wave and the boss pay nothing. After each paid wave, a clear fold on its back fills with one 25 ATP pearl. Withdraw for the number of occupied folds times 25, or wait until the fourth to collect 100 plus a 20 ATP bonus automatically. If there are leftover pearls before the boss, collect them for face value. An early withdrawal restarts the count. You can see the next payout and the projected net earnings before buying.

| Plan bought before wave 3 | Upfront cost | Gross ATP over 12 paid waves | Net before wave 15 | Why choose it |
| --- | ---: | ---: | ---: | --- |
| Skip Mito | 0 | 0 | 0 | Spend all 360 starting ATP on defence. |
| Base, withdraw every wave | 150 | 300 | 150 | Get a counter now, without waiting for the fourth wave. |
| Base, wait for full payouts | 150 | 360 | 210 | Payouts arrive after waves 6, 10 and 14. |
| Courier 5 | 225 | 456 | 231 | Receive 38 each clear. One advance shifts the next payment forward. |
| Vault 5 | 225 | 510 | 285 | Save for three 170 ATP payouts. One pearl can be drawn per cycle without resetting it. |
| Pulse 5 | 225 | 360 | 135 | Spend some profit on speed for three neighbours. A full payout powers the next opening rush. |

The guaranteed budget is 360 + 14 × 120 = **2,040 ATP**. Unupgraded Mito can recover the purchase price after six paid waves if the player empties the bank by then. A purchase before wave 10 leaves only five payments worth at most 145 ATP. The placement preview shows the projected net amount. Holding all the way to a second full payout takes eight clears.

Each complete Mito path costs 75 ATP. Switching from base to Courier immediately releases stored principal. No branch switching or resale after commitment. Advance reserves exactly one payment. Side Pocket leaves a spent ring in the cycle and deducts the early draw at settlement, even on an early close. No double counting.

## A first run in 15 waves

| Wave | What arrives | The new question |
| --- | --- | --- |
| 1 | Six Blips on the upper bend | Where can a single hero attack twice? |
| 2 | Blips and two lower Dashbugs | Save the captain action or use it at the fork? |
| 3 | One upper Capsulo with a Blip escort | Buy Rocco or teach Gulp to peel? |
| 4 | Three upper Capsulos and lower runners | Can the first memory free Rocco to cover the lower road? |
| 5 | One lower Mimic among three Blips | Pick Vesper for a solo hunt or Atlas for team sight. |
| 6 | Four upper Capsulos, a lower convoy and a delayed dash | Is a fourth helmet worth early withdrawal? |
| 7 | One Hijack, then two more on the opposite branch | Can you rescue them near the merge? |
| 8 | Splitzy pairs and a Sporeball | Bind the twins or time a second burst? |
| 9 | Sludge followed by Capsulos | Clear film upstream or hit exposed bodies after they leave it? |
| 10 | Three upper Capsulos, one lower Capsulo and masked runners | Which lane deserves Recall? |
| 11 | Wriggles curls along the lower straight | Line up piercing shots or concentrate on individual segments? |
| 12 | Hijacks above, Mimics below, then a Sludge | Is the squad too concentrated on one bend? |
| 13 | The same families swap routes behind a Dashbug rush | Can retargeting or moving a gate do more than a new tier? |
| 14 | Two alternating volleys of each protected family | Spend a second cast if the boss will punish a lockout? |
| 15 | **The Patchwork Prince** and three small escorts per act | Which specialist gets to stay at the merge? |

The Prince wears a parade float built from discarded defences. Three thirds of its health correspond to a dome, a mask and a hijacked pilot seat, in that visible order. Each phase requires one matching response. Vesper can damage the masked phase alone. Extraction frees the pilot and exposes the last health bar. The Prince pauses briefly at each transformation, then keeps moving. It carries one protection at a time. Recall handles escorts only. Announce all three requirements from wave 13 and flag any missing coverage before launch.

**A verified no-bank opening.** Gulp, Zip and Rocco cost 310 at the start. Add Atlas and Raze from the first two grants to leave 70 ATP. Gulp 2/5/0, Zip 0/2/3, Rocco 2/0/3, Atlas 3/0/0, Raze 2/0/0 and Boomi 2/0/0 cost 1,920 in total. [This run](../../tests/sentinels/no-bank.json) clears wave 14, recruits a second Raze with the remaining 120 and defeats the Prince. [The Vault run](../../tests/sentinels/vault.json) invests in Mito on the first wave and wins without a captain cast.

## Art and playtest direction

Keep the expressive three-quarter character portraits in the evolution screen. For the battlefield, use rounded volumes, a dark outer contour, two broad tones of shading and a short contact shadow. Place each signature feature outside the head or shoulders so it remains visible when the hero turns away. A forward-facing muzzle, blade or nose shows where a hero is aiming. Keep the identifying outline as equipment evolves.

| Pair to check | First outline | Second outline |
| --- | --- | --- |
| Gulp and Rocco | Six lateral frills and two round, splayed suction fists | Blocky beetle shell, parallel barrels and a central forked horn |
| Zip and Raze | Narrow body, two rocket boots and an S-shaped tail | Short bobtail between two wide crescent blades |
| Pip and Atlas | Round owl with one offset Y-shaped launcher | Two symmetrical branching antlers with gaps between the tines |
| Vesper and Helio | Broad scalloped bat wings with two long ears | Compact diamond-shaped glider with a solar ring |
| Boomi and Mito | Spiky circle and diagonal bubble belt | Curved bean with four separate chambers and one pair of ears at the end |

Test the ten units in a 48 px square as solid shapes facing each of four directions. If two are easily confused, change their outline first. A full-colour pass should then make the state obvious, such as which of Mito’s four chambers are full. Give the protected enemies distinct props. Repeat the split dome, folded smile and nested passenger in the forecast. Provide static alternatives to motion cues.

The [local QA report](../QA/CELL-SENTINELS.md) covers the opening seven waves, model inspection and three boss runs. Independent playtesting should check whether a new player can name the missing counter after a leak and recognise a recalled hero without reading. Public gameplay previews require a working build and separate release approval.
