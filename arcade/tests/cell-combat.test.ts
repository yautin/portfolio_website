import {test} from 'node:test'
import assert from 'node:assert/strict'
import {step as battleStep} from '../packages/cell-sentinels/battle'
import {activate,stepCombat,speedBonus,targets} from '../packages/cell-sentinels/combat'
import {actor} from '../packages/cell-sentinels/combat/state'
import {makeUnit,newWorld,type World} from '../packages/cell-sentinels/world'
import {spawn} from '../packages/cell-sentinels/outcomes'
import {heroes,resolve,type Build,type Hero} from '../packages/cell-sentinels/content'
import {at,routes} from '../packages/cell-sentinels/geometry'
import {placeError} from '../packages/cell-sentinels/coverage'

const base={x:80,y:330}
function fixture(hero:Hero,build:Build=[0,0,0]){
  const w=newWorld()
  w.state='running'
  const u=makeUnit(hero,base,w.nextId++,build)
  assert.equal(placeError(w,hero,base),'')
  w.units.push(u)
  return {w,u}
}
function step(w:World,ticks:number){
  for(let i=0;i<ticks;i++){
    w.time=++w.tick/60
    w.anim=w.time
    stepCombat(w)
  }
}

test('Gulp eats, chews for 120 ticks, then peels and bites after an upgrade at half chew',()=>{
  const {w,u}=fixture('Gulp')
  const first=spawn(w,'Blip','upper',86)
  const second=spawn(w,'Blip','lower',80)
  const helmet=spawn(w,'Capsulo','upper',76)
  step(w,1)
  assert.equal(first.hp,0)
  assert.equal(u.kills,1)
  assert.equal(u.cooldown,1)
  step(w,60)
  assert.ok(Math.abs(u.cooldown-.5)<1e-7)
  u.build=[2,0,0]
  u.stats=resolve(u.hero,u.build)
  step(w,44)
  assert.equal(second.hp,second.maxHp)
  assert.equal(helmet.protection,'Peel')
  step(w,1)
  assert.equal(second.hp+helmet.hp,0)
  assert.equal(w.learned.Peel,'Gulp')
  assert.equal(u.opened,1)
  assert.equal(u.stats.cycle,1.5)
})

test('Devourer keeps its bite radius, pulls exposed prey, and grants only one follow-up',()=>{
  const {w,u}=fixture('Gulp',[4,0,0])
  const out=spawn(w,'Capsulo','upper',175)
  for(let i=0;i<7;i++)spawn(w,'Blip','upper',175-i)
  assert.equal(u.stats.reach,100)
  assert.equal(u.stats.pull,135)
  assert.equal(targets(w,u).length,7)
  step(w,1)
  assert.equal(u.kills,4)
  assert.equal(actor(w,u).bites,2)
  assert.equal(out.protection,'Peel')
})

test('Bottomless Belly peels again on its one follow-up but never swallows a closed passenger',()=>{
  const {w,u}=fixture('Gulp',[4,0,0])
  const host=spawn(w,'Hijack','upper',116)
  const helmets=[110,104,102].map(d=>spawn(w,'Capsulo','upper',d))
  spawn(w,'Blip','upper',114)
  step(w,1)
  assert.equal(u.opened,2)
  assert.equal(u.kills,3)
  assert.equal(actor(w,u).bites,2)
  assert.equal(helmets[2].protection,'Peel')
  assert.equal(host.protection,'Extract')
  assert.equal(host.hp,host.maxHp)
})

test('The World Eater consumes six and fires a single shock pellet on bite three',()=>{
  const {w,u}=fixture('Gulp',[5,2,0])
  for(let i=0;i<10;i++)spawn(w,'Blip','upper',130-i)
  const heavy=spawn(w,'Sludge','upper',87)
  step(w,1)
  assert.equal(u.kills,4)
  step(w,90)
  assert.equal(u.kills,10)
  assert.equal(heavy.maxHp-heavy.hp,u.stats.damage)
})

test('The Immovable Titan braces three, knocks a large foe back once, and walls only exposed traffic',()=>{
  const {w,u}=fixture('Gulp',[2,5,0])
  const sludge=spawn(w,'Sludge','upper',126)
  const runners=[82,85,88].map(d=>spawn(w,'Dashbug','upper',d))
  const mimic=spawn(w,'Mimic','upper',82)
  step(w,2)
  assert.equal(sludge.d,104)
  assert.equal(sludge.slow,.35)
  assert.equal(runners.filter(e=>e.stunUntil>w.time).length,2)
  assert.equal(mimic.slow,0)
  step(w,89)
  assert.equal(sludge.d,104)
  const boss=spawn(w,'Prince','upper',80)
  boss.protection=null
  w.tick=599
  step(w,2)
  assert.ok(w.combat?.zones.some(z=>z.kind==='wall'))
  assert.equal(boss.slow,.3)
  assert.equal(boss.stunUntil,0)
  assert.equal(mimic.stunUntil,0)
  assert.ok(u.damage>0)
})

test('The Grand Marshal reveals on an empty stomach, grants one ranged attack per meal and empowers the fifth',()=>{
  const {w,u}=fixture('Gulp',[0,0,5])
  const ally=makeUnit('Rocco',{x:920,y:75},w.nextId++)
  w.units.push(ally)
  const mimic=spawn(w,'Mimic','upper',131)
  const heavy=spawn(w,'Sludge','upper',58)
  heavy.hp=heavy.maxHp=900
  step(w,1)
  assert.equal(mimic.protection,null)
  assert.equal(mimic.hp,0)
  assert.equal(w.learned.Reveal,'Gulp')
  assert.ok(heavy.markUntil>w.time)
  assert.equal(ally.damage,ally.stats.damage*1.2)
  for(let i=0;i<4;i++){
    // Let the previous focus expire before the next meal. A valid mark
    // intentionally outranks an unmarked runner in the same bend.
    w.tick+=241
    spawn(w,'Blip','upper',131)
    u.cooldown=0
    step(w,1)
  }
  assert.equal(actor(w,u).meals,5)
  assert.equal(speedBonus(w,ally),.3)
  assert.ok(targets(w,ally).includes(heavy))
  assert.equal(ally.damage,ally.stats.damage*1.2*5)
})

test('Big Squeeze clears a chew, takes up to four exposed small targets, and leaves closed defenses alone',()=>{
  const {w,u}=fixture('Gulp')
  u.cooldown=.6
  const cap=spawn(w,'Capsulo','upper',145)
  const heavy=spawn(w,'Sludge','upper',140)
  for(let i=0;i<6;i++)spawn(w,'Blip','lower',600+i)
  assert.equal(activate(w,u,base),true)
  assert.equal(u.kills,4)
  assert.equal(cap.protection,'Peel')
  assert.equal(heavy.hp,heavy.maxHp)
  assert.equal(u.cooldown,1)
})

test('First and Last compare distance to the pump across branches, break ties by stable ID, and skip protections',()=>{
  const {w,u}=fixture('Pip')
  Object.assign(u,{x:956,y:348})
  const fromUpper=spawn(w,'Blip','upper',routes.upper.length-140)
  const fromLower=spawn(w,'Blip','lower',routes.lower.length-160)
  const other=spawn(w,'Blip','upper',routes.upper.length-140)
  spawn(w,'Mimic','upper',routes.upper.length-80)
  assert.deepEqual(targets(w,u),[fromUpper,other,fromLower])
  u.policy='Last'
  assert.deepEqual(targets(w,u),[fromLower,fromUpper,other])
  u.policy='Strongest'
  other.hp=300
  assert.equal(targets(w,u)[0],other)
  u.policy='Closest'
  Object.assign(u,at('lower',fromLower.d))
  assert.equal(targets(w,u)[0],fromLower)
})

test('Rocco Long Barrel reaches 270, Quick Winch does not and a bolt survives the target leaving range',()=>{
  const {w,u}=fixture('Rocco',[1,0,0])
  const foe=spawn(w,'Blip','upper',115)
  Object.assign(u,{x:foe.x,y:foe.y-270})
  step(w,10)
  assert.equal(w.combat?.shots.length,0)
  u.build=[1,1,0]
  u.stats=resolve(u.hero,u.build)
  step(w,1)
  assert.equal(w.combat?.shots.length,1)
  foe.x+=300
  step(w,27)
  assert.equal(foe.hp,0)
})

test('Fine Focus and Twin Tips produce different legal tags at 220 board units',()=>{
  for(const build of [[1,0,0],[0,1,0]] as Build[]){
    const {w,u}=fixture('Pip',build)
    const near=spawn(w,'Blip','upper',105)
    const twin=spawn(w,'Blip','upper',98)
    const far=spawn(w,'Blip','upper',121)
    far.x=u.x+220
    far.y=u.y
    step(w,22)
    assert.equal(far.tagUntil>0,!!build[1])
    assert.equal(near.tagUntil>0,!!build[0])
    assert.equal(twin.tagUntil>0,!!build[0])
  }
})

test('All 576 legal combat builds reproduce a live encounter exactly from a mid-attack snapshot',()=>{
  let checked=0
  for(const hero of heroes){
    if(hero==='Mito')continue
    for(let a=0;a<=5;a++)for(let b=0;b<=5;b++)for(let c=0;c<=5;c++){
      const build:Build=[a,b,c]
      if(a&&b&&c||build.filter(tier=>tier>2).length>1)continue
      const {w,u}=fixture(hero,build)
      const ally=makeUnit('Zip',{x:80,y:485},w.nextId++)
      w.units.push(ally)
      if(u.stats.links)u.links=[ally.id]
      const protectedFoes=[
        spawn(w,'Capsulo','upper',74),spawn(w,'Hijack','lower',92),spawn(w,'Mimic','upper',102),
      ]
      spawn(w,'Sludge','lower',76)
      spawn(w,'Splitzy','upper',70)
      spawn(w,'Dashbug','lower',96)
      battleStep(w)
      const label:string=hero+' '+build.join('/')
      assert.ok(u.attackAt>0||u.assists>0,label)
      const replay=structuredClone(w)
      for(let i=0;i<90;i++){
        battleStep(w)
        battleStep(replay)
      }
      assert.deepEqual(w,replay,label)
      assert.ok(Number.isFinite(u.damage+u.cooldown),label)
      assert.ok(u.cooldown>=0&&u.cooldown<=1,label)
      for(const foe of protectedFoes)if(foe.protection){
        if(foe.protection==='Reveal'&&u.stats.privateSight)continue
        assert.equal(foe.hp,foe.maxHp,label)
        assert.equal(foe.tagUntil+foe.markUntil+foe.slowUntil+foe.stunUntil,0,label)
      }
      checked++
    }
  }
  assert.equal(checked,576)
})
