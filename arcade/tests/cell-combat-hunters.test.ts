import {test} from 'node:test'
import assert from 'node:assert/strict'
import {activate,preventLeak,speedBonus,stepCombat,targets} from '../packages/cell-sentinels/combat'
import {strike} from '../packages/cell-sentinels/combat/damage'
import {actor,combat} from '../packages/cell-sentinels/combat/state'
import {resolve,type Build,type Hero} from '../packages/cell-sentinels/content'
import {canTarget,intervals} from '../packages/cell-sentinels/coverage'
import {at,dist,fork,nextBend,routes} from '../packages/cell-sentinels/geometry'
import {inFilm,moveTo,spawn} from '../packages/cell-sentinels/outcomes'
import {home,makeUnit,newWorld,type World} from '../packages/cell-sentinels/world'

function fight(hero:Hero,build:Build=[0,0,0],x=80,y=330){
  const w=newWorld(),u=makeUnit(hero,{x,y},w.nextId++,build)
  w.units.push(u)
  return {w,u}
}
function advance(w:World,frames=1){
  for(let i=0;i<frames;i++){
    w.time=++w.tick/60
    w.anim=w.time
    stepCombat(w)
  }
}
function heavy(w:World,d=90){
  const e=spawn(w,'Sludge','upper',d)
  e.maxHp=e.hp=1000
  return e
}

test('Zip patrols exactly one selected stretch and Afterburner pursues only until the next bend',()=>{
  const {w,u}=fight('Zip',[3,0,0],275,404)
  const e=spawn(w,'Dashbug','upper',fork+42)
  const other=spawn(w,'Dashbug','lower',fork+42)
  const bend=nextBend(e.lane,e.d)
  assert.equal(canTarget(w,u,other),true)
  u.patrol={lane:'upper',start:fork+15,end:fork+56}
  assert.deepEqual(targets(w,u),[e])
  advance(w)
  moveTo(e,bend)
  assert.equal(canTarget(w,u,e),false)
  assert.deepEqual(targets(w,u),[e])
  moveTo(e,bend+.01)
  assert.deepEqual(targets(w,u),[])
  assert.equal(u.stats.reach,140)
})

test('Hot Start adds a fourth spark; Kick Turn fires at a distinct foe and the wake grants one extra hit',()=>{
  const {w,u}=fight('Zip',[4,0,0])
  const target=heavy(w,117)
  const other=heavy(w,96)
  advance(w,20)
  assert.equal(target.maxHp-target.hp,u.stats.damage*4)
  assert.equal(other.maxHp-other.hp,u.stats.damage)
  const ally=makeUnit('Pip',{x:117,y:302},w.nextId++)
  w.units.push(ally)
  const before=other.hp
  strike(w,ally,target,20)
  assert.equal(other.hp,before-20)
  assert.equal(ally.damage,40)
})

test('Comet Tail carries exactly one exposed runner per lane each wave',()=>{
  const {w}=fight('Zip',[5,0,0])
  for(const lane of ['upper','lower'] as const){
    const masked=spawn(w,'Mimic',lane,routes[lane].length)
    const large=spawn(w,'Sludge',lane,routes[lane].length)
    const e=spawn(w,'Blip',lane,routes[lane].length)
    assert.equal(preventLeak(w,masked),false)
    assert.equal(preventLeak(w,large),false)
    assert.equal(preventLeak(w,e),true)
    assert.equal(e.d,fork)
    moveTo(e,routes[lane].length)
    assert.equal(preventLeak(w,e),false)
  }
})

test('Tripwire arrests eight small targets, halves large movement, and touches no shut armour',()=>{
  const {w,u}=fight('Zip')
  const brood=Array.from({length:10},(_,i)=>spawn(w,'Blip','upper',710+i))
  const large=heavy(w,706)
  const closed=spawn(w,'Capsulo','upper',706)
  const otherLane=spawn(w,'Blip','lower',706)
  assert.equal(activate(w,u,large),true)
  advance(w)
  assert.equal(brood.filter(e=>e.stunUntil>0).length,8)
  assert.equal(large.slow,.5)
  assert.equal(large.stunUntil,0)
  assert.equal(closed.slow+closed.stunUntil,0)
  assert.equal(otherLane.stunUntil,0)
  advance(w,240)
  assert.ok(brood.every(e=>e.stunUntil<w.time))
})

test('Tight Weave prevents splitting; Cast Net and Barbed Mesh affect only caught bodies, once',()=>{
  const {w,u}=fight('Zip',[0,4,0])
  const pair=spawn(w,'Splitzy','upper',126)
  const b=heavy(w,100),c=heavy(w,102)
  const immune=spawn(w,'Mimic','upper',105)
  actor(w,u).attacks=1
  advance(w,2)
  assert.equal(pair.bound,true)
  assert.equal(pair.slow,.25)
  assert.ok(pair.stunUntil>w.time)
  assert.ok(Math.abs(pair.slowUntil-pair.stunUntil-2)<1e-7)
  const hp=b.hp
  strike(w,u,c,40)
  assert.equal(b.hp,hp-10)
  assert.equal(immune.hp,immune.maxHp)
  const before=w.enemies.length,remaining=pair.hp
  const result=strike(w,u,pair,100)
  assert.equal(result.killed,true)
  assert.equal(w.enemies.length,before)
  assert.equal(b.hp,hp-10-remaining/4)
})

test('Barbed Mesh does not share damage with a released target while the thread is still visible',()=>{
  const {w,u}=fight('Zip',[0,4,0])
  actor(w,u).attacks=1
  const early=heavy(w)
  advance(w,2)
  const pinned=spawn(w,'Splitzy','upper',92)
  advance(w)
  const hp=pinned.hp
  strike(w,u,early,20)
  assert.equal(pinned.hp,hp-5)
  w.time=early.slowUntil+.01
  assert.ok(pinned.slowUntil>w.time)
  assert.ok(combat(w).zones.some(z=>z.kind==='thread'&&z.until>w.time))
  strike(w,u,early,20)
  assert.equal(pinned.hp,hp-5)
  const before=early.hp
  strike(w,u,pinned,10)
  assert.equal(early.hp,before)
})

test('Great Catch spans both lanes on trap three and caps at ten targets per lane',()=>{
  const {w,u}=fight('Zip',[0,5,0])
  actor(w,u).attacks=5
  actor(w,u).trapCount=2
  for(const lane of ['upper','lower'] as const){
    for(let i=0;i<12;i++)spawn(w,'Splitzy',lane,91+i)
  }
  advance(w,2)
  const threads=combat(w).zones.filter(z=>z.kind==='thread')
  assert.equal(threads.length,2)
  assert.deepEqual(threads.map(z=>z.lane),['upper','lower'])
  for(const z of threads)if(z.kind==='thread')assert.equal(z.members.length,10)
})

test('Arc Tips jumps only on the final spark and Live Wire burns its landing before damage',()=>{
  for(const tier of [1,2]){
    const {w,u}=fight('Zip',[0,0,tier])
    const lead=heavy(w,145),second=heavy(w,84)
    w.film.push({x:second.x,y:second.y,radius:23,until:10})
    advance(w,9)
    assert.equal(second.hp,second.maxHp)
    advance(w,2)
    assert.equal(lead.maxHp-lead.hp,3*u.stats.damage)
    assert.equal(inFilm(w,second),tier===1)
    assert.equal(second.maxHp-second.hp,u.stats.damage*(tier===1?.25:.5))
    assert.equal(combat(w).zones.some(z=>z.kind==='foam'),tier===2)
  }
})

test('Static jumps chain twice at 70%, burn film, return once and double just the next charged pass',()=>{
  const {w,u}=fight('Zip',[0,0,5])
  const single=heavy(w,150)
  const second=heavy(w,96)
  const third=heavy(w,45)
  const closed=spawn(w,'Hijack','upper',98)
  w.film.push({x:second.x,y:second.y,radius:22,until:30})
  assert.equal(inFilm(w,second),true)
  advance(w,15)
  assert.equal(inFilm(w,second),false)
  for(const [i,e] of [single,second,third].entries()){
    assert.ok(Math.abs(e.maxHp-e.hp-6*u.stats.damage*.7**i)<1e-5)
  }
  assert.equal(closed.maxHp,closed.hp)
  assert.equal(actor(w,u).charge,true)
  u.cooldown=0
  advance(w)
  assert.equal(combat(w).shots.filter(shot=>shot.kind==='spark').length,6)
  assert.equal(actor(w,u).charge,false)
})

test('Paired Blades, Clean Edge and Deep Cut apply to the correct cut, never to an unopened enemy',()=>{
  const {w,u}=fight('Raze',[4,0,0])
  const e=heavy(w)
  const masked=spawn(w,'Mimic','upper',84)
  advance(w)
  assert.ok(Math.abs((e.maxHp-e.hp)-u.stats.damage*2.4)<1e-6)
  u.cooldown=0
  const before=e.hp
  advance(w)
  assert.ok(Math.abs((before-e.hp)-u.stats.damage*4.4)<1e-6)
  e.hp=e.maxHp*.09
  u.cooldown=0
  advance(w)
  assert.equal(e.hp,0)
  assert.equal(masked.hp,masked.maxHp)
})

test('Challenge pursues a chosen heavy for 160 route units or one bend, The Last Word halves the interval',()=>{
  const {w,u}=fight('Raze',[5,0,0],275,404)
  const e=heavy(w,250)
  assert.equal(canTarget(w,u,e),true)
  advance(w)
  assert.equal(u.cooldown,.5)
  moveTo(e,409)
  assert.equal(canTarget(w,u,e),false)
  assert.deepEqual(targets(w,u),[e])
  moveTo(e,411)
  assert.equal(targets(w,u).length,0)
  moveTo(e,138)
  u.cooldown=0
  advance(w)
  assert.equal(actor(w,u).follow?.end,nextBend(e.lane,138))
})

test('The Last Word alternates its striking side and stays on the same small target until it leaves',()=>{
  const {w,u}=fight('Raze',[5,0,0])
  const duel=spawn(w,'Blip','upper',84)
  duel.maxHp=duel.hp=300
  advance(w)
  const before=duel.hp
  const other=heavy(w,102)
  advance(w,Math.ceil(30*u.stats.cycle))
  assert.equal(other.hp,other.maxHp)
  assert.ok(duel.hp<before)
  const hands=w.effects.filter(f=>f.type==='slash').map(f=>f.from)
  assert.equal(hands.length,2)
  assert.ok(dist(hands[0],hands[1])>46)
  moveTo(duel,470)
  u.cooldown=0
  advance(w)
  assert.ok(other.hp<other.maxHp)
  assert.equal(actor(w,u).duel?.id,other.id)
})

test('Lifeline recovers 30% faster, extracts one extra host at 100, pins and throws an exit blade',()=>{
  const {w,u}=fight('Raze',[0,4,0])
  const host=spawn(w,'Hijack','upper',88)
  const relay=spawn(w,'Hijack','upper',180)
  const last=spawn(w,'Hijack','upper',182)
  Object.assign(relay,{x:host.x+100,y:host.y+1})
  Object.assign(last,{x:host.x+100,y:host.y})
  Object.assign(u,{x:host.x-120,y:host.y-80})
  const free=heavy(w,1200)
  assert.equal(canTarget(w,u,last),false)
  advance(w)
  assert.equal(host.protection,null)
  assert.equal(last.protection,null)
  assert.equal(relay.protection,'Extract')
  assert.equal(host.stunUntil,w.time+1)
  assert.equal(speedBonus(w,u),.3)
  assert.equal(free.maxHp-free.hp,u.stats.damage*2)
})

test('Guardian Angel crosses the map once and Crosscut extracts only its selected interval',()=>{
  const {w,u}=fight('Raze',[0,5,0])
  const group=[-45,-10,1].map(offset=>spawn(w,'Hijack','upper',routes.upper.merge+offset))
  const other=spawn(w,'Hijack','lower',1100)
  advance(w)
  assert.ok(group.every(e=>!e.protection))
  moveTo(other,routes.lower.merge+1)
  advance(w)
  assert.equal(other.protection,'Extract')
  const rescue=spawn(w,'Hijack','lower',910)
  const wrong=spawn(w,'Hijack','upper',910)
  assert.equal(activate(w,u,rescue),true)
  assert.equal(rescue.protection,null)
  assert.ok(rescue.hp<rescue.maxHp)
  assert.equal(wrong.protection,'Extract')
  assert.equal(other.protection,'Extract')
})

test('Ricochet cuts along the dash, flings a rebounding blade and leaves a timed wheel at both ends',()=>{
  const {w,u}=fight('Raze',[0,0,5])
  const primary=heavy(w,145)
  const mid=heavy(w,114)
  mid.hp=mid.maxHp=460
  Object.assign(mid,{x:(u.x+primary.x)/2,y:(u.y+primary.y)/2})
  const rebound=heavy(w,126)
  rebound.hp=rebound.maxHp=420
  const bend=heavy(w,90)
  bend.hp=bend.maxHp=320
  Object.assign(bend,{x:mid.x-40,y:mid.y+34})
  advance(w)
  assert.equal(mid.maxHp-mid.hp,u.stats.damage)
  assert.equal(bend.maxHp-bend.hp,u.stats.damage)
  assert.equal(combat(w).zones.filter(z=>z.kind==='wheel').length,2)
  const before=primary.hp
  advance(w,2)
  const firstTurn=primary.hp
  assert.equal(before-firstTurn,u.stats.damage)
  advance(w,15)
  assert.equal(primary.hp,firstTurn)
  advance(w,24)
  assert.ok(primary.hp<firstTurn)
  assert.ok(w.effects.some(effect=>effect.type==='blade'))
})

test('Private sight senses to 200, only attacks to 160 and never grants other heroes access',()=>{
  const {w,u}=fight('Vesper',[1,0,0])
  const ally=makeUnit('Pip',{x:80,y:300},w.nextId++)
  w.units.push(ally)
  const e=spawn(w,'Mimic','upper',102)
  Object.assign(e,{x:u.x+180,y:u.y})
  advance(w)
  assert.equal(u.stats.sight,200)
  assert.equal(u.stats.reach,160)
  assert.equal(u.damage,0)
  assert.ok(w.effects.some(f=>f.type==='target'))
  moveTo(e,102)
  advance(w)
  assert.equal(e.protection,'Reveal')
  assert.ok(e.hp<e.maxHp)
  assert.equal(targets(w,ally).length,0)
  advance(w,132)
  assert.equal(e.hp,0)
  assert.equal(w.learned.Reveal,'Vesper')
  assert.equal(ally.damage,0)
})

test('Alarm Call, Echolocation, Sound Tunnel and Daybreak reveal progressively wider cohorts',()=>{
  for(let tier=2;tier<=5;tier++){
    const {w,u}=fight('Vesper',[tier,0,0])
    const a=spawn(w,'Mimic','upper',110),b=spawn(w,'Mimic','upper',92)
    const reach=intervals(u,'upper').at(-1)!
    const through=spawn(w,'Mimic','upper',(nextBend('upper',reach.end)+reach.end)*.5)
    const far=spawn(w,'Mimic','lower',920)
    advance(w)
    assert.equal(a.protection,null)
    assert.equal(b.protection,tier>=3?null:'Reveal')
    assert.equal(through.protection,tier>=4?null:'Reveal')
    assert.equal(far.protection,tier===5?null:'Reveal')
    assert.equal(far.markUntil,tier===5?w.time+4:0)
  }
})

test('Ambush swaps actual origins, deals a fresh isolated hit, stuns and grants just one solo pursuit volley',()=>{
  const {w,u}=fight('Vesper',[0,5,0])
  const target=heavy(w,835)
  u.perch={x:target.x,y:target.y-90}
  advance(w)
  assert.equal(u.atPerch,true)
  assert.equal(dist(home(u),target),90)
  assert.ok(Math.abs(target.maxHp-target.hp-u.stats.damage*3*1.3)<1e-7)
  assert.equal(target.stunUntil,w.time+1)
  const next=spawn(w,'Sludge','upper',95)
  target.hp=1
  u.cooldown=0
  advance(w)
  assert.equal(target.hp,0)
  assert.equal(u.atPerch,false)
  assert.equal(next.maxHp-next.hp,3*u.stats.damage)
  assert.equal(actor(w,u).huntAt,w.time+2)
})

test('Wing Guard pushes up to three, gives hosts priority on the downbeat and rescues one leak',()=>{
  const {w,u}=fight('Vesper',[0,0,5])
  const foes=[80,84,88,92].map(d=>spawn(w,'Blip','upper',d))
  for(const e of foes)e.hp=e.maxHp=100
  actor(w,u).downbeat=2
  advance(w)
  assert.equal(foes.filter(e=>e.d<80).length,3)
  const host=spawn(w,'Hijack','upper',92)
  actor(w,u).downbeat=2
  u.cooldown=0
  advance(w)
  assert.equal(host.protection,null)
  assert.ok(combat(w).zones.some(z=>z.kind==='screen'))
  moveTo(host,routes.upper.length)
  assert.equal(preventLeak(w,host),true)
  assert.equal(host.d,intervals(u,'upper')[0].start)
  assert.equal(preventLeak(w,foes[0]),false)
})

test('Rescue Dive can charge on a solitary host without hitting it, Nightfall peels only the chosen lane masks',()=>{
  const {w,u}=fight('Vesper',[0,0,3])
  const host=spawn(w,'Hijack','upper',94)
  advance(w,133)
  assert.equal(host.protection,null)
  assert.equal(host.hp,host.maxHp)
  const a=spawn(w,'Mimic','upper',850),b=spawn(w,'Mimic','lower',850)
  assert.equal(activate(w,u,b),true)
  assert.equal(b.protection,null)
  assert.equal(a.protection,'Reveal')
  assert.ok(b.hp<b.maxHp)
  assert.equal(b.lane,'lower')
  assert.equal(activate(w,u,at('upper',850)),true)
  assert.equal(a.protection,null)
  assert.equal(resolve('Vesper',u.build).reach,160)
})
