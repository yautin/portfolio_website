import {test} from 'node:test'
import assert from 'node:assert/strict'
import {activate,canFilm,speedBonus,stepCombat,targets} from '../packages/cell-sentinels/combat'
import {actor,addZone,combat} from '../packages/cell-sentinels/combat/state'
import {resolve,type Build} from '../packages/cell-sentinels/content'
import {canTarget,intervals,reaches} from '../packages/cell-sentinels/coverage'
import {at,dist,fork,nearest,point,routes} from '../packages/cell-sentinels/geometry'
import {inFilm,moveTo,spawn} from '../packages/cell-sentinels/outcomes'
import {makeUnit,newWorld,type World} from '../packages/cell-sentinels/world'

function battle(hero:'Rocco'|'Boomi',build:Build=[0,0,0],x=80,y=330){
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

test('Granules use the full 48-unit burst, clear film before damage and skip a mask, a dome and a host',()=>{
  const {w,u}=battle('Boomi')
  u.policy='Strongest'
  const center=heavy(w,91),edge=heavy(w,139),outside=heavy(w,139.01)
  center.hp+=1
  const closed=(['Capsulo','Mimic','Hijack'] as const).map(k=>spawn(w,k,'upper',96))
  w.film.push({...point(center),until:5,radius:35})
  advance(w,12)
  assert.equal(inFilm(w,center),false)
  assert.equal(center.hp,1001-u.stats.damage)
  assert.equal(edge.hp,1000-u.stats.damage)
  assert.equal(outside.hp,1000)
  assert.ok(closed.every(e=>e.protection&&e.hp===e.maxHp))
})

test('Packed Powder changes only the centre; Peel Charge opens one dome without a free follow-up',()=>{
  const {w,u}=battle('Boomi',[2,0,0])
  const first=spawn(w,'Capsulo','upper',100),next=spawn(w,'Capsulo','upper',90)
  const center=heavy(w,93),edge=heavy(w,131)
  advance(w,14)
  assert.equal(first.protection,null)
  assert.equal(first.hp,first.maxHp)
  assert.equal(next.protection,'Peel')
  assert.equal(center.hp,center.maxHp-1.4*u.stats.damage)
  assert.equal(edge.hp,edge.maxHp-u.stats.damage)
  assert.equal(w.learned.Peel,'Boomi')
})

test('Shaped Charge peels a line of three, Cluster Pop emits three delayed bursts and Supernova covers both mouths',()=>{
  const {w,u}=battle('Boomi',[5,0,0])
  const row=[144,118,77,61].map(d=>spawn(w,'Capsulo','upper',d))
  advance(w,16)
  assert.deepEqual(row.map(e=>e.protection),[null,null,null,'Peel'])
  assert.equal(combat(w).shots.filter(s=>s.kind==='cluster').length,3)
  advance(w,25)
  assert.equal(combat(w).shots.length,0)
  actor(w,u).attacks=3
  const upper=heavy(w,fork+65)
  const lower=spawn(w,'Sludge','lower',fork+65)
  const a=upper.hp,b=lower.hp
  u.cooldown=0
  advance(w)
  assert.deepEqual(combat(w).shots.map(s=>s.lane),['upper','lower'])
  advance(w,43)
  assert.ok(upper.hp<a)
  assert.ok(lower.hp<b)
})

test('Bubble Bath pins three small bodies, scrubs upstream and keeps a clean patch for two seconds',()=>{
  const {w,u}=battle('Boomi',[0,4,0])
  const small=[124,119,116,108].map(d=>spawn(w,'Splitzy','upper',d))
  const guard=spawn(w,'Mimic','upper',116)
  advance(w,19)
  const zone=combat(w).zones.find(z=>z.kind==='foam')!
  assert.equal(canFilm(w,zone),false)
  assert.ok(zone.d<124)
  assert.equal(small.filter(e=>e.stunUntil>w.time).length,3)
  assert.equal(small.filter(e=>e.slow===.25).length,4)
  assert.equal(guard.stunUntil,0)
  assert.equal(guard.slow,0)
  u.cooldown=1
  w.tick=160
  advance(w)
  assert.equal(canFilm(w,zone),true)
})

test('Great Reef visits each connected patch once and does not cross a gap',()=>{
  const {w,u}=battle('Boomi',[0,5,0])
  for(const d of [67,88,108,300]){
    addZone(w,{...at('upper',d),d,lane:'upper',kind:'foam',members:[],radius:48,owner:u.id,until:5})
  }
  const target=heavy(w,80)
  advance(w,12)
  assert.equal(w.effects.filter(e=>e.type==='burst'&&e.hero==='Boomi').length,4)
  assert.equal(target.maxHp-target.hp,u.stats.damage*4)
})

test('A third shot sets a mine, a second pop follows after half a second, and small mines cannot cascade',()=>{
  const {w,u}=battle('Boomi',[0,0,4])
  actor(w,u).attacks=2
  const original=spawn(w,'Blip','upper',90)
  original.hp=1
  advance(w,14)
  assert.equal(combat(w).zones.filter(z=>z.kind==='mine').length,1)
  const pair=spawn(w,'Splitzy','upper',92)
  pair.hp=10
  advance(w)
  assert.equal(pair.hp,0)
  const children=w.enemies.filter(e=>e.kind==='Dashbug')
  assert.equal(children.length,2)
  assert.ok(children.every(e=>e.hp<e.maxHp))
  assert.equal(combat(w).shots.filter(s=>s.kind==='double').length>=1,true)
  advance(w,35)
  assert.equal(combat(w).zones.some(z=>z.kind==='mine'&&z.small),false)
  assert.equal(combat(w).shots.filter(s=>s.kind==='double').length,0)
})

test('Grand Finale sends unused mines to different arrivals at the last bend once per wave',()=>{
  const {w,u}=battle('Boomi',[0,0,5])
  for(const d of [340,620]){
    addZone(w,{...at('upper',d),d,lane:'upper',kind:'mine',small:false,radius:48,owner:u.id,until:90})
  }
  const first=heavy(w,routes.upper.merge)
  const second=heavy(w,routes.upper.merge-142)
  advance(w)
  assert.equal(first.maxHp,first.hp)
  assert.equal(second.maxHp,second.hp)
  assert.equal(combat(w).shots.filter(s=>s.kind==='finale').length,2)
  advance(w,18)
  assert.equal(first.maxHp-first.hp,u.stats.damage)
  assert.equal(second.maxHp-second.hp,u.stats.damage)
  assert.equal(actor(w,u).finale,true)
  advance(w)
  assert.equal(combat(w).zones.some(z=>z.kind==='mine'),false)
})

test('Pop Off expands three times, scrubs film again and respects closed protections',()=>{
  const {w,u}=battle('Boomi')
  const e=heavy(w,810)
  const cap=spawn(w,'Capsulo','upper',823)
  assert.equal(activate(w,u,e),true)
  advance(w)
  assert.equal(e.maxHp-e.hp,u.stats.damage)
  w.film.push({...point(e),radius:30,until:9})
  advance(w,33)
  assert.equal(e.maxHp-e.hp,u.stats.damage*3)
  assert.equal(inFilm(w,e),false)
  assert.equal(cap.hp,cap.maxHp)
})

test('Siege prioritises helmets and reloads faster after a peel, with a half-strength Barb and no extra primary hit',()=>{
  const {w,u}=battle('Rocco',[2,0,0])
  const cap=spawn(w,'Capsulo','upper',96)
  const live=heavy(w,95)
  assert.equal(targets(w,u)[0],cap)
  advance(w,11)
  assert.equal(cap.protection,null)
  assert.equal(cap.maxHp-cap.hp,u.stats.damage*.5)
  assert.equal(live.hp,live.maxHp)
  assert.equal(speedBonus(w,u),.2)
  assert.equal(u.opened,1)
})

test('Tandem Shot and Hook Chain pull the first cracked dome towards the second',()=>{
  const {w,u}=battle('Rocco',[4,0,0],220,330)
  const first=spawn(w,'Capsulo','upper',120)
  const second=spawn(w,'Capsulo','upper',88)
  const third=spawn(w,'Capsulo','upper',80)
  advance(w,20)
  assert.equal(first.protection,null)
  assert.equal(second.protection,null)
  assert.equal(third.protection,'Peel')
  assert.ok(first.d<120)
  assert.equal(u.opened,2)
})

test('The Breakwater peels a convoy of three on one barrel and reloads the other independently',()=>{
  const {w,u}=battle('Rocco',[5,0,0])
  const hulls=[89,91,93].map(d=>spawn(w,'Capsulo','upper',d))
  advance(w,14)
  assert.ok(hulls.every(e=>!e.protection))
  assert.equal(speedBonus(w,u,0),.2)
  assert.equal(speedBonus(w,u,1),0)
  assert.equal(actor(w,u).attacks,1)
  advance(w,47)
  assert.equal(actor(w,u).attacks,2)
  assert.ok(u.cooldown>0)
  assert.ok(actor(w,u).second>.8)
})

test('Anchor Bolt pierces three in line and Leviathan follows all four segments around a bend, once each',()=>{
  for(const tier of [0,2,5]){
    const {w,u}=battle('Rocco',[0,tier,0])
    const linked=[90,96,102,690].map((d,i)=>spawn(w,'Wriggles','upper',d,i,77))
    const other=spawn(w,'Wriggles','upper',850,0,78)
    advance(w,18)
    assert.equal(linked.filter(e=>e.hp<e.maxHp).length,tier===5?4:tier===2?3:2)
    assert.ok(linked.every(e=>e.hp===e.maxHp||e.hp===e.maxHp-u.stats.damage))
    assert.equal(other.hp,other.maxHp)
  }
})

test('Fault Line increases adjacent damage and Heavy Ordnance grants one reload per volley',()=>{
  const {w,u}=battle('Rocco',[0,4,0])
  const linked=[90,94,98].map((d,i)=>spawn(w,'Wriggles','upper',d,i,80))
  linked[0].hp=1
  linked[1].hp=2
  u.policy='Closest'
  advance(w,11)
  assert.equal(linked[0].hp,0)
  assert.equal(linked[1].hp,0)
  assert.equal(linked[2].maxHp-linked[2].hp,u.stats.damage*1.25)
  assert.equal(actor(w,u).attacks,2)
  assert.equal(combat(w).shots.length,1)
})

test('High Ground uses two separate strips after Long Barrel; a normal straight never inherits the extension',()=>{
  for(const [x,y,range,d] of [[290,490,0,40],[150,160,1,670]]){
    const {w,u}=battle('Rocco',[0,range,1],x,y)
    const e=heavy(w,d)
    assert.ok(dist(e,u)>u.stats.reach)
    assert.equal(canTarget(w,u,e),true)
    assert.ok(intervals(u,'upper').some(span=>span.start<=d&&d<=span.end))
    advance(w,40)
    assert.ok(u.damage>0)
  }
  const {u}=battle('Rocco',[0,0,1],80,146)
  assert.equal(reaches(u,at('upper',80),'upper',80),false)
  assert.equal(resolve('Rocco',[0,1,1]).highGround,345)
})

test('Lead Shot redirects only when the primary target is gone, Pivot Mount reaches the fork, Trawl Line snares two',()=>{
  const {w,u}=battle('Rocco',[0,0,4])
  const first=heavy(w,88),next=heavy(w,100)
  advance(w)
  first.hp=0
  const bodies=[85,83,81].map(d=>spawn(w,'Splitzy','upper',d))
  advance(w,15)
  assert.equal(next.hp,next.maxHp-u.stats.damage)
  assert.equal(bodies.filter(e=>e.stunUntil>w.time).length,2)
  const far=makeUnit('Rocco',{x:1020,y:250},55,[0,0,3])
  assert.equal(reaches(far,at('lower',fork+55),'lower',fork+55),true)
  assert.equal(reaches(far,at('lower',fork+60),'lower',fork+60),false)
})

test('Skyhook on the second shot pulls just one exposed non-boss back towards the nearest defender',()=>{
  const {w,u}=battle('Rocco',[0,0,5])
  actor(w,u).attacks=1
  heavy(w,89)
  const runner=spawn(w,'Blip','upper',routes.upper.merge)
  const closed=spawn(w,'Capsulo','upper',routes.upper.merge)
  const boss=spawn(w,'Prince','upper',routes.upper.merge)
  boss.protection=null
  advance(w,2)
  assert.ok(runner.d<200)
  assert.equal(closed.d,routes.upper.merge)
  assert.equal(boss.d,routes.upper.merge)
})

test('Skyhook measures all defenders from their current position, including an occupied perch',()=>{
  const {w,u}=battle('Rocco',[0,0,5])
  const vesper=makeUnit('Vesper',{x:80,y:250},w.nextId++,[0,3,0])
  vesper.perch={x:900,y:405}
  vesper.atPerch=true
  w.units.push(vesper,makeUnit('Raze',{x:780,y:400},w.nextId++))
  const d=routes.upper.merge
  const victim=heavy(w,d)
  addZone(w,{...at('upper',d),kind:'skyhook',lane:'upper',d,radius:43,until:5,owner:u.id})
  advance(w)
  assert.equal(victim.d,nearest(vesper.perch,'upper').d)
})

test('Broadside peels the aimed line and bypasses no mask, host or other branch',()=>{
  const {w,u}=battle('Rocco')
  const center=heavy(w,765)
  const cap=spawn(w,'Capsulo','upper',720)
  const masked=spawn(w,'Mimic','upper',740)
  const host=spawn(w,'Hijack','upper',760)
  const opposite=spawn(w,'Capsulo','lower',765)
  const outside=spawn(w,'Capsulo','upper',991)
  assert.equal(activate(w,u,center),true)
  assert.equal(cap.protection,null)
  assert.equal(cap.hp,cap.maxHp)
  assert.equal(center.hp,center.maxHp-u.stats.damage)
  assert.ok([masked,host,opposite,outside].every(e=>!!e.protection&&e.hp===e.maxHp))
})

test('A hit, follow-up and splash cannot spill over into a transforming Prince',()=>{
  const {w}=battle('Rocco',[5,0,0])
  const boss=spawn(w,'Prince','upper',105)
  boss.hp=1
  advance(w,15)
  assert.equal(boss.act,1)
  assert.equal(boss.protection,'Reveal')
  assert.equal(boss.hp,boss.maxHp)
  const boomi=makeUnit('Boomi',{x:800,y:380},w.nextId++,[5,0,0])
  w.units.push(boomi)
  moveTo(boss,775)
  assert.equal(activate(w,boomi,boss),true)
  advance(w,40)
  assert.equal(boss.hp,boss.maxHp)
  assert.equal(boss.protection,'Reveal')
})
