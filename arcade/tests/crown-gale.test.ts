import assert from 'node:assert/strict'
import {test} from 'node:test'
import {neutral} from '../packages/input/controls'
import {DT} from '../packages/platform/math'
import {defaultPrefs} from '../packages/platform/settings'
import {Kingdom} from '../packages/long-dog-grand-prix/crown/course'
import {advanceShot,galeRadius,galeTicket,galeWarning,launchShot} from '../packages/long-dog-grand-prix/crown/parcels'
import {order,Race} from '../packages/long-dog-grand-prix/crown/race'
import {controller} from './crownPilot'

const c=new Kingdom(),prefs=defaultPrefs()
const rank=(r:Race)=>r.field.slice().sort(order).forEach((d,i)=>{d.place=i+1})
const step=(r:Race,press=false)=>r.step({...neutral(),b:+press},prefs)

test('the independent Gale ticket stays close to 1 in 240 across seeds and all six seats on seed 2939',()=>{
 for(let id=0;id<6;id++){
  let seeds=0,pickups=0
  for(let i=0;i<120000;i++){
   if(galeTicket(i,2254,4,id))seeds++
   if(galeTicket(2939,1200+i%9001,i%30,id))pickups++
  }
  for(const wins of [seeds,pickups])assert.ok(wins>400&&wins<600)
 }
})

// Approach the centre orb with known winning tickets. Move the whole grid
// together so eligibility, both reel slots and cooldowns run through step().
function collect(r:Race,tick:number,place=4,gap=85,bank=1,lap=0){
 const at=c.crates[bank]+lap*c.length
 assert.ok(galeTicket(2939,tick,3*bank+1,0))
 for(const d of r.field){
  d.move(at+(!d.id?0:d.id<place?gap-(d.id-1)*6:-6*d.id),0)
  d.gates=Math.floor(d.s/c.length*c.posts.length)
 }
 rank(r)
 r.tick=tick-1
 step(r)
}

test('a winning ticket requires a chase after the opening, never in solo or after a finish',()=>{
 for(const [tick,place,gap,bank] of [[1131,4,85,1],[1417,3,85,1],[1417,4,34,1],[1612,6,85,0]]){
  const r=new Race(c,0,false)
  collect(r,tick,place,gap,bank)
  assert.ok(r.me.token&&r.me.token!==11)
 }
 const finished=new Race(c,0,false)
 finished.field[1].finish=15
 collect(finished,1417)
 assert.notEqual(finished.me.token,11)
 const solo=new Race(c,0,true)
 collect(solo,1417)
 assert.equal(solo.me.token,0)
 assert.equal(solo.shots.length+solo.casts.length,0)
})

test('Gale can occupy either slot once per race and consumes the usual roll for that slot',()=>{
 for(const reserve of [false,true]){
  const win=new Race(c,0,false),regular=new Race(c,0,false)
  if(reserve)win.me.token=regular.me.token=2
  collect(win,1417)
  collect(regular,1417,3)
  assert.equal(reserve?win.me.reserve:win.me.token,11)
  assert.equal(win.random(),regular.random())
  for(const r of [win,regular]){
   r.me.token=2;r.me.reserve=0
   collect(r,1642,4,r===win?85:34,1,1)
  }
  assert.ok(win.me.reserve&&win.me.reserve!==11)
  assert.equal(win.me.reserve,regular.me.reserve)
 }
})

test('an overtake gives the new leader a complete warning, then a lane change saves both drivers',()=>{
 const r=new Race(c,0,false),[owner,first,next]=r.field
 owner.move(5,0);first.move(50,0);next.move(47,-4)
 const q=launchShot(owner,11,0)
 const move=()=>advanceShot(q,c,[next,first,owner])
 for(let i=0;i<60&&q.warning===undefined;i++)assert.equal(move(),undefined)
 assert.equal(q.target,first.id)
 assert.equal(q.warning,galeWarning)
 for(let i=0;i<42;i++)assert.equal(move(),undefined)
 next.move(53,-4)
 assert.equal(move(),undefined)
 assert.equal(q.target,next.id)
 assert.equal(q.warning,undefined)
 for(let i=0;i<20&&q.warning===undefined;i++)assert.equal(move(),undefined)
 assert.equal(q.warning,galeWarning)
 assert.equal(q.aim,-4)
 next.move(53,.25);first.move(51,-4)
 for(let i=1;i<=51;i++){
  assert.equal(move(),undefined)
  assert.equal(q.aim,-4)
  assert.equal(q.life>0,i<51)
 }
 assert.equal(q.warning,0)
})

test('an airborne escape, a finish or the sender taking first ends a dive without a hit',()=>{
 for(const escape of ['air','finish','lead']){
  const r=new Race(c,0,false),[owner,first]=r.field
  owner.move(5,0);first.move(50,0)
  const q=launchShot(owner,11,0)
  for(let i=0;i<60&&q.warning===undefined;i++)advanceShot(q,c,r.field)
  assert.equal(q.warning,galeWarning)
  if(escape==='air')first.airborne=true
  if(escape==='finish')first.finish=1
  if(escape==='lead')owner.move(52,0)
  assert.equal(advanceShot(q,c,r.field),undefined)
  assert.equal(q.life,0)
 }
})

test('a held Gale cannot hit its owner or trap a reserve once first place is decided',()=>{
 for(const reserve of [false,true]){
  const r=new Race(c,0,false),d=r.me
  d.move(30,0);rank(r)
  d.token=reserve?2:11;d.reserve=reserve?11:2
  r.tick=200
  step(r,!reserve)
  assert.equal(d.uses,0)
  if(!reserve)assert.match(r.message,/leader/)
  r.field[1].finish=2
  step(r)
  assert.deepEqual([d.token,d.reserve],reserve?[2,1]:[1,2])
  step(r,true);step(r);step(r,true)
  assert.equal(d.uses,2)
  assert.ok(d.boost>0&&d.shield>0)
  assert.equal(r.shots.length,0)
 }
})

test('only an unguarded Gale hit spins the leader and confirms delivery',()=>{
 for(const defense of ['none','shield','crown'] as const){
  const sounds:string[]=[]
  const r=new Race(c,0,false,e=>sounds.push(e)),[d,target]=r.field
  r.tick=0
  d.move(5,0);d.speed=24;d.token=11
  target.move(18,0);target.speed=18
  if(defense!=='none')target[defense]=3
  rank(r)
  step(r,true)
  assert.ok(sounds.includes('gale'))
  for(let i=0;i<140&&r.shots.length;i++)step(r)
  assert.equal(r.shots.length,0)
  assert.equal(r.casts.filter(c=>c.kind===11&&c.impact).length,1)
  assert.equal(target.shield,0)
  assert.equal(target.spinOut>0,defense==='none')
  assert.equal(sounds.includes('delivered'),defense==='none')
  assert.equal(r.message==='Gale hit the leader!',defense==='none')
 }
})

test('real controller runs include a player reserve, a rival attack and a clean lane dodge',()=>{
 for(const [model,expert,spacing,phase,owner,target,pickup,launch,warning,hit] of [
  [2,true,18,3,0,1,4153,4192,4322,true],
  [1,false,4,0,2,0,7452,7489,7679,true],
  [2,false,7,0,4,0,1638,1675,1843,false]
 ] as const){
  const calls:string[]=[]
  const r=new Race(c,model,false,e=>calls.push(e),expert)
  const drive=controller(r,spacing,true,phase)
  while(r.tick<pickup)drive()
  const sender=r.field[owner],leader=r.field[target]
  assert.equal(owner?sender.token:sender.reserve,11)
  assert.ok(sender.place>=4)
  while(r.tick<launch)drive()
  assert.ok(r.casts.some(c=>c.at===launch&&c.owner===owner&&c.kind===11&&!c.impact))
  while(r.tick<warning)drive()
  const q=r.shots.find(q=>q.kind===11)!
  assert.equal(q.target,target)
  assert.equal(q.warning,galeWarning)
  assert.equal(leader.place,1)
  while(r.tick<warning+Math.round(galeWarning/DT)-1)drive()
  if(hit&&!target)assert.equal(r.message,'Royal boost')
  drive()
  assert.equal(q.warning,0)
  assert.equal(leader.spinOut>0,hit)
  assert.equal(calls.filter(e=>e==='incoming').length,target===0?1:0)
  assert.equal(calls.filter(e=>e==='gale').length,owner===0?1:0)
  if(!hit){
   assert.ok(Math.abs(leader.d-q.aim!)>galeRadius+leader.car.width)
   assert.equal(leader.shield+leader.crown+leader.safety,0)
  }
  if(hit&&!target){
   assert.equal(leader.boost,0)
   for(let i=0;i<32;i++){
    assert.equal(r.message,'Gale hit!')
    drive()
   }
   assert.ok(leader.boost>0)
   assert.equal(r.message,'')
  }
 }
})
