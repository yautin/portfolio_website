import type {Controls,Cue,Preferences,Result} from '../../platform/types'
import {approach,clamp,DT,mix,rng,smooth} from '../../platform/math'
import {autoThrottle} from '../../platform/settings'
import {Kingdom,lane,mod,offset,flowerPad,rampHeight,rampRun,takeoff,lip,canopy,court,forks,type Fork,type PathPoint} from './course'
import {angleMix,Motor,neutralCue,wrap,type Command} from './drive'

import {gridFor,machines} from './fleet'
import {timeMedal,raceMedal} from './rules'
export {targets,timeMedal,raceMedal} from './rules'

import {basePrize,charges,ready,rollTicks} from './reels'
import {advanceShot,drawPrize,galeTicket,galeWarning,launchShot,nearMail,type Shot,type Cast} from './parcels'
export type {Shot,Cast} from './parcels'
export const laps=3

const lines=[0,-3.15,2.46,-1.55,4.22,.96]
const prizeSeed=2939
const triggerThreshold=.03
// The windmill gate gives a second updraft. The three rings at the
// falls build airspeed and guide racers toward the upper bridge.
export const breeze={after:30,lane:1.55,height:37.8}
export const ringLane=[.25,3.65,5.2]
export const ringRange=[27,57,86]
export const ringHeight=[38.5,34,28.5]
export const crateLanes=[-4.75,0,4.75]
export const recharge=156
const crownHeight=(c:Kingdom,p:PathPoint,d:number)=>c.floor(p,d,true)-.32
const decay=(n:number)=>Math.max(0,n-DT)
export class Run extends Motor{
 s=0;d=0;nose=0;gates=0;finish=0;snag=0;rescue=0;returning=false;stuck=0;wall=0;contacts=0;mistakes=0
 token=0;pickedAt=-1000;reserve=0;reserveAt=-1000;promotedAt=-1000;lastBank=-Infinity
 left=0;crown=0
 uses=0;itemTime=0;armed=true;lastPad=-1;padTime=0;upper=false;highs=0
 slipstream=0;tow=0;chain=0;draftWait=0;horn=0;smack=0;nextTurn=0
 windGates=0;chimeLap=0;badge=0;rings=0;lapTime=0;splits:number[]=[]
 via?:Fork
 sails=0;courts=0;falls=0;plunge=0;marketDrop=false;marketLock=-1e5
 get route():number{return this.via===canopy?1:this.via===court?2:0}
 locked=false;facingBack=false;place=0;passes=0;hasSteered=false;rollingRecovery=false
 constructor(readonly id:number,chassis:number,readonly track:Kingdom,cue=neutralCue){
  super(chassis,cue)
  this.move(-8-4.6*Math.floor((5-id)/2)+.79*(id%2),id%2?-2.16:2.16)
 }
 move(s:number,d:number,via?:Fork){
  this.via=via
  const p=this.track.at(s),pos=offset(p,d)
  this.x=pos.x;this.z=pos.z;this.y=this.ground=this.track.surface(p,d,via)
  this.heading=this.yaw=p.yaw;this.bank=p.bank;this.tilt=p.tilt
  if(via){
   const next=this.track.at(s+2),limits=this.track.bounds(next,via)
   const a=offset(next,(limits.hi+limits.lo)*.5)
   const before=this.track.bounds(p,via),b=offset(p,(before.hi+before.lo)*.5)
   this.heading=this.yaw=Math.atan2(a.x-b.x,b.z-a.z)
   const grade=this.track.grade(p,d,via)
   this.bank=Math.atan(grade.cross);this.tilt=Math.atan(grade.rise)
  }
  this.s=s;this.d=d;this.nose=this.track.nose(s,this.x,this.z,this.yaw)
 }
 get lap(){return Math.min(laps,Math.floor(this.gates/this.track.posts.length)+1)}
 get goal(){return this.track.length*laps}
 override hit(x:number,z:number,heavy=false){
  return !this.finish&&!this.crown&&super.hit(x,z,heavy)
 }
 restore(){
  // Never place a driver over open water or on the wrong side of a missed gate.
  const gate=this.track.length*(this.gates+1)/this.track.posts.length
  let start=Math.min(this.s-2,gate-5)
  const u=this.track.sky(start)
  if(u>=-2&&u<82)start-=u+12
  const via=this.track.fork(start)===this.via?this.via:undefined
  const {lo,hi}=this.track.bounds(this.track.at(start),via)
  this.move(start,this.track.sky(start)>=82&&this.track.sky(start)<154?-3:(hi+lo)/2,via)
  this.snag=0
  this.speed=this.id||this.rollingRecovery?13:0
  this.triggerReset()
  this.safety=1.2;this.rescue=.64;this.mistakes++
  this.cue('warn')
 }
 triggerReset(){
  this.cancel()
  this.flight=this.pushX=this.pushZ=this.vy=this.slip=this.boost=this.spinOut=this.stuck=0
  this.airborne=this.wing=this.upper=this.marketDrop=false
  this.plunge=this.offRoad=0
  this.rub=this.draft=this.shield=this.crown=this.springV=this.hang=this.stun=0
  this.facingBack=false
 }
 result(trial:boolean):Result{
  const time=this.finish,place=this.place,medal=trial?timeMedal(time):raceMedal(place)
  return {time,place,score:Math.round(this.boosts*30+this.rings*90+this.passes*20+medal*750),
   medal,...(trial?{trialTime:time,trialMedal:medal}:{})}
 }
}
export const order=(a:Run,b:Run)=>a.finish||b.finish?
 (a.finish||Infinity)-(b.finish||Infinity)||a.id-b.id:b.nose-a.nose||a.id-b.id

/** Crossings are interpolated in simulation seconds. A projection jump,
 * backwards movement or missing gate cannot complete a lap. */
export function checkpoint(d:Run,prev:number,tick:number){
 const {track}=d,count=track.posts.length
 const target=track.posts[d.gates%count]+track.length*Math.floor(d.gates/count)
 if(d.finish||d.nose<=prev||d.nose-prev>3.6||target<=prev||target>d.nose||d.plunge)return
 const {lo,hi}=track.bounds(track.at(d.s),d.via)
 if(d.d<lo-.92-track.grass(d.s,-1)||d.d>hi+.92+track.grass(d.s,1))return
 d.gates++
 if(d.gates%count===0){
  const seconds=(tick-1+(target-prev)/(d.nose-prev))*DT
  const last=d.lapTime
  d.lapTime=seconds;d.splits.push(seconds-last)
  if(d.gates===count*laps)d.finish=seconds
  else d.cue('bell')
 }
}

function wheelFor(d:Run,turn:number){
 if(!d.side)return clamp(turn,-1,1)
 return clamp((turn-d.side*.705)/.85,-1,1)
}
// At a choice the pilot sets up before the divider. Once past it the
// physical surface (including an accidental drop into the market) wins.
function desiredRoute(d:Run,f:Fork,assist:boolean){
 if(assist)return d.d>1.1
 return f===canopy?(d.id+d.lap)%3!==2:(d.id+d.lap)%3!==1
}
function sight(d:Run,assist:boolean){
 const c=d.track,s=d.s,v=Math.max(d.speed,0)
 const seg=mod(s,c.length)
 const fork=forks.find(f=>seg>=f.start-54&&seg<f.end+24)
 const via=fork&&(seg<fork.start?desiredRoute(d,fork,assist):!!d.via)?fork:undefined
 const reach=Math.max(9,v*.42)
 let forward=reach
 if(via&&seg>via.start&&seg<via.end){
  forward/=clamp(1-d.d*c.at(s).curve,.58,1.3)
 }
 const front=c.at(s+forward)
 const far=c.at(s+Math.max(21,v*.92))
 if(!fork)return {front,far,bend:front.curve}
 const u=seg+forward
 const line=(pos:number)=>{
  const run=clamp(pos,fork.start,fork.end)
  const road=c.at(run)
  const edge=c.bounds(road,via)
  const choice=(edge.lo+edge.hi)*.5
  const enter=(via?1:-1)*5
  const leave=enter*fork.exit
  const centre=pos<fork.start?enter:pos>=fork.end?leave:choice
  // Enter a junction already aimed towards the other carriageway.
  const weight=smooth(fork.start-51,fork.start-7,pos)*smooth(fork.end+39,fork.end+4,pos)
  return centre*weight
 }
 const left=offset(c.at(front.s-5),line(u-5)),middle=offset(front,line(u)),right=offset(c.at(front.s+5),line(u+5))
 const diff=wrap(Math.atan2(right.x-middle.x,middle.z-right.z)-Math.atan2(middle.x-left.x,left.z-middle.z))
 const bend=diff*2/Math.max(4,Math.hypot(right.x-left.x,right.z-left.z))
 const centre=line(u)
 const weight=smooth(fork.start-48,fork.start-7,u)*smooth(fork.end+30,fork.end,u)
 return {front,far,bend,centre,weight,via,fork}
}
/** Rivals can see a bend, items, the pack and the surface. They output the
 * same controls as a human driver, never a desired world position or a speed. */
export function pilot(d:Run,field:Run[],tick:number,skill=1,assist=false):Command{
 const c=d.track,i=d.id,v=Math.max(0,d.speed),s=d.s
 const u=c.sky(s)
 const {front,far,bend,centre,weight,via,fork}=sight(d,assist)
 const seg=mod(s,c.length)
 const risky=(i+d.lap)%3!==1
 const crossing=u>-49&&u<153
 let target=lines[i]+1.1*Math.sin(.027*s+i*2.75)
 if(!i)target=0
 target+=clamp(bend*54,-1.12,1.12)
 if(crossing){
  const courier=i>0&&(i+d.lap)%6===0
  target=courier?mix(6.46,14.32,smooth(-5,63,u)):risky?mix(1.3,5.55,smooth(-10,62,u)):mix(-.05,-3.6,smooth(-10,67,u))
  if(courier)target*=1-smooth(137,178,u)
  else if(u>127)target*=1-smooth(127,161,u)
 }else{
  const next=c.pads.find(p=>p!==flowerPad&&p.s>seg-3&&p.s<seg+48)
  if(next&&(risky||!i))target=mix(target,next.d,smooth(48,11,next.s-seg))
  const pick=c.crates.find(a=>a>seg&&a<seg+32)
  if(pick&&!d.token&&!d.finish)target=mix(target,crateLanes[i%3],smooth(39,10,pick-seg))
 }
 if(!crossing){
  for(const other of field){
   const ahead=other.s-s
   if(ahead>0&&ahead<14&&!other.finish&&Math.abs(other.d-target)<2.15)target+=(other.d>target?-1:1)*2.3
  }
 }
 if(fork&&centre!=null&&weight!=null)target=mix(target,centre+clamp(lines[i]*.175,-.65,.65),weight)
 const limits=c.bounds(front,c.fork(front.s)===via?via:undefined)
 target=clamp(target,limits.lo+1.67,limits.hi-1.67)
 const wind=seg-c.windmill
 if(d.wing&&wind>=0&&wind<32)target=mix(breeze.lane,0,smooth(24,33,wind))
 const goal=offset(front,target)
 const angle=Math.atan2(goal.x-d.x,d.z-goal.z)
 const aiming=wrap(angle-d.heading)
 const grip=1+.17*smooth(.03,.29,-Math.sign(aiming)*d.bank)+.069*smooth(18,39,v)
 const nominal=d.car.rate*mix(1.41,1,smooth(13,33,v))*grip
 const want=aiming*(d.wing?2.31:2.69)+bend*v*.54-d.omega*.14
 const turn=want/nominal
 const curved=Math.abs(bend)>.018&&Math.sign(far.curve)===Math.sign(bend)
 const split=fork&&seg>=fork.start-24&&seg<fork.end+4
 const drift=split?false:d.side?((d.side*turn>.09||d.charge<.62)&&d.charge<1.91):curved&&Math.abs(turn)>.63&&Math.sign(turn)===Math.sign(bend)&&!d.held
 const panic=Math.abs(aiming)>1.17&&v>14
 const limit=Math.min(d.car.top+6,(d.car.top+1)*(skill+.016*Math.sin(i*3+s*.03)))
 // Lift before a direction change. Look through a decreasing-radius
 // turn, including the second apex of the garden chicane.
 const loading=Math.max(Math.abs(front.curve),Math.abs(far.curve))
 const pace=nominal*(d.side?1.34:1.15)/Math.max(.012,loading)
 const chicane=!via&&!crossing&&seg>c.marks[34]&&seg<c.length-28
 const bendBrake=chicane&&v>Math.max(30,pace+2)?clamp(.22+.027*(v-pace),.24,.65):0
 const slow=panic||bendBrake||v>limit+1.6&&!d.boost
 const correction=d.wing?clamp(aiming*3,-1,1):wheelFor(d,turn)
 const lapse=i>0&&mod(tick+i*443,1391+27*i)<18&&v>17&&!crossing
 const kind=basePrize(d.token)
 const item=!!kind&&ready(tick,d.pickedAt)&&d.itemTime>.59&&(
  kind===11?d.place>1&&!field.some(o=>o.finish):
  kind===4?field.some(o=>o!==d&&Math.abs(o.s-s)<9)||d.itemTime>6:
  kind===1?(!d.boost&&Math.abs(far.curve)<.019)||d.itemTime>3:
  kind===3?field.some(o=>o!==d&&s-o.s>2&&s-o.s<18)||d.itemTime>3:
  kind===5||kind===6?!d.airborne&&(d.itemTime>4||field.some(o=>!o.finish&&o.via===d.via&&o.s-s>5&&
   (kind===5?o.s-s<34&&Math.abs(o.d-d.d)<3:o.s-s<52))):true)
 return {turn:lapse?.3:correction,gas:d.wing?(risky?.79:1):slow?0:clamp(.95+(limit-v)*.45),
  brake:panic&&!d.wing?.39:bendBrake,drift:!!drift,item}
}

export class Race {
 tick=-132
 field:Run[]=[]
 me:Run
 alert='';until=0
 hazards:{x:number;y:number;z:number;s:number;time:number;owner:number}[]=[]
 shots:Shot[]=[]
 casts:Cast[]=[]
 breaks:{k:number;at:number;vx:number;vy:number;vz:number}[]=[]
 private nextShot=0
 crates:number[]
 private lead?:number
 random=rng(prizeSeed)
 private galeDrawn=false
 // Taking an extra orb must not reroll somebody else's first pickup.
 private reserveRoll=rng(5693)
 readonly vehicles:number[]
 readonly chassis:number
 constructor(readonly course:Kingdom,vehicle:number,readonly trial:boolean,readonly cue:Cue=neutralCue,readonly pro=false,
  readonly rider:number=machines[vehicle].owner){
  this.vehicles=trial?[vehicle]:gridFor(rider,vehicle)
  this.chassis=machines[vehicle].family
  this.me=new Run(0,this.chassis,course,cue)
  this.field.push(this.me)
  for(let i=1;i<this.vehicles.length;i++)this.field.push(new Run(i,machines[this.vehicles[i]].family,course))
  this.crates=new Array(course.crates.length*3).fill(0)
 }
 say(label:string,seconds=.83){
  this.alert=label;this.until=this.tick+seconds*60
 }
 cancel(){
  this.me.cancel();this.me.locked=true
 }
 get message(){return this.tick<this.until?this.alert:''}
 result():Result{
  const d=this.me
  const rival=this.field.find(o=>o.finish&&o.place===d.place-1)
  // Only an already-recorded finish is suitable for a time comparison.
  const ahead=rival&&{id:rival.id,gap:d.finish-rival.finish}
  return {...d.result(this.trial),kingdom:{boosts:d.boosts,highs:d.highs,rings:d.rings,passes:d.passes,laps:[...d.splits],ahead,lead:this.lead}}
 }
 sound(d:Pick<Run,'s'|'route'|'lean'|'thrust'|'slide'|'speed'|'side'|'offRoad'|'flight'|'throttle'|'brake'|'stage'|'y'|'ground'>=this.me){
  const site=this.course.site(d.s)
  return {area:this.tick<0?-1:d.route===2?6:this.course.tower(d.s)?5:site==='castle'?2:site==='woods'?1:site==='falls'?3:site==='harbour'?4:0,
   driftStage:d.stage,
   energy:Math.max(d.thrust,clamp(Math.abs(d.slide)*.5)),model:this.vehicles[0],
   roadContact:1-smooth(.015,.23,d.y-d.ground),
   offRoad:d.offRoad,throttle:d.throttle,brake:d.brake,speed:Math.abs(d.speed),tunnel:site==='castle'&&d.route!==2,gas:d.thrust,rpm:d.flight,
   pan:clamp(d.lean,-1,1),skid:Math.abs(d.side)*smooth(7,28,d.speed)}
 }
 // A held flare belongs to the wing. Require a fresh squeeze to brake
 // on the road so a landing never turns lift into a skid or reverse.
 private holdingLift=false
 private holdingGas=false
 private unlockIfReleased(k:Controls){
  if(k.a<=.2&&k.b<=.2&&k.down<=triggerThreshold&&k.d<=.2&&k.c<=.25)this.me.locked=false
 }
 human(k:Controls,p:Preferences):Command{
  const d=this.me
  // Either physical trigger can rest a little above zero. A resting
  // trigger must not launch a parked kart or hold the pause lock.
  const up=k.up>triggerThreshold?k.up:0
  const down=k.down>triggerThreshold?k.down:0
  const gas=autoThrottle(p)?1:up
  const stop=k.d>.2
  d.rollingRecovery=gas>0&&!stop&&!down
  if(!down||k.tapDown)this.holdingLift=false
  if(d.wing&&down)this.holdingLift=true
  // Carry the accelerator through takeoff at level trim. A new key press
  // dives, while the analogue trigger and touch buttons retain direct pitch.
  if(!k.gasKey||k.tapUp)this.holdingGas=false
  if(!d.wing&&k.gasKey)this.holdingGas=true
  this.unlockIfReleased(k)
  if(k.tapB&&!d.locked)d.armed=true
  if(!d.locked&&k.c>.25&&!d.returning&&!d.rescue){
   d.restore()
   this.say('Back on track')
  }
  d.returning=k.c>.25
  let turn=clamp((k.right-k.left)*p.sensitivity,-1,1)
  if(k.left||k.right)d.hasSteered=true
  if(p.assist&&d.hasSteered){
   const help=pilot(d,[d],this.tick,1,true)
   const weight=clamp(.72-.31*Math.abs(turn))
   turn=mix(turn,help.turn,weight)
  }
  const actions={turn,drift:!d.locked&&k.a>.2,item:!d.locked&&k.b>.2}
  if(d.wing)return {...actions,gas:this.holdingGas?0:up,brake:d.locked?0:down}
  if(d.locked)return {...actions,gas:stop||down?0:gas,brake:0}
  const brake=this.holdingLift?0:down
  const reverse=brake>0&&k.reverseKey
  if(stop||reverse&&up)return {...actions,gas:0,brake:1,pedal:'stop'}
  if(reverse)return {...actions,gas:0,brake:1,pedal:'reverse'}
  return {...actions,gas,brake}
 }
 private award(d:Run,k:number){
  const roll=d.token?this.reserveRoll():this.random()
  // Give everybody a clean chance to learn the first corner. The first
  // token bank has no attack items, even on Expert.
  const first=d.s<this.course.crates[0]+2
  const gale=!first&&!this.galeDrawn&&this.tick>=20*60&&d.place>=4&&d.place<=6&&
   !this.field.some(o=>o.finish)&&this.field.some(o=>o.place===1&&o.nose-d.nose>=40)&&
   galeTicket(prizeSeed,this.tick,k,d.id)
  if(gale)this.galeDrawn=true
  const token=gale?11:drawPrize(d.place,roll,first)
  if(d.token){d.reserve=token;d.reserveAt=this.tick}
  else{d.token=token;d.left=charges(token);d.pickedAt=this.tick;d.itemTime=0}
  d.cue('menu')
 }
 private spend(d:Run){
  if(!d.token||!ready(this.tick,d.pickedAt))return
  const kind=basePrize(d.token)
  if(kind===11&&(d.place<=1||this.field.some(o=>o.finish))){
   if(!d.id)this.say('Gale needs a leader ahead')
   return
  }
  const cast={at:this.tick,owner:d.id,kind,x:d.x,y:d.y,z:d.z,yaw:d.yaw,impact:false}
  this.casts.push(cast)
  switch(kind){
   case 1:d.burst(3,1.84);break
   case 2:d.shield=10;d.cue('block');break
   case 3:{
    const p=this.course.level(d.s-2.5,d.d,d.upper)
    if(d.via)p.y=this.course.surface(this.course.at(d.s-2.5),d.d,d.via)
    Object.assign(cast,p)
    this.hazards.push({...p,s:d.s-2.5,time:7,owner:d.id});d.cue('cast')
    break
   }
   case 4:
    d.horn=.49;d.cue('strike')
    for(const o of this.field)if(o!==d&&Math.hypot(d.x-o.x,d.z-o.z)<12.2&&Math.abs(d.y-o.y)<3.7){
     const side=o.d>d.d?1:-1
     // Lap totals can differ by kilometres at the same physical corner.
     const gap=d.s-o.s,len=this.course.length
     const force=side*(14-.61*Math.min(12.2,Math.abs(gap-len*Math.round(gap/len))))
     if(o.hit(force*Math.cos(d.heading),force*Math.sin(d.heading)))o.smack=.48
    }
    break
   case 5:case 6:case 11:
    this.shots.push(launchShot(d,kind,this.nextShot++))
    d.cue(kind===5?'skip':kind===6?'swift':'gale')
    break
   case 7:
    d.crown=3.5;d.cue('royal')
    break
  }
  d.uses++;d.itemTime=0
  if(--d.left>0)return
  if(d.reserve)d.promotedAt=this.tick
  d.token=d.reserve;d.pickedAt=d.reserveAt;d.left=charges(d.token)
  d.reserve=0;d.reserveAt=-1000
 }
 private ricochet=(shot:Shot,x:number,z:number)=>{
  const {owner,kind,y,yaw}=shot
  this.casts.push({at:this.tick,owner,kind,x,y,z,yaw,impact:false,bank:true})
  // Keep the player's banks audible down the straight. Nearby rivals
  // can also give a warning, except on a separate deck of the course.
  const d=this.me,dx=x-d.x,dz=z-d.z
  if(d.finish||Math.abs(y-d.y)>6||dx*dx+dz*dz>(owner===0?38*38:11*11))return
  const right=dx*Math.cos(d.heading)+dz*Math.sin(d.heading)
  this.cue('ricochet',clamp(right/10,-.78,.78))
 }
 private projectiles(){
  for(const shot of this.shots){
   const hit=advanceShot(shot,this.course,this.field,this.ricochet)
   if(!hit&&!shot.alerted&&nearMail(shot,this.me)){
    shot.alerted=true
    this.cue('flutter',clamp((shot.d-this.me.d)*.16,-.72,.72))
   }
   if(shot.kind===11&&shot.life>0&&shot.warning===galeWarning&&shot.target===0)this.cue('incoming')
   if(!hit&&!(shot.kind===11&&shot.warning===0))continue
   const {owner,kind,x,y,z,yaw}=shot
   this.casts.push({at:this.tick,owner,kind,x,y,z,yaw,impact:true})
   if(!hit)continue
   // A downward gust can spin its target but never shove it off a ledge.
   const force=kind===11?0:hit.d>shot.d?3.8:-3.8
   if(hit.hit(force*Math.cos(hit.heading),force*Math.sin(hit.heading),kind===11)){
    hit.smack=.36
    if(kind===11&&hit===this.me)this.say('Gale hit!',hit.spinOut)
    if(owner===0){
     this.cue('delivered')
     if(kind===11)this.say('Gale hit the leader!')
    }
   }
  }
  this.shots=this.shots.filter(q=>q.life>1e-7)
 }
 private collectibles(d:Run,input:Command){
  if(this.trial||d.finish)return
  const u=mod(d.s,this.course.length)
  if(d.token&&!d.left)d.left=charges(d.token)
  // Don't spend a speed item into a held stop or reverse pedal.
  if(d.token&&input.item&&d.armed&&!(input.pedal&&basePrize(d.token)===1))this.spend(d)
  d.armed=!input.item
  d.itemTime+=DT
  if(!d.reserve&&!d.via&&d.lift<2.9)for(const [a,s] of this.course.crates.entries()){
   if(Math.abs(u-s)>1.13)continue
   // One prize per crossing, even if the kart brushes two lanes.
   const bank=d.s-u+s
   if(Math.abs(bank-d.lastBank)<.1)continue
   for(let j=0;j<3;j++){
    const k=a*3+j
    if(this.crates[k]<=this.tick&&Math.abs(d.d-crateLanes[j])<1.53){
     d.lastBank=bank;this.award(d,k);this.crates[k]=this.tick+recharge
     this.breaks.push({k,at:this.tick,vx:clamp(d.vx,-50,50),vy:clamp(d.vy,-22,22),vz:clamp(d.vz,-50,50)})
     return
    }
   }
  }
  for(const h of this.hazards){
   if(h.owner!==d.id&&h.time>.015&&h.time<6.71&&Math.abs(d.y-h.y)<1.2&&Math.hypot(d.x-h.x,d.z-h.z)<1.66){
    h.time=0
    const x=d.d>0?-1:1
    d.hit(3.5*x*Math.cos(d.heading),3.5*x*Math.sin(d.heading),true)
   }
  }
 }
 private wake(d:Run,k:Command){
  if(this.trial)return
  const near=this.field.some(o=>o!==d&&!o.finish&&o.s-d.s>2.43&&o.s-d.s<13&&Math.abs(d.d-o.d)<1.56&&o.via===d.via&&Math.abs(d.y-o.y)<4.9&&!o.plunge)
  d.draftWait=decay(d.draftWait)
  if(k.pedal){
   d.tow=d.slipstream=0
  }else if(near&&!d.draftWait&&d.speed>19&&!d.airborne){
   d.slipstream=Math.min(.82,d.slipstream+DT)
   d.tow=.35
  }else{
   if(d.tow>0&&d.slipstream>.45&&d.speed>19){
    d.draft=1.28;d.cue('near');d.speed+=1.2;d.draftWait=2.4
    if(!d.id)this.say('Slipstream')
    d.slipstream=0
   }
   d.tow=decay(d.tow)
   if(!d.tow)d.slipstream=0
  }
 }
 private edges(d:Run,p:PathPoint){
  const c=this.course,u=c.sky(d.s)
  const below=u>=78&&u<154&&!d.upper&&d.y<crownHeight(c,p,d.d)
  const right=below&&d.d>6.47
  const half=d.car.width
  const {lo,hi}=c.bounds(p,d.via)
  const left=c.edge(d.s,-1,d.via),starboard=c.edge(d.s,1,d.via)
  const margin=(side:number,mode:typeof left)=>mode==='grass'?c.grass(d.s,side)-half+.58:
   mode==='rail'?(d.via?.41:.78)-half:.48
  let min=right?11.36+half:lo-margin(-1,left)
  if(d.marketDrop&&c.fork(d.s)===canopy){
   // The canopy remains solid until the rider clears the joists.
   const rim=c.bounds(p,canopy).hi
   if(d.y>c.surface(p,rim,canopy)-3.295)min=Math.max(min,rim+half*.74+.192)
  }
  const max=below&&!right?1.96-half:d.upper&&!d.airborne?11.28-half:hi+margin(1,starboard)
  return {min,max,below,left,starboard,lo,hi}
 }
 private boundary(d:Run,p:PathPoint){
  const fork=this.course.sky(d.s)
  const {min,max,below,left,starboard,lo,hi}=this.edges(d,p)
  const side=d.d>max?1:-1
  const slipping=Math.max(min-d.d,d.d-max)
  const grass=Math.max(left==='grass'?lo-d.d:-2,starboard==='grass'?d.d-hi:-2)
  d.offRoad=d.airborne?0:smooth(-.08,1.97,grass)
  if(slipping<=0){
   d.wall=0;d.stuck=0;return
  }
  if(d.wing&&fork>=0&&fork<112&&!below)return
  const edge=side>0?starboard:left
  if(edge==='drop'||edge==='spill'){
   // The roof has a real street underneath it. Catch a falling kart
   // there and let it continue down the low route, with no rescue.
   if(edge==='spill'){
    d.via=undefined;d.marketDrop=true;d.resetGrip()
    d.jump(1.31)
    const out=clamp(3.1-d.vx*Math.cos(p.yaw)-d.vz*Math.sin(p.yaw),0,9.2)
    d.pushX+=out*Math.cos(p.yaw);d.pushZ+=out*Math.sin(p.yaw)
    if(!d.id)this.say('Back to the market')
    return
   }
   d.cancel();d.falls++;d.plunge=DT;d.wing=false;d.airborne=true
   d.ground=-38;d.vy=1;d.boost=d.draft=d.thrust=0
   const out=clamp(6.1-(d.vx*Math.cos(p.yaw)+d.vz*Math.sin(p.yaw))*side,0,6.1)
   d.pushX+=out*side*Math.cos(p.yaw);d.pushZ+=out*side*Math.sin(p.yaw)
   d.cue('stumble',side*.5)
   if(!d.id)this.say('Overboard!',.82)
   return
  }
  const rx=Math.cos(p.yaw)*side,rz=Math.sin(p.yaw)*side
  const normal=Math.max(0,d.vx*rx+d.vz*rz)
  const correction=Math.min(d.airborne?.42:.69,slipping+.01)
  d.x-=rx*correction
  d.z-=rz*correction
  d.d-=side*correction
  if(d.wing&&below){
   d.airSteer=p.yaw-.089*side
   return
  }
  d.wall+=DT
  if(normal>1.55){
   if(!d.id&&d.speed>=0&&Math.abs(d.wheel)<.12&&(!d.hasSteered||normal>13)){
    d.snag=side;d.speed*=.43
   }
   if(!d.rub)d.contacts++
   d.impact(clamp(normal/21),side)
   const incidence=clamp(normal/Math.max(5,Math.abs(d.speed)))
   d.speed*=1-.49*incidence
   d.pushX-=rx*normal*.49
   d.pushZ-=rz*normal*.49
   if(d.speed>0){
    const deflect=Math.sign(Math.cos(d.heading-p.yaw))<0?Math.PI:0
    d.heading=angleMix(d.heading,p.yaw+deflect-side*.066,incidence>.07?.74:.33)
   }
  }
  if(normal>.4&&d.speed<5)d.stuck+=DT
  if(d.stuck>1.25&&d.hasSteered)d.restore()
 }
 private tumble(d:Run){
  // Freeze progress at the lip. Coast outside the course while falling,
  // then recover on the last valid surface without advancing a gate.
  d.plunge+=DT
  d.x+=d.vx*DT;d.z+=d.vz*DT
  const road=this.course.at(d.s)
  const outward=Math.sign(d.d)
  d.pushX=d.pushX*.964+.154*outward*Math.cos(road.yaw)
  d.pushZ=d.pushZ*.964+.154*outward*Math.sin(road.yaw)
  d.speed*=.955;d.vy-=43*DT;d.y+=d.vy*DT
  d.tilt-=.9*DT;d.bank+=Math.sign(d.d)*1.28*DT
  d.yaw=wrap(d.yaw+.9*DT)
  d.spin+=d.speed*DT
  if(d.plunge>=.88){
   d.restore()
   if(!d.id)this.say('Back on track')
  }
 }
 private junction(d:Run,s:number,progress:number,k:Command){
  const c=this.course
  const next=c.fork(progress)
  if(!next){d.via=undefined;return}
  if(next===c.fork(s))return
  const forward=d.s>s,side=forward?1:next.exit
  // Crossing either end in reverse is allowed. The entry arrows only
  // give a boost once per visit, even if the driver backs over the seam.
  if(side*d.d<=.88)return
  d.via=next
  if(!forward)return
  if(next===canopy){
   if(d.s>d.marketLock+60){
    d.sails++;d.marketLock=d.s
    if(!k.pedal){
     d.burst(2,1.93)
     if(!d.id)this.say('Canopy boost!')
    }
   }
  }else{
   d.courts++
   if(!d.id)this.say('Sun Court')
  }
 }
 private move(d:Run,k:Command){
  if(d.plunge){this.tumble(d);return}
  const c=this.course
  if(k.turn){d.hasSteered=true;d.snag=0}
  if(d.snag&&!d.id){
   // A barrier can scrub the chassis to a stop. It must not steer an
   // unattended kart through successive corners under automatic throttle.
   if(k.brake)d.snag=0
   else{k={...k,gas:0,drift:false};d.boost=0;d.speed=approach(d.speed,0,4.36,DT)}
  }
  if(d.finish){
   // Carry the field toward the first bend at parade speed. Brake and
   // throttle now belong to the cruise control, steering to the pilot.
   d.speed=approach(d.speed,9.65,2.31,DT)
   k={...k,gas:0,brake:0,drift:false,item:false}
  }
  const s=d.s,nose=d.nose,wasAir=d.airborne
  d.rescue=decay(d.rescue);d.horn=decay(d.horn);d.smack=decay(d.smack);d.padTime=decay(d.padTime)
  this.wake(d,k);this.collectibles(d,k)
  // Keep steering, braking, boundaries and rescues under normal control.
  // Crown reduces the grass penalty and protects the driver from attacks.
  if(d.crown&&!d.finish&&!d.snag){
   // Protection continues while parked. Resume the boost on throttle.
   if(d.speed>0||k.gas){
    d.boost=Math.max(d.boost,d.crown)
    d.boostStage=3
   }
   d.offRoad*=.25
  }
  d.advance(k)
  if(!d.id&&d.next){
   this.say(['','Quick boost','Super boost','Royal boost'][d.next],.66);d.next=0
  }
  d.s=c.project(d.x,d.z,s)
  const p=c.at(d.s)
  d.d=lane(p,d.x,d.z)
  const u=c.sky(d.s),last=c.sky(s)
  if(last<=0&&u>0&&u<3&&d.s>s){
   // Ramp vanes contain the approach. Retain the player's chosen lane and
   // fine heading while redirecting dangerous side-on launches out to sea.
   d.heading=p.yaw+clamp(wrap(d.heading-p.yaw),-.175,.175)*.49
   d.omega*=.12;d.slip*=.24;d.pushX=d.pushZ=0
   d.resetGrip();d.jump(14.4,true)
  }
  if(d.s<s&&((last>0&&u<=0&&last<3)||(last>=78&&u<78&&u>0&&!d.wing))){
   d.restore();return
  }
  const progress=mod(d.s,c.length)
  this.junction(d,s,progress,k)
  const wind=progress-c.windmill
  if(d.wing&&wind>=0&&wind<116){
   // The hillside updraft follows the S bend. The pilot controls lateral
   // position and pitch. Flaring can catch a high gate missed in a dive.
   const forward=c.at(d.s+9)
   d.airSteer=angleMix(d.airSteer,forward.yaw-.016*d.d,.23)
   if(wind>=breeze.after&&wind-(d.s-s)<breeze.after&&
      Math.hypot(d.d-breeze.lane,d.y+1-breeze.height)<3.08){
    d.windGates++;d.rings++;d.badge=.57;d.vy=Math.max(d.vy,8.34)
    d.burst(2,1.36);d.cue('light')
   }
   if(wind>78)d.vy=Math.min(d.vy,-11)
  }
  if(d.wing&&u>0){
   const margin=p.width-.12
   if(Math.abs(d.d)>margin){
    const sign=Math.sign(d.d)
    const correction=d.d-margin*sign
    d.x-=correction*Math.cos(p.yaw);d.z-=correction*Math.sin(p.yaw)
    d.d=margin*sign;d.airSteer=p.yaw-.135*sign
    if(!d.rub){d.impact(.26,sign);d.speed*=.82}
   }else if(Math.abs(d.d)<6.7)d.airSteer=angleMix(d.airSteer,-Math.PI/2,.035)
   for(let j=0;j<ringLane.length;j++)if(last<ringRange[j]&&u>=ringRange[j]){
    if(Math.hypot(d.d-ringLane[j],d.y+1-ringHeight[j])<3.24){
     d.rings++;d.badge=.48;d.cue('light')
     d.speed=Math.min(47,d.speed+1.85)
    }
   }
   if(u>=78&&u<155){
    d.upper=d.d>2.34&&d.d<10.6&&d.y>=c.floor(p,d.d,true)-.8
   }
   if(u>96){
    // Just beyond the third ring the harbour bends to port. Trim the
    // tail vane toward that bend, with the pilot still free to steer.
    const aim=d.d>10.6?14.13:d.upper?5.5:-2.74
    const along=c.at(d.s+7.4)
    d.airSteer=angleMix(d.airSteer,along.yaw+clamp(.018*(aim-d.d),-.067,.071),.193)
    if(u>111&&!d.upper)d.vy=Math.min(d.vy,-8.22-.324*(u-111))
   }
   if(u>150)d.vy=Math.min(d.vy,-15)
  }
  if(u>156||u<78)d.upper=false
  if(!d.airborne&&u>=78&&u<=156&&!d.upper&&d.d>=2.34&&d.d<=10.6&&d.y>=crownHeight(c,p,d.d)){
   d.upper=true
  }
  if(!d.airborne&&d.upper&&d.d<2.34){
   d.upper=false;d.jump(.18)
  }
  this.boundary(d,p)
  if(d.plunge)return
  const bell=c.chime
  if(d.airborne&&!d.wing&&d.chimeLap<d.lap&&progress>=bell.s&&progress-(d.s-s)<bell.s&&
   Math.hypot(d.d-bell.d,d.y+1-bell.y)<3.08){
   d.chimeLap=d.lap;d.rings++;d.badge=.72
   d.burst(2,1.94);d.cue('chime')
  }
  let rise=0,slope=0
  if(!d.airborne&&!d.via)for(const [j,pad] of c.pads.entries()){
   const end=takeoff(pad)
   if(Math.abs(d.d-pad.d)>pad.span*.5||progress<end-rampRun(pad)||progress>end+1.6)continue
   if(pad.kind!=='turbo'&&progress<end){
    rise=rampHeight(pad,progress)
    slope=(rise-rampHeight(pad,progress-.5))*2
    continue
   }
   if(d.padTime&&j===d.lastPad)continue
   if(d.s<s||d.speed<5.5||pad.kind!=='turbo'&&progress-(d.s-s)>end)continue
   d.padTime=1.35;d.lastPad=j
   if(pad.kind==='turbo'){
    if(k.pedal)continue
    d.burst(1,.89)
    if(pad===c.express&&!d.id)this.say('Express mail!')
    if(pad===flowerPad&&!d.id)this.say('Flower power!')
    continue
   }
   d.y=c.floor(p,d.d)+lip(pad)
   if(pad.kind==='sail'){
    d.heading=angleMix(d.heading,p.yaw,.78)
    d.omega*=.22;d.slip*=.19;d.pushX=d.pushZ=0
    d.resetGrip();d.jump(24,true);d.burst(1,.45)
   }else{d.jump(7.6);d.burst(1,.48)}
  }
  const y=(d.upper?c.floor(p,d.d,true):c.surface(p,d.d,d.via))+rise
  const dy=d.upper?c.deck(d.s+1)-c.deck(d.s):slope
  const grade=u>=-36&&u<=156?undefined:c.grade(p,d.d,d.via)
  const tilt=grade?Math.atan(grade.rise)+dy:u>=-14&&u<0?.22:p.tilt+dy
  d.surface(y,tilt,grade?Math.atan(grade.cross):p.bank)
  if(d.marketDrop&&!d.airborne){
   d.marketDrop=false
   if(!d.id)this.say('Market landing',.59)
  }
  if(wasAir&&!d.airborne&&d.upper&&u<126){
   d.highs++;d.burst(2,1.37)
   if(!d.id)this.say('Skyway boost')
  }
  d.nose=c.nose(d.s,d.x,d.z,d.yaw)
  if(d.s>s&&Math.cos(d.heading-p.yaw)>.05&&d.speed>0)checkpoint(d,nose,this.tick)
  if(!d.finish&&d.s>(d.gates+1)*c.length/c.posts.length+4){
   d.restore()
   if(!d.id)this.say('Missed gate')
   return
  }
  // Backing up with the kart facing down the course is a normal manoeuvre.
  // Only a genuinely wrong heading should trigger the wrong-way warning.
  d.facingBack=Math.cos(d.heading-p.yaw)<-.32
  const retreat=d.facingBack||d.s<s&&d.speed<-.1
  if(retreat&&d.s<s-.045)d.stuck+=DT
  if(d.id&&retreat&&this.tick%126===0)d.restore()
  d.badge=decay(d.badge)
 }
 private separate(d:Run,distance:number){
  const p=this.course.at(d.s)
  const {min,max}=this.edges(d,p)
  const shift=clamp(clamp(d.d+distance,min,max)-d.d,-Math.abs(distance),Math.abs(distance))
  d.x+=Math.cos(p.yaw)*shift;d.z+=Math.sin(p.yaw)*shift;d.d+=shift
  return shift
 }
 private bump(){
  for(let i=0;i<this.field.length;i++)for(let j=i+1;j<this.field.length;j++){
   const a=this.field[i],b=this.field[j]
   if(a.finish||b.finish||a.rescue||b.rescue||a.plunge||b.plunge||a.via!==b.via||Math.abs(a.y-b.y)>1.6||Math.abs(a.s-b.s)>3.2)continue
   if(a.wing||b.wing){
    // A pocket of air keeps two bodies apart. Outer panels furl on
    // approach so the visual wings can overlap lanes without snagging.
    const room=(3.11-Math.abs(a.d-b.d))*smooth(3.2,.71,Math.abs(a.s-b.s))
    if(room>0){
     const push=(a.d>b.d?1:-1)*Math.min(.102,room*.17)
     if(a.wing)this.separate(a,push)
     if(b.wing)this.separate(b,-push)
    }
    continue
   }
   const [lead,tail]=a.s>b.s?[a,b]:[b,a]
   const ds=Math.abs(a.s-b.s),dd=Math.abs(a.d-b.d)
   const width=a.car.width+b.car.width+.12
   const overlap=1-(dd/width)**2-(ds/2.69)**2
   if(overlap<=0)continue
   const direction=(a.d>b.d?1:-1)
   // Resolve lateral overlap even during the sound/impulse cooldown.
   // An opponent against a kerb leaves the other chassis to take the gap.
   const missing=(width*Math.sqrt(Math.max(0,1-(ds/2.69)**2))-dd)
   const offset=direction*Math.min(.63,missing*.79)
   const da=this.separate(a,offset*b.car.weight/(a.car.weight+b.car.weight))
   const db=this.separate(b,da-offset)
   if(Math.abs(da-db)<Math.abs(offset)-.005)this.separate(a,offset-da+db)
   const impulse=direction*Math.min(4.25,overlap*7.1)
   const x=Math.cos(a.heading)*impulse,z=Math.sin(a.heading)*impulse
   if(!a.lastImpact&&!b.lastImpact){
    a.pushX+=x/a.car.weight;a.pushZ+=z/a.car.weight
    b.pushX-=x/b.car.weight;b.pushZ-=z/b.car.weight
    if(ds>1.7&&tail.speed>lead.speed){
     const dv=tail.speed-lead.speed
     tail.speed-=dv*.49;lead.speed+=dv*.22
    }
    a.lastImpact=b.lastImpact=.175
    if(!i&&overlap>.043){a.cue('scrape',-direction*.42);a.wobble=.28*direction}
   }
  }
 }
 step(keys:Controls,prefs:Preferences,driver?:Command){
  this.tick++
  if(this.tick<=0){
   // The grid freezes the cars, but a release after a pause still counts.
   this.unlockIfReleased(keys)
   if(this.tick===0)this.cue('go')
   else if(this.tick%43===0)this.cue('count')
   return
  }
  if(!this.trial&&(this.tick-this.me.pickedAt===rollTicks||this.tick-this.me.reserveAt===rollTicks))this.cue('settle')
  const finalApproach=!this.trial&&!this.me.finish&&this.me.nose>this.me.goal-3.6
  const strip=finalApproach?this.field.map(r=>r.nose):undefined
  this.hazards=this.hazards.filter(h=>(h.time-=DT)>0)
  if(this.casts.length)this.casts=this.casts.filter(e=>this.tick-e.at<45)
  if(this.breaks.length)this.breaks=this.breaks.filter(e=>this.tick-e.at<36)
  // Expire protection for everyone before resolving any Bark or Jam.
  for(const d of this.field)if(d.crown)d.crown=d.crown>DT+1e-8?d.crown-DT:0
  for(const d of this.field){
   const skill=(this.pro?[1,.932,.864,.983,.926,.895]:[1,.824,.788,.896,.906,.848])[d.id]
   const controls=d.id||d.finish?pilot(d,this.field,this.tick,skill):driver??this.human(keys,prefs)
   if(d.id){
    const gap=d.s-this.me.s
    // A trailing rival attacks a bend and spends items. In clean air it
    // protects the lead by taking a lower-risk line and lifting earlier.
    const cautious=gap>14||(this.tick+241*d.id)%688<264
    if(!this.pro&&cautious&&(!d.side||d.charge>.3))controls.drift=false
    if(!this.pro&&gap>27&&!d.wing){
     controls.gas=Math.min(controls.gas,clamp((d.car.top*skill-d.speed)*.4))
     if(!d.airborne&&d.speed>29&&Math.abs(this.course.at(d.s+14).curve)>.02)controls.brake=.19
    }
   }
   this.move(d,controls)
  }
  if(this.shots.length)this.projectiles()
  this.bump()
  const before=this.me.place
  const ranked=this.field.slice().sort(order)
  ranked.forEach((d,i)=>{d.place=i+1})
  // With first place decided there can be no more targets. Turn an
  // unused Gale into a tailwind without restarting or blocking either reel.
  if(ranked[0].finish)for(const d of ranked){
   if(d.token===11)d.token=1
   if(d.reserve===11)d.reserve=1
  }
  if(strip&&this.me.finish&&this.me.place===1){
   // The next driver may not cross before the photo freezes. Measure the
   // lead at this exact exposure, without predicting a future arrival time.
   const alpha=clamp(this.me.finish/DT-(this.tick-1))
   const next=Math.max(...this.field.slice(1).map(r=>mix(strip[r.id],r.nose,alpha)))
   this.lead=Math.max(0,this.me.goal-next)
  }
  if(before&&this.me.place<before&&this.tick>120){
   this.me.passes+=before-this.me.place
   this.cue('pass')
  }
 }
}
