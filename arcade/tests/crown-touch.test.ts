import {test} from 'node:test'
import assert from 'node:assert/strict'
import {time} from '../packages/platform/math'
import {Input,neutral,axis} from '../packages/input/controls'
import {anchor,deflect} from '../packages/input/stick'
import {title} from '../packages/long-dog-grand-prix/crown/info'
import {defaultPrefs,preferences} from '../packages/platform/settings'

test('input dead zone and lap formatting at rollovers',()=>{
 assert.equal(axis(.1,.13),0);assert.equal(axis(-1,.13),-1);assert.equal(time(59.9999),'1:00.00')
})

test('steering stays relative to touchdown through long sweeps and reversals',()=>{
 for(const width of [320,375,390,430,768,1024]){
  const base=anchor(84,201,width)
  const start={...base}
  const turn=(dx:number,dy=0)=>deflect(base,84+dx,201+dy,.14).turn
  assert.equal(turn(0),0)
  assert.equal(turn(3,190),0,'vertical reach must not steer')
  const fine=turn(12),bend=turn(22)
  assert.ok(fine>0&&fine<bend&&bend<1)
  assert.equal(turn(-22),-bend)
  assert.equal(turn(220,-190),1)
  assert.deepEqual(base,start)
  assert.equal(turn(220-base.reach),1,'partial return still holds full lock')
  assert.equal(turn(22,190),bend)
  assert.equal(turn(0,-190),0)
  assert.equal(turn(-80,190),-1)
  assert.equal(turn(-12),-fine)
  assert.equal(turn(0),0)
  assert.deepEqual(base,start)
 }
})

test('the knob stays inside its circular travel without sacrificing horizontal steering',()=>{
 for(const width of [320,390,768]){
  const base=anchor(83.5,201.25,width)
  const {x,y,reach}=base
  for(const dx of [-220,-reach*.98,-12,0,12,reach*.98,220]){
   const horizontal=deflect(base,x+dx,y,.14)
   assert.ok(Math.abs(horizontal.dx-Math.max(-reach,Math.min(reach,dx)))<1e-9)
   for(const dy of [-190,0,8,190]){
    const knob=deflect(base,x+dx,y+dy,.14)
    assert.ok(Math.hypot(knob.dx,knob.dy)<=reach+1e-9)
    assert.equal(knob.dx,horizontal.dx)
    assert.equal(knob.turn,horizontal.turn)
    if(Math.abs(dx)<=12&&dy===8)assert.equal(knob.dy,dy)
   }
  }
 }
})

test('a fresh touch gets its own centre, with short left travel near the bezel',()=>{
 const edge=anchor(14,70,320)
 assert.equal(deflect(edge,200,240,.14).turn,1)
 assert.equal(deflect(edge,2,70,.14).turn,-1)
 assert.equal(deflect(edge,14,70,.14).turn,0)
 const next=anchor(99,70,390)
 assert.deepEqual(deflect(next,99,70,.14),{dx:0,dy:0,turn:0})
 assert.equal(deflect(next,110,70,.38).turn,0)
 assert.ok(deflect(next,110,70,.14).turn>0)
})

test('one steering thumb coexists with item, drift and brake fingers and releases independently',t=>{
 const events=new EventTarget()
 const old=Object.getOwnPropertyDescriptor(globalThis,'window')
 Object.defineProperty(globalThis,'window',{value:events,configurable:true})
 t.after(()=>{if(old)Object.defineProperty(globalThis,'window',old);else Reflect.deleteProperty(globalThis,'window')})
 const controls=new Input(title,defaultPrefs(true),()=>{})
 t.after(()=>controls.destroy())
 controls.steer(8,1)
 controls.active=true
 assert.deepEqual(controls.read(),neutral())
 controls.steer(8,.4)
 controls.steer(9,-.7)
 controls.press(12,'a')
 controls.press(15,'b')
 assert.deepEqual(controls.read(),{...neutral(),right:.4,a:1,b:1,tapB:true})
 controls.release({pointerId:15})
 assert.deepEqual(controls.read(),{...neutral(),right:.4,a:1})
 controls.press(13,'a')
 assert.equal(controls.cancelFinger(12),undefined)
 controls.press(15,'b')
 assert.equal(controls.cancelFinger(15),'b')
 assert.deepEqual(controls.read(),{...neutral(),right:.4,a:1})
 assert.equal(controls.cancelFinger(13),'a')
 assert.deepEqual(controls.read(),{...neutral(),right:.4})
 controls.press(12,'a')
 controls.steer(8,-.78)
 controls.press(15,'down')
 assert.deepEqual(controls.read(),{...neutral(),left:.78,a:1,down:1})
 events.dispatchEvent(Object.assign(new Event('pointercancel'),{pointerId:8}))
 assert.deepEqual(controls.read(),{...neutral(),a:1,down:1})
 controls.steer(14,1)
 events.dispatchEvent(new Event('blur'))
 assert.deepEqual(controls.read(),neutral())
 controls.steer(18,-.1)
 controls.reset()
 assert.deepEqual(controls.read(),neutral())
})

test('older settings get the floating wheel and the arrow preference survives a round trip',()=>{
 assert.equal(preferences({touch:true}).steering,'stick')
 const p={...defaultPrefs(true),steering:'buttons'}
 assert.equal(preferences(JSON.parse(JSON.stringify(p))).steering,'buttons')
 assert.equal(preferences({...p,steering:'other'}).steering,'stick')
})
