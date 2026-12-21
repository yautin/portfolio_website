import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Clock,DT} from '../packages/platform/math'
import {defaultPrefs} from '../packages/platform/settings'
import {axis,neutral} from '../packages/input/controls'
import type {Launch} from '../packages/platform/types'
import {cars,Motor,gas,spark,wrap} from '../packages/long-dog-grand-prix/crown/drive'
import {Kingdom,locations,mod,offset,rampHeight,takeoff,lip} from '../packages/long-dog-grand-prix/crown/course'
import {Race,Run,laps,checkpoint,order,timeMedal,raceMedal} from '../packages/long-dog-grand-prix/crown/race'
import {Film,photoRivals,expose,decode,loadGhost,sampleGhost,saveGhost} from '../packages/long-dog-grand-prix/crown/film'
import {crownBook,rememberBest,recordKey,cast} from '../packages/long-dog-grand-prix/crown/info'
import {matchingLine} from '../packages/long-dog-grand-prix/crown/recording'
import {trace,photoLine} from './crownPilot'

const road=new Kingdom()
const prefs=defaultPrefs(false)
const start=(s=0,d=0,vehicle=0,trial=true)=>{
 const race=new Race(road,vehicle,trial)
 race.tick=0
 race.me.move(s,d)
 race.me.gates=road.posts.filter(g=>g<s+1.5).length
 race.me.speed=32
 return race
}

test('Crownpaw is continuous over the seam, with eight distinct signed districts and local projection',()=>{
 assert.deepEqual(Object.keys(locations),[...new Set(road.points.map(p=>road.site(p.s)))])
 assert.deepEqual(cast,['Mochi','Pip','Mallow','Biscuit','Sprout','Maple','Bosun'])
 assert.equal(road.posts.length,24)
 assert.ok(road.length>1825&&road.length<1835)
 for(let s=-21;s<road.length+22;s+=3.79){
  const p=road.at(s),q=road.at(s+.5)
  assert.ok(Math.abs(wrap(p.yaw-q.yaw))<.057)
  assert.ok(Math.abs(p.y-q.y)<.24)
  for(const d of [-4,0,4]){
   const loc=offset(p,d)
   assert.ok(Math.abs(road.project(loc.x,loc.z,s+.73)-s)<.14)
  }
 }
 assert.ok(Math.abs(road.sky(road.launch+road.length)-0)<.00001)
 assert.equal(mod(-10,road.length),road.length-10)
})

test('the launch ramp is continuous and its exact lip never falls into the gorge',()=>{
 for(let lap=0;lap<3;lap++)for(const d of [-8,0,8]){
  const lip=road.launch+road.length*lap
  const height=(u:number,top=false)=>road.level(lip+u,d,top).y
  for(let j=-360;j<0;j++){
   assert.ok(Math.abs(height(j*.1)-height((j+1)*.1))<.032)
  }
  assert.ok(Math.abs(height(0)-36.95)<1e-6)
  assert.ok(height(.01)<0)
  assert.equal(height(78),11.6)
  assert.equal(height(78,true),25.2)
 }
})

test('the three bodies differ in acceleration, grip, clearance, rough-road loss and steering response',()=>{
 const motors=cars.map((_,i)=>new Motor(i))
 assert.ok(motors[1].car.width<motors[0].car.width&&motors[0].car.width<motors[2].car.width)
 for(const d of motors)for(let i=0;i<56;i++)d.advance({...gas,turn:1})
 const [kart,bike,atv]=motors
 assert.ok(bike.speed>kart.speed&&kart.speed>atv.speed)
 assert.ok(bike.omega>kart.omega&&kart.omega>atv.omega)
 for(const d of motors){
  d.speed=31;d.offRoad=1
  for(let i=0;i<50;i++)d.advance(gas)
 }
 assert.ok(bike.speed<kart.speed&&kart.speed<atv.speed)
})

test('drifts require a corner, release once, countersteer widens the arc, brake and cancellation never cash in',()=>{
 assert.deepEqual([0,.459,.46,1.059,1.06,1.759,1.76,2.1].map(spark),[0,0,1,1,2,2,3,3])
 for(const turn of [-1,1]){
  const model=()=>{
   const d=new Motor(0)
   d.speed=32
   for(let i=0;i<65;i++)d.advance({...gas,drift:true})
   assert.equal(d.charge,0)
   for(let i=0;i<62;i++)d.advance({...gas,drift:true,turn})
   assert.equal(d.side,turn)
   assert.ok(d.stage>=2)
   return d
  }
  const d=model(),brake=model(),cancel=model()
  for(let i=0;i<12;i++)d.advance({...gas,drift:true,turn:-turn})
  assert.ok(Math.abs(d.omega)<Math.abs(cancel.omega))
  const before=d.speed
  d.advance(gas);d.advance({...gas,turn,drift:true})
  assert.ok(d.speed>before&&d.boost>0)
  assert.equal(d.side,0);assert.equal(d.boosts,1)
  brake.advance({...gas,brake:1});cancel.cancel()
  for(const rider of [brake,cancel]){
   rider.advance(gas)
   assert.equal(rider.boost,0)
   assert.equal(rider.charge,0)
   assert.equal(rider.boosts,0)
  }
 }
})

test('touch auto throttle stops at an unattended bend and manual throttle holds the grid',()=>{
 const r=new Race(road,0,true)
 const touch=defaultPrefs(true)
 for(let j=0;j<999;j++)r.step(neutral(),prefs)
 assert.equal(r.me.speed,0)
 assert.ok(r.me.s<0)
 for(let j=0;j<3000;j++)r.step(neutral(),touch)
 assert.ok(r.me.s>40&&r.me.s<200)
 assert.ok(r.me.snag)
 r.step({...neutral(),left:1},touch)
 assert.equal(r.me.snag,0)
})

test('checkpoint order, swept nose, sub-tick photo timing and tie order survive high speed and reversing',()=>{
 const count=road.posts.length*laps
 const d=new Run(0,0,road)
 const t=d.goal
 d.move(t-1.17,0)
 assert.ok(d.s<t&&d.nose>t)
 checkpoint(d,t-.5,5400)
 assert.equal(d.gates,0)
 d.gates=count-1
 checkpoint(d,t-19.48,5400)
 assert.equal(d.finish,0)
 d.nose=t-.03
 checkpoint(d,t+.73,5400)
 assert.equal(d.finish,0)
 d.nose=t+.37;d.d=43
 checkpoint(d,t-1.11,5400)
 assert.equal(d.finish,0)
 d.d=0
 checkpoint(d,t-1.11,5400)
 assert.ok(Math.abs(d.finish-(5399.75*DT))<1e-8)
 const rival=new Run(1,2,road)
 rival.finish=d.finish
 assert.deepEqual([rival,d].sort(order),[d,rival])
 rival.finish-=.001
 assert.ok(order(d,rival)>0)
 checkpoint(d,t-1,7800)
 assert.equal(d.gates,count)
})

test('a photo win uses the next racer’s interpolated position and freezes the lead',()=>{
 for(const distance of [1.73,2.13]){
  const finish=road.length*laps
  const race=start(finish-1.56,-2,0,false)
  const [first,second]=race.field
  second.move(finish-distance,3)
  race.tick=7200
  first.gates=second.gates=laps*road.posts.length-1
  first.speed=36;second.speed=22
  const prev=second.nose
  race.step(neutral(),prefs,gas)
  assert.ok(first.finish>120&&first.finish<120+DT)
  assert.equal(second.finish>0,distance<2)
  const margin=race.result().kingdom?.lead
  const fraction=(first.finish-120)/DT
  const expected=finish-(prev+(second.nose-prev)*fraction)
  assert.ok(margin&&Math.abs(expected-margin)<1e-8&&margin<1)
  for(let i=0;i<20;i++)race.step(neutral(),prefs)
  assert.ok(second.finish>first.finish)
  assert.equal(race.result().kingdom?.lead,margin)
 }
})

test('the photo camera requires nearby finalists and never cuts to a lone racer',()=>{
 const duel=trace(photoLine.model,false,false,photoLine.spacing,true,photoLine.phase).race
 const at=expose(duel).frames
 assert.equal(duel.me.place,1)
 assert.ok(photoRivals(duel,at).some(d=>d.place===2))
 const expert=trace(0,false,true,8,true,4).race
 const gap=expert.result().kingdom!.ahead!.gap
 assert.ok(gap>.42&&gap<.43)
 assert.deepEqual(photoRivals(expert,expose(expert).frames),[])
 const close=expert.field[expert.result().kingdom!.ahead!.id]
 const crossing=expose(expert).frames
 crossing[close.id].s=crossing[0].s+1.45
 assert.deepEqual(photoRivals(expert,crossing),[]) // parked past the finish
 close.finish=expert.me.finish-.191
 assert.deepEqual(photoRivals(expert,crossing),[])
 close.finish=expert.me.finish-.189
 assert.deepEqual(photoRivals(expert,crossing),[close])
 close.finish=expert.me.finish-.065
 assert.deepEqual(photoRivals(expert,crossing),[close])
 crossing[close.id].s=crossing[0].s+3.5
 assert.deepEqual(photoRivals(expert,crossing),[]) // outside the photo strip
 crossing[close.id].s=crossing[0].s-.52
 close.finish=0;close.nose=expert.me.goal-.52;close.speed=32
 close.gates=expert.me.gates-2
 assert.deepEqual(photoRivals(expert,crossing),[]) // still missing a checkpoint
 close.gates++
 assert.deepEqual(photoRivals(expert,crossing),[close])
})

test('race and solo medals use separate rules',()=>{
 assert.deepEqual([1,2,3,4,5,6].map(raceMedal),[3,2,2,1,1,1])
 assert.deepEqual([142,142.002,158,158.001,180,180.8].map(timeMedal),[3,2,2,1,1,0])
})

test('the windmill jump uses a physical lip, a second updraft and a parallel ground route',()=>{
 const pad=road.pads.find(p=>p.kind==='sail')!
 assert.equal(road.windmill,takeoff(pad))
 assert.equal(rampHeight(pad,pad.s-10),0)
 assert.equal(rampHeight(pad,takeoff(pad)),lip(pad))
 for(let m=0;m<3;m++)for(const take of [true,false]){
  const race=start(pad.s-14,take?pad.d:-2.66,m)
  const d=race.me
  let lift=0,air=0
  for(let j=0;j<197&&d.s<road.windmill+84;j++){
   const aim=take?pad.d:-2.66
   const turn=Math.min(.94,Math.max(-.94,wrap(road.at(d.s+5).yaw-d.heading)*2.9+(aim-d.d)*.086))
   race.step(neutral(),prefs,{...gas,gas:d.wing?0:1,turn})
   if(d.wing)air++
   lift=Math.max(lift,d.lift)
  }
  assert.equal(d.windGates,take?1:0)
  assert.ok(take?air>=63&&lift>3:air===0)
  assert.equal(d.mistakes,0)
  assert.equal(d.wing,false)
 }
})

test('each chassis can steer through waterfall rings, dive, flare, and choose the high or low line',()=>{
 for(let model=0;model<3;model++){
  const land=(lane:number,dive:number,flare:number,turn=0)=>{
   const race=start(road.launch-4,lane,model)
   const d=race.me
   let deployed=false
   for(let j=0;j<340;j++){
    race.step(neutral(),prefs,{...gas,gas:d.wing?dive:1,brake:d.wing?flare:0,turn:j<33?turn:0})
    if(d.wing)deployed=true
    if(deployed&&!d.airborne)break
   }
   assert.ok(deployed)
   assert.equal(d.wing,false)
   assert.equal(d.mistakes,0)
   assert.ok(d.y>9)
   return d
  }
  const quay=land(0,0,0),ramp=land(3.7,1,0),coast=land(0,0,.7)
  const right=land(0,0,0,.88)
  assert.equal(quay.upper,false)
  assert.equal(ramp.upper,true)
  assert.equal(ramp.highs,1)
  assert.ok(ramp.boost>1&&ramp.rings>=1)
  assert.ok(coast.airTime>quay.airTime)
  assert.ok(quay.d<1.94&&right.d>2.34&&right.d<10.6)
  assert.equal(right.highs,1)
  assert.ok(right.rings>quay.rings)
  assert.ok(road.sky(quay.s)>115)
 }
})

test('all three chassis can bank outside the bridge and dive through the express lane',()=>{
 for(let model=0;model<cars.length;model++){
  const race=start(road.launch-4,6,model),d=race.me
  for(let j=0;j<420&&road.sky(d.s)<141;j++){
   race.step(neutral(),prefs,{...gas,turn:road.sky(d.s)<=84?.32:0})
  }
  assert.ok(road.sky(d.s)>=141)
  assert.equal(d.highs,0)
  assert.equal(d.lastPad,road.pads.indexOf(road.express))
  assert.ok(!d.airborne&&d.boost>0&&d.d>11.36)
  assert.equal(d.mistakes,0)
 }
})

test('countersteering past the pier never snaps the driver across the deck',()=>{
 for(let model=0;model<cars.length;model++)for(const lane of [2,6,8]){
  for(const speed of [0,34])for(const flare of [false,true]){
   const race=start(road.launch-2,lane,model),d=race.me
   d.speed=speed
   for(let i=0;i<450&&road.sky(d.s)<162;i++){
    const u=road.sky(d.s),x=d.x,z=d.z
    race.step(neutral(),prefs,{...gas,turn:u>87?-1:1,
     gas:d.wing&&flare?0:1,brake:d.wing&&flare?1:0})
    assert.ok(Math.hypot(d.x-x,d.z-z)<1.06)
    assert.ok(d.y>0)
    if(d.upper)assert.ok(d.d>2.24)
   }
   assert.equal(d.mistakes,0)
  }
 }
 const race=start(road.launch+78.03,-3),d=race.me
 d.speed=-8;d.reverse=true
 race.step({...neutral(),down:1},prefs)
 assert.ok(d.s<road.launch&&d.y>33)
 assert.equal(d.mistakes,1)
})

test('a held flare never becomes an accidental brake or reverse on landing',()=>{
 const race=start(road.launch-4,-3)
 const d=race.me,lift={...neutral(),down:1}
 for(let i=0;i<30;i++)race.step(neutral(),prefs)
 assert.ok(d.wing)
 for(let i=0;i<350&&d.wing;i++)race.step(lift,prefs)
 assert.ok(!d.airborne&&d.brake>0)
 for(let i=0;i<24;i++)race.step(lift,prefs)
 assert.equal(d.brake,0)
 assert.ok(!d.reverse&&d.speed>25)
 race.step(neutral(),prefs)
 race.step(lift,prefs)
 assert.equal(d.brake,1)
})

test('wall recovery, missed gates and a manual recovery over the gulf return to solid ground',()=>{
 const r=start(road.launch-3)
 for(let i=0;i<42;i++)r.step(neutral(),prefs)
 assert.equal(r.me.wing,true)
 r.step({...neutral(),c:1},prefs)
 assert.ok(r.me.s<road.launch&&r.me.y>33)
 assert.equal(r.me.wing,false)
 assert.equal(r.me.mistakes,1)
 const gates=r.me.gates
 for(let i=0;i<30;i++)r.step({...neutral(),c:1},prefs)
 assert.equal(r.me.mistakes,1)
 assert.equal(r.me.gates,gates)
 const missed=start(road.posts[2]+5)
 missed.me.gates=2
 missed.step(neutral(),prefs)
 assert.equal(missed.me.gates,2)
 assert.ok(missed.me.s<road.posts[2])
 assert.equal(missed.me.mistakes,1)
})

test('items require one rising edge each, protection consumes one hit, trial has no crates or rivals',()=>{
 for(let token=1;token<=4;token++){
  const r=start(8,1,0,false)
  const d=r.me,o=r.field[1]
  o.move(d.s+6,-2)
  d.token=token
  const key={...neutral(),b:1}
  r.step(key,prefs)
  assert.equal(d.uses,1);assert.equal(d.token,0)
  if(token===1)assert.ok(d.boost>1&&d.boostStage===3)
  if(token===2){
   assert.ok(d.shield>0)
   assert.equal(d.hit(5,0),false);assert.equal(d.shield,0)
   assert.equal(d.hit(5,0,true),false)
  }
  if(token===3)assert.equal(r.hazards.length,1)
  if(token===4)assert.ok(o.smack>0&&o.safety>0)
  d.token=1
  r.step(key,prefs)
  assert.equal(d.token,1);assert.equal(d.uses,1)
  r.step(neutral(),prefs);r.step(key,prefs)
  assert.equal(d.uses,2)
 }
 const solo=start(road.crates[0])
 solo.step(neutral(),prefs)
 assert.equal(solo.field.length,1)
 assert.equal(solo.me.token,0)
 assert.equal(solo.hazards.length,0)
})

test('a close line builds a tow and a pull-out grants a single burst',()=>{
 const r=start(3,0,0,false)
 const d=r.me,o=r.field[1]
 for(let i=0;i<35;i++){
  o.move(d.s+6,d.d);o.speed=d.speed
  r.step(neutral(),prefs)
 }
 assert.ok(d.slipstream>.45)
 o.move(d.s+6,d.d+3.4)
 r.step(neutral(),prefs)
 assert.ok(d.draft>1&&d.draftWait>2)
 assert.equal(d.slipstream,0)
})

test('all drivers complete ordered laps, every chassis can take both landings, solo races keep a competitive spread',()=>{
 const times=[]
 for(let i=0;i<cars.length;i++){
  const trial=trace(i,true).race
  const clean=trial.me
  assert.ok(clean.highs>0&&clean.highs<laps)
  assert.equal(clean.mistakes,0)
  assert.ok(clean.finish>90&&clean.finish<150)
  assert.ok(clean.windGates>=2&&clean.rings>=5)
  times.push(clean.finish)
  for(const pro of [false,true]){
   const race=trace(i,false,pro).race
   const d=race.me,place=d.place
   assert.equal(d.gates,road.posts.length*laps)
   const finish=d.finish
   assert.ok(Math.abs(d.splits.reduce((a,b)=>a+b)-finish)<DT)
   for(let step=0;step<60*50&&!race.field.every(o=>o.finish);step++)race.step(neutral(),prefs)
   assert.equal(d.finish,finish)
   assert.equal(d.place,place)
   for(const driver of race.field){
    assert.equal(driver.splits.length,3)
    assert.ok(driver.finish>90&&driver.finish<162)
    assert.ok(driver.launched>=laps)
    assert.ok(driver.rings>0)
   }
  }
 }
 assert.ok(Math.max(...times)-Math.min(...times)<3)
})

test('a three-lap race can use the quay, skyway and Express Mail in order on every chassis',()=>{
 for(let chassis=0;chassis<cars.length;chassis++){
  // 12 steering decisions per second. Begin on the grid with five opponents.
  const {race,inputs,marks}=trace(chassis,false,false,5,true,0,'post')
  const d=race.me
  assert.equal(d.gates,road.posts.length*laps)
  assert.equal(d.mistakes,0)
  assert.equal(d.highs,1)
  const preroll=inputs.length-race.tick
  const one=preroll+d.splits[0]/DT
  const two=one+d.splits[1]/DT
  assert.ok(marks.quay<one)
  assert.ok(one<marks.high&&marks.high<two)
  assert.ok(two<marks.outside&&marks.outside<marks.mail&&marks.mail<inputs.length)
 }
})

test('clock and recorded poses agree across 30, 60, and 144 Hz, photo and replay cannot rescore',()=>{
 const reference=trace(0)
 const run=(hz:number)=>{
  const race=new Race(road,0,false)
  const film=new Film(),clock=new Clock()
  let i=0
  for(let frame=0;frame<164*hz&&!race.me.finish;frame++)clock.advance(frame*1000/hz,()=>{
   if(race.me.finish)return
   const [v,up,down,a,b]=reference.inputs[i++]
   const input=axis(.86*v+Math.sign(v)*.14,.14)
   const keys={...neutral(),up,down,a,b,right:Math.max(input,0),left:Math.max(-input,0)}
   race.step(keys,prefs)
   film.push(race)
  })
  assert.equal(race.me.finish,reference.race.me.finish)
  const result=race.me.result(false)
  const tick=race.me.finish/DT
  const crossing=film.at(tick,true).frames[0]
  assert.ok(Math.abs(road.nose(crossing.s,crossing.x,crossing.z,crossing.yaw)-race.me.goal)<.01)
  const snap=film.at(1033.23),end=film.at(film.end)
  assert.equal(end.frames.length,6)
  assert.ok(Math.abs(end.frames[0].s-race.me.s)<1e-5)
  assert.deepEqual(result,race.me.result(false))
  return {crossing,snap,result}
 }
 const sixty=run(60)
 assert.deepEqual(run(30),sixty)
 assert.deepEqual(run(144),sixty)
})

test('time trials and their ghosts stay with the exact course, profile, version and reset generation',()=>{
 const prior=Object.getOwnPropertyDescriptor(globalThis,'localStorage')
 const mock=new Map([['midnight-garage','unchanged'],['long-dog-grand-prix:classic','untouched']])
 const storage={getItem:(k:string)=>mock.get(k)??null,setItem:(k:string,v:string)=>mock.set(k,v)}
 const l:Launch={id:'long-dog-grand-prix',kingdom:true,level:0,vehicle:2,paint:0,rider:4,trial:true,ghost:true,profile:'guest:4'}
 Object.defineProperty(globalThis,'localStorage',{configurable:true,value:storage})
 try{
  const film=new Film()
  const r=start(0,0,2)
  for(let j=0;j<=180;j++){
   film.push(r)
   r.step(neutral(),prefs)
  }
  const result={time:3,medal:2,score:45}
  rememberBest(l,result)
  saveGhost(l,3,film)
  assert.equal(crownBook(l).results[0].trialTime,3)
  const ghost=loadGhost(l)!
  assert.equal(ghost.type,2)
  assert.equal(ghost.rider,4)
  assert.equal(loadGhost(l,2.99),undefined)
  assert.ok(Math.abs(sampleGhost(ghost,64.26)!.s-film.at(64.26).frames[0].s)<.01)
  assert.equal(sampleGhost(ghost,181),undefined)
  assert.equal(loadGhost({...l,ghost:false}),undefined)
  for(const diff of [{generation:3},{profile:'guest'},{profile:'visitor'},{trial:false},{trial:false,paint:1}]){
   const config={...l,...diff}
   assert.equal(loadGhost(config),undefined)
   assert.equal(crownBook(config).results[0],undefined)
  }
  assert.notEqual(recordKey({...l,trial:false}),recordKey({...l,trial:false,paint:1}))
  assert.equal(mock.get('midnight-garage'),'unchanged')
  assert.equal(mock.get('long-dog-grand-prix:classic'),'untouched')
  const raw=mock.get(recordKey(l,true))!
  for(const broken of ['','{','{}','null',raw.slice(0,20),raw.replace('"rider":4','"rider":66'),
    JSON.stringify({...JSON.parse(raw),frames:[[22]]})])assert.equal(decode(broken),undefined)
  // A small result can fit the quota while the replacement line fails.
  // Neither the grid nor a restart may offer a stale recording.
  rememberBest(l,{...result,time:2.95})
  assert.equal(loadGhost(l),undefined)
  assert.equal(matchingLine(l),undefined)
  storage.setItem=(k:string,v:string)=>{
   if(k.endsWith(':ghost'))throw Error('quota')
   return mock.set(k,v)
  }
  assert.throws(()=>saveGhost(l,2.95,film),/quota/)
  assert.equal(crownBook(l).results[0].trialTime,2.95)
  assert.equal(loadGhost(l),undefined)
  assert.doesNotThrow(()=>saveGhost(l,3,film))
  assert.equal(mock.get(recordKey(l,true)),raw)
  Object.defineProperty(globalThis,'localStorage',{configurable:true,get(){throw Error('Storage blocked')}})
  assert.equal(loadGhost(l),undefined)
  assert.equal(rememberBest(l,result).stored,false)
 }finally{
  if(prior)Object.defineProperty(globalThis,'localStorage',prior)
  else Reflect.deleteProperty(globalThis,'localStorage')
 }
})


test('reducing motion during a paused photo finish cuts to the recorded result on resume',async()=>{
 const {create}=await import('../packages/long-dog-grand-prix/crown/index')
 const {model,spacing,phase}=photoLine
 const {inputs,race}=trace(model,false,false,spacing,true,phase)
 const session=create({id:'long-dog-grand-prix',kingdom:true,vehicle:model,trial:false,rider:race.rider,
  level:0,paint:0,ghost:false,profile:'test-photo'},()=>{})
 try{
  for(const [v,up,down,a,b] of inputs){
   const turn=axis(.86*v+Math.sign(v)*.14,.14)
   session.step({...neutral(),up,down,a,b,right:Math.max(turn,0),left:Math.max(-turn,0)},prefs)
  }
  assert.equal(session.hud().photo,true)
  assert.equal(session.status(),'playing')
  const result=session.result()
  assert.equal(result.time,race.me.finish)
  session.cancel?.()
  session.resize({width:960,height:540,ratio:1,low:false,reduce:true})
  session.step(neutral(),{...prefs,reduce:true})
  assert.equal(session.status(),'won')
  assert.deepEqual(session.result(),result)
 }finally{session.destroy()}
})
