import {type Clay,type Diorama,pi,gold,navy,teal,tint,red,blue,white,cream,rise,type V} from './clay'
import {offset,canopy,court,ribbon,type Kingdom} from '../../packages/long-dog-grand-prix/crown/course'
import {clamp,mix} from '../../packages/platform/math'
import {banner,flag,lancet,tower} from './royal'
import {bush} from './land'

const stucco=0xffdd9f,fawn=0xcc784c,ink=0x184476,coral=0xfd5146
const {sin,cos}=Math
const vertical=(c:Kingdom,s:number,d:number,y:number):V=>{
 const p=offset(c.at(s),d)
 return [p.x,y,p.z]
}
function seaWindow(b:Clay){
 // Shadow inside the recess, stone mullions and the scallop keystone.
 b.box(0,-9.413,0,7.316,11.763,.38,navy)
 b.disc(0,-3.587,.21,3.662,navy,0,20)
 b.face(0,-6.545,.199,6.983,5.63,0x0d4969)
 b.wind=239
 b.grid(14,1,(u,v)=>[sin(pi*(u-.5))*3.49,-9.357+v*(5.733+3.49*cos(pi*(u-.5))),.247],white)
 b.wind=0
 for(const s of [-1,1]){
  b.box(s*3.669,-9.742,.225,.617,12.441,.477,cream)
  b.box(s*3.68,-3.631,.296,.955,.59,.773,gold)
  b.box(s*1.311,-6.771,.265,.203,5.849,.208,stucco)
 }
 b.grid(14,1,(u,v)=>[sin(pi*(u-.5))*(3.42+.564*v),-3.667+cos(pi*(u-.5))*(3.42+.564*v),.273],cream)
 b.box(0,-3.82,.299,6.963,.316,.267,cream)
 b.disc(0,-2.24,.276,1.264,white,12,16)
 b.ring(0,-2.24,.343,1.326,.119,gold,16)
 b.box(0,-9.499,.312,7.406,.469,.826,cream)
 for(let i=0;i<10;i++)b.bulb(-3.157+i*.703,-9.334+.105*cos(i*2),.673,
   .621,.478,.605,i%3?0x72aa30:0x8cca32,6,4)
 for(let i=-3;i<=3;i++)b.bulb(i,-9.116+.17*cos(i*2),1.021,.217,.201,.196,i%3?coral:cream,6,4)
}
function baluster(b:Clay){
 b.drum(0,-17.47,0,.912,36,rise(stucco),10,1.467,0,6,1.1,5)
 for(const h of [-1.003,-3.91,-15.9,-16.61,-28.714])b.drum(0,h,0,1.614,.481,h===-3.91?teal:gold,10)
 b.drum(0,.284,0,1.628,.768,cream,10)
 b.drum(0,.91,0,1.251,.61,teal,10)
 b.bulb(0,1.687,0,.971,.969,.971,cream,10,6)
}

function baths(w:Diorama){
 const c=w.course
 const d0=(s:number)=>Math.min(c.bounds(c.at(s)).hi+5.69,c.bounds(c.at(s),court).lo-.68)
 const y0=(s:number)=>c.floor(c.at(s),c.bounds(c.at(s)).hi)
 // Both balconies follow the changing gap between the two roads.
 for(const [a,z] of [[656,718],[718,771],[771,824],[824,885]]){
  const id=w.part('thermal gallery '+a,b=>{
   const n=Math.ceil((z-a)/1.26)
   function pt(u:number,lateral:number,y:number):V{
    const s=clamp(mix(a,z,u),court.start+.001,court.end-.001)
    return vertical(c,s,d0(s)+lateral,y0(s)+y)
   }
   b.grid(n,3,(u,v)=>pt(u,0,-48+v*48.198),(_u,v)=>tint(0x7e4b65,stucco,v),6,[(z-a)/8,6,0])
   b.grid(n,2,(u,v)=>{
    const s=clamp(mix(a,z,u),court.start+.001,court.end-.001)
    const k=c.bounds(c.at(s)).hi
    return vertical(c,s,mix(k+.315,d0(s),v),y0(s)+.165)
   },0xf1deae,7,[5,1,0],true)
   for(const [h,size,colour] of [[-.47,.6,cream],[-.752,.269,gold],[-2.03,.863,teal],[-2.4,.39,gold],[-15.8,1.23,fawn],[-16.39,.585,cream],[-25.963,.719,teal]]){
    b.grid(n,1,(u,v)=>pt(u,.136,h+size*v),colour)
   }
   // Outside of the glass gallery that the regular route runs through.
   if(a>=718&&z<=824){
    for(const [h,dh,col,off] of [[0,13.2,stucco,.16],[1,.453,cream,.204],[1.5,.249,gold,.23],[12.8,.32,gold,.23],[13.12,1.08,teal,.23]]){
     b.grid(n,2,(u,v)=>pt(u,off,h+dh*v),col,6,[(z-a)/9,1,0])
    }
    b.grid(n,6,(u,v)=>pt(u,.36-6.96*v,14.195+v*6.941),blue,4,[(z-a)/6,2,0])
   }
  })
  w.place(id,0,0,0,0,1,0)
 }
 // Close the ends of the high stone platforms. Their bases continue
 // under the start of the viaduct. The round tower hides the skew joint.
 for(const a of [court.start,court.end]){
  const p=c.at(a),side=a===court.start?-1:1
  const land=w.part('portico '+a,b=>{
   const pt=(u:number,v:number):V=>{
    const d=(p.width+9.02)*u
    return vertical(c,a,d,c.floor(p,d)+mix(-42,Math.min(.086,(u-.6)*4),v))
   }
   b.grid(6,4,pt,v=>tint(0x8e5679,stucco,v),6,[3,6,0],side<0)
   b.grid(2,4,(u,v)=>pt(u*.981,.913+.008*v),gold)
   b.grid(2,4,(u,v)=>pt(u*.981,.923+.022*v),teal)
  })
  w.place(land,0,0,0,0,1,0)
  const base=w.part('portico foot '+a,b=>{
   b.drum(0,-21,0,4.4,41.689,rise(stucco),14,.95,0,6,4.4,7)
   b.drum(0,-11.94,0,4.47,1.02,ink,14)
   b.drum(0,-11.31,0,4.49,.58,gold,14)
   for(let j=0;j<7;j++)b.at(0,0,0,j*2*pi/7,()=>lancet(b,0,-10.264,4.21,1.95,5.784,ink))
   b.drum(0,-3.9,0,4.479,.633,teal,14)
   b.drum(0,-3.531,0,4.601,.357,gold,14)
   b.drum(0,-1.924,0,4.78,2.916,cream,14,1.023,0,6,4,1)
  })
  w.place(base,...vertical(c,a+side*2.88,15.27,p.y),-p.yaw,1,0)
 }
 const pane=w.part('garden mirror',seaWindow)
 const bal=w.part('garden post',baluster)
 const window=w.part('aquamarine dial',b=>{
  lancet(b,0,.653,0,7.92,9.26,ink)
  b.disc(0,5.74,.251,3.15,white,9,24)
  b.wind=241
  b.disc(0,5.74,.28,3.15,white,9,24)
  b.wind=0
  b.ring(0,5.74,.325,3.22,.254,gold,23)
  b.box(0,.671,0,9.511,.589,.783,cream)
  b.at(0,1,.739,0,()=>bush(b,6))
 })
 for(let j=0;j<7;j++){
  const s=721.16+j*16.55
  const p=c.at(s),d=d0(s),y=y0(s)
  w.place(bal,...vertical(c,s,d-.057,y),0,1,1)
  if(j===6)break
  const a=s+8.263,angle=pi*.5-c.at(a).yaw
  const scale=clamp(1-p.curve*d,.59,1.08)
  w.place(pane,...vertical(c,a,d0(a)+.12,y0(a)-2.695),angle,[1.378*scale,1,1],1)
  w.place(window,...vertical(c,a,d0(a)+.423,y0(a)+1.58),angle,[1.153*scale,1,1],1)
 }
 const shade=w.part('pool shade',b=>{
  for(let j=-2;j<=2;j++)b.box(j*.886,1.29,0,.895,.279,2.41,j%2?teal:cream,[.243,0,0])
  for(const side of [-1,1])b.drum(1.911*side,-.097,-.842,.093,3.39,gold,7)
  b.box(0,-1.097,0,4.305,.682,2.22,cream)
  b.box(0,-1.497,0,4.076,.126,2.03,gold)
  b.at(0,-.764,0,0,()=>bush(b,4),[.852,.71,.94])
 })
 for(const s of [707,714,826,833]){
  const p=c.at(s),d=d0(s)
  w.place(shade,...vertical(c,s,d-.745,y0(s)+1.337),pi/2-p.yaw,.811,2)
 }
 // Turn the ends of the arcade into towers, so the open passage is
 // visible on approach even with low detail and the HUD out of sight.
 const lookout=w.part('glazed pavilion',b=>{
  tower(b,0,-37,0,3.18,54,0x1095b3,false)
  banner(b,0,9,3.314,3.633,8.881,coral)
 })
 for(const station of [723,819]){
  const p=c.at(station)
  w.place(lookout,...vertical(c,station,14.023,p.y),pi*.5-p.yaw,1,1)
 }
 const pedestal=w.part('marble shaft',b=>{
  b.drum(0,-18,0,1.105,35.591,rise(0xffe2bf),10,1.5,0,6,2.1,6,true)
  b.drum(0,-1.91,0,1.674,1.164,teal,10,1.5,0,0,1,1,true)
  b.drum(0,-1.29,0,2.607,.451,gold,10)
  b.drum(0,-.869,0,2.674,.51,cream,10)
  for(const y of [-6.996,-17.849]){
   b.drum(0,y,0,1.682,.541,teal,10)
   b.drum(0,y+.308,0,1.73,.222,gold,10)
  }
 })
 for(let s=court.start+8;s<court.end;s+=15.1){
  const p=c.at(s),d=ribbon(p,court).d
  const y=c.surface(p,d,court)
  w.place(pedestal,...vertical(c,s,d,y-.445),0,1,1)
 }
 // Swept arches carry the exposed edge between the piers. The painted
 // archivolts sit below the hazard stripe and follow its changing bank.
 const vault=w.part('sun court arches',b=>{
  for(let i=3;i<11;i++){
   const at=(u:number,lift:number,d:number):V=>{
    const s=court.start+8+(i+u)*15.1,p=c.at(s),r=ribbon(p,court)
    const x=r.d+d
    return vertical(c,s,x,c.surface(p,x,court)+lift)
   }
   const arch=(u:number)=>-1.534-3.606*(1-Math.sin(pi*u))**2
   // Curve the springing into the narrower shaft below each capital.
   const face=(u:number)=>1.312+.892*sin(pi*u)
   b.grid(10,3,(u,v)=>at(u,mix(arch(u),-.713,v),face(u)),
    (_,v)=>v===0?gold:v<.5?cream:v<1?teal:navy)
   b.grid(10,1,(u,v)=>at(u,arch(u),face(u)-1.556*v),0xcd8c66)
  }
 })
 w.place(vault,0,0,0,0,1,0)
}

// Close the two tapered spaces left in the plaza by the lower road's
// narrowing parapet. The top courses follow the actual bank at each end.
function arcadeWalk(w:Diorama){
 const c=w.course
 for(const side of [-1,1]){
  const start=side>0?canopy.start:canopy.end
  const walk=w.part('market promenade '+side,b=>{
   const first=b.paint.length
   const verge=(j:number)=>{
    const p=c.at(start+side*j),bounds=c.bounds(p)
    const edge=j===0?.11:side>0?bounds.hi:-bounds.lo
    return {p,near:edge+.83,far:p.width+9.01}
   }
   const stations=Array.from({length:39},(_,j)=>verge(j))
   b.grid(4,38,(u,v)=>{
    const {p,near,far}=stations[Math.round(38*v)]
    const d=side*mix(near,far,u)
    const y=Math.min(c.floor(p,d)+.095,c.surface(p,d,canopy)-.245)
    return vertical(c,p.s,d,y)
   },u=>tint(0xefa672,0xffe3bb,Math.min(1,4*u)),6,[2,5,0])
   // Keep the grout in parallel courses across the widening pavement.
   for(const [j,{near,far}] of stations.entries()){
    for(let i=0;i<=4;i++)b.paint[first+(j*5+i)*2]=mix(near,far,i/4)/8
   }
   // A brick abutment under the shallow end of the incline.
   const stone=(t:number,u:number,v:number):V=>{
    const s=start+side*t,p=c.at(s),r=ribbon(p,canopy)
    const d=r.d+side*(u-.5)*r.width*1.93
    return vertical(c,s,d,mix(c.floor(p,d)-.53,c.surface(p,d,canopy)-.73,v))
   }
   const shade=(_:number,v:number)=>tint(0xd96a4c,0xffd293,v)
   for(const x of [0,1])b.grid(11,1,(u,v)=>stone(4+u*11,x,v),shade,6,[2,.6,0],x===0)
   b.grid(3,1,(u,v)=>stone(15,u,v),shade,6,[1.3,.6,0],true)
   for(const [h,col] of [[.246,cream],[.318,gold],[.793,gold]]){
    b.grid(3,1,(u,v)=>stone(15.057,u,h+v*.054),col,0,[1,1,0],true)
   }
   for(let i=0;i<5;i++){
    b.grid(1,2,(u,v)=>stone(15.077,.1+.2*i+(u-.5)*(.154-.031*Math.abs(2*v-1)),.419+v*.291),
     (_,v)=>v===.5?0x198b98:navy,0,[1,1,0],true)
    b.grid(1,2,(u,v)=>stone(15.096,.1+.2*i+(u-.5)*.057*Math.sin(pi*v),.46+v*.201),cream,0,[1,1,0],true)
   }
  })
  w.place(walk,0,0,0,0,1,0)
 }
 const bed=w.part('biscuit flower box',b=>{
  b.box(0,.316,0,4.19,1.04,1.597,rise(0xd95538))
  b.round(0,.72,0,4.452,.234,1.82,.082,cream)
  b.box(0,.529,0,4.251,.174,1.687,gold)
  b.wind=202
  b.at(0,.871,0,0,()=>bush(b,3),[.954,.758,.85])
  for(let i=0;i<7;i++){
   const x=(i-3)*.571,y=1.449+.316*sin(i*1.569)
   b.bulb(x,y,.689,.202,.205,.191,rise(i%2?0xff4633:0xffbf23,.463),8,5)
   b.bulb(x+.078,y+.16,.789,.139,.047,.084,0xacdc3f,5,3,[0,0,.568])
  }
  b.wind=0
 })
 for(const [s,d] of [[150,3.391],[157,6.171],[234,-7.876],[242,-3.61]]){
  w.at(bed,s,d,.052,-Math.sign(d)*pi/2,1,1)
 }
}

// One continuous turn of cream and red per tier. Clamp both ribbons
// to the same collars to keep the seam clean on every side of the post.
function candy(b:Clay,turns:number){
 b.wind=202
 for(let j=-2;j<2*turns;j++){
  b.grid(12,1,(u,v)=>{
   const angle=pi*2*u
   return [.611*sin(angle),clamp((2*u+j+v)/(turns*2)),.611*cos(angle)]
  },j%2?0xf8322a:cream)
 }
 b.wind=0
}

// The elevated lane enters the market through the stalls on one side,
// crosses over the centre, then rests on the opposite pavement.
function viaduct(w:Diorama){
 const c=w.course
 arcadeWalk(w)
 const base=w.part('biscuit footing',b=>{
  b.drum(0,.096,0,1.124,.676,navy,12)
  b.drum(0,.497,0,1.142,.232,gold,12,.947)
  b.drum(0,.877,0,.984,.543,cream,12,.842)
  b.drum(0,1.23,0,.878,.243,gold,12)
 })
 const capital=w.part('biscuit capital',b=>{
  b.drum(0,-1.031,0,.834,.249,gold,12)
  b.drum(0,-.637,0,.79,.587,cream,12,1.684)
  b.drum(0,-.302,0,1.411,.205,gold,12)
  b.drum(0,-.184,0,1.49,.404,0xc34138,12,1.127)
 })
 for(const s of [152.4,163.2,229.8,240.5]){
  const p=c.at(s),r=ribbon(p,canopy),d=r.d
  const foot=c.floor(p,d),top=c.surface(p,d,canopy)-.89
  const turns=top-foot>8?3:1
  const pier=w.part('candy stripe '+turns,b=>candy(b,turns))
  w.place(base,...vertical(c,s,d,foot),-p.yaw,1,1)
  w.place(pier,...vertical(c,s,d,foot+1.215),-p.yaw,[1,top-foot-2.237,1],1)
  w.place(capital,...vertical(c,s,d,top),-p.yaw,1,1)
 }
 const truss=w.part('biscuit arcade',b=>{
  for(const side of [-1,1]){
   b.drum(side*9.677,3.44,0,.61,9.813,rise(red),10,.873)
   for(let j=0;j<3;j++){
    b.drum(side*9.677,.733+j*3,0,.781,.292,cream,10)
    b.drum(side*9.677,.922+j*3,0,.82,.187,gold,10)
   }
   b.box(side*9.677,1.089,0,1.618,2.252,1.889,cream)
   b.box(side*9.677,2.171,0,1.683,.278,2.018,gold)
  }
  const arch=(u:number,v:number,depth:number):V=>[
   (9.128+.83*v)*sin(pi*(u-.5)),5.857+(3.624+1.383*v)*cos(pi*(u-.5)),depth]
  b.grid(24,1,(u,v)=>arch(u,.008,2.36*(v-.5)),navy,7,[9,1,0])
  b.grid(24,1,(u,v)=>arch(u,1,2.36*(v-.5)),0xfda44f,0,[1,1,0],true)
  for(const side of [-1,1]){
   b.grid(24,2,(u,v)=>arch(u,v,1.18*side),0xcf3830,0,[1,1,0],side>0)
   for(const y of [0,.834])b.grid(24,1,(u,v)=>arch(u,y+v*.173,1.231*side),gold)
   b.wind=201
   for(let j=0;j<16;j++){
    const [x,y,z]=arch((j+.5)/16,.5,1.263*side)
    b.bulb(x,y,z,.175,.179,.138,0xfff3ac,6,4)
   }
   b.wind=0
   b.box(0,11.252,side*.542,7.649,1.824,1.119,0xb73734)
   b.box(0,11.73,side*1.062,8.023,.299,.275,gold)
   b.wind=202
   b.disc(0,9.233,1.281*side,1.063,white,10,15,side<0?pi:0)
   b.ring(0,9.233,1.311*side,1.081,.124,gold,15)
   b.wind=0
  }
 })
 w.at(truss,196,0,.031,0,1,0)
 const joist=w.part('awning rib',b=>{
  b.box(0,-1.014,0,9.187,.458,.557,0xc6402f)
  b.box(0,-1.252,0,8.94,.137,.396,cream)
  for(const k of [-1,1]){
   const x=3.8*k
   b.drum(x,-1.153,0,.411,.578,navy,10,1.39,0,0,1,1,true)
   b.drum(x,-1.439,0,.469,.167,gold,10)
   b.wind=201
   b.bulb(x,-1.537,0,.348,.254,.348,(_,v)=>tint(0xfffee8,0xffb138,v),10,5)
   b.glow(x,-1.603,0,0xffb94e,1.483,.192)
   b.wind=0
  }
 })
 for(let s=149;s<249;s+=5.449){
  const p=c.at(s),r=ribbon(p,canopy)
  const slope=Math.atan((c.surface(c.at(s+.7),r.d,canopy)-c.surface(c.at(s-.7),r.d,canopy))/1.4)
  w.place(joist,...vertical(c,s,r.d,c.surface(p,r.d,canopy)),[slope,-p.yaw,r.bank],[r.width/4.61,1,1],1)
 }
}

export function arcades(w:Diorama){
 baths(w)
 viaduct(w)
 carillon(w)
}

function carillon(w:Diorama){
 const c=w.course
 // Royal blue ironwork with terra-cotta gussets and a warm gilded lip.
 // The long interval is the navigation opening above the arrival pier.
 const stages=[1292,1336,1379,1422,1465,1508,1547,1578,1649,1686]
 const cheek=w.part('brass stringer',b=>{
  b.box(0,-1.594,0,21.535,.626,.933,ink)
  b.box(0,-1.927,0,21.317,.181,.997,gold)
  for(const s of [-1,1]){
   const x=s*9.51
   b.drum(x,-2.191,0,.419,.493,(_u,v)=>v?teal:gold,8,1.856,0,0,1,1,true)
   b.wind=201
   b.bulb(x,-2.448,0,.421,.293,.421,0xffeda1,6,4)
   b.wind=0
  }
 })
 for(let s=1285;s<1698;s+=8.27){
  const p=c.at(s)
  w.at(cheek,s,0,0,0,[(p.width+1.22)/10.71,1,1],1,true)
 }
 const base=w.part('carillon wharf',b=>{
  b.drum(0,-.314,0,4.28,3.85,rise(ink),12,.85)
  b.drum(0,1.389,0,3.96,.823,red,12)
  b.drum(0,1.859,0,3.84,.51,cream,12)
  b.drum(0,2.341,0,3.362,.513,gold,12)
  b.drum(0,3.076,0,2.79,.94,teal,12)
 })
 const upright=w.part('carillon shaft',b=>{
  b.drum(0,-23.1,0,2.426,46.3,rise(0xffdeae,.32),12,.885,0,6,3,10,true)
  for(let i=0;i<8;i++){
   const k=-1.31-i*6.083
   // Chamfer the paired iron and brass hoops in one continuous turning.
   const rows=[[k-.458,2.114,navy],[k-.271,2.503,ink],[k+.219,2.578,teal],
    [k+.483,2.578,gold],[k+.605,2.114,cream]]
   b.grid(12,4,(u,v)=>{
    const [y,r]=rows[Math.round(v*4)]
    return [r*sin(pi*2*u),y,r*cos(pi*2*u)]
   },(_,v)=>rows[Math.round(v*4)][2])
  }
 })
 // Twin regatta colours frame the entrance under the high span.
 for(const [s,yaw,dye] of [[1578,1.74,red],[1649,.63,teal]]){
  const p=c.at(s)
  const id=w.part('harbour pennant '+s,b=>banner(b,0,0,2.592,2.971,6.37,dye))
  w.place(id,p.x,21.78,p.z,yaw,1,1)
 }
 for(const [j,s] of stages.entries()){
  const p=c.at(s),h=Math.min(10.2,.26*p.y+2.7)
  w.place(base,p.x,0,p.z,-p.yaw,1,0)
  w.place(upright,p.x,p.y-1.765,p.z,-p.yaw,[1,(p.y-1)/46,1],0)
  const shoulder=w.part('carillon knuckle '+j,b=>{
   b.drum(0,-h+.208,0,2.637,1.26,teal,10,1.29)
   b.drum(0,-h-.481,0,2.721,.268,gold,12)
   for(const side of [-1,1]){
    const x=side*(p.width-.722),y=Math.tan(p.bank)*x
    b.strut([0,-h,0],[x,y-1.92,0],1.052,ink,8,.672)
    b.strut([0,-h+2.32,0],[x*.71,y*.71-1.974,0],.454,teal,8)
    b.strut([0,-h-.255,.819],[x,y-2.11,.681],.153,gold)
    b.strut([0,-1.967,0],[x*1.074,y*1.074-1.968,0],.69,teal,9)
   }
  })
  w.place(shoulder,p.x,p.y,p.z,-p.yaw,1,1)
  if(!j)continue
  const z=stages[j-1]
  const girder=w.part('viaduct bay '+s,b=>{
   const n=Math.ceil((s-z)*.68)
   const find=(u:number,d:number,dy:number):V=>{
    const k=mix(z,s,u),p=c.at(k)
    return vertical(c,k,d,p.y+dy-2.228)
   }
   const arc=(u:number)=>.514+Math.min(15.691,.206*(s-z))*(1-Math.sqrt(1-(u*2-1)**2))
   for(const side of [-1,1]){
    b.grid(n,2,(u,v)=>find(u,side*1.041,.852-v*(.852+arc(u))),(_,v)=>tint(ink,teal,v),0,[1,1,0],side<0)
    b.grid(n,1,(u,v)=>find(u,side*1.127,-arc(u)+.38*v),gold)
    b.grid(n,1,(u,v)=>find(u,side*1.049,-arc(u)+.615+.276*v),0xb7533e)
   }
   b.grid(n,1,(u,v)=>find(u,2.13*(v-.5),-arc(u)),ink)
  })
  w.place(girder,0,0,0,0,1,0)
 }
 // Alternating pairs count down to the crown at the top of the rise.
 const markers=[teal,red].map((col,i)=>w.part('pennant pair '+i,b=>{
  b.drum(0,2.744,0,.091,5.784,navy,8)
  b.drum(0,1.087,0,.196,2.315,col,9)
  for(const y of [.742,1.344,2.24,3.576])b.drum(0,y,0,.208,.22,gold,8)
  b.bulb(0,4.143,0,.334,.519,.336,cream,10,6)
  b.at(0,4.54,0,-.48,()=>flag(b,0,0,0,.965,col))
  b.at(0,3.54,0,-.48,()=>flag(b,0,0,0,.851,i?gold:cream))
 }))
 for(const [j,s] of [1345,1362,1425,1469,1482,1520,1549,1560,1592,1614,1633].entries()){
  w.at(markers[j%2],s,c.at(s).width+1.043,.015,0,1.044,1)
 }
}
