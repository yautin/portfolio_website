import {test} from 'node:test'
import assert from 'node:assert/strict'
import type {Rack} from '../packages/audio/rack'
import {neutral} from '../packages/input/controls'
import {DT} from '../packages/platform/math'
import {defaultPrefs} from '../packages/platform/settings'
import type {DriverCue,SoundFrame} from '../packages/platform/types'
import {Kingdom,court,courtLedges,ledges} from '../packages/long-dog-grand-prix/crown/course'
import {Race} from '../packages/long-dog-grand-prix/crown/race'
import {signals} from '../packages/long-dog-grand-prix/crown/score-cues'
import {Motor,gas} from '../packages/long-dog-grand-prix/crown/drive'

// Record the requests at the actual instrument boundary. This checks event
// ordering independently of Web Audio rendering and device volume.
type Sound={type:string;pitch:number;t:number;duration:number;bus?:string;pan?:number}
function take(sampleRate=44100){
 const events:Sound[]=[]
 const rack:Pick<Rack,'note'|'tone'|'hiss'>&{ctx:{sampleRate:number}}={
  ctx:{sampleRate},
  note:(pitch,t,duration,_level,p)=>events.push({type:'note',pitch,t,duration,bus:p?.bus,pan:p?.pan}),
  tone:(pitch,t,duration,_level,p)=>events.push({type:'tone',pitch,t,duration,bus:p?.bus,pan:p?.pan}),
  hiss:(pitch,t,duration,_level,_q,p)=>events.push({type:'noise',pitch,t,duration,bus:p?.bus,pan:p?.pan})
 }
 const play=signals(rack as Rack)
 return (event:DriverCue,t:number,pan=0,frame:SoundFrame={area:0,energy:1,gas:1,skid:1})=>{
  events.length=0
  play(event,t,pan,frame)
  return events.slice()
 }
}

test('Crownpaw drift chimes climb even when a concurrent turbo has maxed out the energy meter',()=>{
 const cue=take()
 const notes:number[]=[]
 let time=0
 const kart=new Motor(0,(event,pan)=>{
  const output=cue(event,time,pan)
  if(event==='link'){
   assert.ok((output[0].pan||0)>0)
   notes.push(output[0].pitch)
  }
 })
 kart.speed=32
 for(let i=0;i<180;i++){
  time+=1/60
  kart.advance({...gas,drift:true,turn:1})
 }
 assert.equal(notes.length,3)
 assert.ok(notes[0]<notes[1]&&notes[1]<notes[2])
 cue('gate',time+.3,-.4)
 const reset=cue('link',time+1,-.35)
 assert.equal(reset[0].pitch,notes[0])
 assert.ok((reset[0].pan||0)<0)
})

test('Crownpaw launch and ring signals handle overlapping boosts and missed rings',()=>{
 const cue=take()
 assert.ok(cue('dash',1).length)
 assert.deepEqual(cue('boost',1),[])
 const first=cue('light',1.7)[0].pitch
 const second=cue('light',2.5)[0].pitch
 assert.ok(second>first)
 assert.equal(cue('light',4.1)[0].pitch,first)
 assert.ok(cue('land',4.5).length)
 assert.ok(cue('boost',4.5).length)
})

test('Crownpaw splashes follow the open edge and leave room for the rescue chime',()=>{
 const road=new Kingdom(),prefs=defaultPrefs(false)
 for(const via of [undefined,court]){
  const [a,b]=via?courtLedges:ledges[0]
  const s=(a+b)/2
  const {lo,hi}=road.bounds(road.at(s),via)
  const cue=take(),splash:Sound[]=[],rescue:Sound[]=[]
  let t=0
  const race=new Race(road,0,true,(event,pan)=>{
   const sounds=cue(event,t,pan)
   if(event==='stumble')splash.push(...sounds)
   if(event==='warn')rescue.push(...sounds)
  })
  race.tick=0
  race.me.move(s,via?hi+1:lo-1,via)
  race.me.speed=18
  race.me.gates=road.posts.filter(g=>g<race.me.nose).length
  for(let i=0;i<60;i++){
   t=i*DT
   race.step(neutral(),prefs,gas)
  }
  assert.ok(splash.length&&rescue.length)
  assert.ok(splash.every(sound=>Math.sign(sound.pan||0)===(via?1:-1)))
  assert.ok(splash.some(sound=>sound.type==='noise'&&sound.t>splash[0].t+.4))
  assert.ok(splash.every(sound=>sound.t+sound.duration<rescue[0].t))
 }
})

test('Crownpaw feedback stays on the effects bus and noise starts under its gain envelope',()=>{
 const events:DriverCue[]=['count','go','menu','block','cast','strike','pass','near','gate','link','boost',
  'jump','land','dash','light','scrape','hit','stumble','warn','bell','win','lose']
 for(const rate of [44100,48000]){
  const cue=take(rate)
  for(const [i,event] of events.entries()){
   const calls=cue(event,i*15/154+.006)
   assert.ok(calls.length,event)
   for(const call of calls){
    assert.equal(call.bus,'fx',event)
    if(call.type==='noise'){
     const at=call.t*rate
     assert.equal(Math.round(at),Math.ceil(at),event)
    }
   }
  }
 }
})
