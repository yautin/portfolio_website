import {clamp,DT,mix,smooth} from '../../platform/math'
import {lane,mod,offset,ribbon,type Fork,type Kingdom,type PathPoint} from './course'
import {wrap} from './drive'
import type {Run} from './race'

// The same draw for drivers and rivals. Keep defensive items near the front
// and save the longer boosts for a chase. No homing mail for the leader.
//                 Rocket x3  Bubble Crown  Jam x3  Bark  Skip x3 Swift
const order=         [ 1,  8,    2,    7,    3,  9,    4,   5, 10,  6]
const odds=[
                      [25,  1,   32,    0,   20,  4,    8,   9,  1,  0],
                      [24,  3,   23,    0,   14,  2,    9,  15,  2,  8],
                      [24,  5,   20,    0,   10,  3,   12,  14,  3,  9],
                      [27,  8,   18,    2,    7,  3,    9,  12,  4, 10],
                      [28, 11,   16,    5,    5,  2,    8,  11,  4, 10],
                      [28, 18,   10,    8,    3,  2,    7,   9,  5, 10]
]
export function drawPrize(place:number,roll:number,first=false){
 if(first)return roll<.54?1:2
 const row=odds[place-1]??odds[0]
 let ticket=roll*100
 for(let i=0;i<row.length;i++)if((ticket-=row[i])<0)return order[i]
 return 1
}

// A distinct ticket per pickup. The two ordinary reels consume their usual
// rolls even when Gale wins. Holding a prize cannot reroll this lottery.
export function galeTicket(seed:number,tick:number,crate:number,driver:number){
 let n=seed^Math.imul(tick,0x9e3779b1)^Math.imul(1+crate,0x85ebca6b)^Math.imul(1+driver,0xc2b2ae35)
 n=Math.imul(n^(n>>>16),0x21f0aaad)
 n=Math.imul(n^(n>>>15),0x735a2d97)
 return ((n^(n>>>15))>>>0)<4294967296/240
}
export const galeWarning=.85
export const galeRadius=1.32
type Location={owner:number;x:number;y:number;z:number;yaw:number}
export type Cast=Location&{at:number;kind:number;impact:boolean;bank?:boolean}
export type Shot=Location&{
 id:number;kind:5|6|11;s:number;d:number;age:number;life:number
 via?:Fork;upper:boolean;bounces:number
 target?:number;warning?:number;aim?:number;alerted?:boolean
}

// A locked letter closing on the player gives a last chance to shield.
export const nearMail=(q:Shot,me:Run)=>
 q.kind===6&&q.life>0&&q.target===me.id&&me.s-q.s>0&&me.s-q.s<20

export function launchShot(d:Run,kind:Shot['kind'],id:number):Shot{
 return {kind,id,owner:d.id,x:d.x,y:d.y+(kind===5?.49:.94),z:d.z,yaw:d.heading,s:d.s,d:d.d,
  via:d.via,upper:d.upper,bounces:0,age:0,life:kind===5?2.6:kind===6?2.8:16}
}

// A letter looks only along its current road. A kart on the street below
// the canopy, another turn of the spiral or the opposite fork is ineligible.
function nearest(q:Shot,field:Run[]){
 let target:Run|undefined,range=70
 for(const o of field){
  if(o.id===q.owner||o.finish||o.plunge||o.wing||o.via!==q.via||o.upper!==q.upper)continue
  // Keep the first reachable address until passed. Distances include the
  // lap count, so a lapped driver cannot steal a letter at the finish line.
  const gap=o.s-q.s
  if(gap<=0||gap>=70)continue
  if(o.id===q.target)return {target:o,range:gap}
  if(!target||gap<range||gap===range&&o.id<target.id){target=o;range=gap}
 }
 return {target,range}
}

function bounds(c:Kingdom,p:PathPoint,via:Fork|undefined,upper:boolean,d:number){
 const edge=c.bounds(p,via)
 const u=c.sky(p.s)
 if(u>=78&&u<154){
  if(upper)return {lo:2.34,hi:10.6}
  if(d>6.47)edge.lo=11.36
  else edge.hi=1.96
 }
 return edge
}

// Gale sails above the course, passing the pack without contact. A lead
// change resets the approach. No driver inherits another driver's warning.
function gale(q:Shot,c:Kingdom,field:Run[]){
 let leader=field[0]
 for(const o of field){
  if(o.finish){q.life=0;return}
  if(o.nose>leader.nose||o.nose===leader.nose&&o.id<leader.id)leader=o
 }
 if(!leader||leader.id===q.owner){q.life=0;return}
 if(q.target!==leader.id){
  q.target=leader.id
  q.warning=q.aim=undefined
 }
 const safe=leader.wing||leader.airborne||leader.plunge||leader.rescue||leader.marketDrop
 const prior=q.s,x=q.x,z=q.z
 if(q.warning===undefined){
  // Aim for the leader's current lap without flying an extra circuit for
  // every lap the sender has lost. Keep world position continuous.
  if(leader.s-q.s>=c.length)q.s+=Math.floor((leader.s-q.s)/c.length)*c.length
  q.s+=clamp(leader.s-q.s,-40*DT,158*DT)
  q.d+=clamp((leader.s-q.s>48?0:leader.d)-q.d,-34*DT,34*DT)
  // Wait for an imminent fork to resolve before promising a landing lane.
  if(!safe&&q.age>=.3&&q.s===leader.s&&Math.abs(q.d-leader.d)<.2&&q.life>galeWarning+DT&&
     c.fork(q.s)===c.fork(q.s+leader.speed*galeWarning)){
   q.warning=galeWarning
   q.aim=q.d=leader.d
   q.via=leader.via;q.upper=leader.upper
  }
 }else{
  // A change of road or taking flight evades the dive. On a winding
  // branch lock to the lane relative to its centre, not the driver's lane.
  if(safe||leader.via!==q.via||leader.upper!==q.upper){q.life=0;return}
  q.s=leader.s
  const route=q.via
  if(route){
   const centre=(s:number)=>ribbon(c.at(s),route,mod(s,c.length)).d
   q.d+=centre(q.s)-centre(prior)
  }
  q.aim=q.d
  q.warning=q.warning>DT+1e-8?q.warning-DT:0
 }
 const p=c.at(q.s),pos=offset(p,q.d),sky=c.sky(q.s)
 q.x=pos.x;q.z=pos.z
 if(Math.hypot(q.x-x,q.z-z)>.001)q.yaw=Math.atan2(q.x-x,z-q.z)
 const fork=c.fork(q.s)
 let high=p.y+7.4
 if(fork)high+=Math.max(0,ribbon(p,fork,mod(q.s,c.length)).h)
 if(sky>=-20&&sky<156)high=Math.max(high,44-26*smooth(0,156,sky))
 let targetY=high
 if(q.warning!==undefined){
  const ground=q.upper?c.floor(p,q.d,true):c.surface(p,q.d,q.via)
  targetY=mix(high,ground+.88,smooth(galeWarning,0,q.warning))
 }
 q.y+=clamp(targetY-q.y,-55*DT,55*DT)
 if(q.warning!==0)return
 q.life=0
 if(Math.abs(leader.d-q.d)<=galeRadius+leader.car.width)return leader
}

/** One simulation tick. Acorns travel along a world-space bearing and
 * rebound about the local edge tangent. Letters fly a controlled curve in
 * road coordinates with finite lateral speed, even close to a target. */
export function advanceShot(q:Shot,c:Kingdom,field:Run[],onBank?:(shot:Shot,x:number,z:number)=>void){
 q.age+=DT
 q.life-=DT
 if(q.life<1e-7)return
 if(q.kind===11)return gale(q,c,field)
 const prev=q.s,x=q.x,z=q.z,oldLane=q.d,via=q.via,upper=q.upper
 if(q.kind===5){
  q.x+=Math.sin(q.yaw)*48*DT
  q.z-=Math.cos(q.yaw)*48*DT
  q.s=c.project(q.x,q.z,q.s)
  q.d=lane(c.at(q.s),q.x,q.z)
 }else{
  const {target,range}=nearest(q,field)
  q.target=target?.id
  const p=c.at(q.s)
  // Give a close target a readable launch. Let the letter sweep sideways
  // before closing the last half metre on a driver in a different lane.
  const speed=target?clamp(target.speed+range*3.2,17,52):48
  const lateral=target?clamp((target.d-q.d)*7,-13,13):0
  q.d+=lateral*DT
  q.s+=speed*DT/clamp(1-q.d*p.curve,.64,1.37)
  if(target&&(q.age<.166||Math.abs(q.d-target.d)>1.25))q.s=Math.max(prev,Math.min(q.s,target.s-.54))
 }
 const p=c.at(q.s),u=c.sky(q.s)
 const fork=c.fork(q.s)
 if(!fork)q.via=undefined
 else if(fork!==c.fork(prev)&&q.d*(q.s>prev?1:fork.exit)>.88)q.via=fork
 if(u<78||u>=154)q.upper=false
 else if(c.sky(prev)<78)q.upper=q.d>=2.34&&q.d<=10.6
 const {lo,hi}=bounds(c,p,q.via,q.upper,q.d)
 const edge=clamp(q.d,lo+.29,hi-.29)
 const rebound=q.kind===5&&edge!==q.d
 let contactX=0,contactZ=0
 if(rebound){
  if(++q.bounces>4){q.life=0;return}
  const back=c.at(prev)
  const bound=bounds(c,back,via,upper,oldLane)
  const last=q.d>edge?bound.hi-.29:bound.lo+.29
  const a=offset(back,last),b=offset(p,edge)
  const continuous=via===q.via&&upper===q.upper
  const tangent=continuous&&Math.abs(q.s-prev)>.08?Math.atan2(b.x-a.x,a.z-b.z):p.yaw
  // The glint belongs on the edge. The acorn itself can already be nearly
  // a metre down its return path by the end of this tick.
  const gap=Math.abs(oldLane-last)
  const fraction=continuous?gap/(gap+Math.abs(q.d-edge)):1
  contactX=mix(a.x,b.x,fraction)
  contactZ=mix(a.z,b.z,fraction)
  q.yaw=wrap(2*tangent-q.yaw)
  // Use the remainder of the tick on the way out of the bank.
  q.d=clamp(edge+clamp(edge-q.d,-48*DT,48*DT),lo+.29,hi-.29)
 }
 // Projection measures progress for a straight shot. Rebuilding its world
 // position at every sample would bend the path around tight corners.
 if(q.kind===6||rebound){
  if(q.kind===6)q.d=edge
  const pos=offset(p,q.d)
  q.x=pos.x;q.z=pos.z
  if(q.kind===6&&(q.x!==x||q.z!==z))q.yaw=Math.atan2(q.x-x,z-q.z)
 }

 // Hold altitude over the gorge for a letter. An acorn falls away if
 // there is nothing to bounce on. Neither can tunnel up through a bridge.
 let floor=q.upper?c.floor(p,q.d,true):c.surface(p,q.d,q.via)
 if(u>0&&u<78&&q.kind===6){
  floor=mix(36.95,q.d>=2.34&&q.d<=10.6?25.2:11.6,smooth(0,78,u))
 }
 if(q.kind===5&&u>0&&u<78){q.life=0;return}
 const height=q.kind===5?.42+.39*Math.abs(Math.sin(q.age*11.5)):.94+.081*Math.sin(q.age*9)
 q.y=Math.max(q.y-19*DT,floor+height)
 if(rebound)onBank?.(q,contactX,contactZ)
 if(q.age<(q.kind===5?.083:.166))return
 for(const o of field){
  if(q.kind===6&&o.id!==q.target)continue
  if(o.id===q.owner||o.finish||o.plunge||o.wing||o.via!==q.via||o.upper!==q.upper)continue
  if(Math.abs(o.y+.76-q.y)>1.1||Math.hypot(o.x-q.x,o.z-q.z)>1.29+.37*o.car.width)continue
  q.life=0
  return o
 }
}
