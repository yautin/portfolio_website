import {Clay,Diorama,pi,rise,tint,turn,cream} from './clay'
import {knoll,shoulder} from './land'
import {rng,clamp} from '../../packages/platform/math'

const {sin,cos}=Math
// A small set of castings, gathered into sweeps across the hills (shared by
// shadow and colour passes). The seed heads bend with the long grass.
function barley(b:Clay,seed:number){
 const r=rng(1582+seed)
 for(let i=0;i<17;i++){
  const x=(r()-.5)*3.41,z=(r()-.5)*1.9
  const h=.54+.81*r(),a=r()*pi
  const c=[0xffc02a,0xffd451,0xffec60,0xe99718,0xffad1e][i%5]
  b.wind=209
  b.grid(2,3,(u,v)=>{
   const w=(u-.5)*(.164+.285*(1-v))+(1-(2*u-1)**2)*.031
   return [x+cos(a)*w+.22*v*v,(h+.661)*v-.661,z+sin(a)*w]
  },(_u,v)=>tint(0xb0bd2a,c,v))
  b.wind=210
  b.grid(2,2,(u,v)=>{
   const w=(u-.5)*(.095+.233*sin(v*pi))
   return [x+cos(a)*w+.22+.191*v,h-.12+.345*v+.136*sin(u*pi)*v,z+sin(a)*w+.055*sin(u*pi)]
  },(_u,v)=>tint(c,0xfff59a,v*.61))
  b.wind=0
 }
}
function daisies(b:Clay,seed:number){
 const r=rng(6032+seed*267)
 for(let i=0;i<10;i++){
  const a=turn*r(),radius=2.39*r(),x=radius*cos(a),z=radius*.536*sin(a)
  const h=(1.56-radius*.36)*(.46+.31*r())
  const colour=[cream,0xff915e,0xff872f,0xf64938][seed]
  b.bulb(x,-.058,z,.739,.429,.868,rise(0x8fca21,.534),5,3)
  for(const side of [-1,1]){
   b.bulb(x+side*.234,h*.186,z,.166,h*.79,.179,rise(side<0?0x5bac12:0x3eaa46),5,3,[.499*sin(a),a,-side*.6])
  }
  // A single folded petal fan with a separate honey button.
  b.at(x,h,z,[-.476,0,.31*cos(a)],()=>{
   b.grid(10,1,(u,v)=>{
    const t=turn*u,d=(Math.cos(5*t)*.069+.267)*v
    return [sin(t)*d,cos(t)*d,d*.354]
   },(u)=>tint(colour,0xffeee2,.27+.22*sin(5*u*turn)),0,[1,1,0],false)
   b.bulb(0,0,.046,.121,.124,.112,0xffb208,6,3)
  })
 }
}
export function fields(w:Diorama){
 const r=rng(253)
 const crops=[0,1,2].map(i=>w.part('barley'+i,b=>barley(b,i)))
 const asters=[0,1,2,3].map(i=>w.part('meadow flower'+i,b=>daisies(b,i)))
 const plant=(id:number,s:number,side:number,off:number,angle:number,scale:number,ground=0)=>{
  off+=w.course.grass(s,side)
  if(off+1.9>shoulder(w.course,s,side)*.8)return
  const p=w.course.at(s),h=knoll(w.course,s,side,off)-.112
  const slope=Math.atan((knoll(w.course,s,side,off+.32)-knoll(w.course,s,side,off-.32))/.64)
  const pitch=Math.atan((knoll(w.course,s+.32,side,off)-knoll(w.course,s-.32,side,off))/.64)
  const i=w.spots.length
  w.at(id,s,side*(p.width+off),h+ground,angle,scale,2)
  const item=w.spots[i]
  // Tilt the tuft with the hillside without pitching the heads into the soil.
  item.r=[clamp(p.tilt+pitch,-.438,.438),-p.yaw+angle,clamp(p.bank+side*slope,-.454,.454)]
 }
 for(const [a,from,to] of [[-1,420,465],[1,459,521],[-1,496,537],[1,553,590],[-1,570,605]]){
  for(let s=from;s<to;s+=3.08){
   const k=(s-from)/(to-from),base=6.194+sin(6.28*k)*1.37+(.5-r())*.43
   for(let j=0;j<3.61*sin(pi*k);j++){
    const d=base+j*1.857
    plant(crops[Math.floor(r()*3)],s+j*.12,a,d,.163+.08*sin(s),1+r()*.35)
   }
  }
 }
 for(const [a,s] of [[-1,431],[1,446],[-1,474],[1,479],[-1,509],[1,523],[-1,549],[1,572],[1,602]]){
  const group=r()>.5?0:2
  for(let i=0;i<6;i++){
   const t=s+i*2.6-3.2
   plant(asters[group+Math.round(r()*.71)],t,a,2.977+.677*sin(i*1.622)+r()*.754,1.373+.384*r(),.866+.497*r(),.039)
  }
 }
}
