import {test} from 'node:test'
import assert from 'node:assert/strict'
import {defaults,drive,run,testDrive} from './drive'
import {neutral,axis} from '../packages/input/controls'
import {Race} from '../packages/after-midnight/physics'
import {courses} from '../packages/after-midnight/routes'
import {Clock,time,DT} from '../packages/platform/math'

test('input dead zone and lap formatting at rollovers',()=>{
  assert.equal(axis(.1,.13),0)
  assert.equal(axis(-1,.13),-1)
  assert.equal(time(59.9999),'1:00.00')
})
test('changing render cadence leaves the fixed simulation unchanged',()=>{
  const results=[30,60,120].map(hz=>{
    const clock=new Clock()
    const race=new Race(testDrive(),()=>{})
    for(let i=0;i<=40*hz;i++)clock.advance(1000*i/hz,()=>race.step(drive(race),defaults))
    clock.reset()
    clock.advance(10000000,()=>assert.fail('ran during pause'))
    return [race.ticks,race.hud(),race.car]
  })
  assert.deepEqual(results[0],results[1])
  assert.deepEqual(results[1],results[2])
})
test('handbrake enters a controlled slide, opposite lock catches the tail and releases grip',()=>{
  const r=new Race(testDrive(),()=>{})
  const keys={...neutral(),up:1}
  for(let i=0;i<4.8/DT;i++)r.step(keys,defaults)
  for(let i=0;i<.5/DT;i++)r.step({...keys,left:1,a:1},defaults)
  assert.ok(r.drifting&&r.car.yaw<-.2)
  for(let i=0;i<.3/DT;i++)r.step({...keys,right:1},defaults)
  for(let i=0;i<.42/DT;i++)r.step(keys,defaults)
  assert.ok(!r.drifting&&Math.abs(r.car.yaw)<.09)
  assert.equal(r.crashCount,0)
  for(let i=0;i<1.6/DT;i++)r.step({...keys,right:1},defaults)
  assert.ok(r.crashCount>0)
  assert.ok(r.car.speed>0)
  assert.equal(r.combo,1)
  for(let i=0;i<.7/DT;i++)r.step({...keys,left:1},defaults)
  assert.ok(Math.abs(r.car.u)<6)
})
test('driving events have a reachable win and the assist never wins unattended',()=>{
  for(const i of courses.keys())for(const chassis of [0,1,2]){
    const outcome=run(i,'slide',chassis)
    assert.ok(outcome.medal>0,JSON.stringify(outcome))
    assert.equal(run(i,'untouched',chassis).medal,0)
  }
})
