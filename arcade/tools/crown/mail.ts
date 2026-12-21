import {Clay,Diorama,cream,gold,navy,white,red,pi,tint,rise,type V} from './clay'
import {lathe} from './foliage'
import {offset,type Kingdom} from '../../packages/long-dog-grand-prix/crown/course'

// The folded letter connects Bluebell Wood with the sorting office along
// the quay. Give the paper actual thickness and a warm shadow at the folds.
const scarlet=0xe82138
export function envelope(b:Clay){
 b.round(0,0,0,2.086,1.429,.185,.078,rise(scarlet,.39))
 b.face(0,0,.103,1.947,1.289,0xffe7c7)
 const fold=(u:number)=>Math.abs(u*2-1)
 b.grid(2,1,(u,v)=>[(u-.5)*1.931,-.619+v*(1.01-.976*fold(u)),.117+.018*v],
  (_u,v)=>tint(0xfff9e7,0xffc495,v))
 b.grid(2,1,(u,v)=>[(u-.5)*1.918,-.251+.771*fold(u)+v*.099,.15-.028*fold(u)],navy)
 b.grid(2,1,(u,v)=>[(u-.5)*1.918,.625-(1-v)*(.796-.784*fold(u)),.179-.047*fold(u)-.009*v],
  (_u,v)=>tint(0xffe4bf,white,v))
 // A rolled edge and a small gilt stamp catch light at a grazing angle.
 b.at(0,-.157,.213,0,()=>{
  b.grid(14,3,(u,v)=>{
   const a=2*pi*u,r=[.214,.251,.209,.178][Math.round(v*3)]
   return [r*Math.sin(a),r*Math.cos(a),-.078+.127*v]
  },(_,v)=>v===1?0xa31631:v>.6?0xff6947:scarlet,0,[1,1,0],true)
  b.disc(0,0,.053,.181,red,0,14)
  b.face(0,0,.068,.162,.162,gold,0,[0,0,pi/4])
 })
}

export function office(w:Diorama){
 const c=w.course
 const outside=w.part('mail box',b=>{
  // One turned shell keeps the painted bands flush with the dome. The
  // narrow foot seats in the parapet without a post through the crown.
  const profile=[
   [1.12,.341,navy],[1.312,.451,navy],[1.363,.687,0x891331],
   [1.446,.764,gold],[1.507,.764,cream],[1.572,.712,cream],
   [1.597,.702,0xa80d39],[2.491,.709,scarlet],[2.917,.703,red],
   [2.962,.792,0xb41627],[3.005,.815,gold],[3.096,.812,cream],
   [3.131,.765,cream],[3.147,.757,scarlet],[3.327,.619,red],
   [3.479,.323,0xff5c44],[3.495,.072,scarlet]
  ]
  const row=(v:number)=>profile[Math.round(v*(profile.length-1))]
  lathe(b,16,profile.length-1,(a,v)=>{
   const [y,r]=row(v)
   return [Math.sin(a)*r,y,Math.cos(a)*r]
  },(_a,v)=>row(v)[2])
  b.bulb(0,3.534,0,.143,.138,.143,rise(gold,.31),8,5)
  b.round(0,2.678,.653,.963,.292,.232,.096,gold)
  b.face(0,2.664,.78,.735,.139,navy)
  b.at(0,2.047,.693,[0,0,.064],()=>envelope(b),[.458,.451,.42])
 })
 for(const u of [86.5,104,120.8,140]){
  const s=c.launch+u,p=c.at(s)
  const k=c.level(s,p.width+1.174)
  w.place(outside,k.x,k.y,k.z,-p.yaw-.626,1,1)
 }
 const riseMark=w.part('winged letter',b=>{
  b.drum(0,4.336,0,.119,6.272,navy,10)
  b.drum(0,1.353,0,.258,.327,gold,10,.832)
  b.at(0,.558,0,0,()=>{
   b.bulb(0,6.969,0,.222,.233,.214,gold,9,5)
   b.drum(0,5.164,0,1.652,.281,navy,24,1,[pi/2,0,0])
   b.ring(0,5.164,.131,1.608,.136,rise(gold),24)
   for(const side of [-1,1])for(let j=0;j<3;j++){
    b.bulb(side*(1.841-j*.139),5.584-j*.424,-.036,.912-.109*j,.268,.133,rise(cream,.2),10,5,[0,0,side*.305])
   }
   b.at(0,5.093,.204,[0,0,.117],()=>envelope(b),[1.074,1.08,1])
  })
 })
 const entry=c.at(c.launch+81)
 const anchor=c.level(entry.s,entry.width+1.171)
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
  // A gilt inner edge and a bevel separate the enamel panels from the
  // brickwork even at the shallow viewing angle along the mail lane.
  b.grid(15,3,(u,v)=>{
   const i=Math.round(u*15),t=Math.min(1,Math.max(0,(i-1)/13))
   const height=i===0||i===15?.956:4.017+v*.393+1.669*Math.sin(pi*t)
   return wall(k+(t-.5)*(5.864+.652*v),height,v===0?.083:v===1?.031:.145)
  },(_u,v)=>v===0?gold:v===1?0xb97745:cream)
  for(const side of [-1,1]){
   b.grid(2,1,(u,v)=>wall(k+side*(1.612+.731*u),2.58+.353*(1-Math.abs(u*2-1))+v*.264,.118),gold)
  }
  const p=c.at(k),face=wall(k,3.23,.136)
  b.at(...wall(k,5.823,.138),pi*.5-p.yaw,()=>b.drum(0,0,0,.243,.536,rise(gold),6,1.562))
  b.at(...face,pi*.5-p.yaw,()=>envelope(b))
 }
}
