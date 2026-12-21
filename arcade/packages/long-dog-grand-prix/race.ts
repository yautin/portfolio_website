import {approach,clamp,DT,mix,rng} from '../platform/math'
import type {Controls,Cue,Preferences} from '../platform/types'
import {neutral} from '../input/controls'
import {Course,mod,moving,hazardX} from './track'
import {awards,dogs,medal,standings,trialMedal,type Standing} from './grid'

export const items=['Tennis ball','Bubble','Sock','Duck']
export const reach=1.58
export const perfect=(n:number)=>n>=.72
export function racer(id:number,breed:number){
 const x=id?(id%2?-1:1)*(id===5?5.8:4.2):0
 const s=id?-5-Math.floor((id-1)/2)*6.45:-18
 return {id,breed,x,s,v:0,dx:0,y:0,vy:0,steer:0,heading:0,slipAngle:0,banked:0,carving:false,
  lean:0,boost:0,protect:0,stun:0,land:0,chase:0,pass:0,item:-1,shield:false,duck:0,skid:0,
  using:false,gate:0,finish:0,launches:0,tricks:0,rings:0,draft:0,slip:0,feature:-1,cut:-1,
  aiItem:0,aiTarget:0,risk:0,air:0,brake:0,cool:0,bonk:0}
}
export type Dog=ReturnType<typeof racer>
export function pose(d:Dog){
 const {s,x,v,y,steer,heading,slipAngle,lean,boost,banked,land,stun,shield,duck,skid,pass,draft,chase,carving}=d
 return {s,x,v,y,steer,heading,slipAngle,lean,boost,banked,land,stun,shield,duck,skid,pass,draft,chase,carving}
}
export type Pose=ReturnType<typeof pose>
export function blend(a:Pose,b:Pose,t:number):Pose{
 const out={...b}
 for(const k of ['s','x','v','y','steer','heading','slipAngle','lean','banked'] as const)out[k]=mix(a[k],b[k],t)
 return out
}
export const rank=(a:Dog,b:Dog)=>a.finish&&b.finish?a.finish-b.finish||a.id-b.id:a.finish?-1:b.finish?1:b.s-a.s||a.id-b.id
export function cross(d:Dog,from:number,to:number,tick:number,length:number,valid=true){
 if(!valid||d.finish||to<=from)return
 while(d.gate<=24){
  const gate=d.gate*length/8
  if(from>=gate||to<gate)return
  if(d.gate===24)d.finish=(tick+(gate-from)/(to-from))*DT
  d.gate++
 }
}
export function cupTable(previous:Standing[],order:number[],times:number[]){
 return order.map((id,i)=>{
  const old=previous.find(s=>s.id===id)
  return {id,last:i+1,points:(old?.points||0)+awards[i],wins:(old?.wins||0)+Number(!i),elapsed:(old?.elapsed||0)+times[id]}
 }).sort(standings)
}
type Sock={s:number;x:number;life:number;owner:number}
export class Race {
 field:Dog[]
 socks:Sock[]=[]
 tick=-144
 text=''
 textLife=0
 colour=''
 random:()=>number
 get me(){return this.field[0]}
 get place(){return [...this.field].sort(rank).indexOf(this.me)+1}
 get lap(){return clamp(1+Math.floor((this.me.gate-1)/8),1,3)}
 constructor(public course:Course,breed=0,public trial=false,private cue:Cue=()=>{}){
  this.random=rng(50417+course.id*103)
  this.field=Array.from({length:trial?1:6},(_,i)=>{
   const r=racer(i,(breed+[0,1,2,4,7,9][i])%dogs.length)
   r.risk=[0,.81,.52,.3,.94,.65][i]

   return r
  })
 }
 say(text:string,event:Parameters<Cue>[0],life=61){
  this.text=text;this.textLife=life;this.cue(event)
 }
 cancel(){
  const d=this.me
  d.banked=0;d.carving=false;d.using=true;d.steer=0
 }
 strike(d:Dog,side:number){
  if(d.protect||d.y>.48||d.finish)return
  if(d.shield){d.shield=false;d.protect=65;if(!d.id)this.say('Bubble save!','parry');return}
  d.stun=22;d.skid=27;d.slipAngle=side*.42;d.banked=0;d.carving=false;d.protect=96;d.v*=.78
  if(!d.id)this.say('Skid!','hurt',28)
 }
 spend(d:Dog){
  if(d.item<0)return
  switch(d.item){
   case 0:d.chase=94;d.boost=Math.max(d.boost,94);break
   case 1:d.shield=true;break
   case 2:this.socks.push({s:d.s-2,x:d.x,life:510,owner:d.id});break
   case 3:d.duck=38;for(const o of this.field)if(o!==d&&Math.hypot(o.x-d.x,o.s-d.s)<7.5)this.strike(o,o.x>d.x?1:-1)
  }
  if(!d.id)this.say(items[d.item]+'!',d.item===3?'strike':'cast',40)
  d.item=-1
 }
 pilot(d:Dog){
  const c=this.course,s=mod(d.s,c.length),turn=c.turn(s+13,16)
  const ramp=c.ramps.find(([q])=>q>s-2&&q<s+48)
  const fork=c.islands.find(q=>q>s-8&&q<s+66)
  const wave=Math.sin(d.id*3.72+d.s*.027)
  let line=turn*6+wave*4
  if(ramp&&d.risk>.31)line=ramp[1]
  if(fork)line=d.id%2?9:-9
  if(moving.includes(c.id)&&Math.abs(c.feature-s)<39){
   const h=hazardX(this.tick*DT+(c.feature-s)/30,c.id)
   line=c.id===14?h:h>0?-6:6
  }
  for(const o of this.field)if(o.id!==d.id&&o.s>d.s&&o.s-d.s<6&&Math.abs(o.x-d.x)<2.4)line+=o.x<d.x?2:-2
  const steer=clamp((line-d.x)*.095-d.heading*1.61+turn*.49,-1,1)
  const k=neutral()
  k.left=Math.max(0,-steer);k.right=Math.max(0,steer)
  k.a=+(Math.abs(turn)>.41-d.risk*.19&&Math.abs(d.x)<10)
  // Fixed cup pace. Rivals cannot see the player’s place or time gap.
  k.up=(.864+.124*d.risk)*[.947,.98,.991,1][c.id>>2]
  k.down=+(Math.abs(d.heading)>.91||Math.abs(turn)>.88&&d.v>38)
  k.b=+(d.item>=0&&--d.aiItem<=0)
  return k
 }
 private move(d:Dog,k:Controls,p:Preferences){
  const c=this.course,L=c.length,s=d.s,pos=mod(s,L),lap=Math.floor(s/L),id=c.id
  const grounded=d.y<=.001,gas=d.id?k.up:p.throttle?1:k.up
  const turn=clamp((k.right-k.left)*(d.id?1:p.sensitivity),-1,1)
  for(const key of ['boost','stun','protect','land','duck','skid','pass','chase','slip','cool','bonk'] as const)if(d[key])d[key]--
  if(k.b&&!d.using)this.spend(d)
  d.using=!!k.b
  const carve=!!k.a&&grounded&&!d.stun&&!d.cool&&!k.down&&d.v>9
  const diff=c.turn(s+1,2)/4
  const ice=(id===2||id===5)&&pos/L>.28&&pos/L<.66
  d.steer=approach(d.steer,d.stun?0:turn,13,DT)
  const steering=d.steer*(carve?1.46:1.34)*(grounded?1:.46)
  const help=d.id?.31:p.assist?.57:.21
  d.heading+=DT*(steering-d.heading*(carve?.96:1.53)-diff*d.v*(1-help))
  d.heading=clamp(d.heading,-1.28,1.28)
  d.slipAngle=approach(d.slipAngle,d.heading,carve?3.28:!grounded?3:ice?4.1:11,DT)
  const weight=carve?clamp(d.steer*.86+diff*27,-1,1):0
  d.lean=approach(d.lean,weight,carve?8:11,DT)
  if(carve){
   const slip=Math.abs(d.slipAngle-d.heading)
   const work=slip*.84+Math.min(.68,Math.abs(diff)*46)*Math.abs(d.steer)
   const stored=d.banked
   d.banked=clamp(stored+DT*work*2.14)
   if(!d.id&&perfect(d.banked)&&!perfect(stored))this.cue('link')
  }else if(d.carving){
   if(d.banked>.14&&grounded&&!d.stun&&!k.down){
    d.v=Math.min(50,d.v+4+d.banked*12)
    d.boost=Math.max(d.boost,Math.floor(24+d.banked*51))
    d.cool=33;d.slipAngle=d.heading;d.launches++
    if(!d.id)this.say(perfect(d.banked)?'Perfect drift!':'Drift boost!',perfect(d.banked)?'boost':'jump',37)
   }
   d.banked=0
  }
  d.carving=carve
  const slope=c.at(s-1).y-c.at(s+1).y
  const grit=id===4&&Math.abs(d.x)>8?7:0
  const motor=gas*(32+slope*8-grit-(carve?1.3:0)-(d.bonk?9:0))+(d.boost?(d.chase?17:9):0)
  d.v=approach(d.v,k.down?Math.min(11,motor):d.stun?13:Math.max(0,motor),k.down?2.74:d.v<18?2.15:.94,DT)
  const dist=d.v*DT
  d.s+=dist*Math.cos(d.slipAngle)/clamp(1-diff*d.x,.68,1.35)*(1-c.fork(pos)*(d.x*c.inside<3?.15:0))
  d.x+=dist*Math.sin(d.slipAngle)
  if(id===12&&Math.abs(pos-c.feature)<60)d.x+=Math.sin(this.tick*.024)*.081
  const crossed=(q:number)=>pos<q&&pos+d.s-s>=q
  for(const [q,x,w] of c.ramps)if(crossed(q)&&Math.abs(d.x-x)<w&&grounded){
   d.vy=id===6?12:8.65;d.v=Math.min(52,d.v+4.6);d.tricks++
   if(q===c.shortcut){d.cut=lap;d.boost=Math.max(50,d.boost)}
   if(!d.id)this.say(q===c.shortcut?'Shortcut!':'Takeoff!','jump',31)
  }
  // Fly through the suspended centre of a hoop to chain air into turbo.
  for(const [q,x] of c.hoops)if(crossed(q)&&d.y>.72&&Math.abs(d.x-x)<2.94){
   d.boost=Math.max(65,d.boost);d.v=Math.min(52,d.v+6);d.rings++
   if(!d.id)this.say('Air turbo!','boost',43)
  }
  if(crossed(c.feature)&&moving.includes(id)){
   const offset=Math.abs(d.x-hazardX(this.tick*DT,id))
   if(id===14&&offset<3.6){d.boost=74;if(!d.id)this.say('Fast lane!','boost')}
   else if(id!==14&&offset<2.58&&!d.y)this.strike(d,d.x>0?1:-1)
   d.feature=lap
  }
  if(d.vy||!grounded){
   d.vy-=DT*([8,13].includes(id)?10.4:18.6);d.y+=d.vy*DT;d.air++
   if(d.y<=0){
    d.y=d.vy=0;d.land=13
    if(!d.id&&this.text!=='Air turbo!')this.say((d.air/60).toFixed(1)+' s air','land',28)
    d.air=0
   }
  }
  const limit=c.width(pos)-1.35
  if(Math.abs(d.x)>limit)this.deflect(d,-Math.sign(d.x),Math.sign(d.x)*limit)
  for(const i of c.islands){
   const gap=Math.sqrt(Math.max(0,6.3**2-(pos-i)**2))
   if(gap>Math.abs(d.x))this.deflect(d,Math.sign(d.x)||1,(Math.sign(d.x)||1)*(gap+.25))
  }
  if(!this.trial){
   for(const box of c.boxes)if(crossed(box)&&d.item<0&&Math.abs(d.x-6*Math.round(d.x/6))<2.11&&Math.abs(d.x)<8.3){
    d.item=Math.floor(this.random()*4);d.aiItem=24+Math.floor(this.random()*110)
    if(!d.id)this.say(items[d.item],'memory',35)
   }
   for(const sock of this.socks)if(sock.life&&sock.owner!==d.id&&Math.abs(d.s-sock.s)<1.22&&Math.abs(d.x-sock.x)<1.65&&d.y<.52){
    this.strike(d,d.x>sock.x?1:-1);sock.life=0
   }
   const follow=this.field.some(o=>o!==d&&o.s-d.s>3&&o.s-d.s<13&&Math.abs(o.x-d.x)<1.72)
   if(follow&&!d.slip)d.draft=Math.min(61,d.draft+1)
   else{
    if(d.draft>=36&&!d.boost&&!d.slip){d.boost=38;d.slip=165;if(!d.id)this.say('Slipstream!','near',33)}
    d.draft=Math.max(0,d.draft-4)
   }
  }
  cross(d,s+reach,d.s+reach,this.tick,L,Math.abs(d.x)<=c.width(pos))
 }
 private deflect(d:Dog,sign:number,x:number){
  d.x=x;d.heading=sign*.39;d.slipAngle=sign*.33
  if(!d.bonk){
   d.bonk=31;d.skid=18;d.v=Math.max(Math.min(13,d.v),d.v*.72);d.boost=d.banked=0
   if(!d.id)this.say('Scrape','scrape',17)
  }
 }
 step(keys:Controls,p:Preferences){
  if(this.tick<0){if(this.tick%48===0)this.cue('count');if(++this.tick===0)this.say('Go!','go',32);return}
  if(this.textLife>0&&!--this.textLife)this.text=''
  for(const d of this.field){
   if(d.finish){d.v=approach(d.v,0,1.6,DT);const delta=d.v*DT;d.s+=delta;continue}
   this.move(d,d.id?this.pilot(d):keys,p)
  }
  for(const a of this.field)for(const b of this.field){
   if(a.id>=b.id||a.finish||b.finish)continue
   const gap=Math.abs(a.s-b.s),x=Math.abs(a.x-b.x)
   if(gap<.46&&Math.abs(a.v-b.v)>3&&x<4.3)a.pass=b.pass=42
   if(gap>2.64||x>2.16||Math.abs(a.y-b.y)>.6)continue
   const force=(a.x>b.x?1:-1)*(2.16-x)*.048
   a.slipAngle+=force;b.slipAngle-=force
  }
  this.socks=this.socks.filter(s=>--s.life>0)
  this.tick++
 }
 result(){
  const place=this.place,time=this.me.finish
  return {place,time,score:this.trial?0:awards[place-1],medal:this.trial?trialMedal(this.course.id,time):medal(place)}
 }
}
