import assert from 'node:assert/strict'
import {test} from 'node:test'
import {neutral} from '../packages/input/controls'
import {defaultPrefs} from '../packages/platform/settings'
import {canopy,Kingdom,takeoff} from '../packages/long-dog-grand-prix/crown/course'
import {create} from '../packages/long-dog-grand-prix/crown/index'
import {Race} from '../packages/long-dog-grand-prix/crown/race'

const road=new Kingdom(),desktop=defaultPrefs(),touch=defaultPrefs(true)
const idle=neutral(),gas={...idle,up:1,gasKey:true},reverse={...idle,down:1,reverseKey:true}
const stop={...idle,d:1},both={...gas,down:1,reverseKey:true}
function start(speed=0,s=10,lane=0,trial=true){
 const race=new Race(road,0,trial),d=race.me
 race.tick=0
 d.move(s,lane)
 d.gates=road.posts.filter(g=>g<s+1.5).length
 d.speed=speed
 return race
}

test('manual acceleration, coasting and recovery follow the driver, even with an old auto setting',()=>{
 for(const prefs of [{...desktop,throttle:true},{...touch,throttle:false}]){
  const r=start(),d=r.me
  d.tilt=-.5
  r.step(idle,prefs)
  assert.equal(d.speed,0)
  for(let i=0;i<90;i++)r.step(idle,prefs)
  assert.equal(d.speed,0)
  for(let i=0;i<60;i++)r.step(gas,prefs)
  const speed=d.speed
  assert.ok(speed>10)
  r.step(idle,prefs)
  assert.ok(d.speed>speed-.3&&d.speed<speed)
  r.step({...idle,c:1},prefs)
  assert.equal(d.mistakes,1)
  for(let i=0;i<90;i++)r.step(idle,prefs)
  assert.equal(d.speed,0)
  r.step({...gas,c:1},prefs)
  assert.ok(d.speed>=13)
 }
 const automatic=start()
 automatic.step({...idle,c:1},touch)
 assert.ok(automatic.me.speed>=13)
})

test('keyboard reverse starts immediately at rest and brakes through zero before changing direction',()=>{
 const r=start(),d=r.me
 r.step(reverse,desktop)
 assert.ok(d.speed<0&&d.reverse)
 for(let i=0;i<60;i++)r.step(reverse,desktop)
 assert.equal(d.speed,-8)
 r.step(idle,desktop)
 assert.ok(d.speed<0&&d.speed>-8)
 for(let i=0;i<60;i++)r.step(gas,desktop)
 assert.ok(d.speed>0&&!d.reverse)
 for(let i=0;i<60&&d.speed>0;i++){
  const before=d.speed
  r.step(reverse,desktop)
  assert.ok(d.speed>=0&&d.speed<before)
 }
 assert.equal(d.speed,0)
 r.step(reverse,desktop)
 assert.ok(d.speed<0)
})

test('brake wins over either pedal and opposing keys hold a stop in both directions',()=>{
 for(const keys of [stop,{...gas,d:1},{...reverse,d:1},{...both,d:1},both]){
  for(const speed of [-8,0,32]){
   const r=start(speed),d=r.me
   d.reverse=speed<0
   d.boost=2
   for(let i=0;i<180;i++){
    const before=d.speed
    r.step(keys,desktop)
    if(before===0)assert.equal(d.speed,0)
    else assert.ok(Math.abs(d.speed)<Math.abs(before)&&d.speed*before>=0)
    assert.equal(d.reverse,false)
    assert.equal(d.throttle,0)
    assert.equal(d.brake,1)
    assert.equal(d.boost,0)
   }
   assert.equal(d.speed,0)
   r.step(idle,desktop)
   assert.equal(d.speed,0)
  }
 }
})

test('braking overrides new speed awards and a parked Crown waits for the driver',()=>{
 const pad=road.pads.find(p=>p.kind==='turbo')!
 const turbo=start(24,takeoff(pad)-.1,pad.d)
 const roof=start(24,canopy.start-.1,4)
 const item=start(24,20,0,false)
 item.me.token=1
 const tow=start(24,20,0,false)
 tow.me.tow=.1;tow.me.slipstream=.5
 for(const r of [turbo,roof,item,tow]){
  r.step({...stop,b:1},desktop)
  assert.ok(r.me.speed<24)
  assert.equal(r.me.boost,0)
 }
 assert.equal(turbo.me.lastPad,road.pads.indexOf(pad))
 assert.equal(roof.me.via,canopy)
 assert.equal(item.me.token,1)
 const r=start(24),d=r.me
 d.crown=3.5
 for(let i=0;i<60;i++)r.step(stop,desktop)
 r.step(idle,desktop)
 for(let i=0;i<60;i++)r.step({...idle,up:.01},desktop)
 assert.ok(d.crown>0)
 assert.equal(d.speed,0)
 r.step(gas,desktop)
 assert.ok(d.speed>0&&d.boost>0)
})

test('resting triggers cannot move a parked kart on a slope or change glide pitch',()=>{
 const resting={...idle,up:.03,down:.01}
 const parked=start(0,1695),{x,z}=parked.me
 for(let i=0;i<120;i++)parked.step(resting,desktop)
 assert.equal(parked.me.x,x)
 assert.equal(parked.me.z,z)
 assert.equal(parked.me.speed,0)
 assert.equal(parked.human(resting,touch).gas,1)
 const flight=start(32,road.launch-4,-3)
 for(let i=0;i<30;i++)flight.step(gas,desktop)
 assert.ok(flight.me.wing)
 assert.equal(flight.human(resting,desktop).gas,0)
 assert.equal(flight.human({...idle,up:.25},desktop).gas,.25)
})

test('touch brake and controller trigger retain the hold delay and a cancelled pedal needs release',()=>{
 const shared={...idle,down:1}
 for(const prefs of [touch,desktop]){
  const r=start()
  for(let i=0;i<26;i++)r.step(shared,prefs)
  assert.equal(r.me.speed,0)
  for(let i=0;i<3;i++)r.step(shared,prefs)
  assert.ok(r.me.speed<0)
 }
 for(const held of [stop,reverse,{...gas,d:1},both]){
  const r=start()
  r.cancel()
  for(let i=0;i<40;i++)r.step(held,desktop)
  assert.equal(r.me.speed,0)
  assert.equal(r.me.brake,0)
  r.step(idle,desktop)
  r.step(held,desktop)
  assert.equal(r.me.brake,1)
 }
})

test('a fresh pedal after a countdown pause works on Go without reviving a held pedal',()=>{
 for(const [prefs,keys] of [[desktop,reverse],[desktop,{...gas,d:1}],[touch,{...idle,down:1}]] as const){
  for(const released of [false,true]){
   const r=new Race(road,0,true)
   r.step(keys,prefs)
   r.cancel()
   r.step(released?idle:keys,prefs)
   while(r.tick<0)r.step(keys,prefs)
   assert.equal(r.me.speed,0)
   r.step(keys,prefs)
   assert.equal(r.me.locked,!released)
   assert.equal(r.me.brake,released?1:0)
   for(let i=0;i<60;i++)r.step(keys,prefs)
   if(!released||keys.d)assert.equal(r.me.speed,0)
   else assert.ok(r.me.speed<0)
  }
 }
})

test('losing a drift finger leaves the other thumb braking and reversing without a wrong-way warning',t=>{
 const session=create({id:'long-dog-grand-prix',level:0,kingdom:true,vehicle:0,trial:true,profile:'guest',paint:0,ghost:false},()=>{})
 t.after(()=>session.destroy())
 for(let i=0;i<200;i++)session.step(idle,touch)
 assert.ok(session.hud().speed!>0)
 for(let i=0;i<20;i++)session.step({...idle,down:1,a:1},touch)
 session.cancel?.('a')
 for(let i=0;i<60;i++)session.step({...idle,down:1},touch)
 const hud=session.hud()
 assert.ok(hud.speed!<0)
 assert.equal(hud.kingdom?.wrong,false)
})

test('a held keyboard accelerator glides level until re-pressed, and flare stays separate on landing',()=>{
 const r=start(32,road.launch-4,-3),d=r.me
 for(let i=0;i<30;i++)r.step(gas,desktop)
 assert.ok(d.wing)
 assert.equal(d.throttle,0)
 r.step(idle,desktop)
 r.step(gas,desktop)
 assert.equal(d.throttle,1)
 for(let i=0;i<350&&d.wing;i++)r.step(reverse,desktop)
 assert.ok(!d.airborne&&d.brake>0)
 for(let i=0;i<12;i++)r.step(reverse,desktop)
 assert.equal(d.brake,0)
 assert.ok(d.speed>25)
 r.step(idle,desktop)
 r.step(reverse,desktop)
 assert.equal(d.brake,1)
 for(const prefs of [desktop,touch]){
  const pad=start(32,road.launch-4,-3)
  for(let i=0;i<30;i++)pad.step({...idle,up:.65},prefs)
  assert.ok(pad.me.wing)
  assert.equal(pad.me.throttle,.65)
 }
})
