import {boosterPaint} from '../../packages/long-dog-grand-prix/crown/boosters'
import {type Clay,type Diorama,cream,red,white,gold,navy,pi,tint,type V} from './clay'
import {canopy,court,courtLedges,spillway,offset,ribbon,type Fork,type Kingdom} from '../../packages/long-dog-grand-prix/crown/course'
import {mix} from '../../packages/platform/math'

const aqua=0x14b6b2,orange=0xff571b,mango=0xffbf10
const coord=(c:Kingdom,s:number,x:number,y:number,f?:Fork):V=>{
 const p=c.at(s)
 const d=f?ribbon(p,f).d+x:x
 const q=offset(p,d)
 return [q.x,c.surface(p,d,f)+y,q.z]
}

// Painted raised arrows on the approach are visible from the low chase lens.
// Gold climbs, turquoise takes the exposed line. The same ink follows each fork.
function approach(b:Clay,c:Kingdom,f:Fork){
 const high=f===canopy
 for(const side of [-1,1]){
  const x=side>0?5.03:-4.22
  for(let i=0;i<3;i++){
   const base=f.start-17+i*5.52
   const point=(u:number,v:number,h:number)=>coord(c,base+v*1.02+(1-Math.abs(u*2-1))*1.44,x+(u-.5)*5.01,h)
   b.wind=high?0:side<0?202:203
   b.grid(4,2,(u,v)=>point(u,v,.067),side<0?cream:high?orange:aqua)
   b.grid(4,2,(u,v)=>point(.06+u*.88,.128+.35*v,.093),side<0?navy:high?mango:white)
   b.wind=0
  }
 }
 // Gilded gore at the splitter nose.
 for(const k of [-1,1])b.grid(1,6,(u,v)=>coord(c,f.start-10+v*9.92,.88+k*(.038+u*.68)*v,.078),gold,0,[1,1,0],k<0)
}

function span(b:Clay,c:Kingdom,f:Fork,start:number,end:number){
 const high=f===canopy,n=Math.ceil((end-start)/.93)
 const colour=high?orange:aqua
 const wood=high?0xffe6ca:0xffffea
 const q=(u:number,v:number,h:number=0,dx=0)=>{
  const s=mix(start,end,v),p=c.at(s),r=ribbon(p,f)
  return coord(c,s,(u*2-1)*r.width+dx,h,f)
 }
 b.grid(7,n,(u,v)=>q(u,v),u=>tint(wood,0xa898aa,.21*(2*u-1)**6),high?3:7,[high?1.1:1.35,Math.round((end-start)/6.87),0])
 b.grid(2,n,(u,v)=>q(u,v,-.89,(2*u-1)*.17),
  u=>u===.5?high?0xf39b5e:cream:high?0xaa3941:navy,high?3:6,[1,(end-start)/6,0],true)
 const launch=high&&start===f.start
 if(launch){
  b.wind=boosterPaint.canopy
  b.grid(7,n,(u,v)=>q(.044+u*.912,v,.048),orange)
  b.wind=0
 }
 for(const side of [-1,1]){
  const x=side>0?1:0
  const edge=c.edge(.5*(start+end),side,f)
  const open=edge!=='rail'
  const d=(v:number,lat:number,h:number)=>q(x,v,h,lat*side)
  // Scalloped awning trim and a thin safety stripe where a rail ends.
  const count=Math.ceil((end-start)/2.22)
  for(let j=0;j<count;j++){
   const tone=j%2?cream:open?navy:colour
   b.grid(1,2,(u,v)=>d((j+v)/count,-.45+u*.53,.04),tone,0,[1,1,0],side<0)
   b.grid(4,1,(u,v)=>d((j+u)/count,.221,-.339-(.263+.209*Math.sin(pi*u))*(1-v)),
    (_,v)=>tint(j%2?cream:colour,0x7f293a,.21*v),0,[1,1,0],side<0)
  }
  b.grid(1,n,(u,v)=>d(v,-.859+u*.25,.05),open?gold:colour,0,[1,1,0],side<0)
  b.grid(1,n,(u,v)=>d(v,-.584+u*.048,.05),white,0,[1,1,0],side<0)
  b.grid(1,n,(u,v)=>d(v,.17,u*.947-.89),u=>tint(navy,cream,u),6,[.2,(end-start)/4,0],side>0)
  if(open)continue
  b.grid(1,n,(u,v)=>d(v,.063+.19*u,.063),cream,0,[1,1,0],side<0)
  for(const h of [.06,.671]){
   b.grid(1,n,(u,v)=>d(v,.073,h+u*.18),u=>tint(h>.3?colour:gold,high?0x842245:navy,(1-u)*.42),0,[1,1,0],side<0)
   b.grid(1,n,(u,v)=>d(v,.28,h+u*.18),h>.3?colour:gold,0,[1,1,0],side>0)
   b.grid(1,n,(u,v)=>d(v,.07+.213*u,h+.18),h>.3?gold:cream,0,[1,1,0],side<0)
   for(const endPoint of [0,1]){
    const s=endPoint?end+.01:start-.01
    if(s>f.start&&s<f.end&&c.edge(s,side,f)==='rail')continue
    b.grid(1,1,(u,v)=>d(endPoint,.07+.213*u,h+v*.18),gold,0,[1,1,0],endPoint?side>0:side<0)
   }
  }
 }
}

// Suspend the market enamel over the two lines. A post on the divider
// would pass between the chase lens and a rider hugging either kerb.
function highWire(b:Clay,halfSpan:number,centre:number){
 for(const side of [-1,1]){
  const x=halfSpan*side-centre
  b.drum(x,4.44,0,.155,11.83,navy,8)
  b.drum(x,1.14,0,.237,3.8,red,8)
  for(const y of [.71,1.42,2.13])b.drum(x,y,0,.249,.321,cream,8)
  for(const y of [3.04,10.28])b.drum(x,y,0,.248,.235,gold,8)
  b.bulb(x,10.65,0,.308,.364,.308,gold,8,5)
  const cable=(u:number):V=>[x*u,8.83+.49*u+.96*u*u,0]
  for(let j=0;j<6;j++){
   const [a,h]=cable(j/6)
   b.strut([a,h,0],cable((j+1)/6),.064,navy,6)
   if(j){
    b.wind=203
    b.bulb(a,h-.109,0,.109,.141,.109,cream,6,4)
    b.wind=0
   }
  }
 }
 b.drum(0,8.36,.103,.118,1.15,navy,8)
}

function lintels(w:Diorama,f:Fork){
 const c=w.course,high=f===canopy
 const id=w.part('lamp '+f.id,b=>{
  // The brass shoes, post and shade share one turned profile. Set the
  // globe a little proud of the socket to read clearly against the sky.
  const dye=high?0xd03a28:0x137295
  const profile=[[.02,.172,navy],[.262,.142,gold],[.345,.127,dye],
   [.823,.118,dye],[.956,.199,gold],[1.029,.105,cream]]
  b.grid(6,5,(u,v)=>{
   const [h,r]=profile[Math.round(v*5)]
   return [Math.sin(2*pi*u)*r,h,Math.cos(2*pi*u)*r]
  },(_,v)=>profile[Math.round(v*5)][2])
  b.wind=201
  b.bulb(0,1.099,0,.151,.176,.151,(_,v)=>tint(0xffbb50,0xffffdd,v),8,4)
  b.wind=0
 })
 // Both ends of every rail land on a post, including the exposed exits.
 const [a,z]=high?spillway:courtLedges
 for(const [k,from,to] of [[-1,f.start,f.end],[1,f.start,a],[1,z,f.end]]){
  const n=Math.round((to-from)/4.16)
  for(let j=0;j<=n;j++){
   const s=mix(from+.248,to-.248,j/n),p=c.at(s)
   const q=coord(c,s,(ribbon(p,f).width+.218)*k,0,f)
   w.place(id,...q,0,1,1)
  }
 }
 const name=high?'roof':'terrace',station=f.start+.61,centre=.88
 const marker=w.part(name+' fork sign',b=>{
  if(high)highWire(b,c.at(station).width+1.83,centre)
  else{
   // Hang the enamel from the vaulted ceiling. A floor-mounted sign
   // can sweep through the chase lens as a racer changes lanes.
   b.drum(0,16.152,0,.066,14.732,gold,7)
   b.drum(0,10.112,0,.195,1.402,navy,8)
   for(const y of [9.501,10.646])b.drum(0,y,0,.239,.233,gold,8)
  }
  // Seat both faces on the suspension bracket. The gallery has a lit
  // nameplate so its split still reads against the stained glass.
  b.box(0,8.622,.105,.322,.53,.147,navy)
  b.drum(0,8.83,0,.24,.18,gold,9)
  b.bulb(0,9.207,0,.353,.422,.353,gold,10,6)
  b.at(0,7.361,.25,0,()=>{
   b.disc(0,0,-.051,1.438,navy,0,8,[0,0,pi/8])
   b.wind=high?0:203
   b.disc(0,0,0,1.342,high?0xda3022:0x098d90,0,8,[0,0,pi/8])
   b.ring(0,0,.04,1.33,.098,cream,8,[0,0,pi/8])
   b.wind=203
   b.polygon([[-.129,-.81],[.129,-.81],[.129,-.18],[.535,.226],[.762,0],
    [.762,.709],[.052,.709],[.344,.417],[0,.073],[-.344,.417],
    [-.052,.709],[-.762,.709],[-.762,0],[-.535,.226],[-.129,-.18]],.06,.048,white,.015)
   b.wind=0
  })
 })
 w.at(marker,station,centre,-.01,0,high?1:.85,1)
}
function crossings(w:Diorama,f:Fork,segments:number[]){
 w.place(w.part('road arrows '+f.id,b=>approach(b,w.course,f)),0,0,0,0,1,0)
 const pins=[f.start,...segments,f.end]
 for(let j=1;j<pins.length;j++){
  const a=pins[j-1],b=pins[j]
  w.place(w.part('road '+f.id+a,part=>span(part,w.course,f,a,b)),0,0,0,0,1,0)
 }
 lintels(w,f)
}
export function sidePaths(w:Diorama){
 crossings(w,canopy,[canopy.start+18,...spillway])
 crossings(w,court,[court.start+29,courtLedges[0],769,courtLedges[1],852])
}
