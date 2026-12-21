import assert from 'node:assert/strict'
import {test} from 'node:test'
import {PerspectiveCamera,Quaternion,Vector3} from 'three'
import {neutral} from '../packages/input/controls'
import {defaultPrefs} from '../packages/platform/settings'
import {DT} from '../packages/platform/math'
import {gas,cars,wrap,type Command} from '../packages/long-dog-grand-prix/crown/drive'
import {Kingdom,canopy,court,flowerPad,offset,ribbon,forks,lane,ledges,spillway,type Fork} from '../packages/long-dog-grand-prix/crown/course'
import {Race,pilot} from '../packages/long-dog-grand-prix/crown/race'
import {blend,Display,pose} from '../packages/long-dog-grand-prix/crown/display'
import {Brush,Effects} from '../packages/long-dog-grand-prix/crown/effects'
import type {Rider} from '../packages/long-dog-grand-prix/crown/stable'
import {railPose} from '../packages/long-dog-grand-prix/crown/contact'
import {controller,lastTurn,photoLine} from './crownPilot'

const c=new Kingdom(),prefs=defaultPrefs(false)
function enter(s:number,x:number,vehicle=0,via?:Fork,v=32){
 const r=new Race(c,vehicle,true)
 r.tick=300
 const d=r.me
 d.move(s,x,via)
 d.gates=c.posts.filter(k=>k<=d.nose).length
 d.speed=v
 return r
}
const advance=(r:Race,command?:Command)=>r.step(neutral(),prefs,command??pilot(r.me,r.field,r.tick+1))

test('rail correction stays lateral and preserves the recorded pose on all seven rides',()=>{
 for(let model=0;model<7;model++)for(const side of [-1,1]){
  const d=enter(28,0,model).me,road=c.at(d.s)
  const family=cars.indexOf(d.car)
  d.move(d.s,side*(road.width+.77-d.car.width))
  d.lean=1.28*side;d.yaw+=side*.56
  const frame=Object.freeze(pose(d))
  const f=railPose(c,frame,family)
  const dx=f.x-d.x,dz=f.z-d.z
  assert.ok(Math.hypot(dx,dz)<.91)
  assert.ok(side*(lane(road,f.x,f.z)-d.d)<-.37)
  assert.ok(Math.abs(Math.sin(road.yaw)*dx-Math.cos(road.yaw)*dz)<1e-7)
  assert.ok(Math.abs(wrap(f.yaw-d.heading))<.1)
  if(family===1)assert.ok(side*f.lean<=0)
  assert.equal(f.s,frame.s)
  assert.equal(f.heading,frame.heading)
  assert.equal(f.y,f.ground)
  assert.deepEqual(railPose(c,frame,family),f)
  assert.deepEqual(frame,pose(d))
  for(const free of [{...frame,flight:1},{...frame,plunge:.01},{...frame,y:d.y+2}])
   assert.equal(railPose(c,free,family),free)
 }
})

test('riders release the wall gradually at the verge and lean freely on grass and open ledges',()=>{
 const d=enter(43,0,5).me
 let prior=0
 for(let i=0;i<=120;i++){
  const s=46+i/10,line=c.at(s)
  d.move(s,line.width+.77-d.car.width)
  d.lean=1.2;d.yaw+=.4
  const f=railPose(c,pose(d),1)
  if(i)assert.ok(Math.abs(f.lean-prior)<.11)
  prior=f.lean
 }
 assert.equal(prior,d.lean)
 for(const [s,side,via] of [[80,1],[1160,-1],[213,1,canopy],[771,1,court]] as const){
  const limits=c.bounds(c.at(s),via)
  d.move(s,side===1?limits.hi:limits.lo,via)
  const frame=pose(d)
  assert.equal(railPose(c,frame,1),frame)
 }
})

test('the hedge checks the rider at the far edge of the grass and the tyres follow the verge slope',()=>{
 for(const model of [0,2,5])for(const side of [-1,1]){
  const s=96,d=enter(s,0,model).me,p=c.at(s),family=cars.indexOf(d.car)
  const grass=c.grass(s,side)
  d.move(s,side*(p.width+grass*.5))
  const open=pose(d)
  assert.equal(railPose(c,open,family),open)
  d.move(s,side*(p.width+grass+.57-d.car.width))
  d.lean=1.2*side;d.yaw+=side*.78
  const f=railPose(c,pose(d),family),track=lane(p,f.x,f.z)
  assert.ok((track-d.d)*side<-.3)
  assert.ok(Math.abs(f.y-c.surface(p,track))<1e-6)
  assert.ok(Math.abs(wrap(f.yaw-d.heading))<.12)
  assert.equal(f.y,f.ground)
 }
})

test('a sideways drift settles against the wall and then the far hedge without snapping',()=>{
 for(const model of [0,2,5]){
  const r=new Race(c,model,false),family=cars.indexOf(r.me.car)
  let previous=pose(r.me),wall=false,hedge=false
  while(r.tick<391){
   const turn=r.tick<33?0:r.tick<258?.41:r.tick<313?-.41:0
   const contacts=r.me.contacts
   r.step(neutral(),prefs,{...gas,turn,drift:r.tick>=33&&r.tick<217})
   const f=railPose(c,pose(r.me),family)
   assert.ok(Math.abs(wrap(f.yaw-previous.yaw))<.51)
   if(r.me.contacts>contacts){
    if(f.offRoad>.5)hedge=true
    else wall=true
   }
   previous=f
  }
  assert.ok(wall&&hedge)
 }
})

test('scraping grass sheds petals, hard barriers spark and reduced motion suppresses both',()=>{
 const fx=new Effects(c)
 const car={root:{visible:true},rearAxle:new Vector3(.6,0,1),family:0} as Rider
 function hit(offRoad:number,low=false,reduced=false){
  const f={...pose(enter(96,0,0,undefined,0).me),offRoad,wobble:-.72}
  fx.reset()
  fx.draw([f],4,low,reduced,[car])
  const count=fx.next
  fx.draw([f],4+DT,low,reduced,[car])
  assert.equal(fx.next,count,'one burst per impact')
  return fx.points.filter(p=>p.life>0).map(p=>p.style)
 }
 try{
  const petals=hit(1),mobile=hit(1,true)
  assert.ok(mobile.length>0&&mobile.length<petals.length)
  assert.ok([...petals,...mobile].every(style=>style===Brush.Petal))
  assert.ok(hit(0).includes(Brush.Chip))
  assert.deepEqual(hit(1,false,true),[])
  assert.deepEqual(hit(0,true,true),[])
 }finally{fx.dispose()}
})

test('Crownpaw has two weaving sectors, a continuous banked helix, and different heights at both crossings',()=>{
 function turn(a:number,b:number){
  let radians=0
  for(let k=a;k<b;k++)radians+=wrap(c.at(k+1).yaw-c.at(k).yaw)
  return radians*180/Math.PI
 }
 assert.ok(turn(260,298)<-54)
 assert.ok(turn(298,391)>143)
 assert.ok(turn(391,433)<-43)
 assert.ok(turn(433,493)>87)
 assert.ok(turn(1330,1659)<-291)
 assert.ok(c.at(1630).y-c.at(1300).y>39)
 assert.ok(c.at(1400).bank>.24)
 assert.ok(c.at(1650).y-c.at(1790).y>30)
 const a=c.at(1290),b=c.at(c.project(a.x,a.z,1610,32))
 assert.ok(Math.hypot(a.x-b.x,a.z-b.z)<4)
 assert.ok(b.y-a.y>38)
 // Projecting the same world coordinates on the lower pier or the
 // crest above it must never jump to a different part of the route.
 assert.ok(Math.abs(c.project(a.x,a.z,a.s)-a.s)<.05)
 assert.ok(c.project(a.x,a.z,b.s)>1600)
 for(const s of [194,195,196]){
  const p=c.at(s)
  assert.ok(Math.abs(ribbon(p,canopy).d)<1)
  assert.ok(c.surface(p,0,canopy)-c.surface(p,0)>12)
 }
})

test('the inner court cuts real distance, both routes meet flush across every lap',()=>{
 for(const fork of forks){
  let main=0,branch=0
  for(let s=fork.start;s<fork.end;s++){
   const a=c.at(s),b=c.at(s+1)
   const d=ribbon(a,fork).d,e=ribbon(b,fork).d
   const p=offset(a,d),q=offset(b,e)
   main+=Math.hypot(b.x-a.x,b.z-a.z,b.y-a.y)
   const h=c.surface(a,d,fork)-c.surface(b,e,fork)
   assert.ok(Math.abs(h)<.74)
   branch+=Math.hypot(q.x-p.x,q.z-p.z,h)
  }
  if(fork===court)assert.ok(main-branch>30)
  else assert.ok(main-branch>1&&main-branch<7)
  for(const lap of [0,1,2])for(const s of [fork.start,fork.end]){
   const p=c.at(s+lap*c.length)
   const {lo,hi}=c.bounds(p,fork)
   assert.ok(hi-lo>5.8)
   for(const d of [lo,(lo+hi)/2,hi])assert.ok(Math.abs(c.surface(p,d,fork)-c.floor(p,d))<1e-4)
  }
 }
})

test('a steering choice commits both directions, reversing cannot farm the roof boost',()=>{
 for(const fork of forks)for(const root of [-1,1])for(const forward of [false,true]){
  const dir=forward?1:-1,side=forward?1:fork.exit
  const s=forward?fork.start-.03:fork.end+.03
  const r=enter(s,root*side*4.966,0,undefined,dir>0?32:-8)
  const d=r.me
  const gates=d.gates
  advance(r,gas)
  assert.equal(d.via,root>0?fork:undefined)
  assert.equal(d.sails,forward&&fork===canopy&&root>0?1:0)
  assert.equal(d.courts,forward&&fork===court&&root>0?1:0)
  if(!forward)assert.equal(d.gates,gates)
  if(d.sails){
   assert.ok(d.boost>1.65&&d.speed>35)
   d.speed=0
   for(let j=0;j<62;j++)advance(r,{...gas,gas:0,brake:1})
   assert.ok(d.s<fork.start)
   assert.equal(d.route,0)
   for(let j=0;j<61&&d.s<fork.start;j++)advance(r,gas)
   assert.equal(d.via,canopy)
   assert.equal(d.sails,1)
   assert.equal(d.boost,0)
  }
 }
})

test('both routes are physical for every kart, an exposed landing rejoins the market without recovery',()=>{
 for(let i=0;i<cars.length;i++){
  for(const f of forks)for(const side of [-1,1]){
   const r=enter(f.start-1,side*4.671,i)
   const d=r.me,from=d.gates
   let y=0
   while(d.s<f.end+5&&r.tick<1300){
    advance(r)
    if(d.s>f.start+4&&d.s<f.end-2){
     assert.equal(d.via,side>0?f:undefined)
     y=Math.max(y,Math.abs(d.y-c.at(d.s).y))
    }
   }
   assert.ok(d.s>f.end&&d.gates>from&&d.contacts===0&&!d.falls&&!d.mistakes)
   assert.equal(d.route,0)
   if(side>0)assert.ok(y>9.9)
   else assert.ok(y<1.53)
  }
  for(const speed of [17,32,44])for(const s of [202,210,218,223]){
   const {hi}=c.bounds(c.at(s),canopy)
   const r=enter(s,hi-.22,i,canopy,speed)
   const d=r.me
   d.heading+=.36
   let airTime=0
   for(let j=0;j<130;j++){
    if(j<10)advance(r,gas)
    else advance(r)
    if(d.marketDrop){
     assert.equal(d.via,undefined)
     assert.ok(d.airborne&&d.lift>=0)
     airTime+=DT
    }else if(airTime)break
   }
   assert.ok(airTime>.7&&airTime<1.32)
   assert.ok(!d.airborne&&d.s>s+8&&!d.mistakes&&!d.falls)
  }
 }
 assert.equal(c.edge(spillway[0]+.5,-1,canopy),'rail')
})

test('entering the grass costs grip and pace with a smaller penalty on the ATV',()=>{
 const losses:number[]=[]
 for(let i=0;i<3;i++){
  const r=enter(80,c.at(80).width+.45,i)
  const d=r.me
  d.heading+=.428
  let peak=0,low=32
  for(let j=0;j<125;j++){
   advance(r,j<10?gas:undefined)
   peak=Math.max(peak,d.offRoad)
   low=Math.min(low,d.speed)
  }
  assert.ok(peak>.97&&low<29&&d.speed>low)
  assert.equal(d.offRoad,0)
  assert.ok(!d.contacts&&!d.falls)
  losses.push(32-low)
 }
 assert.ok(losses[1]>losses[0]&&losses[0]>losses[2])
})

test('all open edges freeze progress before a safe return with no gate, repeated reward or interpolation through stone',()=>{
 for(const [a,b,k] of [...ledges,[717,820,1]])for(let i=0;i<3;i++){
  const s=(a+b)/2,f=c.fork(s),{lo,hi}=c.bounds(c.at(s),f)
  const r=enter(s,k>0?hi-.032:lo+.032,i,f)
  const d=r.me
  d.heading+=.48*k
  for(let j=0;j<9&&!d.plunge;j++)advance(r,gas)
  assert.ok(d.plunge&&d.falls===1&&!d.boost)
  const gates=d.gates,station=d.s
  let fall=pose(d)
  for(let j=0;j<65&&d.plunge;j++){
   fall=pose(d)
   advance(r,gas)
   if(d.plunge)assert.equal(d.s,station)
   assert.equal(d.gates,gates)
  }
  assert.ok(d.mistakes===1&&d.s<station&&d.safety>0&&d.rescue>0)
  assert.ok(!d.plunge&&!d.airborne&&d.via===f)
  assert.ok(blend(fall,pose(d),.65).y===d.y)
  for(let j=0;j<113;j++)advance(r)
  assert.ok(d.s>station+10&&d.falls===1)
 }
})

test('the field chooses different lines and completes both branches with the same steering model',()=>{
 const race=new Race(c,0,false)
 const step=controller(race,5)
 let overtake=false,cut=false
 while(!race.field.every(d=>d.finish)&&race.tick<60*172){
  if(!race.me.finish)step()
  else advance(race)
  if(!cut&&race.field.some(d=>d.id&&c.pads[d.lastPad]===flowerPad))cut=true
  if(!overtake&&race.field.some(roof=>roof.via===canopy&&
   race.field.some(o=>!o.via&&Math.abs(roof.s-o.s)<5&&roof.y-o.y>8)))overtake=true
 }
 assert.ok(overtake)
 assert.ok(cut)
 for(const d of race.field){
  assert.ok(d.finish>0&&d.sails>0&&d.courts>0&&d.gates===c.posts.length*3)
  assert.ok(!d.falls)
 }
})

test('the summit bell rewards an airborne crossing once, road traffic can safely pass underneath',()=>{
 for(let i=0;i<cars.length;i++){
  for(const jump of [false,true]){
   const r=enter(1649,jump?-3.66:2.74,i,undefined,41)
   const d=r.me
   let reached=false
   for(let j=0;j<150;j++){
    const from=d.s
    advance(r,j<22?gas:undefined)
    if(d.s>=c.chime.s&&from<c.chime.s){
     reached=true
     assert.equal(d.chimeLap,jump?1:0)
     assert.equal(d.rings,+jump)
     if(jump)assert.ok(d.badge>.6&&d.lift>4&&d.boost>1.5&&d.airborne)
    }
   }
   assert.ok(reached&&!d.mistakes&&!d.airborne)
   assert.equal(d.rings,+jump)
   if(!jump)continue
   // Replaying the last few centimetres on the same lap cannot score twice.
   d.move(c.chime.s-.02,c.chime.d)
   d.y=c.chime.y-1;d.airborne=true;d.speed=38
   advance(r,gas)
   assert.equal(d.rings,1)
  }
 }
})

// Exercise the actual lens without loading the renderer or the world.
function chaseLens(aspect:number,reduce=false){
 const camera=new PerspectiveCamera(55,aspect,.16,920)
 return Object.assign(Object.create(Display.prototype),{
  camera,course:c,aim:new Vector3(),lastLook:new Quaternion(),reduce,angle:0,height:0,tilt:0,roll:0,last:-100
 }) as Display
}

test('grid lens frames the sign, crown and signals above the countdown in either orientation',()=>{
 const d=new Race(c,0,false).me
 for(const aspect of [.429,.46,.56,.75,1,1.15,1.29,1.6,2.16])for(const reduce of [true,false]){
  const lens=chaseLens(aspect,reduce),cam=lens.camera
  lens.chase(pose(d),0)
  cam.updateMatrixWorld()
  const project=(x:number,h:number)=>{
   const origin=offset(c.at(0),x,h)
   return new Vector3(origin.x,origin.y,origin.z+1.18).project(cam)
  }
  for(const x of [-8.2,8.2])assert.ok(Math.abs(project(x,9).x)<.94)
  assert.ok(project(0,14.3).y<.94)
  assert.ok(project(0,5.9).y>.30)
  const feet=new Vector3(d.x,d.y,d.z).project(cam)
  // Keep the chassis inside the middle quarter and its contact patch
  // between 55% and 75% down the screen, above the mobile controls.
  assert.ok(Math.abs(feet.x)<.25&&feet.y>-.5&&feet.y<-.1)
 }
})

test('a phone shows both entrances before committing to each fork, including with reduced effects',()=>{
 const point=new Vector3()
 for(const f of forks)for(const aspect of [.46,.56])for(const reduce of [false,true]){
  const lens=chaseLens(aspect,reduce),cam=lens.camera
  const choices=[-4.7,5.32].map(d=>{
   const p=offset(c.at(f.start),d,.2)
   return new Vector3(p.x,p.y,p.z)
  })
  const d=enter(f.start-75,0).me
  // Check a neutral approach and 30 frames at 36 m/s before committing
  // to a lane. Keep the kart clear of the outer fifth of the screen.
  for(let frame=0;frame<=90;frame++){
   d.move(f.start-75+.6*frame,0)
   d.speed=36
   lens.chase(pose(d),frame*DT)
   if(frame<60)continue
   cam.updateMatrixWorld()
   assert.ok(Math.abs(point.set(d.x,d.y+1.1,d.z).project(cam).x)<.6)
   for(const target of choices){
    point.copy(target).project(cam)
    assert.ok(Math.abs(point.x)<.94&&Math.abs(point.y)<.85&&point.z<1,f.name+' at '+d.s)
   }
  }
 }
})

test('Sun Court keeps the chase camera on the racing side of the gallery even after an inside scrape',()=>{
 // Replay the photo finish run's second lap. This line used to hide
 // the entire kart behind stone for several frames at the second fork.
 const r=new Race(c,photoLine.model,false),advance=lastTurn(r)
 const start=c.length+645,end=c.length+225+645
 const cameras=[1.6,.46].flatMap(aspect=>[false,true].map(reduce=>chaseLens(aspect,reduce)))
 let frames=0
 while(r.me.s<end&&r.tick<5500){
  advance()
  const d=r.me
  if(d.s<start)continue
  for(const eye of cameras){
   const lens=eye.camera,old=lens.quaternion.clone()
   eye.chase(pose(d),r.tick*DT)
   if(d.via!==court||d.s<start+43)continue
   frames++
   const {x,z}=lens.position
   const back=c.at(c.project(x,z,d.s-10,18))
   assert.ok(lane(back,x,z)>c.bounds(back,court).lo+.4)
   assert.ok(old.angleTo(lens.quaternion)<=(eye.reduce?2.66:3.5)*DT)
   lens.updateMatrixWorld()
   const point=new Vector3(d.x,d.y+1.1,d.z).project(lens)
   assert.ok(Math.abs(point.x)<.72&&Math.abs(point.y)<.86)
  }
 }
 assert.ok(frames>640)
})

test('a clean approach with a controller can collect the summit bell on all three laps',()=>{
 const r=new Race(c,1,false),advance=controller(r,6,true,1),passes:number[]=[]
 while(!r.me.finish&&r.tick<60*163){
  const before=r.me.chimeLap
  advance()
  if(before!==r.me.chimeLap)passes.push(r.me.chimeLap)
 }
 assert.deepEqual(passes,[1,2,3])
 assert.ok(r.me.finish&&r.me.gates===72&&!r.me.falls)
 assert.equal(r.me.contacts,0)
})

test('a bark at the crossover respects height and cannot fling a lapped rival off the map',()=>{
 const impulses=[]
 for(const lap of [0,1,2]){
  const r=new Race(c,0,false)
  const d=r.me,o=r.field[1],over=r.field[2]
  r.tick=540
  d.move(1290+lap*c.length,-1.34)
  d.gates=c.posts.filter(k=>k<=1290).length+lap*c.posts.length
  d.token=4
  o.move(1295,2)
  o.gates=c.posts.filter(k=>k<=1295).length
  over.move(c.project(d.x,d.z,1610,32),0)
  over.gates=c.posts.filter(k=>k<=over.s).length
  assert.ok(Math.hypot(d.x-over.x,d.z-over.z)<10&&over.y-d.y>38)
  advance(r,{...gas,item:true})
  assert.equal(over.smack,0)
  const impulse=Math.hypot(o.pushX,o.pushZ)
  assert.ok(o.smack>0&&impulse>4&&impulse<19)
  impulses.push(impulse)
 }
 assert.ok(Math.max(...impulses)-Math.min(...impulses)<1e-6)
})

test('a tight grass line saves time and carries the rider onto the wing ramp with all three chassis',()=>{
 // This starts from the grid and takes the downhill boost like the main line.
 // Add one steering input and a right drift. No offset or speed is scripted.
 for(let model=0;model<cars.length;model++){
  const times=[false,true].map(cut=>{
   const r=new Race(c,model,true),d=r.me
   const step=controller(r,1,true,0,cut?'meadow':'race')
   let caught=false
   while(r.tick<60*23&&d.s<530){
    step()
    if(c.pads[d.lastPad]===flowerPad&&d.offRoad>.05&&d.boost) caught=true
   }
   assert.equal(caught,cut)
   assert.ok(d.wing&&d.s>=530&&!d.contacts&&!d.mistakes)
   return r.tick
  })
  assert.ok(times[1]<times[0]-8)
 }
})

test('the chase boom clears hedges on the inside line and the tall side of the blue ramp',()=>{
 for(const aspect of [1.6,.46]){
  const lens=chaseLens(aspect),camera=lens.camera
  for(const [s,x,angle] of [[376.5,13.35,-.63],[407,-15.61,.63],[428.5,-16.54,0],[1736,12.63,0],[506.75,7.51,.88]]){
   const d=enter(s,x).me
   d.heading+=angle;d.yaw+=angle
   lens.last=-100
   lens.chase(pose(d),3)
   const {x:cx,z:cz}=camera.position
   const wall=c.at(c.project(cx,cz,s,28))
   const side=lane(wall,cx,cz)
   if(s>c.windmill&&s<c.windmill+7)assert.ok(side>6)
   else{
    assert.ok(s-wall.s<11)
    assert.ok(Math.abs(side)<wall.width+c.grass(wall.s,Math.sign(side))-1.5)
   }
   camera.updateMatrixWorld()
   const centre=new Vector3(d.x,d.y+1.11,d.z).project(camera)
   assert.ok(Math.abs(centre.x)<.6&&Math.abs(centre.y)<.6)
  }
 }
})

test('the camera keeps room behind the ATV all the way from the flower boost to the wing ramp',()=>{
 const r=new Race(c,2,true),d=r.me,step=controller(r,1,true,0,'meadow')
 const eyes=[.46,.56,1.6].flatMap(aspect=>[false,true].map(reduce=>chaseLens(aspect,reduce)))
 let peak=0
 while(d.s<515&&r.tick<60*22){
  step()
  if(d.s<391)continue
  const cos=Math.cos(d.yaw),sin=Math.sin(d.yaw)
  for(const lens of eyes){
   lens.chase(pose(d),r.tick/60)
   if(d.s<435||d.s>499)continue
   const {camera}=lens
   camera.updateMatrixWorld()
   // Use a pair of points on the back axle. The verge slopes away as the
   // camera swings across it, so checking the kart centre alone misses a zoom.
   const tyre=(x:number)=>new Vector3(d.x+x*cos-sin,d.y+.25+d.bank*x-d.tilt,d.z+x*sin+cos).project(camera)
   const width=Math.abs(tyre(d.car.width).x-tyre(-d.car.width).x)*.5
   peak=Math.max(peak,width)
   assert.ok(width<.58,'rear axle filled '+Math.round(width*100)+'% at '+d.s.toFixed(1)+' m')
   assert.ok(Math.hypot(camera.position.x-d.x,camera.position.z-d.z)>8)
  }
 }
 assert.ok(d.s>=515&&d.wing&&peak>.27)
})

test('the blue ramps enter the phone view with time to steer on the main approach',()=>{
 for(const ramp of [c.windmillRamp,c.bellRamp])for(const reduce of [false,true]){
  const d=enter(ramp.s-80,0).me
  const lens=chaseLens(.46,reduce)
  const target=offset(c.at(ramp.s),ramp.d,1)
  const point=new Vector3()
  for(let frame=0;frame<=99;frame++){
   d.move(ramp.s-80+.6*frame,0)
   d.speed=36
   lens.chase(pose(d),frame*DT)
   if(frame<85)continue
   lens.camera.updateMatrixWorld()
   point.set(target.x,target.y,target.z).project(lens.camera)
   assert.ok(Math.abs(point.x)<.9&&Math.abs(point.y)<.78&&Math.abs(point.z)<1,ramp.s+' from '+d.s+' '+point.toArray())
  }
 }
})
