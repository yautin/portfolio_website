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

test('touch steering is analogue, starts at rest and follows a long sweep',()=>{
 for(const width of [320,375,390,430,768,1024]){
  const base=anchor(84,201,width)
  const turn=(dx:number,dy=0)=>deflect(base,84+dx,201+dy,.14).turn
  assert.equal(turn(0),0)
  assert.equal(turn(3,190),0,'vertical reach must not steer')
  const fine=turn(12),bend=turn(22)
  assert.ok(fine>0&&fine<bend&&bend<1)
  assert.equal(turn(-22),-bend)
  assert.equal(turn(220),1)
  assert.equal(base.x,304-base.reach)
  assert.equal(turn(220-base.reach),0)
  assert.equal(turn(220-2*base.reach),-1)
 }
 const edge=anchor(14,70,320)
 assert.equal(deflect(edge,2,70,.14).turn,-1)
 assert.equal(deflect(anchor(99,70,390),110,70,.38).turn,0)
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
