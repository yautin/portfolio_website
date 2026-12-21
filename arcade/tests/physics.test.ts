import {test} from 'node:test'
import assert from 'node:assert/strict'
import {defaults,drive,run} from './drive'
import {neutral,axis} from '../packages/input/controls'
import {Race,rank,cross,reach,perfect,racer} from '../packages/long-dog-grand-prix/race'
import {Course,moving,hazardX} from '../packages/long-dog-grand-prix/track'
import {tracks,dogs,medal,trialMedal,target} from '../packages/long-dog-grand-prix/grid'
import {Clock,time} from '../packages/platform/math'

test('input dead zone and lap formatting at rollovers',()=>{
 assert.equal(axis(.1,.13),0);assert.equal(axis(-1,.13),-1);assert.equal(time(59.9999),'1:00.00')
})
test('controller tape is deterministic at 30, 60 and 120 Hz across pauses',()=>{
 const results=[30,60,120].map(hz=>{
  const clock=new Clock(),race=new Race(new Course(0))
  for(let i=0;i<=40*hz;i++)clock.advance(1000*i/hz,()=>race.step(drive(race),defaults))
  clock.reset();clock.advance(10000000,()=>assert.fail('ran during pause'))
  return [race.tick,race.field,race.socks]
 })
 assert.deepEqual(results[0],results[1]);assert.deepEqual(results[1],results[2])
})
test('bumper sensor rejects backwards motion, missed gates, illegal lanes and computes sub-tick ties',()=>{
 const d=racer(2,2),l=400
 cross(d,1,-1,0,l);cross(d,399,401,0,l);cross(d,-1,1,0,l,false)
 assert.equal(d.gate,0)
 cross(d,-.1,1199.5,0,l)
 assert.equal(d.gate,24)
 cross(d,1199.5,1201.5,120,l)
 assert.ok(Math.abs(d.finish-120.25/60)<1e-12)
 assert.equal(rank(d,{...d,id:3}),-1)
 const r=new Race(new Course(0));r.tick=400
 Object.assign(r.me,{gate:24,s:r.course.length*3-reach-.08,v:15})
 r.step({...neutral(),a:1},defaults)
 assert.ok(r.me.finish&&r.me.s<r.course.length*3)
})
test('a held drift stores energy in a turn, releases once and respects cancel or brake',()=>{
 assert.equal(perfect(.719),false);assert.equal(perfect(.72),true)
 for(const side of ['left','right'] as const)for(const end of ['boost','cancel','brake']){
  const r=new Race(new Course(0),1,true),d=r.me
  r.tick=20;d.v=25
  for(let i=0;i<29;i++)r.step({...neutral(),a:1,[side]:1},defaults)
  assert.ok(d.carving&&d.banked>.14)
  assert.equal(Math.sign(d.lean),side==='left'?-1:1)
  const before=d.v
  if(end==='cancel')r.cancel()
  r.step({...neutral(),down:+(end==='brake')},defaults)
  assert.equal(d.banked,0)
  assert.equal(d.launches,+(end==='boost'))
  if(end==='boost'){
   assert.ok(d.v>before&&d.boost&&d.cool)
   r.step({...neutral(),a:1},defaults)
   assert.ok(!d.carving)
  }
 }
})
test('scraping a rail kills boost once, then steers the kart back on course',()=>{
 const r=new Race(new Course(0),1,true)
 r.tick=1;Object.assign(r.me,{x:18,v:34,boost:28})
 r.step(neutral(),defaults)
 assert.ok(r.me.heading<0&&r.me.bonk&&r.me.boost===0)
 for(let i=0;i<20;i++)r.step(neutral(),defaults)
 assert.ok(r.me.x<11)
})
test('four one-shot items, shield absorbs one strike and recovery blocks chains',()=>{
 const r=new Race(new Course(0)),d=r.me
 r.tick=0
 for(const item of [0,1,2,3]){
  d.item=item;r.step({...neutral(),b:1},defaults);assert.equal(d.item,-1)
  d.item=item;r.step({...neutral(),b:1},defaults);assert.equal(d.item,item)
  r.step(neutral(),defaults)
 }
 assert.ok(d.boost&&d.shield&&d.duck&&r.socks.length===1)
 d.protect=0;r.strike(d,1);assert.ok(!d.shield&&!d.stun)
 r.strike(d,1);assert.equal(d.stun,0)
 d.protect=0;r.strike(d,1);assert.ok(d.stun>0)
})
test('every dog rides with equivalent reach, every circuit has a complete line, opponents, trial and shortcut',()=>{
 assert.equal(dogs.length,12);assert.equal(tracks.length,16)
 const times=dogs.map((_,i)=>run(0,i,true).me.finish)
 assert.equal(new Set(times).size,1)
 for(let i=0;i<tracks.length;i++){
  const r=run(i),t=run(i,1,true)
  assert.ok(r.me.finish>78&&r.me.finish<150,tracks[i][1])
  assert.ok(r.me.launches&&r.me.rings&&r.me.cut>=0&&r.field.slice(1).some(d=>d.cut>=0),tracks[i][1])
  assert.ok(t.me.finish&&t.field.length===1&&t.me.item===-1)
  const c=r.course
  for(let j=0;j<c.length;j++){
   assert.ok(Math.abs(c.turn(j,1))*.5*c.width(j)<.8,tracks[i][1]+' kerb folds at '+j)
  }
  const jump=new Race(c,1,true)
  const [q,x]=c.ramps[1]
  jump.tick=0
  Object.assign(jump.me,{s:q-.05,x,v:27})
  jump.step(neutral(),defaults)
  assert.ok(jump.me.y>0&&jump.me.cut===0)
  for(let j=0;j<125;j++)jump.step(neutral(),defaults)
  assert.equal(jump.me.y,0)
  const safe=new Race(c,1,true)
  safe.tick=0;Object.assign(safe.me,{s:q-.05,x:-x,v:27})
  safe.step(neutral(),defaults)
  assert.equal(safe.me.y,0);assert.equal(safe.me.cut,-1)
 }
 assert.deepEqual([1,2,3,4,5,6].map(medal),[3,2,2,1,1,1])
 assert.deepEqual([1,1.1,1.2].map(v=>trialMedal(0,target(0)*v)),[3,2,1])
})

test('moving gates use the same clock for AI and players, including the electric fast lane',()=>{
 for(const id of moving){
  const c=new Course(id)
  for(const who of [0,1]){
   const race=new Race(c),d=race.field[who]
   race.tick=60;Object.assign(d,{s:c.feature-.05,v:27,x:hazardX(1,id)})
   race.step(neutral(),defaults)
   assert.equal(d.feature,0)
   assert.ok(id===14?d.boost>0:d.stun>0,tracks[id][1])
  }
 }
})
test('draft boost only pays after leaving a rival and expires before another payout',()=>{
 const r=new Race(new Course(0)),d=r.me
 r.tick=100
 Object.assign(d,{s:10,x:0,draft:45})
 r.step(neutral(),defaults)
 assert.ok(d.boost&&d.slip>d.boost)
 const v=d.boost
 d.draft=45
 r.step(neutral(),defaults)
 assert.equal(d.boost,v-1)
})

test('Sunset Bay rewards a clean line, then a drift, without changing rival pace by rank',()=>{
 const trials=[0,1,2].map(skill=>{
  const r=new Race(new Course(0),1)
  while(!r.me.finish&&r.tick<10000){
   const k=skill?drive(r):neutral()
   if(skill<2)k.a=0
   r.step(k,defaults)
  }
  return r
 })
 const [idle,line,drift]=trials
 assert.ok(idle.me.finish>line.me.finish&&line.me.finish>drift.me.finish+2)
 assert.ok(idle.place>line.place&&drift.place<line.place)
 assert.ok(drift.me.launches>0&&drift.me.rings>0)
})
