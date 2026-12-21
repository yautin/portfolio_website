import {test} from 'node:test'
import assert from 'node:assert/strict'
import {cupTable} from '../packages/long-dog-grand-prix/race'
import {derby} from '../packages/long-dog-grand-prix/meta'
import {title as crown} from '../packages/long-dog-grand-prix/crown/info'
import {routeKey} from '../packages/long-dog-grand-prix/replay'
import {standings} from '../packages/long-dog-grand-prix/grid'
import {bind,binding,preferences,defaultPrefs} from '../packages/platform/settings'
import {blank,record,merge,decode,resetBook} from '../packages/platform/book'
import {testDrive} from './drive'
test('cup tiebreaks and points',()=>{
 const scores=cupTable([], [3,1,5,4,0,2],[101,95,106,92,96,99])
 assert.deepEqual(scores.map(d=>d.points),[10,7,5,3,2,1])
 const a=scores[0]
 assert.ok(standings(a,{...a,wins:0,elapsed:1})<0)
 assert.ok(standings(a,{...a,elapsed:100})<0)
 assert.ok(standings(a,{...a,last:2})<0)
})
test('trial, placement and legacy records stay isolated in either merge order',()=>{
 const id=derby.id,l=testDrive()
 const trial=record(blank(),0,{place:1,score:0,time:90,trialTime:90,trialMedal:3,medal:3})
 const finish=record(blank(),0,{place:4,score:3,time:110,medal:1})
 for(const b of [merge(trial,finish),merge(finish,trial)]){
  assert.deepEqual(decode(id,b).results[0],{score:3,time:110,medal:1,trialTime:90,trialMedal:3})
  assert.deepEqual(merge(b,resetBook(b)).results,{})
 }
 assert.equal(new Set([l,{...l,level:1},{...l,profile:'other'},{...l,generation:1}].map(routeKey)).size,4)
 assert.doesNotMatch(routeKey(l),/midnight/)
 let all=blank()
 for(let i=0;i<16;i++)all=record(all,i,merge(trial,finish).results[0])
 assert.ok(new TextEncoder().encode(JSON.stringify(all)).length<16384)
})
test('conflicting keys swap cleanly and reserved keys stay reserved',()=>{
  const prefs=bind(derby,defaultPrefs(),'left','KeyD')
  assert.equal(binding(derby,prefs,'left'),'KeyD')
  assert.equal(binding(derby,prefs,'right'),'KeyA')
  assert.equal(bind(derby,prefs,'b','KeyP'),prefs)
  assert.equal(bind(derby,prefs,'a','Escape'),prefs)
  const bad=preferences({audio:{music:2.4,mute:'yes'},sensitivity:0,quality:'huge'})
  assert.equal(bad.audio.music,1)
  assert.equal(bad.audio.mute,false)
  assert.equal(bad.quality,'auto')
  assert.equal(bad.sensitivity,.55)
})
test('Classic swaps preserve Crownpaw recovery and older R bindings still work',()=>{
  const prefs=bind(derby,defaultPrefs(),'a','KeyR')
  assert.equal(binding(crown,prefs,'a'),'KeyR')
  assert.equal(binding(crown,prefs,'c'),'Space')
  const restore=bind(crown,prefs,'c','KeyR')
  assert.equal(binding(derby,restore,'a'),'Space')
  assert.equal(binding(crown,restore,'c'),'KeyR')

  const older=preferences({bindings:{[derby.id]:{a:'KeyR',left:'Space'}}})
  assert.equal(binding(crown,older,'c'),'KeyA')
  assert.equal(binding(crown,older,'left'),'Space')
  const edited=bind(derby,older,'a','KeyJ')
  assert.equal(binding(crown,edited,'c'),'KeyA')
  assert.equal(binding(crown,edited,'a'),'KeyJ')
})
import {encodeLine,decodeLine,checkpoint,resumeCup,clearLines} from '../packages/long-dog-grand-prix/replay'
import {pose,racer} from '../packages/long-dog-grand-prix/race'
test('ghost compression preserves coordinates, fits a full season and rejects broken records',()=>{
 const frames=Array.from({length:2251},(_,n)=>pose({...racer(0,1),s:n*.9,lean:.63,x:2.4118,v:17.3}))
 const raw=encodeLine({frames,time:150,breed:1})
 assert.ok(raw.length*16*2<5_000_000)
 const result=decodeLine(raw)!
 assert.ok(Math.abs(result.frames[2083].x-2.4118)<.005)
 assert.equal(decodeLine('{"time":2,"breed":19,"frames":[0]}'),undefined)
})
test('cup resumes once per round and is isolated from trials, profiles and resets',()=>{
 const saved=new Map()
 const storage={getItem:(k:string)=>saved.get(k),setItem:(k:string,v:string)=>saved.set(k,v),removeItem:(k:string)=>saved.delete(k)}
 const before=Object.getOwnPropertyDescriptor(globalThis,'localStorage')
 Object.defineProperty(globalThis,'localStorage',{value:storage,configurable:true})
 try{
  const launch={...testDrive(4,2),cup:true}
  const table=cupTable([], [2,1,0,3,4,5],[110,109,102,116,121,133])
  checkpoint({...launch,trial:true},table)
  assert.equal(saved.size,0)
  checkpoint(launch,table);checkpoint(launch,table)
  assert.equal(saved.size,1)
  assert.deepEqual(resumeCup('test',0,4),{level:5,vehicle:2,table})
  assert.equal(resumeCup('test',1,4),undefined)
  assert.equal(resumeCup('other',0,4),undefined)
  checkpoint({...launch,level:7},table)
  assert.equal(saved.size,0)
  clearLines('test',10)
 }finally{
  if(before)Object.defineProperty(globalThis,'localStorage',before)
  else Reflect.deleteProperty(globalThis,'localStorage')
 }
})
