import * as T from 'three'
import {clamp,mix,smooth} from '../../platform/math'
import type {Frame} from './display'
import type {Props} from './tokens'
import {galeWarning,galeRadius,type Shot,type Cast} from './parcels'
import {basePrize,charges,handoffTicks,prizeIndex,prizeShapes,ready,rollTicks} from './reels'
import {prizeModel} from './prize-models'
import {Brush,Pen} from './effects'

const tau=Math.PI*2,white=0xfffcec,gold=0xffc026
const storm=0x6867ff,lemon=0xffed38
const tint=[0xff6740,0x62edff,0xff255e,0xffdd48,0x9bef31,0xff325b,gold,storm]
const span=[1,.96,.97,1.22,1,1.36,1.09,1.04]
const p=new T.Vector3(),q=new T.Vector3(),n=new T.Vector3()

// Local coordinates are right, up, aft. Heading keeps a spinning kart's
// cargo trailing its path while the body turns independently underneath.
function pin(out:T.Vector3,d:Frame,x:number,y:number,z:number){
 const a=Math.sin(d.heading),b=Math.cos(d.heading)
 return out.set(d.x+b*x-a*z,d.y+y+d.bank*x-d.tilt*z,d.z+a*x+b*z)
}

// Let an attack enter the shot from behind without filling the chase lens.
function sight(me:Frame,e:{x:number;z:number}){
 const x=e.x-me.x,z=e.z-me.z
 return smooth(-4.8,-2.4,x*Math.sin(me.heading)-z*Math.cos(me.heading))*smooth(83**2,62**2,x*x+z*z)
}

/** A replay can seek in either direction. Reconstruct charge placement,
 * launch trails and all debris from the current exposure alone. */
export class Cargo{
 group=new T.Group()
 private ink=new Pen()
 private stamp=new T.Object3D()
 private models=prizeShapes.map((kind,i)=>{
  const {geometry,material}=prizeModel(kind)
  // Six racers with two triples apiece, plus overlapping volleys in flight.
  const batch=new T.InstancedMesh(geometry,material,kind===11?2:i===4||i===5?96:36)
  batch.instanceMatrix.setUsage(T.DynamicDrawUsage)
  batch.frustumCulled=false
  batch.count=0
  return batch
 })
 constructor(){this.group.add(...this.models,this.ink.mesh)}
 private place(kind:number,size:number,yaw:number,roll:number,pitch=-.23){
  const batch=this.models[prizeIndex(kind)],o=this.stamp
  if(batch.count>=batch.instanceMatrix.count)return
  o.position.copy(p);o.scale.setScalar(size)
  o.rotation.set(pitch,-yaw,roll,'YXZ')
  o.updateMatrix();batch.setMatrixAt(batch.count++,o.matrix)
 }
 private hold(d:Frame,me:Frame,spare:boolean,tick:number,t:number,quiet:boolean,weight:number){
  const id=spare?d.reserve:d.token,at=spare?d.reserveAt:d.pickedAt
  if(!id||!ready(tick,at))return
  const kind=basePrize(id),total=charges(id),count=spare?total:d.left
  // A reserve with a turning reel can change slots before becoming visible.
  const back=spare?1:quiet||d.promotedAt<=at?0:smooth(handoffTicks,0,tick-d.promotedAt)
  const age=tick-at-rollTicks
  const pop=quiet?1:.24+.92*smooth(0,8,age)-.16*smooth(8,17,age)
  const clock=quiet?0:t
  const orbit=total>1
  const radius=span[prizeIndex(kind)]*pop*(orbit?mix(.699,.481,back):mix(.886,.59,back))
  const bob=quiet?0:.078*Math.sin(clock*3.93+back)
  const sway=quiet?0:clamp(-.141*d.lean,-.168,.168)+.061*Math.sin(clock*2.31+back)
  const level=.752+.922*back+bob
  for(let i=0;i<count;i++){
   // Never divide by the remaining count. The other two satellites must
   // continue from exactly the same angles when one of them is fired.
   // Keep the two orbits in step, a tier apart even if both hold triples.
   const a=clock*2.25+tau*i/total+back*.083
   const wide=kind===4||kind===6
   const x=orbit?1.68*Math.sin(a):mix(wide?-1.413:-1.334,1.282,back)+sway
   const z=orbit?2.04*Math.cos(a)+.06:mix(2.16,1.733,back)+.16*d.thrust
   const y=orbit?level+.091*z:1.194+.629*back+.861*back*(1-back)+bob
   pin(p,d,x,y,z)
   const clearance=d===me?1:smooth(1.14,1.97,Math.hypot(p.x-me.x,p.z-me.z))
   const size=radius*weight*clearance
   if(size<.012)continue
   const roll=kind===1?.277:kind===6?-.103:0
   this.place(kind,size,d.heading+.123*Math.sin(clock*2.8+a)+(kind===4?.24:0),roll+.67*sway+.38*d.bank)
   if(d.s-me.s>28)continue
   const color=tint[prizeIndex(kind)],alpha=(1-.42*back)*weight*clearance
   this.ink.mark(p,color,.47*alpha,size*.88)
   if(quiet)continue
   const glint=smooth(23,5,age)*alpha
   if(glint>0){
    pin(q,d,x-size*.31,y+size*.36,z+size*.23)
    this.ink.mark(q,white,glint,size*.34,size*.414,Brush.Star,.39+t*2.6)
   }
   if(orbit){
    // A short arc connects each satellite to its own wake. Gaps between
    // arcs make the remaining charges countable against a busy road.
    for(let j=1;j<=5;j++){
     const b=a-j*.186,r=2.04*Math.cos(b)+.06,f=1-j*.2
     pin(q,d,1.68*Math.sin(b),level+.091*r,r)
     this.ink.stroke(p,q,n.set(0,size*(.042+.037*f),0),j===1?white:color,alpha*(f+.2),alpha*f)
     p.copy(q)
    }
   }else if(d===me){
    for(let j=0;j<3;j++){
     const f=(clock*1.58+j/3+back*.39)%1
     const r=(.056+.059*(j===0?1:0))*size
     pin(q,d,x+.366*size*Math.sin(j*2.19+f),y-size*(.17+.44*f),z+size*(.29+.83*f))
     this.ink.mark(q,j?color:white,alpha*Math.sin(Math.PI*f),r,1.47*r,j?Brush.Flare:Brush.Star,.39)
    }
   }
  }
 }
 private coronation(d:Frame,t:number,quiet:boolean,weight:number,age:number){
  const a=quiet?0:t*2.65,fade=weight*smooth(0,.36,d.crown)
  const rise=quiet?1:smooth(0,.244,age),centre=smooth(.13,.342,age)
  // Keep the band lit in flight, but fold the crest under the glider.
  const size=fade*smooth(.51,.03,d.flight)
  if(size>.01){
   const arc=quiet?1:centre
   pin(p,d,1.29*(arc-1),1.08+2.34*rise+.21*Math.sin(Math.PI*rise)+.085*Math.sin(a*2),2.04-1.83*arc)
   this.place(7,1.16*size,d.heading+a*.42,.065*Math.sin(a)+.35*(arc-1))
   this.ink.mark(p,gold,.76*size,1.36*size)
  }
  for(let i=0;i<30;i++){
   const phase=a+tau*i/30,next=phase+tau/30
   const crest=i%5===2
   pin(p,d,1.51*Math.sin(phase),crest?.926:.46,1.81*Math.cos(phase))
   pin(q,d,1.51*Math.sin(next),i%5===1?.926:.46,1.81*Math.cos(next))
   this.ink.stroke(p,q,n.set(0,.113,0),gold,.84*fade)
   this.ink.stroke(p,q,n.set(0,.037,0),white,.94*fade)
   if(crest){
    this.ink.mark(p,gold,.79*fade,.392)
    this.ink.mark(p,white,.98*fade,.138,.218,Brush.Star)
   }
  }
 }
 private storm(s:Shot,leader:Frame|undefined,quiet:boolean,fade:number){
  const {x,y,z,yaw}=s,a=Math.sin(yaw),b=Math.cos(yaw)
  const dive=s.warning==null?0:clamp(1-s.warning/galeWarning)
  // Two tapered wind ribbons separate the storm from a low, straight shot.
  const spin=quiet?0:Math.sin(s.age*9)
  p.set(x,y,z)
  this.place(11,fade*(1.95-.52*dive),yaw,.145*spin,-.09-.28*dive)
  this.ink.mark(p,storm,fade*.48,2.01)
  if(!quiet&&dive<.9){
   const length=(1-dive)*smooth(0,.19,s.age)
   for(const side of [-1,1]){
    p.set(x+side*b*.7,y+.13,z+side*a*.7)
    for(let j=1;j<=7;j++){
     const u=j/7,d=j*length,r=side*(.7+.52*u+.22*Math.sin(s.age*11-j*.98))
     q.set(x+b*r-a*d,y+.086+u*(.51+.33*spin),z+a*r+b*d)
     const w=(1.23-u)*.16
     this.ink.stroke(p,q,n.set(b*w,.035,a*w),storm,fade*(1-u*.8),fade*(1-u))
     this.ink.stroke(p,q,n.multiplyScalar(.42),side===1?lemon:white,fade*(1-u),fade*(1-u))
     p.copy(q)
    }
   }
  }
  if(s.warning==null||!leader)return
  // The outer edge tracks the committed lane, even when the leader turns
  // out from under the cloud. Keep the warning on reduced motion too.
  const track=leader.heading,sa=Math.sin(track),ca=Math.cos(track)
  const h=leader.ground+.105+leader.bank*((x-leader.x)*ca+(z-leader.z)*sa)
  const ring=(out:T.Vector3,theta:number,r:number)=>{
   const dx=Math.sin(theta)*r,dz=Math.cos(theta)*r
   return out.set(x+ca*dx-sa*dz,h+dx*leader.bank-dz*leader.tilt,z+sa*dx+ca*dz)
  }
  const limit=galeRadius
  for(let j=0;j<32;j++){
   const k=(j+(quiet?0:3*dive))*tau/32
   ring(p,k,limit);ring(q,k+.185,limit)
   this.ink.stroke(p,q,n.set(.18*Math.sin(k-track),0,.18*Math.cos(k-track)),storm,fade)
   this.ink.stroke(p,q,n.multiplyScalar(.54),lemon,fade)
   if(j%8===0){
    this.ink.mark(p,white,fade,.2,.23,Brush.Star)
    if(!quiet){
     ring(q,k,2.23-.9*dive)
     this.ink.stroke(p,q,n.set(.065*Math.cos(k-track),0,-.065*Math.sin(k-track)),white,fade)
    }
   }
  }
  if(!quiet&&dive>.44){
   p.set(x,y-.19,z)
   for(let i=1;i<=5;i++){
    const j=i===5?0:(i%2?1:-1)*.28
    q.set(x+j*b,mix(y-.19,h,i/5),z+j*a)
    this.ink.stroke(p,q,n.set(.082*b,0,.082*a),lemon,fade)
    this.ink.stroke(p,q,n.multiplyScalar(.46),white,fade)
    p.copy(q)
   }
  }
 }
 private flight(s:Shot,me:Frame,quiet:boolean,leader?:Frame){
  const fade=sight(me,s)
  if(fade<.01)return
  if(s.kind===11){this.storm(s,leader,quiet,fade);return}
  const mail=s.kind===6,a=Math.sin(s.yaw),b=Math.cos(s.yaw)
  const bank=quiet?0:mail?.18*Math.sin(s.age*14):s.age*8.91
  p.set(s.x,s.y,s.z)
  this.place(s.kind,(mail?1.69:.937)*fade,s.yaw,bank)
  const color=tint[prizeIndex(s.kind)]
  this.ink.mark(p,color,.65*fade,mail?1.27:1.03)
  // Twin streamers at the wingtips and a compact green comet for Skip.
  const reach=(mail?3.17:2.07)*fade*smooth(0,.083,s.age)
  for(let side=mail?-1:0;side<=1;side+=2){
   const x=side*.56,y=side*bank*.58,width=mail?.086:.159
   p.set(s.x+x*b,s.y+y,s.z+x*a)
   q.set(p.x-a*reach,p.y+.12,p.z+b*reach)
   this.ink.stroke(p,q,n.set(width*b,0,width*a),color,.91*fade,0)
   this.ink.stroke(p,q,n.multiplyScalar(.38),white,.97*fade,0)
   if(!quiet){
    p.lerp(q,.57+.265*Math.sin(s.age*17+side))
    this.ink.mark(p,white,fade,.146,.204,Brush.Star,side*.38)
   }
  }
 }
 private splash(e:Cast,me:Frame,age:number,quiet:boolean){
  const fade=sight(me,e)*smooth(.47,.14,age)
  if(!fade)return
  const jam=e.kind===3,mail=e.kind===6,color=tint[prizeIndex(e.kind)]
  p.set(e.x,e.y+(jam?.31:0),e.z)
  this.ink.mark(p,color,fade*smooth(.253,0,age),quiet?.58:1.79)
  if(e.kind===11){
   this.ink.mark(p,lemon,fade,quiet?.37:1.09,quiet?.43:1.44,Brush.Star)
   if(!quiet)for(let j=0;j<8;j++){
    const a=e.yaw+j*tau/8,r=.64+age*4
    q.set(e.x+r*Math.sin(a),e.y+.45+age*(1+j%3),e.z+r*Math.cos(a))
    this.ink.mark(q,j%2?storm:lemon,fade*.84,.51,.65,j%2?Brush.Puff:Brush.Star,a)
   }
  }
  if(quiet)return
  this.ink.mark(p,white,fade*smooth(.183,.03,age),.974,1.423,Brush.Star,.32)
  for(let j=0;j<14;j++){
   const a=e.yaw+j*tau/14,r=(.19+age*(jam?3.58:6.65))*(1+.21*Math.sin(j*7.93))
   const height=age*(3.72+2.685*Math.cos(j*5.17)-11*age)
   q.set(e.x+r*Math.sin(a),p.y+height,e.z+r*Math.cos(a))
   const radius=(.146+.071*Math.sin(j*8.19))*fade
   this.ink.mark(q,j%4?color:white,fade,radius,radius*(jam?1.33:1.86),
    j%4===0?Brush.Star:jam?Brush.Flare:mail?Brush.Chip:Brush.Petal,a+age*6.07)
  }
 }
 private cast(e:Cast,d:Frame,me:Frame,age:number,quiet:boolean){
  if(e.bank){
   const fade=sight(me,e)*smooth(quiet?.14:.29,.036,age)
   if(!fade)return
   const green=tint[prizeIndex(5)]
   p.set(e.x,e.y,e.z)
   this.ink.mark(p,green,fade*.84,quiet?.52:1.31)
   this.ink.mark(p,white,fade,quiet?.32:.75,quiet?.42:1.06,Brush.Star,.38)
   if(!quiet)for(let i=-2;i<=2;i++){
    const a=e.yaw+i*.49,r=(.18+age*6.8)*(1-.12*Math.abs(i))
    q.set(e.x+r*Math.sin(a),e.y+age*(3.2-(i%2)*1.3-7*age),e.z-r*Math.cos(a))
    this.ink.mark(q,i%2?lemon:green,fade,.13,.36,Brush.Chip,i*.59)
   }
   return
  }
  if(e.impact||e.kind===3)this.splash(e,me,age,quiet)
  if(e.impact||!d||d.s<me.s-2.33)return
  const fade=sight(me,d)*smooth(.47,.12,age)
  if(!fade||quiet||d.plunge)return
  const kind=e.kind,color=tint[prizeIndex(kind)],u=age/.47
  if(kind===3){
   // The stationary spill leaves the chase view almost immediately.
   // A short fan of droplets peels away from the tail of the moving kart.
   for(let i=0;i<8;i++){
    const x=(i%2?1:-1)*(.33+.108*i+u*.93)
    const y=.719+.19*Math.cos(i*2.68)+age*(.51+3.58*Math.sin(i*2.41)-10.7*age)
    const z=1.82+2.41*u+.362*Math.sin(i*1.77)
    const r=(.059+.073*Math.cos(i*3.89)**2)*fade
    pin(p,d,x,y,z)
    this.ink.mark(p,0xc80444,fade,r,r*1.35,Brush.Dot,-x*.43)
    this.ink.mark(p,color,fade,r*.86,r*1.176,Brush.Dot,-x*.43)
    pin(q,d,x-.27*r,y+.54*r,z+.03)
    this.ink.mark(q,white,.88*fade,r*.31,r*.19,Brush.Dot,-x*.43)
   }
  }else if(kind===1||kind===5||kind===6||kind===11){
   // Boost streams backwards, launch streaks rush forward past the driver.
   const boost=kind===1,z=boost?1.27+u*1.38:1.9-6.4*u
   for(let i=0;i<6;i++){
    const side=i%2?1:-1,out=side*((boost?.61:1.33)+.064*i)
    const h=.58+.187*Math.floor(i/2)+.17*Math.sin(5.18*i+age*9)
    pin(p,d,out,h,z)
    pin(q,d,out+side*.34,h+.136,z+(boost?1.88:2.19))
    this.ink.stroke(p,q,n.set(0,boost?.16:.092,0),color,.96*fade,0)
    this.ink.stroke(p,q,n.set(0,boost?.064:.033,0),white,fade,0)
    if(boost)this.ink.mark(p,color,.72*fade,.386,.423,Brush.Flash)
    if(i<2)this.ink.mark(p,white,.85*fade,.161,.278,Brush.Star,.57*side)
   }
  }else{
   const bubble=kind===2,horn=kind===4
   for(let i=0;i<12;i++){
    const a=tau*i/12,r=1.16+(horn?6.89:1.19)*u
    const y=.49+(horn?.38:2.94)*u+.29*Math.cos(8.14*i)
    pin(p,d,r*Math.sin(a),y,r*Math.cos(a))
    if(bubble){
     const size=.139+.064*Math.cos(a*5)
     this.ink.mark(p,color,.64*fade,size,size,Brush.Flare)
     p.y+=size*.48
     this.ink.mark(p,white,.93*fade,size*.26,size*.171,Brush.Dot,.36)
    }else this.ink.mark(p,color,fade,.18,.421,horn?Brush.Chip:Brush.Star,horn?-a:0)
   }
  }
 }
 show(r:Props,frames:Frame[],t:number,reduce:boolean){
  this.group.visible=!r.trial
  if(r.trial)return
  const me=frames[0]
  for(const model of this.models)model.count=0
  for(let i=0;i<frames.length;i++){
   const d=frames[i]
   const gap=d.s-me.s,weight=smooth(-2.33,-.19,gap)*smooth(62,49,gap)
   if(d.plunge||!weight)continue
   if(d.crown>0){
    let age=1
    for(const e of r.casts)if(e.kind===7&&e.owner===i)age=t-e.at/60
    this.coronation(d,t,reduce,weight,age)
   }
   if(d.token)this.hold(d,me,false,r.tick,t+i*.71,reduce,weight)
   if(d.reserve)this.hold(d,me,true,r.tick,t+i*.71,reduce,weight)
  }
  for(const s of r.shots)this.flight(s,me,reduce,s.target==null?undefined:frames[s.target])
  for(const e of r.casts)this.cast(e,frames[e.owner],me,Math.max(0,t-e.at/60),reduce)
  for(const model of this.models){
   model.visible=model.count>0
   if(model.visible)model.instanceMatrix.needsUpdate=true
  }
  this.ink.send()
 }
}
