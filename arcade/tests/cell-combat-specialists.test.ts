import {test} from 'node:test'
import assert from 'node:assert/strict'
import {launch,refreshGates,step} from '../packages/cell-sentinels/battle'
import {activate,castHasTarget,linkedSpeed,recallTag,speedBonus,stepCombat,targets} from '../packages/cell-sentinels/combat'
import {strike} from '../packages/cell-sentinels/combat/damage'
import {actor,combat} from '../packages/cell-sentinels/combat/state'
import {applyTag,hold,mark,slow} from '../packages/cell-sentinels/combat/status'
import {afterAttack,bonusShot} from '../packages/cell-sentinels/combat/support'
import {Battle} from '../packages/cell-sentinels/commands'
import {resolve,type Build,type Hero} from '../packages/cell-sentinels/content'
import {canTarget,linkable} from '../packages/cell-sentinels/coverage'
import {fork,gateDistance} from '../packages/cell-sentinels/geometry'
import {intercept,moveTo,spawn} from '../packages/cell-sentinels/outcomes'
import {makeUnit,newWorld,type World} from '../packages/cell-sentinels/world'

function add(w:World,hero:Hero,build:Build,x=80,y=330){
  const u=makeUnit(hero,{x,y},w.nextId++,build)
  w.units.push(u)
  return u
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

test('Pip Plasma carries tags to two neighbours, couples speeds and tags both lanes from overhead',()=>{
  const w=newWorld(),u=add(w,'Pip',[5,0,0])
  const upper=spawn(w,'Blip','upper',650)
  const lower=spawn(w,'Dashbug','lower',800)
  advance(w)
  assert.equal(upper.tagUntil,w.time+6)
  assert.equal(lower.slow,.15)
  assert.equal(lower.tagUntil,upper.tagUntil)
  assert.equal(u.damage,0)
  const foe=spawn(w,'Blip','upper',70)
  const a=spawn(w,'Blip','upper',80)
  const b=spawn(w,'Dashbug','upper',95)
  const third=spawn(w,'Blip','upper',135)
  const masked=spawn(w,'Mimic','upper',71)
  applyTag(w,u,foe)
  w.time+=1
  strike(w,u,foe,foe.hp)
  assert.equal(a.tagUntil,foe.tagUntil)
  assert.equal(b.tagUntil,foe.tagUntil)
  assert.equal(masked.tagUntil,0)
  assert.equal(third.tagUntil,0)
  assert.equal(linkedSpeed(w,b,b.speed),a.speed*.85)
  hold(w,a,1)
  assert.equal(linkedSpeed(w,b,b.speed),0)
})

test('Crosslink carries slows onto an exposed Prince without sharing a stunned runner’s hard stop',()=>{
  const w=newWorld(),pip=add(w,'Pip',[4,0,0])
  const boss=spawn(w,'Prince','upper',80)
  boss.protection=null
  const runner=spawn(w,'Blip','upper',90)
  applyTag(w,pip,boss)
  applyTag(w,pip,runner)
  hold(w,runner,1)
  assert.equal(linkedSpeed(w,boss,boss.speed),boss.speed)
  slow(w,runner,.5,2)
  assert.equal(linkedSpeed(w,boss,boss.speed),runner.speed*.5)
  assert.equal(boss.stunUntil,0)
})

test('A second source refreshing a damage tag neither removes nor prolongs Plasma Bloom or Crosslink',()=>{
  const w=newWorld(),pip=add(w,'Pip',[4,0,0])
  const other=add(w,'Pip',[0,0,0],80,260)
  const anchor=heavy(w,80)
  const linked=spawn(w,'Dashbug','upper',90)
  const victim=spawn(w,'Blip','upper',120)
  const recipient=spawn(w,'Blip','upper',130)
  applyTag(w,pip,anchor)
  applyTag(w,pip,victim)
  w.time=1
  applyTag(w,other,anchor)
  applyTag(w,other,linked)
  assert.equal(linkedSpeed(w,linked,linked.speed),anchor.speed)
  w.time=4
  for(const e of [anchor,linked,victim])applyTag(w,other,e)
  strike(w,other,victim,100)
  assert.equal(recipient.tagUntil,6)
  assert.equal(anchor.tagUntil,8)
  assert.equal(linkedSpeed(w,linked,linked.speed),anchor.speed)
  w.time=6
  assert.equal(linkedSpeed(w,linked,linked.speed),linked.speed)
  const untouched=spawn(w,'Blip','upper',82)
  strike(w,other,anchor,1000)
  assert.equal(untouched.tagUntil,0)
})

test('A live Sticky Wings purchase changes the next volley without upgrading airborne antibodies',()=>{
  const w=newWorld(),u=add(w,'Pip',[1,0,0])
  const e=spawn(w,'Blip','upper',120)
  e.maxHp=e.hp=100
  advance(w)
  assert.equal(combat(w).shots.length,1)
  u.build=[2,0,0]
  u.stats=resolve('Pip',u.build)
  advance(w,10)
  assert.equal(e.slow,0)
  assert.ok(e.tagUntil>4&&e.tagUntil<4.2)
  u.cooldown=0
  advance(w,11)
  assert.equal(e.slow,.15)
  assert.ok(e.tagUntil>6)
})

test('Pip Rescue hooks a host ahead of untagged traffic, holds it and grants a single reload and shield',()=>{
  const w=newWorld(),u=add(w,'Pip',[0,5,0])
  const regular=spawn(w,'Blip','upper',130)
  const host=spawn(w,'Hijack','upper',82)
  const next=spawn(w,'Hijack','upper',76)
  advance(w,16)
  assert.equal(host.protection,null)
  assert.ok(host.stunUntil>w.time+1)
  assert.ok(regular.tagUntil>w.time)
  assert.equal(next.protection,null)
  assert.equal(w.shield,1)
  assert.equal(actor(w,u).attacks,2)
  assert.equal(u.opened,2)
  assert.equal(w.learned.Extract,'Pip')
  assert.ok(u.cooldown>.5)
})

test('Two antibodies in flight from one Rescue cycle cannot both grant an instant reload',()=>{
  const w=newWorld(),u=add(w,'Pip',[1,4,0])
  for(const x of [95,100,140,180]){
    const e=spawn(w,'Hijack','upper',x)
    if(x===180)Object.assign(e,{x:u.x+220,y:u.y})
  }
  advance(w,40)
  assert.equal(actor(w,u).attacks,2)
  assert.ok(u.cooldown>0)
})

test('Memory keeps a matching tag, echoes only once and grants a distinct second gate with two charges',()=>{
  const w=newWorld(),u=add(w,'Pip',[0,0,5])
  w.recall=[
    {lane:'upper',counter:'Peel',hero:'Rocco',charges:0},
    {lane:'lower',counter:'Reveal',hero:'Atlas',charges:0},
  ]
  refreshGates(w)
  assert.deepEqual(w.recall.map(g=>g.charges),[4,2])
  const a=spawn(w,'Capsulo','upper',gateDistance-1)
  const b=spawn(w,'Mimic','lower',gateDistance-1)
  for(const e of [a,b]){
    moveTo(e,gateDistance)
    assert.equal(intercept(w,e),true)
    recallTag(w,e)
    assert.equal(intercept(w,e),false)
  }
  assert.ok(a.tagUntil>=100)
  assert.equal(b.tagUntil,0)
  assert.equal(u.damage,0)
  assert.deepEqual(w.recall.map(g=>g.charges),[3,1])
  assert.deepEqual(w.learned,{})
  assert.equal(a.hp,a.maxHp)
})

test('Double Take fires once for an expiring tag on a known family and never recurses',()=>{
  const w=newWorld(),u=add(w,'Pip',[0,0,3])
  w.learned.Reveal='Atlas'
  const e=spawn(w,'Mimic','upper',830)
  e.protection=null
  applyTag(w,u,e,.2)
  advance(w,110)
  assert.ok(e.tagUntil>w.time)
  assert.equal(actor(w,u).attacks,0)
  const dealt=u.damage
  assert.ok(dealt>0)
  advance(w,400)
  assert.equal(u.damage,dealt)
})

test('Lucky Flock reserves remaining shots at the pump for the next three seconds only',()=>{
  const w=newWorld(),u=add(w,'Pip',[0,0,0])
  assert.equal(activate(w,u,u),true)
  assert.equal(actor(w,u).orbit,6)
  const e=spawn(w,'Blip','upper',1510)
  advance(w,45)
  assert.ok(e.tagUntil>0)
  assert.equal(actor(w,u).orbit,5)
  advance(w,150)
  const late=spawn(w,'Blip','lower',1540)
  advance(w,60)
  assert.equal(late.tagUntil,0)
})

test('Atlas resolves radius and sweep angle separately, and his counter matches the same eligibility test',()=>{
  const w=newWorld(),u=add(w,'Atlas',[0,0,0])
  u.aim=0
  const front=spawn(w,'Mimic','upper',120)
  Object.assign(front,{x:u.x+210,y:u.y})
  const side=spawn(w,'Mimic','upper',80)
  const rear=spawn(w,'Mimic','upper',30)
  for(let i=0;i<=3;i++){
    u.build=[i,0,0]
    u.stats=resolve(u.hero,u.build)
    const selected=[front,side,rear].filter(e=>canTarget(w,u,e))
    assert.equal(selected.length,i)
    assert.equal(u.stats.cycle,i===3?2:3)
  }
  advance(w)
  assert.equal(u.opened,3)
  assert.equal(w.learned.Reveal,'Atlas')
  assert.equal(u.damage,0)
})

test('Beacon Pair alternates, then the Observatory simultaneously scans and amplifies overlap',()=>{
  const w=newWorld(),u=add(w,'Atlas',[4,0,0])
  u.beacon={x:350,y:335}
  const remote=spawn(w,'Mimic','upper',440)
  const overlap=heavy(w,170)
  advance(w)
  assert.equal(remote.protection,'Reveal')
  advance(w,120)
  assert.equal(remote.protection,null)
  const ally=add(w,'Raze',[0,0,0],630,130)
  assert.equal(strike(w,ally,overlap,10).dealt,10)
  u.build=[5,0,0]
  u.stats=resolve(u.hero,u.build)
  advance(w,120)
  assert.equal(strike(w,ally,overlap,10).dealt,13)
})

test('Field Director links two distant allies, expiry ends their extra range, and Pinpoint triggers once per second',()=>{
  const w=newWorld(),u=add(w,'Atlas',[0,5,0])
  const one=add(w,'Raze',[0,0,0],800,450)
  const two=add(w,'Raze',[0,0,0],990,230)
  const e=heavy(w)
  u.links=[one.id,two.id]
  one.cooldown=two.cooldown=1
  assert.equal(targets(w,one).length,0)
  advance(w)
  assert.equal(e.markUntil,w.time+6)
  assert.deepEqual(targets(w,one),[e])
  assert.deepEqual(targets(w,two),[e])
  assert.equal(one.damage,one.stats.damage*2)
  assert.equal(two.damage,two.stats.damage)
  assert.equal(strike(w,one,e,10).dealt,10)
  w.time+=1
  assert.equal(strike(w,two,e,10).dealt,20)
  w.time=e.markUntil
  assert.equal(targets(w,two).length,0)
})

test('Signal and Pinpoint expire with their own marks in either order and duplicate signals do not stack',()=>{
  for(const reverse of [false,true]){
    const w=newWorld(),atlas=add(w,'Atlas',[0,2,0])
    const gulp=add(w,'Gulp',[0,0,2],80,240)
    const second=add(w,'Gulp',[0,0,2],80,160)
    const ally=add(w,'Raze',[0,0,0],300,430)
    const foe=heavy(w)
    if(!reverse)mark(w,atlas,foe,6)
    mark(w,gulp,foe)
    mark(w,second,foe)
    if(reverse)mark(w,atlas,foe,6)
    assert.equal(strike(w,ally,foe,10).dealt,24)
    assert.equal(strike(w,ally,foe,10).dealt,12)
    w.time=4
    assert.equal(strike(w,ally,foe,10).dealt,20)
    w.time=6
    assert.equal(strike(w,ally,foe,10).dealt,10)
  }
})

test('Trailblazer slows, tags, pulls back once, and mirrors the print at the next bend',()=>{
  const w=newWorld(),u=add(w,'Atlas',[0,0,5],130,330)
  const lead=heavy(w,fork-15)
  const other=spawn(w,'Blip','upper',fork-18)
  mark(w,u,lead)
  u.cooldown=1
  advance(w)
  assert.equal(other.slow,.2)
  moveTo(lead,fork+22)
  advance(w,61)
  assert.equal(combat(w).zones.filter(z=>z.kind==='trail'&&z.mirrored).length,1)
  assert.ok(other.tagUntil>w.time)
  moveTo(other,fork+100)
  advance(w)
  assert.equal(other.d,fork-15)
  moveTo(other,fork+110)
  advance(w)
  assert.equal(other.d,fork+110)
})

test('Wide Scan grants allies inside Atlas range a temporary attack on marks across the fork',()=>{
  const w=newWorld(),u=add(w,'Atlas',[0,0,0])
  const ally=add(w,'Raze',[0,0,0],165,325)
  const upper=spawn(w,'Mimic','upper',680),lower=spawn(w,'Mimic','lower',720)
  assert.equal(targets(w,ally).length,0)
  assert.equal(activate(w,u,u),true)
  assert.equal(u.opened,2)
  assert.equal(upper.markUntil,6)
  assert.equal(lower.markUntil,6)
  assert.equal(targets(w,ally).length,2)
  w.time=6
  assert.equal(targets(w,ally).length,0)
})

test('Helio Long Ray, Duet, Harmony and The Conductor use actual range and count only paid attacks',()=>{
  const w=newWorld(),u=add(w,'Helio',[0,0,0])
  const one=add(w,'Raze',[0,0,0],160,330)
  const two=add(w,'Raze',[0,0,0],230,330)
  const three=add(w,'Raze',[0,0,0],274,330)
  const e=heavy(w,180)
  u.links=[one.id,two.id,three.id]
  assert.ok(!linkable(w,u).includes(three))
  assert.equal(speedBonus(w,one),.2)
  for(let i=1;i<=5;i++){
    u.build=[i,0,0];u.stats=resolve(u.hero,u.build)
    assert.ok(linkable(w,u).includes(three))
    assert.equal(speedBonus(w,two),i===1?0:i===2?.1:.2)
    assert.equal(speedBonus(w,three),i===5?.2:0)
  }
  for(let i=0;i<5;i++)afterAttack(w,one)
  assert.equal(actor(w,u).linkedAttacks,5)
  assert.equal(two.damage,two.stats.damage)
  assert.equal(three.damage,three.stats.damage)
  assert.equal(e.maxHp-e.hp,24)
  assert.equal(one.damage,0)
})

test('Duet keeps the second ray at half strength when Vesper temporarily leaves tether reach',()=>{
  const w=newWorld(),support=add(w,'Helio',[2,0,0])
  const vesper=add(w,'Vesper',[0,3,0],80,245)
  const fighter=add(w,'Raze',[0,0,0],80,165)
  support.links=[vesper.id,fighter.id]
  assert.equal(speedBonus(w,vesper),.2)
  assert.equal(speedBonus(w,fighter),.1)
  vesper.perch={x:810,y:400}
  vesper.atPerch=true
  assert.equal(speedBonus(w,vesper),0)
  assert.equal(speedBonus(w,fighter),.1)
})

test('Call and Answer cannot use Rescue Dive between beats or damage a passenger through its courier',()=>{
  const w=newWorld(),vesper=add(w,'Vesper',[0,0,3])
  const helio=add(w,'Helio',[4,0,0],80,250)
  const zip=add(w,'Zip',[0,0,0],80,170)
  helio.links=[zip.id,vesper.id]
  const host=spawn(w,'Hijack','upper',95)
  for(let i=0;i<5;i++)afterAttack(w,zip)
  assert.equal(host.protection,'Extract')
  assert.equal(host.hp,host.maxHp)
  assert.equal(w.learned.Extract,undefined)
  const foe=heavy(w)
  for(let i=0;i<5;i++)afterAttack(w,zip)
  assert.equal(foe.maxHp-foe.hp,vesper.stats.damage)
  assert.equal(actor(w,vesper).downbeat,0)
  actor(w,vesper).downbeat=2
  assert.equal(bonusShot(w,vesper,host),false)
  advance(w)
  assert.equal(host.protection,null)
  assert.equal(host.hp,host.maxHp)
  assert.equal(w.learned.Extract,'Vesper')
})

test('Granted bites and granules retain their basic effects without generating another bonus',()=>{
  const w=newWorld(),gulp=add(w,'Gulp',[2,0,5]),boomi=add(w,'Boomi',[2,0,0])
  const cap=spawn(w,'Capsulo','upper',90)
  cap.hp=cap.maxHp=80
  const neighbour=heavy(w,95)
  assert.ok(bonusShot(w,gulp,cap))
  assert.equal(cap.hp,0)
  assert.equal(neighbour.hp,neighbour.maxHp)
  assert.equal(actor(w,gulp).meals,0)
  const second=spawn(w,'Capsulo','upper',92)
  w.film.push({x:second.x,y:second.y,radius:20,until:8})
  assert.ok(bonusShot(w,boomi,second))
  assert.equal(second.protection,null)
  assert.equal(second.hp,second.maxHp)
  assert.equal(neighbour.maxHp-neighbour.hp,boomi.stats.damage)
  assert.equal(w.film.length,0)
  assert.equal(combat(w).shots.length,0)
})

test('Attack-speed bonuses preserve fractional progress, cap at 75%, and Rally replaces tethers',()=>{
  const w=newWorld(),u=add(w,'Raze',[0,0,0])
  const ally=add(w,'Helio',[0,0,0],160,330)
  ally.links=[u.id]
  u.cooldown=1
  advance(w,33)
  assert.ok(Math.abs(u.cooldown-.5)<1e-7)
  for(let i=1;i<=4;i++)add(w,'Helio',[0,0,0],100+i*10,330).links=[u.id]
  assert.equal(speedBonus(w,u),.75)
  assert.equal(activate(w,ally,ally),true)
  assert.equal(speedBonus(w,u),.4)
  w.time+=5
  assert.equal(speedBonus(w,u),.75)
})

test('Cold Front slows on the first and fifth shot. A brief stronger slow cannot extend itself',()=>{
  const w=newWorld(),u=add(w,'Helio',[0,2,0],150,330)
  const ally=add(w,'Raze',[0,0,0])
  u.links=[ally.id]
  const e=heavy(w)
  advance(w)
  assert.equal(e.slow,.2)
  slow(w,e,.35,.1)
  assert.equal(e.slow,.35)
  advance(w,7)
  assert.equal(e.slow,.2)
  advance(w,190)
  assert.equal(e.slow,0)
  advance(w,67)
  assert.equal(actor(w,ally).attacks,5)
  assert.equal(e.slow,.2)
})

test('Heat Sink cancels one second-cast cost, Aurora maintains a global tether and Deep Breath cools two',()=>{
  const battle=new Battle(),w=battle.w
  const helio=add(w,'Helio',[0,5,0])
  const ally=add(w,'Gulp',[0,0,0],710,200)
  w.captain=helio.id
  launch(w)
  w.casts=1
  w.time=4
  w.castAt=0
  assert.equal(battle.command({type:'cast',p:helio,id:helio.id,second:true}),'')
  assert.equal(w.heat,0)
  assert.equal(w.heatSinkUsed,true)
  w.combat=undefined
  w.locked=true
  assert.equal(speedBonus(w,ally),.2)
  w.locked=false
  w.heat=2;w.casts=0;w.queue=[]
  step(w)
  assert.equal(w.heat,0)
})

test('Prism sparks pop once per fourth direct hit, reveal without damage, shoot past the splash and sweep on pop three',()=>{
  const w=newWorld(),u=add(w,'Helio',[0,0,5],155,330)
  const ally=add(w,'Raze',[0,0,0])
  u.links=[ally.id]
  const center=heavy(w,68)
  const near=heavy(w,80)
  const outside=heavy(w,139)
  const mask=spawn(w,'Mimic','upper',91)
  const cap=spawn(w,'Capsulo','upper',67)
  for(let i=0;i<12;i++)strike(w,ally,center,1)
  assert.equal(combat(w).shots.length,3)
  w.tick=59
  ally.cooldown=1
  advance(w)
  assert.equal(actor(w,u).pops,3)
  assert.equal(mask.protection,null)
  assert.equal(cap.protection,'Peel')
  assert.equal(cap.hp,cap.maxHp)
  assert.equal(near.maxHp-near.hp,4*u.stats.damage)
  assert.equal(outside.maxHp-outside.hp,3*u.stats.damage)
  assert.equal(combat(w).zones.filter(z=>z.kind==='choir').length,1)
  assert.equal(combat(w).shots.length,0)
})

test('A transforming Prince cannot consume an instant captain action',()=>{
  for(const hero of ['Gulp','Raze','Atlas','Vesper','Rocco'] as Hero[]){
    const w=newWorld(),u=add(w,hero,[0,0,0])
    const e=spawn(w,'Prince','upper',720)
    e.immuneUntil=1.2
    e.protection=hero==='Raze'?'Extract':hero==='Rocco'?'Peel':'Reveal'
    assert.equal(castHasTarget(w,u,e),false)
    assert.equal(activate(w,u,e),false)
    assert.equal(e.hp,e.maxHp)
    assert.equal(u.opened,0)
  }
})
