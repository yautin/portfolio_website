import {test} from 'node:test'
import assert from 'node:assert/strict'
import {neutral} from '../packages/input/controls'
import {chapters} from '../packages/last-lantern/chapters'
import {Journey} from '../packages/last-lantern/journey'
import {Stage} from '../packages/last-lantern/plan'
import {Follow} from '../packages/last-lantern/art/camera'
import {DT} from '../packages/platform/math'
import {visit,traverse,Walker} from './walker'

test('all stages are winnable with gold or without the memory in either assist mode',()=>{
  assert.equal(chapters.length,12)
  for(const assist of [true,false])for(const seek of [true,false]){
    for(let i=0;i<chapters.length;i++){
      const {won,g,falls,memory,s,parries}=traverse(i,assist,seek,assist?43:26)
      const label=chapters[i].name+' ('+s+' s)'
      assert.equal(won,true,label)
      assert.equal(falls,0,label)
      assert.equal(memory,seek,label)
      assert.equal(g.result().medal,seek?3:2,label)
      assert.ok(g.stage.gates.every(gate=>gate.opened),label)
      if(i%4===3)assert.equal(g.elite?.hp,0,label)
      if(i===11){
        assert.equal(g.elite?.phase,2)
        assert.ok(parries>0)
      }
    }
  }
})
test('a dash early during a long recall grants a usable second leap',()=>{
  const {won,memory,log}=traverse(9)
  const link=log.findIndex(t=>t.includes(' link '))
  assert.ok(won&&memory&&link>0)
  assert.ok(log[link+1].includes(' jump '))
  assert.ok(log[link+2].includes(' memory '))
})
test('a time trial adds three seconds for revival and stops on contact with the bell',()=>{
  const stage=new Stage(0).roof(643).roof(1047,123).memory(660).close()
  const g=new Journey({...visit(),trial:true},()=>{},stage)
  const move=(right:number,a=0)=>g.step({...neutral(),right,a},{assist:false})
  for(let i=0;i<860&&!g.cost;i++)move(1)
  assert.equal(g.cost,3)
  assert.equal(g.falls,5)
  assert.equal(g.deaths,1)
  for(let i=0;i<490&&!g.ending;i++)move(1,+(g.p.x>596))
  const t=g.elapsed
  assert.equal(t,g.ticks*DT+3)
  for(let i=0;i<90;i++)move(0)
  assert.ok(g.won)
  assert.equal(g.result().trialTime,t)
  assert.equal(g.elapsed,t)
})
test('toggling assist preserves the spent health reserve',()=>{
  const g=new Journey(visit(),()=>{})
  g.step(neutral(),{assist:true})
  assert.equal(g.p.hp,8)
  g.p.hp=2
  for(let i=0;i<3;i++){
    g.step(neutral(),{assist:false})
    assert.equal(g.p.hp,1)
    g.step(neutral(),{assist:true})
    assert.equal(g.p.hp,2)
  }
})
test('the keeper remains inside the frame on wind ascents and high drops',()=>{
  for(const [width,height] of [[320,568],[667,375],[2560,1080],[3440,980]]){
    for(const stage of [2,9,10]){
      const g=new Journey(visit(stage),()=>{})
      const rig=new Follow()
      rig.size({width,height,ratio:1,low:false,reduce:false})
      rig.tick(g,true)
      const w=new Walker()
      for(let i=0;i<10000&&!g.won;i++){
        g.step(w.choose(g),{assist:false})
        rig.tick(g)
        assert.ok(g.p.y-102>=rig.y+rig.height*.17)
        assert.ok(g.p.y<rig.y+rig.height*.84)
      }
      assert.ok(g.won)
    }
  }
})
