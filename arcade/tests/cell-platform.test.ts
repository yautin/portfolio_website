import assert from 'node:assert/strict'
import test from 'node:test'
import {sentinels} from '../packages/cell-sentinels/meta'
import {title as derby} from '../packages/long-dog-grand-prix/crown/info'
import {lantern} from '../packages/last-lantern/meta'
import {actions,bind,binding,defaultPrefs,preferences} from '../packages/platform/settings'
import {Engine,type Report} from '../packages/platform/engine'
import type {Controls,Launch,Result,Session} from '../packages/platform/types'

test('Cell controls support remapping and keep the other games’ keys intact',()=>{
  const defaults=defaultPrefs()
  assert.deepEqual(actions.map(a=>binding(sentinels,defaults,a)),[
    'KeyA','KeyD','KeyW','KeyS','Space','KeyX','KeyC','ShiftLeft'
  ])
  const existing=bind(derby,bind(lantern,defaults,'b','KeyQ'),'a','KeyJ')
  const changed=bind(sentinels,existing,'a','KeyC')
  const restored=preferences(JSON.parse(JSON.stringify(changed)))
  assert.equal(binding(sentinels,restored,'a'),'KeyC')
  assert.equal(binding(sentinels,restored,'c'),'Space')
  assert.equal(binding(derby,restored,'a'),'KeyJ')
  assert.equal(binding(lantern,restored,'b'),'KeyQ')
  assert.equal(bind(sentinels,restored,'d','KeyP'),restored)
  assert.equal(bind(sentinels,restored,'c','Escape'),restored)
})

test('wave retries reset the clock, reuse one loop and record only the win',async t=>{
  const frames=new Map<number,FrameRequestCallback>()
  const pad={connected:true,index:0,axes:[0,-.57],buttons:[]}
  let serial=0
  // Drive the real Engine and Input with a manual display clock.
  const globals={
    window:new EventTarget(),document:new EventTarget(),
    navigator:{getGamepads:()=>[pad]},
    ResizeObserver:class {observe(){} disconnect(){}},
    requestAnimationFrame(fn:FrameRequestCallback){frames.set(++serial,fn);return serial},
    cancelAnimationFrame(n:number){frames.delete(n)}
  }
  for(const [name,value] of Object.entries(globals)){
    const old=Object.getOwnPropertyDescriptor(globalThis,name)
    t.after(()=>{if(old)Object.defineProperty(globalThis,name,old);else Reflect.deleteProperty(globalThis,name)})
    Object.defineProperty(globalThis,name,{value,configurable:true})
  }
  function frame(ms:number){
    assert.equal(frames.size,1)
    const [id,fn]=[...frames][0]
    frames.delete(id)
    fn(ms)
  }
  const reports:Report[]=[],saved:Result[]=[],steps:Controls[]=[]
  let mode:ReturnType<Session['status']>='playing',ready=false,retries=0
  const session:Session={
    async mount(){},resize(){},step(keys){steps.push(keys)},render(){},destroy(){},
    status:()=>mode,sound:()=>({area:1,energy:0}),hud:()=>assert.fail('Cell uses its event-driven HUD'),
    result:()=>({time:135,score:710,medal:mode==='won'?2:0}),
    restart(){mode='playing';ready=false},
    canRetryWave:()=>ready,retryWave(){mode='playing';retries++}
  }
  const game={...sentinels,load:async()=>({create:()=>session,score:()=>assert.fail('No audio device')})}
  const launch:Launch={id:game.id,profile:'guest',level:0,vehicle:0,paint:0,trial:false,ghost:false}
  const host=Object.assign(new EventTarget(),{clientWidth:0,clientHeight:0,replaceChildren(){}})
  const engine=new Engine(game,launch,host as HTMLElement,defaultPrefs(),null,{
    state:r=>reports.push(r),record:r=>saved.push(r),hud(){},progress(){},warning(){}
  })
  await engine.load()
  frame(0)
  frame(17)
  assert.ok(Math.abs(steps[0].up-.5)<1e-6)
  engine.pause()
  engine.retryWave()
  assert.equal(frames.size,0)
  assert.equal(retries,0)
  engine.resume()
  frame(5000)
  assert.equal(steps.length,1,'paused time must not advance the battle')
  ready=true
  engine.pause()
  assert.equal(reports.at(-1)?.waveRetry,true)
  engine.retryWave()
  engine.retryWave()
  assert.equal(retries,1)
  frame(7000)
  assert.equal(steps.length,1)
  mode='lost'
  frame(7017)
  assert.equal(frames.size,0)
  assert.equal(reports.at(-1)?.waveRetry,true)
  assert.equal(saved.length,0)
  engine.retryWave()
  frame(8000)
  assert.equal(retries,2)
  mode='won'
  frame(8017)
  engine.retryWave()
  assert.equal(retries,2)
  assert.equal(frames.size,0)
  assert.deepEqual(saved,[session.result()])
  engine.restart()
  assert.equal(frames.size,1)
  engine.destroy()
  assert.equal(frames.size,0)
})
