import {Clay,Diorama,pi,rise,tint,turn,cream,type V} from './clay'
import {knoll,shoulder} from './land'
import {bloom,leaf} from './foliage'
import {rng,clamp} from '../../packages/platform/math'

const {sin,cos,atan}=Math
// A small set of castings, gathered into sweeps across the hills (shared by
// shadow and colour passes). The seed heads bend with the long grass.
function barley(b:Clay,seed:number){
 const r=rng(1582+seed)
 for(let i=0;i<16;i++){
  const x=(i%4-1.5)*.544+r()*.27,z=(Math.floor(i/4)-1.5)*.786+r()*.51
  const h=.643+.44*r()-.122*x+.061*z,a=(r()-.5)*pi
  const c=[0xf4a02a,0xffbf30,0xffdb52,0xed9823,0xffb21e][i%5]
  const lean=.124+.234*r()
  b.wind=209
  // Arched folded blade with a stalk in the same colour as the ears.
  b.grid(2,2,(u,v)=>{
   const width=(u-.5)*(.076+.44*(1-v))
   const fold=sin(pi*u)*.124*(1-v)
   return [x+cos(a)*width+lean*v*v,(h+.582)*v-.582,z+sin(a)*width+fold]
  },(_u,v)=>tint(0x7fa713,c,v))
  if(i%2===0){
   // Green flag leaves break the straight edge at the foot of each row.
   const direction=i%4===0?-1:1
   b.grid(2,2,(u,v)=>{
    const width=(u-.5)*(.056+.209*sin(pi*v))
    const reach=direction*(.189+.36*v)
    return [x+cos(a)*reach-sin(a)*width,h*(-.31+v*(1.392-.39*v)),z+sin(a)*reach+cos(a)*width+.071*sin(pi*u)]
   },(_u,v)=>tint(0x5d8d21,0xe0d63e,v))
  }
  b.wind=210
  b.grid(2,3,(u,v)=>{
   const width=(u-.5)*(.046+.234*sin(v*pi))
   const fold=.119*sin(pi*u)*sin(pi*v)
   return [x+cos(a)*width+lean+.211*v,h-.113+.562*v,z+sin(a)*width+fold]
  },(_u,v)=>tint(c,0xfff88e,v))
  b.wind=0
 }
}
function daisies(b:Clay,seed:number){
 const r=rng(6032+seed*267)
 for(let i=0;i<6;i++){
  const a=turn*r(),x=(i%2-.5)*.733+.442*cos(a),z=(i-2.5)*.496+.272*sin(a)
  const h=.623+.388*r()
  const c=[cream,0xff773f,0xff454e][seed]
  b.bulb(x,.046,z,.619,.441,.759,rise(0x89ca21,.51),6,4,0,14)
  b.strut([x,.046,z],[x,h,z],.043,0x4ba321,4)
  for(const side of [-1,1])leaf(b,x,h*.253,z,side*1.34+a,.477,.299,.302,side<0?0x8fc622:0x70c830)
  b.at(x,h,z,[-.62-.293*cos(a),.622*sin(a),a],()=>{
   b.wind=12
   bloom(b,i===1||i===4?0xffdd57:c,.283+.112*r())
   b.wind=0
  })
 }
}

// The crop rows and flower clumps share the verge profile. Sample in
// road space to account for changes in camber, width and bend radius.
// Local +Z faces back towards the approaching kart.
export function plant(w:Diorama,id:number,s:number,side:number,offset:number,scale:number,depth=.11){
 const c=w.course,p=c.at(s),d=side*(p.width+c.grass(s,side)+offset)
 const height=(station:number,x:number)=>{
  const q=c.at(station)
  return q.y+Math.tan(q.bank)*x+knoll(c,station,side,x*side-q.width)
 }
 const pos=c.level(s,d)
 const slope=(height(s,d+.32)-height(s,d-.32))/.64
 const rise=(height(s+.41,d)-height(s-.41,d))/(.82*clamp(1-p.curve*d,.32,2))
 const pitch=clamp(atan(rise),-.655,.655)
 const angle:V=[pitch,-p.yaw,clamp(atan(slope*cos(pitch)),-.68,.68)]
 w.place(id,pos.x,height(s,d)-depth,pos.z,angle,scale,2)
}
export function fields(w:Diorama){
 const c=w.course,r=rng(253)
 const crops=[0,1].map(i=>w.part('barley'+i,b=>barley(b,i)))
 const asters=[0,1,2].map(i=>w.part('meadow flower'+i,b=>daisies(b,i)))
 for(const [a,from,to] of [[-1,420,465],[1,459,521],[-1,496,537],[1,553,590],[-1,570,605]]){
  for(let s=from;s<to;s+=3.08){
   const k=(s-from)/(to-from),base=5.93+sin(turn*k)*1.37+(.5-r())*.43
   const rows=3.61*sin(pi*k)
   for(let j=0;j<rows;j++){
    const d=base+j*1.86,t=s+j*.24
    if(d+1.38+c.grass(t,a)>shoulder(c,t,a)*.8)continue
    plant(w,crops[Math.floor(r()*2)],t,a,d,.88+.167*r()+.06*j+.14*sin(k*pi))
   }
  }
 }
 for(const [a,s] of [[-1,431],[1,446],[-1,474],[1,479],[-1,509],[1,523],[-1,549],[1,572],[1,602]]){
  const group=r()>.5?0:1
  for(let i=0;i<6;i++){
   const t=s+i*2.6-3.2
   const d=3.307+.592*sin(i*1.622)+r()*.754
   if(d+1.18+c.grass(t,a)>shoulder(c,t,a)*.8)continue
   plant(w,asters[group+Math.round(r()*.71)],t,a,d,.84+.392*r())
  }
 }
}
