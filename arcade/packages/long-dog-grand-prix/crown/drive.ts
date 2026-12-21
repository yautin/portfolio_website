import {DT, approach, clamp, mix, smooth} from '../../platform/math'
import type {Cue} from '../../platform/types'
import type {Motion} from './stable'

export const wrap=(a:number)=>Math.atan2(Math.sin(a),Math.cos(a))
export const angleMix=(a:number,b:number,t:number)=>a+wrap(b-a)*t
// Three shared handling families. Bodywork and pilot selection live in fleet.ts.
export const cars=[
 {kind:'Roadster',width:.89,top:32.4,accel:14.6,rate:1.09,grip:1,weight:1,dirt:.58,glide:1},
 {kind:'Motorbike',width:.48,top:32.34,accel:17.2,rate:1.2,grip:1.22,weight:.76,dirt:.47,glide:1.075},
 {kind:'ATV',width:1.08,top:32.5,accel:11.3,rate:.99,grip:.89,weight:1.34,dirt:.83,glide:.96}
] as const
export type Car=typeof cars[number]
// Touch and controller share a brake that selects reverse after a hold.
// Keyboard pedals distinguish a deliberate reverse from a stop.
export interface Command{turn:number;gas:number;brake:number;pedal?:'stop'|'reverse';drift:boolean;item:boolean}
export const gas:Command={turn:0,gas:1,brake:0,drift:false,item:false}
export const spark=(power:number)=>power>=1.76?3:power>=1.06?2:power>=.46?1:0
export const neutralCue:Cue=()=>{}
const decay=(n:number)=>Math.max(0,n-DT)

/** Horizontal motion is entirely in world space. Track projection, lap progress
 * and walls are callers of this solver. No track tangent enters the steering. */
export class Motor implements Motion {
 x=0;y=0;z=0;speed=0;vy=0;ground=0;heading=0;yaw=0;pitch=0;tilt=0;bank=0;spin=0
 steer=0;lean=0;wobble=0;bounce=0;slide=0;thrust=0;brake=0;shield=0;flight=0
 throttle=0;wheel=0;omega=0;slip=0;pushX=0;pushZ=0;spring=0;springV=0
 boost=0;draft=0;stun=0;safety=0;lostGrip=0;rub=0;offRoad=0
 airborne=false;wing=false;hang=0;airTime=0;airSteer=0;landing=0;launched=0
 charge=0;side=0;stage=0;boostStage=0;cool=0;flick=0;drifts=0;boosts=0;next=0
 brakeTime=0;reverse=false;spinOut=0;lastImpact=0;held=false
 readonly car:Car
 constructor(readonly type:number,readonly cue:Cue=neutralCue){
  this.car=cars[type]
 }
 get lift(){return this.y-this.ground}
 get vx(){return Math.sin(this.heading)*this.speed+this.pushX}
 get vz(){return -Math.cos(this.heading)*this.speed+this.pushZ}
 resetGrip(){
  this.charge=this.side=this.stage=0
 }
 cancel(){
  this.resetGrip()
  this.wheel=this.omega=this.steer=this.brakeTime=0
  this.reverse=false
  this.held=true
 }
 burst(stage=1,time=[0,.74,1.29,1.92][stage]){
  this.boost=Math.max(this.boost,time)
  this.boostStage=Math.max(this.boostStage,stage)
  this.speed=Math.min(this.car.top+15,Math.max(0,this.speed)+3.72+.74*stage)
  this.springV+=2.9
  this.cue('boost')
 }
 jump(launch:number,wing=false){
  if(this.airborne)return
  this.airborne=true;this.airTime=0;this.wing=wing
  this.vy=launch;this.airSteer=this.heading
  this.springV+=5.5;this.launched++
  if(wing)this.speed=clamp(Math.abs(this.speed)+4,32,46)
  this.cue(wing?'dash':'jump')
 }
 impact(force:number,sign:number){
  this.wobble=sign*clamp(force)
  if(!this.rub){
   if(force>.25)this.resetGrip()
   this.springV+=clamp(force)*6
   this.cue(force>.35?'hit':'scrape',sign*.5)
   this.rub=.3
  }
  if(force>.48)this.boost=0
 }
 hit(x:number,z:number,heavy=false){
  if(this.safety>0||this.wing)return false
  if(this.shield>0){
   this.shield=0;this.safety=1.5;this.cue('block')
   return false
  }
  this.safety=1.63
  this.pushX+=x/this.car.weight;this.pushZ+=z/this.car.weight
  this.speed*=heavy?.62:.85
  this.stun=heavy?.19:.08
  this.spinOut=heavy?.52:0
  this.impact(heavy?.88:.57,Math.sign(x||z))
  return true
 }
 advance(k:Command){
  const {car}=this
  this.stun=decay(this.stun);this.safety=decay(this.safety);this.rub=decay(this.rub)
  this.lostGrip=decay(this.lostGrip);this.shield=decay(this.shield)
  this.boost=decay(this.boost);if(!this.boost)this.boostStage=0
  this.cool=decay(this.cool);this.draft=decay(this.draft);this.landing=decay(this.landing)
  this.spinOut=decay(this.spinOut);this.lastImpact=decay(this.lastImpact)
  const input=this.stun>0?0:clamp(k.turn,-1,1)
  const reverseTurn=this.wheel*input<0
  this.wheel=approach(this.wheel,input,input?(reverseTurn?14.5:9.8):20,DT)
  const rolling=Math.abs(this.speed)
  const braking=clamp(k.brake)
  this.throttle=braking>.01?0:clamp(k.gas)
  this.brake=braking
  this.brakeTime=braking>.35&&!this.airborne&&!k.pedal?this.brakeTime+DT:0
  if(!braking)this.reverse=false
  const canSlide=!this.stun&&!this.airborne&&this.speed>9&&!braking&&!this.lostGrip
  if(!k.drift)this.held=false
  if(this.side){
   if(!k.drift||braking||this.wing||this.stun||this.speed<7){
    if(!k.drift&&this.stage&&!braking&&!this.stun){
     const clean=Math.abs(this.omega)<.86&&Math.abs(this.slip)<.38
     this.burst(this.stage,[0,.74,1.29,1.92][this.stage]+(clean?.26:0))
     this.boosts++;this.next=this.stage
    }
    this.cool=.29
    this.resetGrip()
   }
  }else if(canSlide&&k.drift&&!this.held&&!this.cool&&Math.abs(input)>.22){
   this.side=Math.sign(input);this.flick=.136;this.springV+=5.3;this.drifts++
   this.cue('gate',.4*this.side)
  }
  this.held=this.held||!!this.side
  this.flick=decay(this.flick)
  // A little inward lock keeps a slide alive. Countersteer increases the radius
  // and brings the chassis back over the tyres before a clean release.
  const signed=this.wheel*this.side
  const arc=this.side?this.side*clamp(.705+.85*signed,-.2,1.55):this.wheel
  // A bank supports a tighter arc into the corner. Countersteering
  // remains free and braking transfers weight onto the front wheels.
  const banking=smooth(.03,.29,-arc*this.bank)
  const gripBonus=1+.17*banking+.24*braking+.069*smooth(18,39,rolling)
  const gain=car.rate*mix(1.41,1,smooth(13,33,rolling))*smooth(.1,5.5,rolling)*gripBonus
  const turnRate=this.wing?.666*input:gain*arc*(this.speed<0?-1:1)
  const grip=car.grip*(this.lostGrip?.32:1)*(1-.27*this.offRoad)
  this.omega=approach(this.omega,turnRate,this.airborne?(this.wing?7:4.1):grip*(this.side?9.4:input?12.8:18.4),DT)
  this.heading=wrap(this.heading+this.omega*DT)
  if(this.wing){
   // The tail vane recentres as the wing levels, so holding a thumb gives
   // lateral control without sending the driver into a midair U-turn.
   const diff=wrap(this.heading-this.airSteer)
   this.heading=this.airSteer+clamp(diff*Math.exp(-DT*(input?2.62:3.92)),-.254,.254)
  }
  if(this.side&&canSlide){
   const before=this.stage
   this.charge=Math.min(2.01,this.charge+DT*clamp(Math.abs(this.omega)*.56+.38,.24,1.16)*smooth(6,22,this.speed))
   this.stage=spark(this.charge)
   if(this.stage!==before){this.cue('link',.35*this.side);this.springV+=1.24}
  }
  const slide=this.side?this.side*(.337+.177*signed+.086*this.flick/.136):.042*this.omega
  this.slip=approach(this.slip,slide,(this.side?9:13)*grip,DT)
  this.slide=this.side*this.charge
  this.steer=approach(this.steer,this.side?(.44*this.wheel-.58*this.side):this.wheel,17,DT)
  const spin=this.spinOut>0?Math.PI*2*(1-this.spinOut/.52):0
  this.yaw=wrap(this.heading+this.slip+spin)
  this.lean=approach(this.lean,this.wing?input:.72*this.omega+.3*this.side,9.1,DT)
  if(this.wing){
   // A dive trades altitude for speed. Flaring exposes the wing and lengthens the descent.
   this.speed=approach(this.speed,(this.boost>0?46:38)+k.gas*3.6-braking*6,1.9,DT)
   this.pitch=approach(this.pitch,-.058+.164*braking-.096*k.gas,4.6,DT)
  }else if(!this.airborne){
   if(braking){
    if(k.pedal)this.reverse=k.pedal==='reverse'&&this.speed<=0
    else if(this.speed<.15&&this.brakeTime>.45)this.reverse=true
    const stop=braking*DT*29
    if(this.reverse)this.speed=Math.max(-8,this.speed-braking*DT*11)
    else if(k.pedal==='stop'&&this.speed<0)this.speed=Math.min(0,this.speed+stop)
    else this.speed=Math.max(0,this.speed-stop)
    this.boost=0
   }else{
    const v=this.speed
    const boost=this.boost>0
    const dirt=mix(1,car.dirt,this.offRoad*(boost?.42:1))
    const coast=5.25*smooth(-.063,-.299,this.tilt)
    const max=(car.top+coast+(boost?7.6+1.65*this.boostStage:0)+(this.draft?2.6:0))*dirt
    const gas=boost?1:clamp(k.gas)
    if(v<0)this.speed=Math.min(0,v+DT*(8+17*gas))
    else{
     const accel=gas*(boost?24:car.accel*(1-.54*clamp(v/max)**2))
     const drag=(1-gas)*(4.1+.134*v)+(this.side?3.9:3.48*this.wheel*this.wheel)
     // Slopes affect a rolling kart, but cannot launch a parked one.
     const hill=v||gas?12*Math.sin(this.tilt):0
     this.speed=v>max?approach(v,max,this.offRoad?4.5:1.89,DT):clamp(v+DT*(accel-drag-hill),0,max)
    }
   }
  }
  this.thrust=approach(this.thrust,this.boost?1:0,this.boost?22:8,DT)
  this.x+=this.vx*DT
  this.z+=this.vz*DT
  this.pushX*=.927;this.pushZ*=.927
  this.wobble*=.913
  this.spin+=this.speed*DT
 }
 surface(y:number,tilt=0,bank=0){
  this.ground=y
  if(this.airborne){
   this.airTime+=DT
   if(this.wing){
    const terminal=(-7.4+this.pitch*19)/this.car.glide
    this.vy=approach(this.vy,terminal,this.airTime<.38?2.55:2,DT)
   }else this.vy-=24*DT
   this.y+=this.vy*DT
   if(this.y<=y&&this.vy<0){
    const impact=clamp(-this.vy*.091)
    this.y=y;this.vy=0;this.airborne=false;this.landing=.32
    if(this.wing&&Math.abs(this.lean)<.35)this.burst(1,.6)
    this.wing=false;this.springV=-5.8-4.8*impact
    this.cue('land')
   }
  }else this.y=y
  this.hang=approach(this.hang,this.airborne?1:0,8,DT)
  this.flight=clamp(this.flight+DT*(this.wing?3.4:-5))
  const pitch=this.airborne?(this.wing?this.pitch+clamp(this.vy/52,0,.23):this.vy/43):tilt
  this.tilt=approach(this.tilt,pitch,9.2,DT)
  this.bank=approach(this.bank,this.wing?-.315*this.lean:bank,7.6,DT)
  this.springV+=DT*(-233*this.spring-13.7*this.springV)
  this.spring=clamp(this.spring+DT*this.springV,-.71,.52)
  this.bounce=this.spring*2
 }
}

