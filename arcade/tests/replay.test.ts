import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Race} from '../packages/after-midnight/physics'
import {Tape,lookUp,routeKey} from '../packages/after-midnight/replay'
import {defaults,drive,testDrive} from './drive'
import {midnight} from '../packages/after-midnight/meta'
import {bind,binding,defaultPrefs,preferences} from '../packages/platform/settings'

test('replay remains exact across steering and assist changes',()=>{
  const tape=new Tape()
  const game=new Race(testDrive(),()=>{})
  const replay=new Race(testDrive(),()=>{})
  const prefs={...defaults}
  let frames=0
  while(game.state==='playing'){
    const n=game.ticks
    prefs.assist=n>1800&&n<2800
    prefs.sensitivity=n>3600?.91:1
    const input=drive(game)
    tape.add(input,prefs)
    game.step(input,prefs)
    tape.record(game.ticks,game.car)
    frames++
  }
  for(let i=0;i<frames;i++){
    const {controls,prefs}=tape.input(i)
    replay.step(controls,prefs)
  }
  assert.deepEqual(game.result(),replay.result())
  assert.deepEqual(game.car,replay.car)
  assert.equal(game.state,'won')
  const samples=tape.export(game.track.length,game.elapsed)
  const pos=lookUp(samples,103.8)!
  assert.ok(pos.s>lookUp(samples,100)!.s&&pos.s<lookUp(samples,104)!.s)
  assert.equal(lookUp(samples,-3),undefined)
  assert.equal(lookUp(samples,43002),undefined)
  assert.ok(samples.poses.byteLength<64000)
  assert.notEqual(routeKey(testDrive()),routeKey({...testDrive(),profile:'neighbour'}))
})
test('conflicting keys swap cleanly and reserved keys stay reserved',()=>{
  const prefs=bind(midnight,defaultPrefs(),'left','KeyD')
  assert.equal(binding(midnight,prefs,'left'),'KeyD')
  assert.equal(binding(midnight,prefs,'right'),'KeyA')
  assert.equal(bind(midnight,prefs,'b','KeyP'),prefs)
  assert.equal(bind(midnight,prefs,'a','Escape'),prefs)
  const bad=preferences({audio:{music:2.4,mute:'yes'},sensitivity:0,quality:'huge'})
  assert.equal(bad.audio.music,1)
  assert.equal(bad.audio.mute,false)
  assert.equal(bad.quality,'auto')
  assert.equal(bad.sensitivity,.55)
})
