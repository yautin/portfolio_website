import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Journey} from '../packages/last-lantern/journey'
import {Stage,crosses} from '../packages/last-lantern/plan'
import {Clock} from '../packages/platform/math'
import {neutral} from '../packages/input/controls'
import {visit,Walker,traverse} from './walker'

const roof=()=>new Stage(0).roof(840).roof(1200,149).memory(660)
function rehearsal(s:Stage,...args:[boolean?]){
  const audio:string[]=[]
  const j=new Journey(visit(),e=>audio.push(e),s.close())
  const step=(keys:Partial<ReturnType<typeof neutral>>,frames=1)=>{
    for(let i=0;i<frames;i++)j.step({...neutral(),...keys},{assist:!!args[0]})
  }
  return {j,p:j.p,step,audio}
}

test('a tap controls jump height and a press before landing jumps again',()=>{
  const jump=(held:number)=>{
    const {step,p}=rehearsal(roof())
    step({a:1},held)
    step({},25-held)
    return p.y
  }
  assert.ok(jump(25)<-150)
  assert.ok(jump(1)>-120&&jump(1)<-75)
  const {p,step}=rehearsal(roof())
  step({a:1},40);step({},6);step({a:1},7)
  assert.ok(p.vy<-550)
})
test('coyote jump is available on the edge but expires above the pit',()=>{
  for(const [delay,air] of [[4,true],[11,false]] as const){
    const {p,step}=rehearsal(roof())
    while(p.grounded)step({right:1})
    step({},delay)
    step({a:1})
    assert.equal(p.vy<0,air)
  }
})
test('drop and recall break knots in either direction and a timed dash grants an air step',()=>{
  const {j,step,p,audio}=rehearsal(roof().gate(840,502))
  assert.ok(crosses({x:0,y:0},{x:-200,y:-19},{x:370,y:35},2))
  step({d:1});step({right:1},118);step({right:1,a:1},8);step({d:1})
  for(let t=0;t<185&&j.lamp.mode!=='held';t++)step({a:1,c:+(Math.abs(j.lamp.x-p.x)<152),left:1})
  assert.deepEqual(audio.filter(e=>e==='link'||e==='return'),['return','link'])
  assert.ok(p.airStep&&!p.spent)
  for(const back of [false,true]){
    const {j,p,step}=rehearsal(new Stage(0).roof(1200).memory(350,190).gate(960,600))
    if(back)step({right:1},126)
    step({d:1})
    step(back?{left:1}:{right:1},111)
    step({d:1});step({},44)
    assert.ok(!j.next)
    assert.ok(j.stage.gates[0].knots[0].cut)
    assert.equal(j.lamp.mode,'held')
    assert.equal(p.hp,5)
  }
})
test('swing in the tell window parries a live attack and reflected arrows return',()=>{
  for(const kind of ['mask','archer'] as const){
    const {j,p,step}=rehearsal(new Stage(0).roof(1400).foe(kind==='mask'?386:550,kind).memory(700))
    let hit=false
    for(let i=0;i<200;i++){
      const f=j.foes[0]
      const time=kind==='mask'?f.state==='strike'&&f.progress<.1:j.shots.some(b=>b.x<p.x+96)
      step({b:+(time&&!hit)})
      if(time)hit=true
    }
    assert.ok(hit)
    assert.equal(j.parries,1)
    assert.equal(p.hp,5)
    assert.equal(j.kills,1)
  }
})
test('falling restores a safe footing, exhaustion revives at a bell and assist forgives falls',()=>{
  for(const assist of [true,false]){
    const {j,step,p}=rehearsal(new Stage(0).roof(840).bell(460).roof(1200,243).memory(466),assist)
    for(let fall=1;fall<=5;fall++){
      for(let i=0;i<236&&j.falls<fall;i++)step({right:1})
      assert.equal(j.falls,fall)
      step({},60)
      assert.ok(p.grounded)
    }
    assert.equal(p.hp,assist?8:5)
    assert.equal(j.deaths,assist?0:1)
    if(!assist)assert.equal(p.x,460)
  }
})
test('a full rooftop run including the hidden memory is invariant across cadence and pause',()=>{
  const runs=[30,60,120].map(hz=>{
    const clock=new Clock(),j=new Journey(visit(),()=>{}),bot=new Walker()
    for(let i=0;i<=90*hz&&!j.won;i++){
      clock.advance(1000*i/hz,()=>j.step(bot.choose(j),{assist:false}))
      if(i===17*hz)clock.reset()
    }
    assert.ok(j.won&&j.memory)
    return {result:j.result(),foes:j.kills,falls:j.falls}
  })
  assert.deepEqual(runs[0],runs[1])
  assert.deepEqual(runs[1],runs[2])
  const straight=traverse(0,false,false)
  assert.ok(straight.won&&!straight.memory)
})

test('a misplaced light at the end of a roof can still pass the binding backwards',()=>{
  const {j,p,step}=rehearsal(new Stage(0).roof(1550).memory(720).gate(920,515))
  step({right:1},231)
  assert.equal(p.x,880)
  assert.equal(j.hud().caption,'lost')
  step({d:1})
  assert.equal(j.hud().caption,'back')
  step({left:1},106)
  assert.equal(j.hud().caption,'draw')
  step({d:1});step({},40)
  assert.equal(j.next,undefined)
  assert.equal(j.lamp.mode,'held')
})
