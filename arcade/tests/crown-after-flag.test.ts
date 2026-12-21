import assert from 'node:assert/strict'
import {test} from 'node:test'
import {axis,neutral} from '../packages/input/controls'
import {Engine,type Report} from '../packages/platform/engine'
import {defaultPrefs} from '../packages/platform/settings'
import type {Result,Session} from '../packages/platform/types'
import {AfterFlag,rollTime} from '../packages/long-dog-grand-prix/crown/after-flag'
import {Kingdom,lane} from '../packages/long-dog-grand-prix/crown/course'
import {machines} from '../packages/long-dog-grand-prix/crown/fleet'
import {create} from '../packages/long-dog-grand-prix/crown'
import {Race,laps} from '../packages/long-dog-grand-prix/crown/race'
import {trace} from './crownPilot'

function checkRun(race:Race,place:number,fine=false){
 const tick=race.tick,result=race.result(),flag=new AfterFlag(race)
 const initial=flag.standings(),archive=structuredClone(initial)
 assert.equal(result.place,place)
 assert.equal(flag.origin,tick/60)
 assert.equal(initial[place-1].time,result.time)
 assert.ok(initial.slice(place).every(r=>r.time===0))
 const first=flag.at(0)[0].s
 if(fine){
  assert.equal(flag.advance(0),false)
  for(let frame=1;frame<30*rollTime;frame++)flag.advance(frame/30)
 }
 assert.ok(flag.advance(rollTime))
 assert.deepEqual(initial,archive)
 assert.deepEqual(race.result(),result)
 const order=flag.standings()
 assert.equal(order.length,6)
 assert.equal(new Set(order.map(x=>x.rider)).size,6)
 assert.equal(new Set(order.map(x=>x.model)).size,6)
 assert.deepEqual(order.slice(0,place),archive.slice(0,place))
 for(const [i,row] of order.entries()){
  const kart=race.field[row.id]
  assert.equal(row.model,race.vehicles[row.id])
  assert.equal(row.rider,row.id?machines[row.model].owner:race.rider)
  assert.equal(row.time,kart.finish)
  assert.ok(row.time>(order[i-1]?.time??0))
  assert.equal(kart.gates,race.course.posts.length*laps)
 }
 if(place>1){
  const ahead=order[place-2]
  assert.deepEqual(result.kingdom!.ahead,{id:ahead.id,gap:result.time-ahead.time})
 }
 // Coasting follows the road, including the seam between lap three and
 // the opening straight. Frozen samples and a respawn both fail this check.
 let prev=first
 for(let i=1;i<=rollTime*10;i++){
  const frame=flag.at(i/10)[0],p=race.course.at(frame.s)
  assert.ok(frame.s>prev&&frame.s-prev<5.4)
  assert.ok(Math.abs(lane(p,frame.x,frame.z))<p.width)
  assert.ok(frame.speed>0&&!frame.plunge)
  prev=frame.s
 }
 assert.ok(prev-first>35)
 assert.equal(flag.at(-1)[0].s,first)
 assert.equal(flag.at(90)[0].s,prev)
 const settled=race.tick
 const strip=[0,.013,2.173,6.31,11.986,12].map(t=>flag.at(t))
 for(const t of [12,0,4.42,1,60])assert.ok(flag.advance(t))
 assert.equal(race.tick,settled)
 assert.deepEqual(flag.standings(),order)
 return {order,strip}
}

test('an item reaching the line late cannot stun, spin or spend the shield of a finisher',()=>{
 const race=new Race(new Kingdom(),0,false)
 const [first,live]=race.field
 first.finish=141.23
 first.speed=live.speed=18
 first.shield=2
 assert.equal(first.hit(3,-1),false)
 assert.equal(first.shield,2)
 first.shield=0
 assert.equal(first.hit(3,-1,true),false)
 assert.deepEqual([first.speed,first.pushX,first.pushZ,first.stun,first.spinOut,first.safety],[18,0,0,0,0,0])
 assert.equal(live.hit(3,-1,true),true)
 assert.ok(live.speed<18&&live.spinOut>0)
})

test('a late rival still finishes after the 12s coast, independent of playback cadence',()=>{
 assert.equal(rollTime,12)
 const immediate=checkRun(trace().race,1)
 assert.ok(immediate.order.at(-1)!.time-immediate.order[0].time>rollTime)
 assert.deepEqual(checkRun(trace().race,1,true),immediate)
})

test('expert podium and last-place runs keep their original finish, splits and rival gaps',()=>{
 checkRun(trace(0,false,true,8,true,4).race,3)
 checkRun(trace(2,false,true,22,true,8,'race',1).race,6)
})

test('ties break by seat and a timed out rival stays unclassified without a fabricated finish',()=>{
 const race=new Race(new Kingdom(),0,false)
 race.tick=8200
 // Two simultaneous finishers. The others are still on lap one and
 // cannot complete the course within the one-minute classification cap.
 for(const d of race.field.slice(0,2)){
  d.move(d.goal+d.id,d.id?2:-2)
  d.gates=race.course.posts.length*laps
  d.finish=136.5
  d.speed=20
 }
 race.field[2].move(5,-2)
 race.field[3].move(5,2)
 race.field[3].nose=race.field[2].nose
 const flag=new AfterFlag(race)
 assert.deepEqual(flag.standings().slice(0,4).map(r=>r.id),[0,1,2,3])
 assert.ok(flag.advance(rollTime))
 const order=flag.standings()
 assert.deepEqual(order.map(r=>r.time),[136.5,136.5,0,0,0,0])
 assert.deepEqual(order.slice(0,2).map(r=>r.id),[0,1])
 for(let i=3;i<order.length;i++)assert.ok(race.field[order[i-1].id].nose>=race.field[order[i].id].nose)
 assert.ok(flag.advance(120))
 assert.equal(race.tick,8200+60*60)
})

// Run the engine's actual win and late-order callbacks without starting
// browser event listeners, audio, requestAnimationFrame or a WebGL display.
function notifications(session:Session){
 const reports:Report[]=[],records:Result[]=[]
 let saves=0
 const host=Object.assign(Object.create(Engine.prototype),{
  controls:{reset(){}},session:{...session,async saveReplay(){saves++}},
  notify:{state:(r:Report)=>reports.push(r),record:(r:Result)=>records.push(r)}
 }) as {change(mode:'won'):void;finishFrame(seconds:number):void}
 return {host,reports,records,saves:()=>saves}
}

function play({inputs,race}:ReturnType<typeof trace>,reduce:boolean){
 const prefs=defaultPrefs(false,reduce),keys=neutral(),events:string[]=[]
 const session=create({id:'long-dog-grand-prix',level:0,vehicle:race.vehicles[0],rider:race.rider,paint:+race.pro,
  kingdom:true,trial:race.trial,ghost:false,profile:'after-flag'},event=>events.push(event))
 try{
  session.resize({width:390,height:844,ratio:1,low:false,reduce})
  for(const [v,up,down,a,b] of inputs){
   const turn=axis(.86*v+Math.sign(v)*.14,.14)
   session.step({...keys,up,down,a,b,right:Math.max(turn,0),left:Math.max(-turn,0)},prefs)
  }
  assert.equal(session.status(),'won')
  assert.equal(session.celebrationDuration,rollTime)
  const {host,reports,records,saves}=notifications(session)
  host.change('won')
  const original=structuredClone(session.result()),before=events.length
  assert.equal(original.time,race.me.finish)
  assert.equal(original.place,race.me.place)
  for(const t of [0,.1,rollTime,7,0,rollTime])host.finishFrame(t)
  assert.equal(events.length,before)
  assert.deepEqual(records,[original])
  const classified=structuredClone(session.result())
  if(race.trial){
   assert.equal(reports.length,1)
   assert.deepEqual(classified,race.result())
   assert.equal(classified.trialTime,original.time)
  }else{
   assert.equal(original.place,2)
   assert.ok(original.kingdom!.order!.some(x=>!x.time))
   assert.equal(reports.length,2)
   const flag=new AfterFlag(race)
   flag.advance(rollTime)
   assert.deepEqual(classified,{...original,kingdom:{...original.kingdom,order:flag.standings(),classified:true}})
   assert.deepEqual(reports[1].result,classified)
   assert.equal(classified.kingdom!.order![1].rider,race.rider)
  }
  session.replay!()
  assert.ok(session.watching!())
  for(let i=0;i<=inputs.length&&session.status()==='playing';i++)session.step(keys,prefs)
  assert.equal(session.status(),'won')
  assert.ok(Math.abs(session.hud().time-original.time)<1/60)
  host.change('won')
  assert.equal(reports.at(-1)!.replay,true)
  for(const t of [0,rollTime,1])host.finishFrame(t)
  assert.deepEqual(session.result(),classified)
  assert.deepEqual(records,[original])
  assert.equal(saves(),1)
 }finally{session.destroy()}
}

test('reduced motion with a borrowed kart publishes one final order and records the result once',()=>{
 play(trace(0,false,false,22,true,4,'race',3),true)
})

test('solo time trials archive the original crossing and replay without a second save',()=>{
 play(trace(2,true,false,8,true,0,'race',4),false)
})
