import * as T from 'three'
import {clamp,approach,mix,smooth} from '../../platform/math'
import type {View} from '../../platform/types'
import {Kingdom,mod,lane,offset,ribbon,canopy,court as palaceFork,type Fork,type PathPoint} from './course'
import {machines} from './fleet'
import {Stable,Rider,atRest,type Motion} from './stable'
import {Village} from './village'
import {lightScene} from './light'
import {horizon} from './sky'
import {photoSpan} from './rules'
import {angleMix,wrap} from './drive'
import {Effects} from './effects'
import {railPose} from './contact'
import {Tokens,type Props} from './tokens'

export interface Frame extends Motion{
 pickedAt:number;reserve:number;reserveAt:number;promotedAt:number;left:number;crown:number
 s:number;route:number;plunge:number;heading:number;side:number;throttle:number;offRoad:number;landing:number;boostStage:number;token:number;stage:number;horn:number;badge:number;slipstream:number
}
export const still=():Frame=>({...atRest(),pickedAt:-1000,reserve:0,reserveAt:-1000,promotedAt:-1000,left:0,crown:0,s:0,route:0,plunge:0,heading:0,side:0,throttle:0,offRoad:0,landing:0,boostStage:0,token:0,stage:0,horn:0,badge:0,slipstream:0})
const keys=Object.keys(still()) as (keyof Frame)[]
export function pose(d:Frame){
 const f={} as Frame
 for(const key of keys)f[key]=d[key]
 return f
}
export function blend(a:Frame,b:Frame,v:number){
 // Recovery is a cut. Interpolating a plunge through solid stone
 // would pull the camera below the floor in replays and at 120 Hz.
 if(a.plunge>0&&!b.plunge)return v<.5?a:b
 const d={} as Frame
 for(const key of keys)d[key]=mix(a[key],b[key],v)
 // A reel moves as a unit. Mixing its IDs or counts would briefly show
 // a different item, particularly between the four-tick replay samples.
 const side=v<.5?a:b
 d.route=side.route;d.token=side.token;d.pickedAt=side.pickedAt;d.left=side.left
 d.reserve=side.reserve;d.reserveAt=side.reserveAt;d.promotedAt=side.promotedAt;d.crown=side.crown
 d.heading=angleMix(a.heading,b.heading,v)
 d.yaw=angleMix(a.yaw,b.yaw,v)
 return d
}

// Treat the chase camera as the end of a boom. Give it a soft stop
// inside the current road's verges. In particular, the Court passes
// *below* the gallery, so eye height alone cannot clear the stonework.
const easeLimit=(n:number)=>n<=-.6?0:n>=.6?n:(n+.6)**2/2.4
function boom(c:Kingdom,eye:PathPoint,driver:PathPoint,fork:Fork|undefined,side:number,d:Frame,grass:number){
 const rear=c.fork(eye.s),via=rear===fork?fork:undefined
 let {lo,hi}=c.bounds(eye,via)
 if(!via){lo-=c.grass(eye.s,-1);hi+=c.grass(eye.s,1)}
 // The camera can still be on the approach for the first few metres
 // after a decision. Pass the splitter sign on the driver's side.
 const split=c.fork(driver.s)
 if(split){
  const lead=mod(driver.s,c.length)-split.start
  if(lead<16){
   const weight=smooth(0,5.3,lead)*smooth(16,10,lead)
   // Blend the correction itself. Blending from the opposite edge
   // would squeeze most of the camera motion into a single tick.
   if(fork)lo=Math.max(lo,mix(side-1.32,1.83,weight))
   else hi=Math.min(hi,mix(side+1.32,-.09,weight))
  }
 }else if(rear){
  const merge=c.bounds(eye,rear)
  lo=Math.min(lo,merge.lo);hi=Math.max(hi,merge.hi)
 }
 // Keep the camera on the flat side when skimming the tall wing
 // ramp. Once the pilot is above the lip both paths are clear again.
 const step=mod(driver.s,c.length)-c.windmill
 if(step>-7&&step<13){
  const pad=c.windmillRamp,left=pad.d-pad.span*.5,right=pad.d+pad.span*.5
  const x=lane(driver,d.x,d.z)
  const flat=smooth(2.32,.41,d.y-c.floor(driver,x))
  const align=smooth(-6.8,-2.11,step)*smooth(12,5,step)*flat
  hi=mix(hi,left,align*smooth(left+1.81,left,x))
  lo=Math.max(lo,mix(side-1.32,right-.13,align*smooth(right-1.52,right,x)))
 }
 // On the tight downhill turn the inside rail cuts across the chord
 // halfway from the camera to the player. Allow for its sagitta.
 const turn=via?0:c.at(.5*(driver.s+eye.s)).curve
 // A verge can open more quickly than the eye catches up. Keep
 // the camera inside the previous hedge while the wheels cut across.
 const pad=via?.84:.61+3.38*grass
 const inside=3.33*smooth(.032,.051,Math.abs(turn))
 return easeLimit(lo+pad-side+(turn<0?inside:0))-easeLimit(side-hi+pad+(turn>0?inside:0))
}

export class Theatre{
 constructor(readonly course=new Kingdom()){}
 store=new Stable()
 village=new Village()
 sky?:Awaited<ReturnType<typeof horizon>>
 async load(signal:AbortSignal,advance=(n:number)=>{void n}){
  this.store.course=this.course
  let n=0
  const increment=()=>advance(.14+.72*(++n/3))
  const pending=await Promise.allSettled([
   this.store.load(signal).then(increment),
   this.village.load(signal,this.course).then(increment),
   horizon(signal).then(h=>{this.sky=h;increment()})
  ])
  const fail=pending.find(r=>r.status==='rejected')
  if(fail||signal.aborted){
   this.dispose();signal.throwIfAborted()
   if(fail?.status==='rejected')throw fail.reason
  }
  this.sky!.bind(this.village)
  return this
 }
 dispose(){this.store.dispose();this.village.dispose();this.sky?.dispose()}
}

export class Display{
 renderer:T.WebGLRenderer
 camera=new T.PerspectiveCamera(55,1,.16,920)
 scene=new T.Scene()
 lights:ReturnType<typeof lightScene>
 cars:Rider[]=[]
 phantom?:Rider
 effects:Effects
 tokens:Tokens
 reduce=false;low=false
 private leavingShadows=false
 last=-20;angle=0;height=0;tilt=0;roll=0
 aim=new T.Vector3()
 private lastLook=new T.Quaternion()
 constructor(host:Element,readonly course:Kingdom,readonly world:Theatre,types:number[],capture=false,paddock=false,character=0){
  const gl=this.renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance',preserveDrawingBuffer:capture})
  gl.domElement.style.cssText='width:100%;height:100%;display:block'
  this.lights=lightScene(this.scene,gl)
  this.scene.add(world.village.group,world.sky!.sky,world.sky!.sea)
  this.tokens=new Tokens(course)
  this.effects=new Effects(course)
  this.scene.add(this.tokens.group,this.effects.pen.mesh)
  this.cars=types.map((model,i)=>new Rider(world.store,model,paddock?0:i,false,paddock||!i?character:machines[model].owner))
  this.scene.add(...this.cars.map(car=>car.root))
  host.appendChild(gl.domElement)
 }
 resize(v:View){
  this.camera.aspect=v.width/v.height
  if(v.low&&!this.low)this.leavingShadows=true
  this.low=v.low;this.reduce=v.reduce
  this.lights.detail(v.low)
  this.renderer.setPixelRatio(Math.min(v.ratio,v.low?1.08:1.65))
  this.renderer.setSize(v.width,v.height,false)
  this.camera.updateProjectionMatrix()
 }
 paint(t:number,s:number,photo=false,leader=350,route=0){
  const cam=this.camera
  const station=mod(s,this.course.length)
  const sunCourt=route===2?smooth(659,704,station)*smooth(883,840,station):0
  const night=(1-sunCourt)*smooth(622,655,mod(s,this.course.length))*(1-smooth(861,915,mod(s,this.course.length)))
  const clock=this.reduce?0:t
  this.lights.move(cam.position.x+13*Math.sin(this.angle),cam.position.y,cam.position.z-13*Math.cos(this.angle))
  this.world.village.update(cam.position,clock,this.low,night,photo,leader)
  this.world.sky!.update(this.renderer,cam,clock,this.low)
  for(const car of this.cars)car.mat.uniforms.shade.value=night
  // Three's preceding shadow pass can mark a skin as current for this
  // frame. If shadows just stopped, explicitly sync the newly posed pilot
  // once so it cannot lag behind the chassis during a quality transition.
  if(this.leavingShadows){
   this.leavingShadows=false
   for(const car of this.cars)if(car.root.visible){
    car.root.updateMatrixWorld(true)
    car.pilot.traverse(node=>{if(node instanceof T.SkinnedMesh)node.skeleton.update()})
   }
  }
  this.renderer.render(this.scene,cam)
 }
 chase(d:Frame,t:number){
  const {camera:cam,course:c}=this
  const narrow=clamp((1.29-cam.aspect)*1.16)
  const dt=t<this.last||t-this.last>.21?1:clamp(t-this.last,0,.075)
  this.last=t
  const q=this.reduce?0:1,velocity=smooth(0,35,d.speed)
  const flight=d.flight
  const u=mod(d.s,c.length)
  const stop=d.plunge>0
  const over=smooth(.018,.54,d.plunge)
  const fork=d.route?c.fork(d.s):undefined
  const lead=clamp(d.speed*.32,3,13)
  const line=c.at(d.s),ahead=c.at(d.s+lead)
  let tangent=ahead.yaw
  if(fork&&u+lead<fork.end){
   const a=offset(line,ribbon(line,fork,u).d),b=offset(ahead,ribbon(ahead,fork,u+lead).d)
   tangent=Math.atan2(b.x-a.x,a.z-b.z)
  }
  const reveal=smooth(1157,1212,u)*smooth(1302,1257,u)
  const climb=smooth(1295,1370,u)*smooth(1658,1587,u)
  const court=smooth(650,711,u)*smooth(885,832,u)*(d.route===2?1:0)
  const glimpse=d.route===2?smooth(656,690,u)*smooth(757,710,u):0
  const downhill=smooth(1617,1674,u)*smooth(1788,1725,u)
  const along=smooth(.26,.96,Math.cos(tangent-d.heading))*velocity
  const travel=q*along
  const route=d.heading+.41*clamp(wrap(tangent-d.heading),-.5,.5)
  this.angle=angleMix(this.angle,route,1-Math.exp(-dt*(this.reduce?8.8:12.2)))
  const hills=c.site(d.s)==='mills'
  const pitch=mix(clamp(d.tilt,-.38,.32)*.78,hills?.012:-.161,flight)
  this.tilt=approach(this.tilt,stop?0:pitch,7.63,dt)
  const yTarget=stop?Math.max(.5,d.y+(this.reduce?19.4:9.93)*d.plunge*d.plunge):d.y
  const cut=dt===1||Math.abs(yTarget-this.height)>6
  this.height=cut?yTarget:approach(this.height,yTarget,22,dt)
  // Give the portrait lens a view through the inside of a bend before the
  // driver picks a line. Ease out before crossing the divider or taking off.
  let preview=0,anticipate=0
  const pad=u>palaceFork.end?c.bellRamp:u>canopy.end&&u<c.windmillRamp.s?c.windmillRamp:undefined
  const station=pad?.s??(u<canopy.start?canopy.start:palaceFork.start)
  const metres=station-u
  if(narrow&&metres>3&&metres<79){
   const gate=offset(c.at(station),pad?.d??.88)
   const bearing=Math.atan2(gate.x-d.x,d.z-gate.z)
   const error=wrap(bearing-this.angle)
   const limit=pad ? .94 : .395
   preview=along*narrow*smooth(79,42,metres)*(pad?smooth(3,25,metres):smooth(5,24,metres))
   anticipate=preview*clamp(error,-limit,limit)*smooth(pad?1.92:1.37,pad?1.2:.5,Math.abs(error))*(this.reduce?.84:1)
  }
  const a=this.angle+(pad ? .724 : .52)*anticipate+travel*(.096*reveal-.257*climb+.144*court)*(1-.54*narrow)+travel*(.067+.234*narrow)*glimpse
  const lineup=smooth(0,-10,d.s)*smooth(17,0,Math.abs(d.speed))
  // On the starting grid, frame both the crowned mascot and its three
  // lights. A portrait phone needs more room along the horizontal axis.
  const portrait=clamp((.72-cam.aspect)/.28)
  const dist=8.03+1.28*narrow+(1.19*narrow+.41)*flight+.21*velocity+.36*d.thrust*q+lineup*(2.19+2.38*narrow)
  const extra=12.4*reveal+9.47*climb+6.6*court+4.2*downhill+(4.03+16*narrow)*glimpse
  const fov=52.2+velocity*(this.reduce?1:3.7)+3.18*q*d.thrust+7.19*narrow+flight*(3+8*narrow)+lineup*(8.74+portrait*4.64)+
   preview*(this.reduce?2:pad?9:5.5)+extra*(this.reduce?.45:1)*(1-.29*narrow)
  if(Math.abs(cam.fov-fov)>.025){cam.fov=fov;cam.updateProjectionMatrix()}
  const up=this.height
  const wide=3.34+.95*narrow+(hills?.61:1.02)*flight+.39*lineup+.43*downhill
  const x=d.x-dist*Math.sin(a),z=d.z+dist*Math.cos(a)
  // A camera over a banked ribbon must clear the surface behind the
  // driver, not an unrelated piece of the gallery ten metres above.
  const near=d.s-dist*Math.cos(a-line.yaw)
  const rear=c.project(x,z,near,18)
  const lateral=lane(line,d.x,d.z)
  const grass=fork||stop?0:smooth(-.49,3.83,Math.abs(lateral)-line.width)*smooth(0,1.75,c.grass(d.s,Math.sign(lateral)))
  // On the inside of a bend a metre on the verge spans more than a
  // metre of the centre line. Use the local radius ratio where the eye
  // has space, easing back to a short boom at the mouth of a hedge.
  const room=grass?smooth(1,4,c.grass(rear,Math.sign(lateral))):0
  const turn=room?wrap(line.yaw-c.at(rear).yaw)/Math.max(1,d.s-rear):0
  const scale=1-room*clamp(turn*lateral,0,.55)
  const reach=dist*.865
  const length=mix(reach,Math.max(8.21,reach),room)
  const shorten=grass*easeLimit(d.s-rear-length/scale)
  const backward=c.at(rear+shorten)
  const ribbonBehind=fork&&c.fork(backward.s)===fork?fork:undefined
  const side=lane(backward,x,z)
  const shift=stop?0:boom(c,backward,line,fork,side,d,grass)
  let dx=shift*Math.cos(backward.yaw),dz=shift*Math.sin(backward.yaw)
  if(shorten){
   const corrected=offset(backward,side+shift)
   dx=corrected.x-x;dz=corrected.z-z
  }
  const back=c.surface(backward,side+shift,ribbonBehind)
  // Rise with the pasture so the blue ramp clears the crest in time to steer.
  const crest=smooth(421,457,u)*smooth(509,479,u)
  const y=Math.max(up+wide-dist*this.tilt+2.07*crest,Math.min(up+wide+2.73,back+1.45-flight*4))
  const reset=cut||stop||Math.hypot(cam.position.x-x-dx,cam.position.z-z-dz)>7
  if(!reset)this.lastLook.copy(cam.quaternion)
  cam.position.set(x+dx,y,z+dz)
  if(stop){
   // Swing to the open side of the parapet and look down as the
   // driver tumbles. The eye stays above the water throughout.
   const side=Math.sign(lane(line,d.x,d.z)),bounds=c.bounds(backward,ribbonBehind)
   const gap=(side>0?bounds.hi:-bounds.lo)-side*lane(backward,x,z)
   const shift=Math.min(6,Math.max(0,gap+3.36))*over*q*side
   cam.position.x+=Math.cos(backward.yaw)*shift
   cam.position.z+=Math.sin(backward.yaw)*shift
  }
  // Keep the eye on the same side of the pier when the pilot banks
  // hard into either wall. Blend out as the two carriageways merge.
  const pier=c.sky(backward.s)
  if(pier>72&&pier<157){
   const side=lane(backward,cam.position.x,cam.position.z)
   const top=c.floor(backward,side,true)
   const clearance=smooth(72,81,pier)*smooth(157,148,pier)*smooth(7,1.65,y-top)
   const driver=lane(c.at(d.s),d.x,d.z)
   const travel=smooth(10.6,12,driver)*Math.max(13.44-side,0)+smooth(2.34,1,driver)*Math.min(.25-side,0)
   cam.position.x+=Math.cos(backward.yaw)*travel*clearance
   cam.position.z+=Math.sin(backward.yaw)*travel*clearance
  }
  // Aim through the kart as the boom folds in. Steering remains
  // independent of a camera correction, including on a narrow screen.
  const pivot=(.73+.229*narrow)*12.8/dist
  this.aim.set(d.x+12.8*Math.sin(a)-pivot*dx,up-.78+12.8*this.tilt-.29*narrow-q*over*(7.71+15*d.plunge*d.plunge),d.z-12.8*Math.cos(a)-pivot*dz)
  cam.lookAt(this.aim)
  this.roll=approach(this.roll,.015*d.lean+.328*clamp(d.bank,-.41,.41)*along*(1-flight),5.33,dt)
  cam.rotateY(-anticipate*.128+travel*(.126*climb-.048*reveal-.078*court)*(1-.84*narrow)-travel*(.024+.084*narrow)*glimpse)
  cam.rotateX(travel*(.129*reveal+.052*climb+.033*court)*(1-over))
  cam.rotateY(.074*lineup)
  cam.rotateX(lineup*(.086-.056*narrow))
  cam.rotateZ(this.roll*q)
  // A glancing hit can change the heading in one tick. Limit optical
  // rotation as the car straightens, independent of the render rate.
  if(!reset){
   this.lastLook.rotateTowards(cam.quaternion,dt*(this.reduce?2.65:3.49))
   cam.quaternion.copy(this.lastLook)
  }
 }
 // Shift the optical centre instead of skewing a model at the edge of a wide lens.
 compose(fov:number,x=.5,y=.5){
  const cam=this.camera
  cam.fov=fov;cam.updateProjectionMatrix()
  cam.projectionMatrix.elements[8]=1-2*x;cam.projectionMatrix.elements[9]=2*y-1
  cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()
 }
 // The selection turntable needs only the active combination. All seven
 // vehicles and skins share the decoded geometry owned by the theatre.
 choose(character:number,vehicle:number){
  const old=this.cars[0]
  if(old.character===character&&old.vehicle===vehicle)return
  const driver=new Rider(this.world.store,vehicle,0,false,character)
  old.root.removeFromParent()
  old.dispose()
  this.cars[0]=driver
  this.scene.add(driver.root)
 }
 framing?:{x:number;top:number;bottom:number;left:number}
 studio(index:number,t:number,turn=0,entry=1,result=false,celebrate=false,hello=2,preview=0){
  const car=this.cars[index]
  for(const model of this.cars)model.root.visible=model===car
  if(this.phantom)this.phantom.root.visible=false
  this.tokens.group.visible=this.effects.pen.mesh.visible=false
  const cam=this.camera
  const portrait=cam.aspect<1.08
  const f=this.reduce?1:entry
  const motion=this.reduce?0:1
  const tall=car.character===2
  // Projected heights above and below the optical centre, including
  // forward wheel foreshortening, a bouncing hat and Mallow's long ears.
  const frame=this.framing??{x:portrait?.5:.691,top:portrait?.29:.23,bottom:portrait?.604:.841,left:.446}
  const flight=smooth(.283,1,preview),pull=smooth(0,.702,preview)
  const headroom=[1.462,1.39,1.802,1.324,1.41,1.491,1.396][car.character]+[0,.182,.202][car.family]
  const tyres=[1.455,1.33,1.48][car.family]
  const gap=Math.max(.179,frame.bottom-frame.top)
  const ground=Math.max((headroom+tyres)/gap,(portrait?3.69:7.91)/cam.aspect)
  // Centre a rotating wingspan in the gap to the right of the controls.
  // Fit a tangent to the swept tips, including the nearest tram lantern
  // when it swings towards the lens. The portrait bay spans the full width.
  const edge=portrait?0:clamp(frame.left,0,.51)
  const bay=cam.aspect*(.972-edge)
  const sky=Math.max(4.26/gap,8.03*Math.hypot(Math.tan(.295),1/bay))
  const reach=mix(ground,Math.max(ground,sky),pull)
  const centre=(frame.top+frame.bottom+mix(headroom-tyres,.598,pull)/reach)*.5
  const a=.036+motion*.033*Math.cos(t*.433)
  const h=this.renderer.domElement.clientHeight
  const finishRise=this.reduce?1:smooth(0,1.88,t)
  const trophyHeight=Math.max(tall?4.96:4.4,(portrait?3.32:5.64)/cam.aspect)
  const zoom=result?portrait?Math.max(trophyHeight,(tall?11.2:9.57)*(h<712?1.06:.92)):
   trophyHeight+.51*(1-finishRise):reach
  const w=3.95-f*.217
  const dist=zoom*.5/Math.tan(.295)
  const dir=mix(-2.51,.035,smooth(0,.798,preview))+turn+.085*motion*Math.sin(t*.723)+.315*(1-f)
  // Move the demonstration down the straight with the lens. Otherwise a
  // pulled-back portrait camera ends up behind the overhead timing board.
  const gate=this.course.at(Math.max(8.87,dist+3.34))
  cam.position.set(-dist*Math.sin(a),gate.y+.994+dist*(result?.204:.168+pull*.119),gate.z+dist*Math.cos(a))
  cam.lookAt(0,gate.y+1.033+flight*.21,gate.z)
  this.compose(33.81,result?(portrait?.5:.734):mix(frame.x,(1+edge)*.5,pull),
   result?(portrait?(h<637?.196:h<765?.211:.246):.521):centre)
  this.angle=a
  const p={...atRest(),y:gate.y+.26*flight,z:gate.z,flight,ground:gate.y,yaw:dir,bank:gate.bank,tilt:-gate.tilt,
    steer:.32+Math.cos(t*1.22)*.072,speed:2.1+10*(1-f),spin:f*w,lean:.153+.07*Math.sin(t*1.19)}
  const step=(1-f)**2*2.57*(1-pull)
  p.z+=Math.cos(dir)*step;p.x=-Math.sin(dir)*step
  car.pose(p,t,this.reduce,celebrate?1:0,result?undefined:hello)
  this.paint(t,gate.s)
 }
 finish(frames:Frame[],t:number,exposure:Frame[]){
  const cam=this.camera
  this.tokens.group.visible=this.effects.pen.mesh.visible=false
  if(this.phantom)this.phantom.root.visible=false
  // A panning telephoto lens keeps the finish plane vertical. Follow the
  // leading bumper to the stripe, then hold the exact interpolated exposure.
  const focus=frames[0]
  // Select the field once at the exposure. Fit its approach too. A bike
  // catching an ATV can be several metres farther back as the pan begins.
  const pack=exposure.map((p,i)=>Math.abs(p.s-exposure[0].s)<=photoSpan?i:-1).filter(i=>i>=0)
  const xs=pack.map(i=>exposure[i].x),left=Math.min(...xs),right=Math.max(...xs)
  const zs=pack.map(i=>frames[i].z),front=Math.min(...zs),rear=Math.max(...zs)
  const x=mix(left,right,.543)
  const z=Math.max(0,focus.z-1.43)
  const width=Math.max(7.62,(rear-front+3.7)*1.37)
  const wide=smooth(7,16,right-left)
  const height=Math.max(6.23+.685*clamp(right-left,1.64,19.4)+wide*1.35,width/cam.aspect)
  const margin=height*cam.aspect*.39-1.7
  const centre=clamp(z+1.17,rear-margin,front+margin)
  cam.position.set(x+38.5,42.36,z)
  cam.lookAt(x,17.13,z)
  this.compose(T.MathUtils.radToDeg(Math.atan(height/92.06)*2),.5+(centre-z)/(height*cam.aspect),.515+.037*wide)
  // The side-on exposure is a cut. The chase spring must start at
  // the road tangent again when the presentation returns to the line.
  this.angle=-Math.PI/2
  this.last=-100
  this.cars.forEach((car,i)=>{
   const frame=frames[i]
   car.root.visible=!!frame&&Math.abs(frame.s-focus.s)<17.4
   if(car.root.visible)car.pose(frame,t,this.reduce)
  })
  this.paint(t,focus.s,true)
 }
 setGhost(type?:number,character=0){
  if(this.phantom&&(this.phantom.vehicle!==type||this.phantom.character!==character)){
   this.phantom.root.removeFromParent()
   this.phantom.dispose();this.phantom=undefined
  }
  if(type!==undefined&&!this.phantom){
   this.phantom=new Rider(this.world.store,type,0,true,character)
   this.scene.add(this.phantom.root)
  }
 }
 reset(){
  this.last=-100;this.compose(54)
  this.effects.reset()
 }
 render(r:Props,frames:Frame[],t:number,ghost?:Frame){
  this.tokens.group.visible=true
  frames=frames.map((f,i)=>railPose(this.course,f,this.cars[i].family))
  if(ghost&&this.phantom)ghost=railPose(this.course,ghost,this.phantom.family)
  const me=frames[0]
  this.chase(me,t)
  if(this.phantom){
   const dist=ghost?Math.hypot(me.x-ghost.x,me.z-ghost.z):0
   this.phantom.root.visible=!!ghost&&me.s-ghost.s<2.33&&dist>1.69&&dist<110
   if(ghost&&this.phantom.root.visible)this.phantom.pose(ghost,t,this.reduce)
  }
  this.tokens.show(r,frames,t,this.reduce)
  for(let i=0;i<this.cars.length;i++){
   const car=this.cars[i],frame=frames[i]
   // Keep the chase view clear when a bike slips in behind the player.
   const gap=frame?me.s-frame.s:1000
   const cross=frame?Math.abs(Math.cos(me.heading)*(me.x-frame.x)+Math.sin(me.heading)*(me.z-frame.z)):0
   car.root.visible=i===0||!!frame&&gap<(cross<1.89?2.33:4.1)&&Math.abs(gap)<(this.low?63:99)
   if(car.root.visible){
    const fold=car.kite.clearance
    fold[0]=fold[1]=0
    if(frame.flight>.02)for(const other of frames){
     if(other===frame||Math.abs(other.s-frame.s)>4.8)continue
     const x=other.x-frame.x,z=other.z-frame.z
     const sx=Math.sin(frame.yaw),cz=Math.cos(frame.yaw)
     const lat=x*cz+z*sx,along=z*cz-x*sx
     const danger=smooth(4.8,1.56,Math.abs(along))*smooth(2.2,.67,Math.abs(other.y-frame.y))
     const close=smooth(other.flight>.25?7.29:5,2.83,Math.abs(lat))
     const side=lat>0?1:0
     fold[side]=Math.max(fold[side],close*danger)
    }
    if(frame.flight>.02){
     // A wing next to a wall folds inboard before the tyre reaches it.
     // The exposed side stays open. The same pose drives its contrail.
     const pt=this.course.at(frame.s)
     const u=this.course.sky(frame.s),d=lane(pt,frame.x,frame.z)
     const wall=smooth(74,81,u)*smooth(155,146,u)
     if(wall>0){
      const high=this.course.floor(pt,d,true)
      const side=d>6.47?0:1
      const space=side===0?d-11.398:2.034-d
      const below=smooth(3.07,-.27,frame.y-high)
      const mask=d>10.6||d<2.34?1:0
      fold[side]=Math.max(fold[side],wall*below*mask*1.41*smooth(4.67,1.224,space))
     }
     if(u>78&&u<169){
      const right=d>0?1:0
      const floor=this.course.floor(pt,d)
      const beside=smooth(2.05,.13,frame.y-floor)*smooth(4.63,.81,pt.width+.672-Math.abs(d))
      fold[right]=Math.max(fold[right],beside*1.24)
     }
    }
    car.pose(frame,t,this.reduce)
   }
  }
  this.effects.draw(frames,t,this.low,this.reduce,this.cars)
  const leader=frames.reduce((lead,frame)=>Math.max(lead,frame.s),me.s)
  this.paint(t,me.s,false,this.course.length*3-leader,me.route)
 }
 destroy(){
  this.phantom?.dispose()
  for(const rider of this.cars)rider.dispose()
  this.effects.dispose();this.tokens.dispose()
  this.lights.dispose()
  this.scene.clear()
  this.renderer.dispose()
  this.renderer.forceContextLoss()
  this.renderer.domElement.remove()
 }
}
