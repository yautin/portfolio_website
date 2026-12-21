import assert from 'node:assert/strict'
import {test} from 'node:test'
import {title} from '../packages/long-dog-grand-prix/crown/info'
import {Input,neutral,axis} from '../packages/input/controls'
import {Clock,DT} from '../packages/platform/math'
import {defaultPrefs} from '../packages/platform/settings'
import {Kingdom,canopy} from '../packages/long-dog-grand-prix/crown/course'
import {Race,recharge} from '../packages/long-dog-grand-prix/crown/race'
import {advanceShot,drawPrize,launchShot} from '../packages/long-dog-grand-prix/crown/parcels'
import {basePrize,charges,prizes,reel,rollTicks} from '../packages/long-dog-grand-prix/crown/reels'

const course=new Kingdom()
const prefs=defaultPrefs()
function start(token=0){
 const sounds:string[]=[]
 const race=new Race(course,0,false,event=>sounds.push(event))
 race.tick=0
 const d=race.me
 d.move(5,0);d.speed=24;d.token=token
 const step=(press=false)=>race.step({...neutral(),b:+press},prefs)
 return {race,d,step,sounds}
}

test('all ten regular items are drawable, with a safe opening and more speed in the back half',()=>{
 assert.equal(prizes.length,12)
 assert.deepEqual(prizes.map((_,id)=>basePrize(id)),[0,1,2,3,4,5,6,7,1,3,5,11])
 assert.deepEqual(prizes.map((_,id)=>charges(id)),[0,1,1,1,1,1,1,1,3,3,3,1])
 const bag=new Set<number>()
 let previous=0
 for(let place=1;place<=6;place++){
  const pool=Array.from({length:100},(_,i)=>drawPrize(place,(i+.5)/100))
  for(const token of pool)bag.add(token)
  const crown=pool.filter(t=>t===7).length
  assert.equal(crown>0,place>3)
  assert.ok(crown<10)
  if(place===1)assert.ok(!pool.includes(6))
  const speed=pool.filter(t=>basePrize(t)===1||t===7).length
  assert.ok(speed>=previous)
  previous=speed
  for(let i=0;i<100;i++)assert.ok([1,2].includes(drawPrize(place,i/100,true)))
 }
 assert.deepEqual([...bag].sort((a,b)=>a-b),[1,2,3,4,5,6,7,8,9,10])
})

test('a real steering line earns a single and a triple at 30, 60 and 144 Hz',()=>{
 const touch=defaultPrefs(true)
 function run(hz:number){
  const r=new Race(course,0,false),d=r.me,clock=new Clock()
  const events:number[][]=[]
  const left=axis(.195,touch.deadzone)
  for(let frame=0;frame<hz*15;frame++)clock.advance(frame*1000/hz,()=>{
   if(r.tick>=711)return
   const press=r.tick>=681&&r.tick<688||[690,696,702].includes(r.tick)
   r.step({...neutral(),left,b:+press},touch)
   if([200,645,681,682,688,691,697,703].includes(r.tick))events.push([r.tick,d.token,d.left,d.reserve,d.uses])
  })
  return events
 }
 const expected=[
  [200,2,1,0,0],[645,2,1,8,0],[681,2,1,8,0],[682,8,3,0,1],
  [688,8,3,0,1],[691,8,2,0,2],[697,8,1,0,3],[703,0,0,0,4]
 ]
 for(const hz of [30,60,144])assert.deepEqual(run(hz),expected)
})

test('a second tap between ticks spends once, repeat and pause lock do not',()=>{
 const {race,d,step}=start(8)
 step(true)
 step(true)
 assert.equal(d.left,2)
 const tap={...neutral(),b:1,tapB:true}
 race.step(tap,prefs)
 step(true)
 assert.equal(d.left,1)
 d.locked=true
 race.step(tap,prefs)
 assert.equal(d.left,1)
 step()
 step(true)
 assert.equal(d.left,0)
 assert.equal(d.uses,3)
})

test('a controller press after a keyboard tap uses the next charge even without a neutral tick',t=>{
 const events=new EventTarget()
 const button={value:0,pressed:false}
 const pad={connected:true,index:0,axes:[0,0],buttons:[{value:0},{value:0},button]}
 for(const [name,value] of Object.entries({window:events,navigator:{getGamepads:()=>[pad]}})){
  const old=Object.getOwnPropertyDescriptor(globalThis,name)
  t.after(()=>{if(old)Object.defineProperty(globalThis,name,old);else Reflect.deleteProperty(globalThis,name)})
  Object.defineProperty(globalThis,name,{value,configurable:true})
 }
 const controls=new Input(title,prefs,()=>{})
 t.after(()=>controls.destroy())
 controls.active=true
 const {race,d}=start(8)
 const step=()=>race.step(controls.read(),prefs)
 events.dispatchEvent(Object.assign(new Event('keydown'),{code:'KeyE'}))
 events.dispatchEvent(Object.assign(new Event('keyup'),{code:'KeyE'}))
 step()
 assert.equal(d.left,2)
 button.pressed=true
 button.value=1
 step()
 assert.equal(d.left,1)
 for(let i=0;i<12;i++)step()
 assert.equal(d.left,1,'holding the button must not auto-fire')
 button.pressed=false
 button.value=0
 step()
 button.pressed=true
 button.value=1
 step()
 assert.equal(d.uses,3)
})

test('a triple stays in its reel through three fresh presses and promotes a running reserve',()=>{
 for(const token of [8,9,10]){
  const {race:r,d,step}=start(token)
  d.reserve=8;d.reserveAt=0
  for(let n=1;n<=3;n++){
   step(true)
   for(let t=0;t<4;t++)step(true)
   assert.equal(d.uses,n)
   if(n<3){
    assert.equal(d.left,3-n)
    assert.equal(d.reserve,8)
    assert.equal(d.promotedAt,-1000)
    assert.equal(reel(token,d.pickedAt,r.tick,d.promotedAt,d.left)?.left,3-n)
   }
   step()
  }
  assert.equal(r.casts.length,3)
  assert.ok(r.casts.every(c=>c.kind===basePrize(token)))
  if(token===9)assert.equal(r.hazards.length,3)
  if(token===10)assert.equal(new Set(r.shots.map(s=>s.id)).size,3)
  assert.equal(d.left,3)
  assert.equal(d.reserve,0)
  assert.equal(d.pickedAt,0)
  assert.equal(d.promotedAt,13)
  while(r.tick<=rollTicks)step(true)
  assert.equal(d.uses,3)
  step();step(true)
  assert.equal(d.uses,4)
  assert.equal(d.left,2)
 }
})

test('each shatter records the incoming velocity, expires in 36 ticks and cannot appear in trials',()=>{
 for(const trial of [false,true]){
  const r=new Race(course,0,trial),d=r.me
  r.tick=0
  d.move(course.crates[0],0);d.speed=25
  const event={k:1,at:1,vx:d.vx,vy:d.vy,vz:d.vz}
  r.step(neutral(),prefs)
  assert.deepEqual(r.breaks,trial?[]:[event])
  assert.equal(r.crates[1],trial?0:1+recharge)
  for(let i=0;i<36;i++)r.step(neutral(),prefs)
  assert.equal(r.breaks.length,0)
  if(trial){
   assert.equal(d.token,0)
   assert.equal(r.casts.length+r.shots.length+r.hazards.length,0)
  }
 }
})

test('Skip travels on its launch bearing, bounces above the road, banks off an edge and expires',()=>{
 const {d}=start()
 d.heading=.52
 const q=launchShot(d,5,0)
 let high=0,low=1
 for(let i=0;i<35;i++){
  advanceShot(q,course,[d])
  const h=q.y-course.level(q.s,q.d).y
  high=Math.max(high,h);low=Math.min(low,h)
  if(q.bounces)break
  assert.equal(q.yaw,d.heading)
 }
 assert.ok(high-low>.27)
 assert.equal(q.bounces,1)
 assert.ok(q.yaw<0)
 assert.ok(q.life>1)
 while(q.life>0)advanceShot(q,course,[d])
 assert.ok(q.age<=2.6+DT)
})

test('Skip flies straight through a bend and uses the remaining distance after a bank on either side',()=>{
 const {d}=start()
 d.move(60,0);d.heading+=.32
 const shot=launchShot(d,5,0)
 for(let i=0;i<50;i++)advanceShot(shot,course,[d])
 assert.equal(shot.bounces,0)
 assert.ok(Math.abs(shot.x-d.x-40*Math.sin(d.heading))<1e-8)
 assert.ok(Math.abs(shot.z-d.z+40*Math.cos(d.heading))<1e-8)
 for(const side of [-1,1]){
  const p=course.at(10)
  d.move(10,side*(p.width-.4))
  d.heading+=side*Math.PI/2
  const q=launchShot(d,5,1)
  advanceShot(q,course,[d])
  assert.equal(q.bounces,1)
  assert.ok(side*Math.sin(q.yaw-p.yaw)<-.99)
  assert.ok(p.width-side*q.d>.8)
 }
})

test('each bank leaves one mark at the curb and plays a local cue on the same tick',()=>{
 for(const side of [-1,1]){
  const {race,d,step,sounds}=start()
  const p=course.at(10)
  d.move(10,side*(p.width-.4))
  d.heading+=side*Math.PI/2
  const q=launchShot(d,5,0)
  race.shots.push(q)
  d.move(5,0)
  step()
  const marks=race.casts.filter(e=>e.bank)
  assert.equal(marks.length,1)
  assert.equal(marks[0].at,race.tick)
  assert.equal(marks[0].yaw,q.yaw)
  assert.ok(Math.hypot(marks[0].x-q.x,marks[0].z-q.z)>.52)
  assert.equal(sounds.filter(s=>s==='ricochet').length,1)
  step()
  assert.equal(race.casts.filter(e=>e.bank).length,1)
  assert.equal(sounds.filter(s=>s==='ricochet').length,1)
 }
})

test('a far ricochet remains in the replay without sounding at the kart',()=>{
 const {race,d,step,sounds}=start()
 d.move(90,course.at(90).width-.4)
 d.heading+=Math.PI/2
 race.shots.push(launchShot(d,5,0))
 d.move(5,0)
 step()
 assert.equal(race.casts.filter(e=>e.bank).length,1)
 assert.equal(sounds.includes('ricochet'),false)
})

test('Swift holds a reachable address across the lap seam and arms before touching a close rival',()=>{
 const {race:r,d}=start()
 const [,lapper,next,other]=r.field
 d.move(course.length-3,0)
 lapper.move(1,0)
 next.move(course.length+12,2)
 other.move(course.length+25,-1)
 const q=launchShot(d,6,0)
 advanceShot(q,course,[d,lapper,other,next])
 assert.equal(q.target,next.id)
 other.move(course.length+8,-1)
 advanceShot(q,course,[other,next,d,lapper])
 assert.equal(q.target,next.id)
 next.wing=true
 advanceShot(q,course,[d,lapper,next,other])
 assert.equal(q.target,other.id)
 d.move(6,0);other.move(7.5,0)
 const close=launchShot(d,6,1)
 for(let i=0;i<9;i++)assert.equal(advanceShot(close,course,[other,d]),undefined)
 assert.equal(advanceShot(close,course,[other,d]),other)
 assert.equal(close.life,0)
 other.move(7.5,6)
 const across=launchShot(d,6,2)
 let hit
 for(let i=0;i<60&&!hit;i++)hit=advanceShot(across,course,[other,d])
 assert.equal(hit,other)
 assert.ok(across.age>.3)
})

test('Swift steers to the nearer driver and cannot strike the canopy from the market',()=>{
 const {race:r,d}=start()
 const [near,far]=r.field.slice(1)
 near.move(23,3);far.move(32,-3)
 const q=launchShot(d,6,0)
 for(let i=0;i<9;i++)assert.equal(advanceShot(q,course,[far,d,near]),undefined)
 assert.ok(q.d>0)
 let hit
 while(q.life>0&&!hit)hit=advanceShot(q,course,[far,d,near])
 assert.equal(hit?.id,near.id)
 d.move(182,0)
 near.move(195,0,canopy)
 const market=launchShot(d,6,1)
 while(market.life>0)assert.equal(advanceShot(market,course,[near,d]),undefined)
 assert.ok(market.age<=2.8+DT)
})

test('a shot pops once on contact. Shields absorb it without a delivery cue',()=>{
 for(const token of [5,6])for(const shield of [false,true]){
  const {race:r,d,step,sounds}=start(token)
  const target=r.field[1]
  target.move(22,0);target.speed=18
  if(shield)target.shield=4
  step(true)
  assert.equal(r.shots.length,1)
  assert.equal(target.stun,0)
  for(let i=0;i<120&&r.shots.length;i++)step()
  assert.equal(r.shots.length,0)
  assert.equal(r.casts.filter(c=>c.impact&&c.owner===d.id).length,1)
  assert.equal(sounds.filter(c=>c==='delivered').length,shield?0:1)
  assert.equal(target.shield,0)
  assert.equal(!!target.stun,!shield)
  assert.ok(sounds.includes(token===5?'skip':'swift'))
  for(let i=0;i<45;i++)step()
  assert.ok(!r.casts.some(c=>c.impact&&c.owner===d.id))
 }
})

test('the Crown protects for 210 ticks, softens grass loss and leaves braking and rescue in control',()=>{
 const {d,step,sounds}=start(7)
 const rocket=start(1)
 step(true);rocket.step(true)
 assert.ok(sounds.includes('royal'))
 assert.ok(d.crown>3&&d.crown<=4)
 assert.equal(d.hit(1.2,0,true),false)
 d.speed=rocket.d.speed=43
 d.offRoad=rocket.d.offRoad=1
 step();rocket.step()
 assert.ok(d.boost>3&&d.speed>rocket.d.speed)
 for(let t=2;t<210;t++)step()
 assert.ok(d.crown>0)
 step()
 assert.equal(d.crown,0)
 assert.ok(d.hit(1.2,0,true))
 const fresh=start(7)
 fresh.step(true)
 const speed=fresh.d.speed
 fresh.race.step({...neutral(),down:1},prefs)
 assert.ok(fresh.d.speed<speed)
 fresh.d.restore()
 assert.equal(fresh.d.crown,0)
 assert.equal(fresh.d.boost,0)
})

test('a computer rival releases between triple shots, and Jam protects its own caster',()=>{
 const {race:r,d,step}=start(3)
 d.move(18,0)
 const rival=r.field[1]
 rival.move(7,0)
 rival.speed=24;rival.token=10;rival.itemTime=1
 const times:number[]=[]
 step(true)
 const jam=r.hazards[0],cast=r.casts.find(e=>e.kind===3)!
 assert.deepEqual([cast.x,cast.y,cast.z],[jam.x,jam.y,jam.z])
 jam.time=6.5
 d.move(jam.s,0)
 assert.equal(d.stun,0)
 for(let i=0;i<600;i++){
  if(r.casts.some(e=>e.at===r.tick&&e.kind===5&&e.owner===rival.id&&!e.impact))times.push(r.tick)
  if(rival.uses>=3)break
  step()
  if(i===0)assert.equal(d.spinOut,0)
 }
 assert.equal(times.length,3)
 assert.ok(times[1]-times[0]>30&&times[2]-times[1]>30)
 assert.ok(rival.uses>=3)
})

test('a rival can slip on Jam after its grace period, or drive through with a Crown',()=>{
 for(const royal of [false,true]){
  const {race:r,d,step}=start(3)
  d.move(40,0)
  step(true)
  const jam=r.hazards[0],rival=r.field[1]
  rival.move(jam.s,0)
  rival.speed=19
  rival.crown=royal?2:0
  step()
  assert.equal(rival.spinOut,0)
  assert.ok(jam.time>6.71)
  jam.time=6.5
  step()
  assert.equal(jam.time,0)
  assert.equal(rival.spinOut>0,!royal)
  step()
  assert.equal(r.hazards.length,0)
 }
})

test('only an approaching letter locked to the local driver gives one shield warning',()=>{
 for(const token of [5,6] as const){
  const {race:r,d,sounds,step}=start()
  d.move(28,0)
  const sender=r.field[1]
  sender.move(5,0);sender.speed=22
  const shot=launchShot(sender,token,42)
  r.shots.push(shot)
  step()
  assert.equal(sounds.includes('flutter'),false)
  for(let i=0;i<130&&r.shots.length;i++){
   const count=sounds.length
   step()
   if(sounds.slice(count).includes('flutter'))d.shield=10
  }
  assert.equal(sounds.filter(e=>e==='flutter').length,token===6?1:0)
  if(token===6){
   assert.equal(shot.target,0)
   assert.ok(sounds.includes('block'))
   assert.equal(d.stun,0)
  }
 }
})
