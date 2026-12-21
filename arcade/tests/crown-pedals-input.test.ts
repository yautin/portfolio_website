import assert from 'node:assert/strict'
import {test,type TestContext} from 'node:test'
import {Input,neutral} from '../packages/input/controls'
import {title} from '../packages/long-dog-grand-prix/crown/info'
import {Kingdom} from '../packages/long-dog-grand-prix/crown/course'
import {Race} from '../packages/long-dog-grand-prix/crown/race'
import {lantern} from '../packages/last-lantern/meta'
import {sentinels} from '../packages/cell-sentinels/meta'
import {actions,autoThrottle,bind,binding,defaultPrefs,preferences} from '../packages/platform/settings'

function rig(t:TestContext,game=title,prefs=defaultPrefs(),loading=false){
 const events=new EventTarget()
 const buttons=Array.from({length:16},()=>({value:0,pressed:false}))
 const pad={connected:false,index:0,axes:[0,0],buttons}
 const globals={window:events,navigator:{getGamepads:()=>[pad]},HTMLElement:class {}}
 for(const [name,value] of Object.entries(globals)){
  const old=Object.getOwnPropertyDescriptor(globalThis,name)
  Object.defineProperty(globalThis,name,{value,configurable:true})
  t.after(()=>{if(old)Object.defineProperty(globalThis,name,old);else Reflect.deleteProperty(globalThis,name)})
 }
 const input=new Input(game,prefs,()=>{})
 t.after(()=>input.destroy())
 if(!loading)input.active=true
 const key=(code:string,down=true,repeat=false)=>events.dispatchEvent(
  Object.assign(new Event(down?'keydown':'keyup',{cancelable:true}),{code,repeat}))
 const tap=(code:string)=>{key(code);key(code,false)}
 return {input,key,tap,pad,events}
}

test('auto-accelerate depends on touch controls, including for older desktop saves',()=>{
 assert.equal(autoThrottle(defaultPrefs()),false)
 assert.equal(autoThrottle(defaultPrefs(true)),true)
 const desktop=preferences({derby:true,touch:false,throttle:true})
 assert.equal(desktop.throttle,true)
 assert.equal(autoThrottle(desktop),false)
 assert.equal(autoThrottle({...desktop,touch:true}),true)
 assert.equal(autoThrottle(preferences({derby:true,touch:true,throttle:false})),false)
})

test('the first countdown picks up held pedals but no taps, repeats or menu actions',t=>{
 const prefs=bind(title,defaultPrefs(),'up','KeyI')
 const {input,key,tap}=rig(t,title,prefs,true)
 tap('KeyS')
 key('ArrowDown',true,true)
 key('KeyW')
 key('KeyR')
 key('Space')
 key('KeyE')
 key('KeyI')
 key('KeyH')
 assert.deepEqual(input.read(),neutral())
 input.active=true
 assert.deepEqual(input.read(),{...neutral(),up:1,gasKey:true,d:1})
 key('KeyI',false)
 key('KeyH',false)
 assert.deepEqual(input.read(),neutral())
 input.active=false
 key('ArrowDown')
 input.active=true
 assert.deepEqual(input.read(),neutral(),'keys pressed on pause must not drive on resume')
})

test('a pedal released before the start, a blur or a cancelled load cannot launch the kart',t=>{
 const {input,key,events}=rig(t,title,defaultPrefs(),true)
 key('ArrowUp')
 key('ArrowUp',false)
 key('KeyS')
 events.dispatchEvent(new Event('blur'))
 input.active=true
 assert.deepEqual(input.read(),neutral())
 key('KeyW')
 input.active=false
 input.active=true
 assert.deepEqual(input.read(),neutral())
})

test('keyboard throttle, brake and reverse have independent levels and taps',t=>{
 assert.deepEqual(title.controls.up,['Throttle / dive','KeyW','Gas'])
 assert.deepEqual(title.controls.down,['Reverse / flare','KeyS','Brake'])
 assert.deepEqual(title.controls.d,['Brake','KeyH','Brake'])
 const {input,key,tap,events}=rig(t)
 for(const code of ['KeyW','ArrowUp','KeyH','KeyS','ArrowDown']){
  const expected=code==='KeyH'?{d:1}:code==='KeyW'||code==='ArrowUp'?{up:1,gasKey:true}:{down:1,reverseKey:true}
  const edge=expected.up?{tapUp:true}:expected.down?{tapDown:true}:{}
  assert.equal(key(code),false)
  assert.deepEqual(input.read(),{...neutral(),...expected,...edge})
  assert.deepEqual(input.read(),{...neutral(),...expected})
  key(code,false)
  assert.deepEqual(input.read(),neutral())
  tap(code)
  assert.deepEqual(input.read(),{...neutral(),...expected,...edge})
  assert.deepEqual(input.read(),neutral())
 }
 key('KeyS');key('ArrowDown');key('KeyH');key('KeyS',false)
 assert.deepEqual(input.read(),{...neutral(),d:1,down:1,reverseKey:true,tapDown:true})
 key('ArrowDown',false);key('ArrowDown',true,true)
 assert.deepEqual(input.read(),{...neutral(),d:1})
 tap('KeyS');tap('KeyW')
 events.dispatchEvent(new Event('blur'))
 assert.deepEqual(input.read(),neutral())
})

test('remapping S to brake keeps the arrow alias and transfers immediate reverse to H',t=>{
 const prefs=preferences(bind(title,bind(title,defaultPrefs(),'d','KeyS'),'up','KeyG'))
 const {input,tap}=rig(t,title,prefs)
 tap('KeyS')
 assert.deepEqual(input.read(),{...neutral(),d:1})
 for(const code of ['KeyH','ArrowDown']){
  tap(code)
  assert.deepEqual(input.read(),{...neutral(),down:1,reverseKey:true,tapDown:true})
 }
 tap('KeyW')
 assert.deepEqual(input.read(),neutral())
 for(const code of ['KeyG','ArrowUp']){
  tap(code)
  assert.deepEqual(input.read(),{...neutral(),up:1,gasKey:true,tapUp:true})
 }
})

test('legacy R and H assignments keep distinct fallback keys through remaps and reloads',()=>{
 const old=preferences({bindings:{[title.id]:{a:'KeyR',left:'Space',b:'KeyH',up:'KeyE'}}})
 const keys=(p:ReturnType<typeof defaultPrefs>)=>actions.map(a=>binding(title,p,a))
 assert.deepEqual(keys(old),['Space','KeyD','KeyE','KeyS','KeyR','KeyH','KeyA','KeyW'])
 const edit=bind(title,bind(title,old,'a','KeyJ'),'b','KeyK')
 assert.deepEqual(keys(preferences(JSON.parse(JSON.stringify(edit)))),
  ['Space','KeyD','KeyE','KeyS','KeyJ','KeyK','KeyA','KeyW'])
 const chained=preferences({bindings:{[title.id]:{c:'KeyH',down:'KeyR'}}})
 assert.equal(binding(title,chained,'d'),'KeyS')
 const swap=bind(title,chained,'d','KeyH')
 assert.equal(binding(title,swap,'c'),'KeyS')
 assert.equal(binding(title,swap,'d'),'KeyH')
 assert.equal(binding(title,swap,'down'),'KeyR')
 assert.equal(new Set(keys(swap)).size,actions.length)
})

test('a quick release and re-press changes wing controls even between physics samples',t=>{
 const {input,key}=rig(t)
 const road=new Kingdom(),race=new Race(road,0,true),d=race.me
 race.tick=0
 d.move(road.launch-4,-3)
 d.gates=road.posts.filter(g=>g<d.nose).length
 d.speed=32
 const step=()=>race.step(input.read(),input.prefs)
 key('KeyW')
 for(let i=0;i<30;i++)step()
 assert.ok(d.wing)
 assert.equal(d.throttle,0)
 key('ArrowUp')
 key('KeyW',false)
 step()
 assert.equal(d.throttle,0,'switching aliases without releasing the pedal keeps level flight')
 key('ArrowUp',false)
 key('KeyW')
 step()
 assert.equal(d.throttle,1)
 key('KeyW',false)
 key('KeyS')
 for(let i=0;i<350&&d.wing;i++)step()
 assert.equal(d.airborne,false)
 step()
 assert.equal(d.brake,0,'lift does not brake on touchdown')
 key('KeyS',false)
 key('ArrowDown')
 step()
 assert.equal(d.brake,1)
})

test('touch Brake and gamepad LT retain their shared level without keyboard reverse',t=>{
 const {input,pad,tap,key}=rig(t,title,defaultPrefs(true))
 input.press(1,'down')
 assert.deepEqual(input.read(),{...neutral(),down:1})
 tap('KeyS')
 assert.deepEqual(input.read(),{...neutral(),down:1,reverseKey:true,tapDown:true})
 assert.deepEqual(input.read(),{...neutral(),down:1})
 tap('ArrowDown')
 input.cancelFinger(1)
 assert.deepEqual(input.read(),{...neutral(),down:1,reverseKey:true,tapDown:true})
 assert.deepEqual(input.read(),neutral())
 input.press(2,'down');input.release({pointerId:2})
 assert.deepEqual(input.read(),{...neutral(),down:1})
 input.press(3,'up')
 assert.deepEqual(input.read(),{...neutral(),up:1})
 tap('ArrowUp')
 assert.deepEqual(input.read(),{...neutral(),up:1,gasKey:true,tapUp:true})
 assert.deepEqual(input.read(),{...neutral(),up:1})
 input.release({pointerId:3})
 pad.connected=true
 pad.buttons[6].value=.62
 pad.buttons[7].value=.31
 pad.buttons[3].value=1
 assert.deepEqual(input.read(),{...neutral(),down:.62,up:.31,d:1})
 tap('KeyW')
 assert.deepEqual(input.read(),{...neutral(),down:.62,up:1,d:1,gasKey:true,tapUp:true})
 key('KeyS')
 assert.deepEqual(input.read(),{...neutral(),down:1,up:.31,d:1,reverseKey:true,tapDown:true})
 key('KeyS',false)
 pad.buttons[13].value=1
 assert.deepEqual(input.read(),{...neutral(),down:1,up:.31,d:1})
})

test('Cell Sentinels cursor down stays a direction and H remains free',t=>{
 const {input,tap}=rig(t,sentinels)
 tap('KeyH')
 assert.deepEqual(input.read(),neutral())
 for(const key of ['KeyS','ArrowDown']){
  tap(key)
  assert.deepEqual(input.read(),{...neutral(),down:1})
 }
})

test('Last Lantern still uses K for its light and ignores Crownpaw pedals',t=>{
 const {input,tap}=rig(t,lantern)
 tap('ArrowDown');tap('KeyS');tap('KeyH')
 assert.deepEqual(input.read(),neutral())
 tap('KeyK')
 assert.deepEqual(input.read(),{...neutral(),d:1})
})
