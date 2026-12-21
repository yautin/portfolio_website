import {test} from 'node:test'
import assert from 'node:assert/strict'
import {hz,type Rack} from '../packages/audio/rack'
import {neutral} from '../packages/input/controls'
import {DT} from '../packages/platform/math'
import {defaultPrefs} from '../packages/platform/settings'
import type {DriverCue,SoundFrame} from '../packages/platform/types'
import {machines} from '../packages/long-dog-grand-prix/crown/fleet'
import {Film} from '../packages/long-dog-grand-prix/crown/film'
import {Kingdom} from '../packages/long-dog-grand-prix/crown/course'
import {Race,crateLanes} from '../packages/long-dog-grand-prix/crown/race'
import {signals} from '../packages/long-dog-grand-prix/crown/score-cues'

// Capture the pitched voices at the rack boundary, independently of
// browser output gain, compressor state and the background arrangement.
function record(){
 const voices:{start:number;end:number;freq:number;level:number;pan:number;wave?:string}[]=[]
 const tone:Rack['tone']=(freq,t,d,level,p)=>voices.push({start:t,end:t+d,freq,level,pan:p?.pan??0,wave:p?.tone})
 const note:Rack['note']=(key,...args)=>tone(hz(key),...args)
 const rack:Pick<Rack,'tone'|'note'|'hiss'>&{ctx:{sampleRate:number}}={ctx:{sampleRate:48000},tone,note,hiss(){}}
 const play=signals(rack as Rack)
 return (cue:DriverCue,t:number,pan=0,frame:SoundFrame={area:0,energy:0})=>{
  voices.length=0
  play(cue,t,pan,frame)
  return voices.slice()
 }
}

const course=new Kingdom(),prefs=defaultPrefs(false)

test('the three grid lights sound on separate ticks and the green light answers an octave higher',()=>{
 const play=record()
 const lights:{cue:DriverCue;tick:number;pitch:number}[]=[]
 const race=new Race(course,0,false,cue=>{
  const t=(race.tick-start)*DT
  const calls=play(cue,t)
  const whistle=calls.find(v=>v.wave==='breath')
  assert.ok(whistle&&whistle.start===t)
  if(cue==='count')assert.ok(calls.every(v=>v.end<t+43*DT))
  lights.push({cue,tick:race.tick,pitch:whistle.freq})
 })
 const start=race.tick
 while(race.tick<0)race.step(neutral(),prefs)
 assert.deepEqual(lights.map(l=>l.cue),['count','count','count','go'])
 assert.deepEqual(lights.map(l=>l.tick),[-129,-86,-43,0])
 const pitch=lights[0].pitch
 assert.deepEqual(lights.map(l=>l.pitch),[pitch,pitch,pitch,2*pitch])
})

test('one claimed crystal breaks on contact and scatters a short stereo chime, never in a trial',()=>{
 for(const trial of [false,true]){
  const play=record()
  let pops=0
  const race=new Race(course,0,trial,cue=>{
   if(cue!=='menu')return
   const t=race.tick*DT
   const voices=play(cue,t)
   assert.ok(voices.some(v=>v.start===t))
   assert.ok(voices.every(v=>v.end<t+.5))
   const glass=voices.filter(v=>v.wave==='glass')
   assert.ok(glass.some(v=>v.pan<0)&&glass.some(v=>v.pan>0))
   pops++
  })
  race.tick=0
  for(const lane of crateLanes){
   race.me.move(course.crates[0],lane)
   race.step(neutral(),prefs)
  }
  assert.equal(pops,trial?0:1)
 }
})

test('drifting just after a pickup leaves space for its chime without losing the contact thump',()=>{
 const play=record()
 play('menu',1)
 const close=play('gate',1.05,.4),clear=play('gate',2.2,.4)
 const peak=(take:typeof close,wave:string)=>Math.max(...take.filter(v=>v.wave===wave).map(v=>v.level))
 assert.ok(peak(close,'bass')>0)
 assert.equal(peak(close,'bass'),peak(clear,'bass'))
 assert.ok(peak(close,'breath')>0&&peak(close,'breath')<peak(clear,'breath'))
})

test('borrowed gliders keep their own launch gestures with a shared attack and resolution',()=>{
 const colours=new Set<string>()
 for(const [model,{owner}] of machines.entries()){
  const race=new Race(course,model,false,undefined,false,(owner+1)%machines.length)
  const play=record(),frame=race.sound()
  assert.equal(frame.model,model)
  const voices=play('dash',1,0,frame)
  assert.ok(voices.some(v=>v.start===1))
  assert.ok(voices.some(v=>v.start>1.18&&v.freq===hz(81)))
  assert.ok(voices.every(v=>v.end<1.8))
  colours.add(JSON.stringify(voices))
 }
 assert.equal(colours.size,machines.length)
})

test('a short jump silences tyre contact in the live pass and recorded pose without deploying the glider',()=>{
 const race=new Race(course,4,false),film=new Film()
 race.tick=0
 assert.equal(race.sound().roadContact,1)
 race.me.jump(7)
 for(let i=0;i<5;i++)race.me.surface(race.me.ground)
 film.push(race)
 const pose=film.at(0).frames[0]
 for(const frame of [race.sound(),race.sound(pose)]){
  assert.equal(frame.model,4)
  assert.equal(frame.rpm,0)
  assert.equal(frame.roadContact,0)
 }
 for(let i=0;i<56;i++)race.me.surface(race.me.ground)
 assert.equal(race.sound().roadContact,1)
})

test('each item launch and hit has a different short, audible signature',()=>{
 const play=record()
 const signatures=new Set<string>()
 for(const cue of ['boost','block','cast','strike','skip','swift','royal','delivered'] as const){
  const voices=play(cue,1)
  assert.ok(voices.some(v=>v.level>.07&&v.start<1.02),cue)
  assert.ok(voices.every(v=>Number.isFinite(v.freq)&&v.start>=1&&v.end<2.3),cue)
  signatures.add(JSON.stringify(voices.map(v=>[v.start,v.freq,v.wave])))
 }
 assert.equal(signatures.size,8)
})

test('a straight Skip has no phantom rebounds and close banks pan to the curb',()=>{
 const play=record()
 assert.ok(play('skip',1).every(v=>v.start<1.02))
 const left=play('ricochet',1.4,-.76)
 assert.equal(play('ricochet',1.41,.76).length,0)
 const right=play('ricochet',1.63,.76)
 assert.equal(left.length,2)
 assert.ok(left.every(v=>v.pan===-.76&&v.end<1.54))
 assert.equal(right.length,2)
 assert.ok(right.every(v=>v.pan===.76&&v.end<1.77))
 assert.notEqual(left[0].freq,right[0].freq)
})

test('flight, homing and diving threats have distinct, bounded cues',()=>{
 const play=record()
 const launch=play('gale',1)
 const dive=play('incoming',3)
 const mail=play('flutter',6,-.4)
 assert.equal(launch.length,2)
 assert.equal(dive.length,6)
 assert.ok(dive.every(v=>v.start>=3&&v.end<3.85))
 assert.equal(mail.length,2)
 assert.ok(mail.every(v=>v.end<6.31&&v.pan===-.4))
 assert.equal(play('flutter',6.05).length,0)
 assert.equal(play('flutter',6.6).length,2)
})
