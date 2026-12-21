import {Clay,Diorama,cream,gold,navy,white,red,pi,tint,rise,type V} from './clay'
import {offset,type Kingdom} from '../../packages/long-dog-grand-prix/crown/course'

// A recessed sorting office along the quay. This is a second ground-level
// route for a pilot who slips outside the high road. Its boost is shorter
// than the sky landing. Use red/white banding, shown on both the approach
// envelopes and the road. There are no additional controls or collectibles.
const scarlet=0xe82138
export function envelope(b:Clay){
 b.round(0,0,0,2.086,1.429,.185,.078,scarlet)
 b.face(0,0,.096,1.947,1.271,white)
 b.grid(2,1,(u,v)=>[(u-.5)*1.886,.526-.746*(1-Math.abs(u-.5)*2)+v*.085,.108],navy)
 b.disc(0,-.129,.122,.236,red)
 b.disc(0,-.129,.124,.112,gold)
}
export function office(w:Diorama){
 const c=w.course
 const outside=w.part('mail box',b=>{
  b.drum(0,1.6,0,.469,4.093,navy,10)
  b.drum(0,2.126,0,.711,1.768,scarlet,12)
  b.bulb(0,2.903,0,.799,.534,.762,rise(red),10,6)
  for(const h of [1.465,2.906])b.drum(0,h,0,.777,.138,cream,12)
  b.round(0,2.529,.678,.734,.207,.151,.068,navy)
  b.at(0,1.971,.706,[0,0,.089],()=>envelope(b),[.427,.411,.38])
 })
 for(const u of [88,104,123,144]){
  const s=c.launch+u,p=c.at(s)
  const k=c.level(s,p.width+1.86)
  w.place(outside,k.x,k.y,k.z,-p.yaw-.506,1.04,1)
 }
 const riseMark=w.part('winged letter',b=>{
  b.drum(0,3.186,0,.119,7.544,navy,10)
  b.bulb(0,6.969,0,.222,.233,.214,gold,9,5)
  b.disc(0,5.164,.124,1.666,navy,0,24)
  b.ring(0,5.164,.187,1.608,.132,gold,24)
  for(const side of [-1,1])for(let j=0;j<3;j++){
   b.bulb(side*(1.77-j*.115),5.551-j*.414,.014,.849-.094*j,.266,.126,cream,10,5,[0,0,side*.214])
  }
  b.at(0,5.093,.289,[0,0,.117],()=>envelope(b),[1.074,1.08,1])
 })
 const entry=c.at(c.launch+81)
 const anchor=c.level(entry.s,entry.width+2.11)
 w.place(riseMark,anchor.x,anchor.y,anchor.z,-entry.yaw-.203,1,1)
}

export function mailTrim(b:Clay,c:Kingdom,start:number,end:number,upper:boolean){
 const n=Math.ceil((end-start)/.93)
 if(!upper){
  for(const sign of [-1,1]){
   for(const [d,colour] of [[.022,scarlet],[.189,white]]){
    b.grid(1,n,(u,v)=>{
     const p=c.at(start+(end-start)*v)
     const x=sign<0?11.916:Math.min(16.29,p.width-.85)
     const q=c.level(p.s,x+sign*(d+u*.163))
     return [q.x,q.y+.049,q.z]
    },colour,0,[1,1,0],sign<0)
   }
  }
  // Each V in the road echoes an envelope flap.
  for(let k=c.launch+81;k<c.launch+132;k+=10.556){
   if(k<start||k>=end)continue
   b.grid(2,1,(u,v)=>{
    const q=c.level(k+Math.abs(2*u-1)*-1.54+v*.541,13.921+(u-.5)*2.94)
    return [q.x,q.y+.071,q.z]
   },scarlet)
  }
  return
 }
 const wall=(s:number,h:number,bias:number):V=>{
  const p=c.at(s),d=10.67+bias,q=offset(p,d)
  return [q.x,c.floor(p,d)+h,q.z]
 }
 // Repeated brick piers fan out around the curve. The colour stripe
 // shrinks away with the descending deck.
 for(const side of [-1,1]){
  for(let i=0;i<2;i++){
   b.grid(1,n,(u,v)=>{
    const s=start+v*(end-start),p=c.at(s)
    const d=side<0?2.067-i*.018:10.684+i*.018
    const q=offset(p,d)
    const y=c.floor(p,d)+(i===0?.181+.17*u:.354+.611*u)*Math.min(1,c.deck(s))
    return [q.x,y,q.z]
   },i===0?gold:side<0?0x0785ad:scarlet,0,[1,1,0],side>0)
  }
 }
 for(let k=c.launch+82;k<c.launch+130;k+=7.437){
  if(k<start||k>=end)continue
  b.grid(13,5,(u,v)=>wall(k+(u-.5)*6.284,1.024+v*(3.119+1.669*Math.sin(u*pi)),.042),
   (_u,v)=>tint(0x093873,0x22b6bb,v))
  b.grid(13,1,(u,v)=>wall(k+(u-.5)*6.284,4.076+v*.289+1.669*Math.sin(pi*u),.086),cream)
  for(const side of [-1,1]){
   b.grid(1,5,(u,v)=>wall(k+side*(2.93+.28*u),.918+3.346*v,.082),cream)
   b.grid(2,1,(u,v)=>wall(k+side*(1.612+.731*u),2.58+.353*(1-Math.abs(u*2-1))+v*.264,.118),gold)
  }
  const p=c.at(k),face=wall(k,3.23,.136)
  b.at(...face,pi*.5-p.yaw,()=>envelope(b))
 }
}
