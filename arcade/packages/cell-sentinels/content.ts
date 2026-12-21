/** Runtime authority for build order, ATP, applied rules and the field guide. */
export const heroes = ['Gulp','Zip','Pip','Raze','Vesper','Atlas','Boomi','Helio','Rocco','Mito'] as const
export const kinds = ['Blip','Dashbug','Splitzy','Sporeball','Sludge','Wriggles','Capsulo','Mimic','Hijack','Prince'] as const
export const counters = ['Peel','Reveal','Extract'] as const
export type Hero = typeof heroes[number]
export type Kind = typeof kinds[number]
export type Counter = typeof counters[number]
export type Build = [number,number,number]
export type Path = 0|1|2
export const paths = [0,1,2] as const
export type Tier = { name:string; cost:number; effect:string }
export type Branch = { name:string; goal:string; tiers:[Tier,Tier,Tier,Tier,Tier] }
export type Card = {
  price:number; footprint:number; reach:number; cycle:number; damage:number; projectile:number
  unique?:boolean; role:string; basic:string; captain:string; action:string
  paths:[Branch,Branch,Branch]
}

export const catalogue:Record<Hero,Card> = {
  Gulp: {
    price:90, footprint:30, reach:100, cycle:2, damage:25, projectile:0,
    role:"Bite", basic:"Swallow one small, exposed enemy whole. Chew for 2 s before the next bite. Punch larger targets instead.",
    captain:"Big Squeeze", action:"Pull up to four exposed small enemies back to Gulp and bite immediately. Clear the chew timer first.",
    paths:[
      {name:"Devourer", goal:"Eat dense packs and open capsules", tiers:[
        {cost:30, name:"Bigger Appetite", effect:"Hold two small enemies in each bite."},
        {cost:45, name:"Accelerated Digestion", effect:"Chew in 1.5 s. Acid peels one helmet before each bite, even if no prey is exposed."},
        {cost:85, name:"Vacuum Gauntlets", effect:"Pull exposed prey from 135 into every bite. Bite reach stays at 100."},
        {cost:135, name:"Bottomless Belly", effect:"A full bite triggers one free follow-up bite. It cannot chain."},
        {cost:220, name:"The World Eater", effect:"Every third bite vacuums up to six small targets, then spits a shock pellet at the largest exposed foe."},
      ]},
      {name:"Fortress", goal:"Hold a choke point", tiers:[
        {cost:25, name:"Reinforced Hide", effect:"Brace in the lane to halt one exposed non-boss for 1 s between bites."},
        {cost:40, name:"Heavy Gauntlets", effect:"Punches knock a large target back half a body length, once per target."},
        {cost:75, name:"Shockwave Slam", effect:"A punch now slows nearby exposed targets by 35% for 2 s."},
        {cost:115, name:"Living Barricade", effect:"Brace against three enemies at once. Chewing no longer breaks the hold."},
        {cost:180, name:"The Immovable Titan", effect:"Every 10 s, raise a wall for 3 s. Exposed bosses slow by 30% at the wall."},
      ]},
      {name:"Commander", goal:"Turn each meal into a team opening", tiers:[
        {cost:30, name:"Threat Recognition", effect:"Mark the toughest exposed foe in reach for allies whenever Gulp feeds."},
        {cost:45, name:"Signal Amplifier", effect:"Marked targets take 20% extra damage from other heroes."},
        {cost:80, name:"Antigen Scanner", effect:"Reveal masks in a cone before every bite attempt, even on an empty stomach."},
        {cost:145, name:"Reinforcement Beacon", effect:"Each meal sends a single attack from the nearest ranged ally into the bend."},
        {cost:210, name:"The Grand Marshal", effect:"Every fifth meal powers all allies for 5 s. They attack 30% faster and can hit any marked enemy on the map."},
      ]},
    ]
  },
  Zip: {
    price:80, footprint:24, reach:140, cycle:1.35, damage:6, projectile:0,
    role:"Pursuit", basic:"Sprint along a chosen stretch of vessel, firing three sparks per pass.",
    captain:"Tripwire", action:"Stretch a net across one lane for 4 s. Catch up to eight exposed small enemies. Large enemies drag it at half speed.",
    paths:[
      {name:"Rocket Rush", goal:"Catch stragglers", tiers:[
        {cost:20, name:"Hot Start", effect:"Add one spark to each pass."},
        {cost:35, name:"Kick Turn", effect:"Fire a parting shot at a different target when turning."},
        {cost:70, name:"Afterburner", effect:"Chase any runner that escapes this stretch until the next bend."},
        {cost:110, name:"Slipstream", effect:"Allied shots passing through Zip’s wake hit one extra enemy."},
        {cost:175, name:"Comet Tail", effect:"Once per lane each wave, carry the first exposed small enemy about to escape back to the fork."},
      ]},
      {name:"Net Weaver", goal:"Set traps and keep families together", tiers:[
        {cost:25, name:"Silk Spool", effect:"Drop a thread every second pass that slows the next three exposed enemies by 25% for 2 s."},
        {cost:40, name:"Tight Weave", effect:"Thread binds both halves of Splitzy on contact, preventing division on defeat."},
        {cost:75, name:"Cast Net", effect:"Each thread now arrests its first three small targets for 1 s before slowing them."},
        {cost:125, name:"Barbed Mesh", effect:"Trapped targets share a quarter of the direct damage dealt to one of them. Shared hits cannot repeat."},
        {cost:195, name:"The Great Catch", effect:"Every third trap spans both lanes and holds up to ten targets per lane."},
      ]},
      {name:"Static", goal:"Bounce attacks through swarms", tiers:[
        {cost:30, name:"Arc Tips", effect:"The last spark jumps to a second exposed target for half damage."},
        {cost:45, name:"Live Wire", effect:"A jump that hits slime burns a small hole in the film for 2 s."},
        {cost:85, name:"Forked Bolt", effect:"Each spark can now jump twice. Each jump retains 70% damage."},
        {cost:130, name:"Charge Pack", effect:"After six jumps, the next pass fires twice as many sparks."},
        {cost:205, name:"Thunder Loop", effect:"Lightning returns to Zip through each struck target, hitting it once more on the way back."},
      ]},
    ]
  },
  Pip: {
    price:80, footprint:24, reach:200, cycle:1.15, damage:7, projectile:740,
    role:"Tag", basic:"Launch a Y-shaped antibody that tags one exposed target for 4 s. Tagged foes take 20% more direct damage from the team.",
    captain:"Lucky Flock", action:"Fire six homing antibodies across the map, prioritizing untagged targets. Extras circle the heart for 3 s to catch arrivals.",
    paths:[
      {name:"Plasma", goal:"Cover a whole pack in tags", tiers:[
        {cost:25, name:"Twin Tips", effect:"Fire a second antibody at a different target."},
        {cost:40, name:"Sticky Wings", effect:"Tags last 6 s and slow runners by 15%."},
        {cost:75, name:"Plasma Bloom", effect:"A defeated tagged enemy passes its remaining tag to two nearby foes."},
        {cost:120, name:"Crosslink", effect:"Adjacent tagged enemies move together at the slower enemy’s speed."},
        {cost:200, name:"The Aviary", effect:"Launch a small satellite owl over each lane. Each tags a new arrival every 2 s."},
      ]},
      {name:"Rescue", goal:"Free passengers at range", tiers:[
        {cost:30, name:"Fine Focus", effect:"Reserve one shot for the foremost untagged enemy and gain 20% range."},
        {cost:45, name:"Release Hook", effect:"A hooked antibody extracts a Hijack passenger before tagging it. Prioritize occupied hosts."},
        {cost:80, name:"Safe Landing", effect:"A freed passenger is pinned for 1.5 s."},
        {cost:120, name:"Retrieval Crew", effect:"Saving a host reloads Pip immediately, once per attack cycle."},
        {cost:185, name:"Sanctuary", effect:"Tag all exposed enemies beside each rescue and shield the heart from the next point of damage, once per wave."},
      ]},
      {name:"Memory", goal:"Make a learned defence cheaper to handle", tiers:[
        {cost:20, name:"Keepsake", effect:"Tags on the family selected for Recall last until defeat."},
        {cost:35, name:"Echo Feather", effect:"The first foe exposed by Recall each wave is tagged for free."},
        {cost:90, name:"Double Take", effect:"When a tag expires on any learned family, fire a free shot at that enemy."},
        {cost:145, name:"Long Memory", effect:"Give the chosen Recall gate one additional interception each wave."},
        {cost:235, name:"The Archivist", effect:"Project a second gate on the opposite branch with two charges for a different learned family."},
      ]},
    ]
  },
  Raze: {
    price:120, footprint:25, reach:160, cycle:1.32, damage:12, projectile:0,
    role:"Extract", basic:"Free an occupied host or make two close cuts against an exposed target.",
    captain:"Crosscut", action:"Draw a blade line down one stretch of lane. Extract every occupied host on it, then strike each exposed target twice.",
    paths:[
      {name:"Duelist", goal:"Hunt the toughest target", tiers:[
        {cost:35, name:"Paired Blades", effect:"The second cut deals 40% extra damage against the same enemy."},
        {cost:50, name:"Clean Edge", effect:"Finish exposed non-boss targets below 10% health."},
        {cost:90, name:"Challenge", effect:"Pursue the current large target up to 160 more route units or the next bend, whichever comes first."},
        {cost:150, name:"Deep Cut", effect:"Every fourth cut removes 3% of remaining health, capped at twice a regular hit."},
        {cost:235, name:"The Last Word", effect:"Against one target, alternate left and right cuts at double speed until the target falls or leaves pursuit range."},
      ]},
      {name:"Lifeline", goal:"Control a wave of host cells", tiers:[
        {cost:25, name:"Quick Release", effect:"Extraction recovers 30% faster."},
        {cost:40, name:"Soft Catch", effect:"A newly freed passenger cannot move for 1 s."},
        {cost:80, name:"Relay Dash", effect:"Chain a rescue to another occupied host within 100 of the first host."},
        {cost:125, name:"Exit Strategy", effect:"Rescuing a host sends a blade to the exposed foe nearest the heart."},
        {cost:205, name:"Guardian Angel", effect:"Once per wave, dash across the map to extract all passengers in a group that reaches the last bend."},
      ]},
      {name:"Ricochet", goal:"Cut through a crowd", tiers:[
        {cost:30, name:"Throwing Edge", effect:"Throw a short blade between dashes."},
        {cost:50, name:"Rebound", effect:"Thrown blades bounce once at half damage."},
        {cost:95, name:"Scissor Step", effect:"Dashes cut exposed enemies along the route."},
        {cost:140, name:"Return Arc", effect:"On the way back, strike a different line through the pack."},
        {cost:220, name:"Blade Carousel", effect:"Leaves spinning blades at both ends of every dash for 3 s. A target can take one hit per rotation."},
      ]},
    ]
  },
  Vesper: {
    price:110, footprint:25, reach:160, cycle:1.1, damage:10, projectile:0,
    role:"Private sight", basic:"Hit masked Mimics with twin daggers. Only Vesper can see through the mask.",
    captain:"Nightfall", action:"Sweep the selected lane, tearing off every mask for the entire team and hitting each unmasked Mimic.",
    paths:[
      {name:"Night Watch", goal:"Share detection", tiers:[
        {cost:30, name:"Long Ears", effect:"Sense Mimics 25% farther away."},
        {cost:45, name:"Alarm Call", effect:"The first dagger tears off the mask permanently for everyone."},
        {cost:85, name:"Echolocation", effect:"Pulse every 4 s to reveal every Mimic in reach before attacking."},
        {cost:130, name:"Sound Tunnel", effect:"Pulses travel down the lane to the next bend."},
        {cost:215, name:"Daybreak", effect:"Each pulse echoes from the heart back to the fork, revealing stragglers and marking them for 4 s."},
      ]},
      {name:"Ambush", goal:"Punish isolated threats", tiers:[
        {cost:25, name:"Quiet Flight", effect:"The first hit on a fresh target deals double damage."},
        {cost:40, name:"Backstab", effect:"Deal 30% more damage when no other foe is within one body length."},
        {cost:75, name:"Perch Swap", effect:"Reserve a second legal perch on tissue. Hop between perches to pursue the leader."},
        {cost:125, name:"Moon Fang", effect:"The first strike at a new perch stuns for 1 s. Bosses resist the stun."},
        {cost:200, name:"The Night Hunter", effect:"A solo takedown resets the leap and sends three daggers into the next target, once every 2 s."},
      ]},
      {name:"Wing Guard", goal:"Protect the last bend", tiers:[
        {cost:30, name:"Downbeat", effect:"Every third attack pushes a small exposed foe back a step."},
        {cost:45, name:"Wing Span", effect:"Push up to three foes on each downbeat."},
        {cost:90, name:"Rescue Dive", effect:"Extract an occupied host on each downbeat, giving it priority over a push."},
        {cost:135, name:"Feather Screen", effect:"Drop a 2 s slow zone after each push or extraction."},
        {cost:210, name:"Last Light", effect:"Once each wave, carry the first exposed non-boss about to leak back to the start of Vesper’s range."},
      ]},
    ]
  },
  Atlas: {
    price:100, footprint:26, reach:180, cycle:3, damage:0, projectile:0,
    role:"Reveal", basic:"Sweep a fan of light every 3 s. Permanently reveal masks and mark the strongest exposed foe in the cone for allies to focus.",
    captain:"Wide Scan", action:"Reveal every mask on the board. Mark the strongest enemy in each lane for 6 s and let nearby allies fire across the fork.",
    paths:[
      {name:"Lookout", goal:"See through a crowd", tiers:[
        {cost:25, name:"Tall Tines", effect:"Increase scan reach by 25%."},
        {cost:45, name:"Wide Angle", effect:"Double the sweep angle."},
        {cost:85, name:"All Around", effect:"Sweep a full circle every 2 s."},
        {cost:130, name:"Beacon Pair", effect:"Place a non-blocking scanner on tissue or on a friendly base. It pulses every other sweep."},
        {cost:210, name:"The Observatory", effect:"Both scanners sweep together. A target caught by both takes 30% extra damage for 4 s."},
      ]},
      {name:"Tactician", goal:"Direct concentrated fire", tiers:[
        {cost:30, name:"Clear Signal", effect:"Marks persist for 6 s."},
        {cost:45, name:"Pinpoint", effect:"Each second, the first allied hit on a mark deals double damage."},
        {cost:95, name:"Spotter", effect:"Allow one chosen ally to target marks inside Atlas’s range."},
        {cost:145, name:"Crossfire", effect:"A second chosen ally can use the same line of sight from another lane."},
        {cost:235, name:"Field Director", effect:"Once per scan, both linked allies fire a free synchronized volley at the strongest marked foe."},
      ]},
      {name:"Trailblazer", goal:"Move control effects up the lane", tiers:[
        {cost:20, name:"Track Prints", effect:"Marked enemies leave a visible trail for 2 s."},
        {cost:35, name:"Sticky Steps", effect:"Other exposed foes on the trail slow by 20%."},
        {cost:75, name:"Trail Mix", effect:"Apply Pip’s 4 s damage tag to one trailing enemy each second, even without Pip."},
        {cost:115, name:"Backtrack", effect:"The first small enemy leaving each trail is pulled back to its start."},
        {cost:185, name:"Northern Lights", effect:"Each trail ending at a bend restarts on the other lane for 4 s, once per trail."},
      ]},
    ]
  },
  Boomi: {
    price:105, footprint:27, reach:165, cycle:1.8, damage:20, projectile:460,
    role:"Blast", basic:"Lob a granule that bursts over a cluster. The burst clears Sludge film in its footprint before dealing area damage.",
    captain:"Pop Off", action:"Inflate and send three expanding rings over one bend. Each ring clears film and hits exposed enemies.",
    paths:[
      {name:"Demolition", goal:"Punch through the front rank", tiers:[
        {cost:30, name:"Packed Powder", effect:"The centre of each blast deals 40% extra damage."},
        {cost:45, name:"Peel Charge", effect:"The blast centre peels one helmet, giving priority to Capsulo."},
        {cost:90, name:"Cluster Pop", effect:"Trigger three delayed explosions around the impact."},
        {cost:140, name:"Shaped Charge", effect:"Aim the centre burst along the lane and peel up to three helmets in line."},
        {cost:230, name:"Supernova", effect:"Every fourth shell splits into two full-strength volleys, one at each branch mouth."},
      ]},
      {name:"Foam", goal:"Slow and clean a lane", tiers:[
        {cost:25, name:"Soap Bubble", effect:"Leave a clean patch where film cannot reform for 2 s."},
        {cost:35, name:"Froth", effect:"Exposed foes crossing a patch slow by 25%."},
        {cost:75, name:"Bubble Bath", effect:"Suspend up to three small enemies in each patch for 1 s."},
        {cost:120, name:"Scrub Line", effect:"Patches drift upstream a short distance before popping."},
        {cost:190, name:"Great Reef", effect:"Connect overlapping patches. A single detonation ripples through the entire connected area once."},
      ]},
      {name:"Fireworks", goal:"Keep bursts going between attacks", tiers:[
        {cost:25, name:"Long Fuse", effect:"Leave a mine after every third shot. It waits for exposed traffic."},
        {cost:45, name:"Double Pop", effect:"Mines explode twice, 0.5 s apart."},
        {cost:85, name:"Party Bag", effect:"A mine that defeats a foe drops one smaller mine that cannot make another."},
        {cost:135, name:"Party Crasher", effect:"Defeating Splitzy with a mine immediately blasts both offspring."},
        {cost:215, name:"Grand Finale", effect:"At the last bend, all unused mines launch themselves at different exposed enemies once per wave."},
      ]},
    ]
  },
  Helio: {
    price:95, footprint:24, reach:160, cycle:0, damage:0, projectile:0,
    role:"Tether", basic:"Tether a ray to a chosen nearby ally. That ally attacks 20% faster. Retarget the ray at any time.",
    captain:"Rally", action:"Give every combat ally 40% faster attacks for 5 s. The usual tether resumes afterward.",
    paths:[
      {name:"Chorus", goal:"Power several allies", tiers:[
        {cost:25, name:"Long Ray", effect:"Increase tether range by 30%."},
        {cost:45, name:"Duet", effect:"A second ally receives half the speed bonus."},
        {cost:95, name:"Harmony", effect:"Both tethered allies now receive the full bonus."},
        {cost:150, name:"Call and Answer", effect:"Every fifth attack by either ally grants the other a free basic shot. Bonus shots cannot trigger this effect."},
        {cost:240, name:"The Conductor", effect:"Add a third full tether. All three benefit from each other’s bonus shots."},
      ]},
      {name:"Coolant", goal:"Make emergency actions safer", tiers:[
        {cost:20, name:"Shade", effect:"The linked hero slows its first exposed target by 20% for 2 s each wave."},
        {cost:35, name:"Cold Front", effect:"Repeat the slow on each fifth attack."},
        {cost:70, name:"Deep Breath", effect:"A wave with no second captain action cools one extra heat."},
        {cost:115, name:"Heat Sink", effect:"Cancel the heat from one extra captain action per run."},
        {cost:185, name:"Aurora", effect:"During a forced cooldown, all combat heroes receive the full tether speed bonus for the whole wave."},
      ]},
      {name:"Prism", goal:"Turn team coordination into damage", tiers:[
        {cost:30, name:"Sunspot", effect:"Every fourth direct hit by a linked ally leaves a spark on its target."},
        {cost:45, name:"Lens", effect:"Sparks pop for splash damage after 1 s."},
        {cost:80, name:"Refraction", effect:"A spark near a masked enemy also reveals it permanently."},
        {cost:135, name:"Sunbeam", effect:"Pops send a small ray to the closest exposed enemy outside the blast."},
        {cost:220, name:"Solar Choir", effect:"Every third pop becomes a traveling beam that sweeps downstream to the next bend."},
      ]},
    ]
  },
  Rocco: {
    price:140, footprint:32, reach:240, cycle:1.95, damage:36, projectile:610,
    role:"Peel", basic:"Harpoon a helmet first. Otherwise pierce two exposed segments, prioritising heavy foes.",
    captain:"Broadside", action:"Aim both shoulder cannons down a lane. Peel every helmet along that line and strike all exposed segments.",
    paths:[
      {name:"Siege", goal:"Crack a convoy of shells", tiers:[
        {cost:30, name:"Quick Winch", effect:"Reload 20% faster after peeling a helmet."},
        {cost:50, name:"Barb", effect:"A peeled target takes an immediate half-strength follow-up hit."},
        {cost:90, name:"Tandem Shot", effect:"A harpoon can peel two helmets in line."},
        {cost:145, name:"Hook Chain", effect:"Drag the first peeled target back toward the second."},
        {cost:225, name:"The Breakwater", effect:"Alternate cannons independently. Each can peel a line of three before reloading."},
      ]},
      {name:"Big Game", goal:"Bring down segmented giants", tiers:[
        {cost:40, name:"Long Barrel", effect:"Add 25% range."},
        {cost:55, name:"Anchor Bolt", effect:"Hit one additional exposed segment per shot."},
        {cost:100, name:"Fault Line", effect:"Destroying a segment exposes its neighbours to 25% more damage for 3 s."},
        {cost:160, name:"Heavy Ordnance", effect:"A hit that destroys a segment reloads the cannon immediately, once per volley."},
        {cost:255, name:"Leviathan", effect:"A harpoon traverses the entire surviving body of a linked giant, dealing a hit to each segment."},
      ]},
      {name:"Ballista", goal:"Cover distant lanes", tiers:[
        {cost:25, name:"High Ground", effect:"Gain 15% reach on a farther stretch across an intervening strip of vessel."},
        {cost:45, name:"Lead Shot", effect:"A bolt that misses its first target continues to the next exposed enemy."},
        {cost:85, name:"Pivot Mount", effect:"Aim at either branch mouth, outside normal range."},
        {cost:135, name:"Trawl Line", effect:"Leave a line behind each bolt that briefly snares the next two small exposed enemies."},
        {cost:220, name:"Skyhook", effect:"Every second shot drops a tether at the final bend and reels one exposed non-boss back to the nearest ally."},
      ]},
    ]
  },
  Mito: {
    price:150, footprint:30, reach:0, cycle:0, damage:0, projectile:0, unique:true,
    role:"Bank", basic:"Fill one of four clear folds with a 25 ATP pearl after each paid wave. A full set cashes out automatically for 120 ATP, including a 20 ATP bonus.",
    captain:"Withdraw", action:"Between waves, take the stored pearls now and restart the cycle. Mito works independently and never occupies the captain slot.",
    paths:[
      {name:"Courier", goal:"Spend a little every wave", tiers:[
        {cost:10, name:"Direct Delivery", effect:"End storage and pay 32 ATP directly per paid wave. Release stored principal once on conversion."},
        {cost:10, name:"Express", effect:"Raise each payment to 34 ATP."},
        {cost:15, name:"Advance", effect:"Once per run, get the next payment one wave early. Skip that payment at settlement."},
        {cost:15, name:"Fast Route", effect:"Raise each payment to 36 ATP."},
        {cost:25, name:"First Class", effect:"Raise each payment to 38 ATP."},
      ]},
      {name:"Vault", goal:"Save for a big transformation", tiers:[
        {cost:10, name:"Nest Egg", effect:"Raise the fourth-pearl bonus to 30 ATP."},
        {cost:10, name:"Thick Shell", effect:"Raise the bonus to 40 ATP."},
        {cost:15, name:"Side Pocket", effect:"Once a cycle, spend one stored pearl without losing progress. Deduct its 25 ATP from settlement."},
        {cost:15, name:"Compound Fold", effect:"Raise the bonus to 55 ATP."},
        {cost:25, name:"The Treasury", effect:"Raise the bonus to 70 ATP. A full cycle is worth 170 ATP before any early draw."},
      ]},
      {name:"Pulse", goal:"Trade liquidity for local firepower", tiers:[
        {cost:10, name:"Amber Glow", effect:"Buff the nearest fighter within 160 by 5% attack speed per stored pearl, up to 15%."},
        {cost:10, name:"Two Lamps", effect:"Share the same bonus with the two nearest combat heroes."},
        {cost:15, name:"Afterglow", effect:"Extend the aura to 190. Keep the pre-payout bonus for 4 s of the next wave."},
        {cost:15, name:"Halo", effect:"Extend the bonus to a third combat hero."},
        {cost:25, name:"Powerhouse", effect:"A full payout instead grants those heroes 35% attack speed for the first 6 s of the next wave."},
      ]},
    ]
  },
}

export type Stats = {
  reach:number; sight:number; angle:number; cycle:number; damage:number; projectile:number
  targets:number; pierce:number; burst:number; pull:number; chain:number; sparks:number
  links:number; rate:number; tag:number; privateSight:boolean; counters:Counter[]
  highGround:number; pivot:boolean; pursuit:boolean; secondGate:boolean; charges:number
  layers:Tier[]
}

/** Flat replacements, multipliers and conditional ranges are deliberately distinct.
 * A sight, blast or pull upgrade never silently increases the basic attack ring.
 * The ordered layer list drives equipment and the conditional combat rules. */
export function resolve(hero:Hero, build:Build):Stats {
  const [a,b,c]=build, card=catalogue[hero]
  const {reach,cycle,damage,projectile}=card
  const stats:Stats={
    reach,cycle,damage,projectile,targets:1,angle:360,sight:0,pierce:1,burst:0,pull:0,
    chain:0,sparks:0,links:0,rate:0,tag:0,privateSight:false,counters:[],
    highGround:0,pivot:false,pursuit:false,secondGate:false,charges:0,
    layers:paths.flatMap(i=>card.paths[i].tiers.slice(0,build[i]))
  }
  switch(hero){
    case 'Gulp':
      if(a)stats.targets++
      if(a>=2){stats.cycle=1.5;stats.counters.push('Peel')}
      if(a>=3)stats.pull=135
      if(c>=3)stats.counters.push('Reveal')
      break
    case 'Zip':
      stats.sparks=3+Number(a>0)
      stats.pursuit=a>=3
      if(c)stats.chain=115
      break
    case 'Pip':
      if(a)stats.targets++
      if(b)stats.reach*=1.2
      if(b>=2)stats.counters.push('Extract')
      stats.tag=a>=2?6:4
      stats.charges=Number(c>=4)
      stats.secondGate=c===5
      break
    case 'Raze':
      stats.pursuit=a>=3
      stats.counters.push('Extract')
      if(b>=3)stats.chain=100
      break
    case 'Vesper':
      stats.privateSight=true
      stats.sight=a?reach*1.25:reach
      if(a>=2)stats.counters.push('Reveal')
      if(c>=3)stats.counters.push('Extract')
      break
    case 'Atlas':
      stats.counters.push('Reveal')
      if(a)stats.reach*=1.25
      stats.angle=a>=3?360:a===2?180:90
      if(a>=3)stats.cycle=2
      stats.links=b>=4?2:b>=3?1:0
      break
    case 'Boomi':
      stats.burst=48
      if(a>=2)stats.counters.push('Peel')
      break
    case 'Helio':
      if(c)stats.damage=10
      stats.targets=0
      stats.links=a===5?3:a>=2?2:1
      stats.rate=.2
      if(a)stats.reach*=1.3
      if(c>=3)stats.counters.push('Reveal')
      break
    case 'Rocco':
      stats.counters.push('Peel')
      if(b)stats.reach*=1.25
      stats.pierce=b===5?4:b>=2?3:2
      if(c)stats.highGround=Math.round(stats.reach*1.15)
      stats.pivot=c>=3
      break
    case 'Mito':
      stats.targets=0
      stats.reach=c>=3?190:c?160:0
      stats.links=c>=4?3:c>=2?2:c?1:0
      break
  }
  return stats
}

export function invested(hero:Hero,build:Build){
  return resolve(hero,build).layers.reduce((sum,tier)=>sum+tier.cost,catalogue[hero].price)
}
export const refund=(spent:number)=>Math.floor(spent*.8)
export function lockReason(hero:Hero,build:Build,path:Path,tier=build[path]+1) {
  if(!paths.includes(path)||!Number.isInteger(tier)||tier!==build[path]+1)return 'Tier changed'
  if(tier>5)return 'Mastered'
  if(build[path]===0){
    if(hero==='Mito'&&build.some(Boolean))return 'Mito follows one path'
    if(build.filter(Boolean).length===2)return 'Two paths chosen'
  }
  if(tier===3&&build.some(n=>n>=3))return 'Secondary capped at 2'
  return ''
}
export function preview(hero:Hero,build:Build,path:Path,wallet:number,tier=build[path]+1){
  const branch=catalogue[hero].paths[path], next=branch.tiers[tier-1]
  const lock=lockReason(hero,build,path,tier)
  const candidate:Build=[...build]
  if(next)candidate[path]=tier
  const balance=wallet-(next?.cost??0)
  const stats=resolve(hero,candidate)
  const reason=lock||(balance<0?'Insufficient ATP':'')
  return {branch,next,candidate,balance,stats,reason,lock}
}
