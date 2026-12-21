import {Clay,Diorama,cream,gold,red,white,navy,pi,turn,shade,rise,tint,type V} from './clay'
import {mix} from '../../packages/platform/math'

const bronze=0xb46133,porcelain=0xfff5e1,taupe=0xc78a73,brass=0xe88621,scarlet=0xde254b,cornflower=0x116bea
// The small enamel seals share one low-relief rim. On the cloth the
// reflection from a rounded lip is enough, without a full torus behind it.
export function seal(b:Clay,x:number,y:number,z:number,r:number,type=10){
 b.disc(x,y,z,r,white,type,20)
 const rows=[[.914,.014,brass],[.953,.073,cream],[1.029,-.014,gold]]
 b.grid(20,2,(u,v)=>{
  const [k,d]=rows[Math.round(v*2)]
  return [x+r*k*Math.sin(u*turn),y+r*k*Math.cos(u*turn),z+r*d]
 },(_,v)=>rows[Math.round(v*2)][2])
}
export function banner(b:Clay,x:number,y:number,z:number,w:number,h:number,c=scarlet,big=true){
 b.at(x,y,z,0,()=>{
  b.drum(0,.214,.093,.072*w,1.45*w,gold,8,1,[0,0,pi/2])
  const drape=(u:number,v:number,offset=0):V=>{
   const a=2*u-1,t=1-v
   return [.5*w*a,.17-t*(h+.17+.347*w*(1-Math.abs(a))),
    .132+.017*w*Math.cos(a*turn)*(.76+.24*t)+offset]
  }
  // Rolled brass pole, alternating light on the folds and sewn gold hems.
  b.grid(8,3,drape,(u,v)=>tint(shade(c,.691),c,.674+.224*Math.cos(u*turn*2)+.109*v))
  b.grid(8,1,(u,v)=>drape(u,.027*v,.021),(_,v)=>v?0xffe06a:brass)
  for(const s of [-1,1]){
   b.bulb(s*.762*w,.21,.093,.095*w,.095*w,.095*w,rise(gold),7,4)
   b.grid(1,3,(u,v)=>drape(.5+s*(.414+.047*u),v,.029),u=>u?0xffdb5b:brass)
   b.drum(.34*s*w,.214,.093,.077*w,.139*w,c,8,1,[0,0,pi/2],0,1,1,true)
  }
  if(big)seal(b,0,-h*.38,.241,.354*w)
  else b.disc(0,-h*.38,.248,.342*w,white,10,16)
  b.disc(0,-h*.803,.242,.116*w,gold,0,4)
  b.disc(0,-h*.803,.258,.056*w,cream,0,4)
 })
}
export function flag(b:Clay,x:number,y:number,z:number,scale:number,color=red){
 b.at(x,y,z,0,()=>{
  b.drum(0,1.43,0,.052,3.28,0xba681c,8)
  b.bulb(0,3.11,0,.144,.174,.144,gold,8,6)
  b.wind=75
  b.grid(7,2,(u,v)=>[u*2.28,2.459+.92*(v-.5)*(1-.627*u)+.146*Math.sin(u*6)-u*.037,.198*Math.sin(4.6*u)],
    (u,v)=>v===0&&u>.5?shade(color,.77):color)
  b.wind=0
 },[scale,scale,scale])
}
export function lancet(b:Clay,x:number,y:number,z:number,w:number,h:number,colour=navy){
 const r=w*.5,H=h-r
 b.box(x,y+.5*H,z,w+.236,H+.092,.168,0xffdd9c)
 b.disc(x,y+H,z+.087,r+.118,0xffdd9c,0,14)
 b.disc(x,y+H,z+.104,r,colour,0,14)
 b.face(x,y+H*.5,z+.109,w,H,colour)
 // One continuous sheet over the backing, behind the raised glazing bars.
 // Using a second disc here would double the reflection at the join.
 b.wind=239
 b.grid(12,1,(u,v)=>{
  const a=(u-.5)*pi
  return [x+r*Math.sin(a),y+v*(H+r*Math.cos(a)),z+.137]
 },white)
 b.wind=0
 b.box(x,y-.02,z,w+.49,.186,.301,cream)
 b.box(x,y+H*.512,z+.164,w*.073,H+.039,.092,0xffbb64)
 b.box(x,y+H*.781,z+.167,w,.076,.116,0xffbb64)
}
// Turn all the changes in the profile together. A rolled lip or a rebate
// costs one ring of vertices. No stacks of internal cylinder caps.
function profile(b:Clay,n:number,rings:V[],y=0,r=1){
 const last=rings.length-1
 b.grid(n,last,(u,v)=>{
  const [h,k]=rings[Math.round(last*v)]
  return [-Math.sin(u*turn)*r*k,y+h*r,-Math.cos(u*turn)*r*k]
 },(_,v)=>rings[Math.round(last*v)][2])
}
function watchWindow(b:Clay,r:number,h:number){
 const width=r*.233,head=h-width
 const glass=(u:number,v:number,d:number):V=>{
  const a=pi*(u-.5)
  return [Math.sin(a)*width,v*(head+Math.cos(a)*width),r*d]
 }
 // A single bevel running from the jamb around the arched head casts
 // the dark edge, with the reflective film just inside the lead beading.
 const frame=[[1.271,-.056,brass],[1.208,.04,cream],[1.009,.049,0x49284b]]
 const arc=(u:number,v:number):V=>{
  const [k,d]=frame[Math.round(v*2)],a=pi*(u-.5)
  return [Math.sin(a)*width*k,head+Math.cos(a)*width*k,r*d]
 }
 const hue=(_:number,v:number)=>frame[Math.round(v*2)][2]
 b.grid(8,2,arc,hue,0,[1,1,0],true)
 for(const side of [0,1])b.grid(1,2,(u,v)=>{
  const [x,y,z]=arc(side,v)
  return [x,y*u,z]
 },hue,0,[1,1,0],!side)
 b.grid(8,1,(u,v)=>glass(u,v,.024),(_,v)=>v?0x203574:0x149fc7)
 b.wind=239
 b.grid(8,1,(u,v)=>glass(u,v,.034),white)
 b.wind=0
 b.box(0,-.015,0,width*2.81,.069*r,.146*r,cream)
 b.face(0,h*.461,.054*r,width*.152,h*.914,gold)
 b.face(0,head,.056*r,width*2.037,width*.156,cream)
 b.disc(0,head,.062*r,width*.276,0xffdb66,0,4)
}
function shaft(b:Clay,r:number,h:number,n:number){
 b.drum(0,h*.5,0,r,h,rise(porcelain,.163),n,1,0,6,Math.max(2,Math.round(r*.88)),h/7,true)
}
function lantern(b:Clay,r:number,h:number,lite=false){
 const n=lite?12:16
 profile(b,n,[
  [-.14,.971,taupe],[-.067,1.054,brass],[-.005,1.083,0xffe280],
  [.033,1.091,0x493587],[.107,1.124,cornflower],[.142,1.175,brass],
  [.219,1.191,0xffdf6d],[.281,1.164,cream],[.29,1.062,0xd49676]
 ],0,r)
 const top=h-r*.207,base=r*.268,H=top-base
 b.drum(0,(top+base)*.5,0,1.054*r,H,rise(0xffedc7,.16),n,1,0,6,4,1,true)
 const count=n/2
 for(let i=0;i<count;i++)b.at(0,base+.061*r,0,i*turn/count,()=>{
  b.at(0,0,1.049*r,0,()=>watchWindow(b,r,H-.138*r))
 })
 profile(b,n,[
  [-.241,1.036,0x8e5154],[-.175,1.118,cream],[-.127,1.181,0xf4b269],
  [-.108,1.215,0x49347e],[-.054,1.268,0x49347e],[-.051,1.369,brass],
  [.04,1.393,0xffe577],[.102,1.322,cream],[.109,1.203,bronze]
 ],h,r)
}
function spire(b:Clay,r:number,h:number,col:number,lite=false){
 const n=lite?12:16
 // Three laps of glazed fish-scale slate, each with a rolled gold seam.
 // Close the cone explicitly at every seam, also for the tall court towers.
 const rings=[[.005,1.331],[.094,1.012],[.348,.724],[.663,.365],[.968,.075]]
 for(let i=1;i<rings.length;i++){
  const [a,r0]=rings[i-1],[end,r1]=rings[i],lip=i>2?.062:0
  b.grid(n,1,(u,v)=>{
   const k=r*mix(r0+lip,r1,v)
   return [-Math.sin(turn*u)*k,mix(a,end,v)*h,-Math.cos(turn*u)*k]
  },rise(col,i===1?.19:.232),4,[Math.ceil(r0*5),i===1?.667:i===2?1.47:1.28,0])
  if(i>=2)profile(b,n,[[-.038,r1,brass],[.014,r1+.089,brass],[.065,r1+.053,0xffe373]],end*h,r)
 }
 b.bulb(0,.971*h,0,r*.146,r*.187,r*.146,rise(gold),9,5)
 flag(b,0,.997*h,0,.286*r)
}
export function tower(b:Clay,x:number,y:number,z:number,r:number,h:number,col=cornflower,detail=true){
 b.at(x,y,z,0,()=>{
  const n=detail?16:12
  // Sun Court is a tall shaft with an open arcade at the very foot of
  // its lantern. The same masonry must read from both roads.
  const height=Math.min(h*.368,r*1.89)
  shaft(b,r,h-height,n)
  b.at(0,h-height,0,0,()=>lantern(b,r,height,!detail))
  b.at(0,h,0,0,()=>spire(b,r,h*.42+r*.63,col,!detail))
  if(!detail){
   profile(b,n,[[-.76,1.002,0x603e66],[-.7,1.038,brass],[-.6,1.066,gold],[-.503,1.048,cream],
    [-.461,1.031,0x24357a],[-.099,1.022,0x3266b8],[-.056,1.047,brass],[.004,1.062,0xffdd60],[.063,.997,cream]],h-height-r*2.852,r)
  }
 })
}
export function crown(b:Clay,x:number,y:number,z:number,sz:number){
 b.at(x,y,z,0,()=>{
  b.drum(0,.264,0,.921,.484,gold,20,1.071)
  b.ring(0,.16,0,.969,.107,0xffe266,20,[pi/2,0,0])
  b.grid(24,2,(u,v)=>{
   const a=u*turn,r=1+v*.245
   return [Math.sin(a)*r,.436+v*(.508+.372*Math.cos(a*6)),Math.cos(a)*r]
  },(_u,v)=>tint(0xff8922,0xffdf53,v))
  for(let i=0;i<6;i++)b.at(0,0,0,i*pi/3,()=>{
   b.bulb(0,1.278,1.242,.132,.144,.132,0xffcf47,8,5)
   b.bulb(0,.442,1.036,.13,.189,.123,i%2?0x196bdb:red,6,4)
  })
 },[sz,sz,sz])
}
export function span(b:Clay,x:number,y:number,z:number,w:number,h:number,depth:number,stone=porcelain,inner=0xf5bd6a){
 // Open circular-headed arch. The voussoirs and the sill are actual relief.
 const r=w*.5,H=h-r
 b.at(x,y,z,0,()=>{
  for(const s of [-1,1]){
   b.box(s*(r+1),H*.5,0,2,H,depth,rise(stone),0,6,2)
   b.box(s*(r+.938),H-.291,0,2.84,.695,depth+.9,inner)
   b.box(s*(r+.938),.55,0,2.74,1.42,depth+.75,taupe)
  }
  const n=22
  b.grid(n,1,(u,v)=>[Math.cos(u*pi)*r,H+Math.sin(u*pi)*r,(v-.5)*depth],shade(inner,.86),6,[7,1,0])
  for(const s of [-1,1]){
   b.grid(n,1,(u,v)=>{
    const rad=r+1.76*v
    return [Math.sin(pi*(u-.5))*rad,H+Math.cos(pi*(u-.5))*rad,s*depth/2]
   },stone,6,[5,.52,0],s<0)
   b.grid(n,1,(u,v)=>[Math.cos(u*pi)*(r-.094+.38*v),H+Math.sin(u*pi)*(r-.094+.38*v),s*(depth*.5+.06)],inner)
   for(let i=-8;i<=8;i++){
    const a=i*pi/17
    b.box(Math.sin(a)*(r+.731),H+Math.cos(a)*(r+.731),s*depth*.5,(r+.83)*pi/17-.09,i===0?2.42:1.46,.44,i===0?gold:cream,[0,0,-a])
   }
  }
 })
}
// Jointed ivory stones on a continuous reveal. The spandrel follows the
// top of the opening, so no flat crossbeam punches through the crown.
function gateway(b:Clay,r:number,spring:number,depth:number,top:number){
 const inner=0xffe3b0,rows=24
 for(const side of [-1,1]){
  b.box(side*(r+1),spring/2-2,0,2.12,spring+4,depth,rise(porcelain),0,6,1.62)
  for(const [y,h,d,w,c] of [[spring-.586,.53,.28,2.245,0xad6c50],[spring-.208,.528,.48,2.712,gold],
   [spring+.104,.277,.52,2.67,cream],[.736,1.86,.349,2.341,taupe],[1.733,.244,.403,2.481,gold],[1.983,.288,.275,2.36,cream]]){
   b.box(side*(r+1),y,0,w,h,depth+d,c)
  }
 }
 const curve=(u:number,rad:number,z:number):V=>[Math.sin((u-.5)*pi)*rad,spring+Math.cos((u-.5)*pi)*rad,z]
 b.grid(rows,4,(u,v)=>curve(u,r,(v-.5)*depth),(_,v)=>tint(0x87638a,inner,Math.abs(v-.5)*2),6,[7,1.132,0])
 for(const side of [-1,1]){
  const face=side*depth*.5
  b.grid(rows,2,(u,v)=>{
   const [x,y,z]=curve(u,r+2.018,face*.928)
   return [x,mix(y,top,v),z]
  },(_,v)=>tint(0xe2a679,porcelain,v),6,[4.22,1.236,0],side<0)
  b.grid(rows,1,(u,v)=>curve(u,r+v*2.16,face),0x8e5067)
  for(const [k,d,hue] of [[-.056,.132,gold],[.148,.092,cream],[1.698,.45,0x2a3882],[2.099,.131,0xffce57]]){
   b.grid(rows,1,(u,v)=>curve(u,r+k+d*v,face+side*.089),hue)
  }
  // Each wedge has a turned-under edge and a slightly lifted top.
  for(let i=0;i<17;i++){
   const root=i===8,outer=root?2.437:1.743
   const profile=[[root?-.438:.154,.06],[.194,.246],[.335,.302],[outer-.177,.302],[outer-.078,.183],[outer,.002]]
   b.grid(1,5,(u,v)=>{
    const [d,z]=profile[Math.round(v*5)]
    return curve((i+.018+u*.964)/17,r+d,face+side*z*(root?1.8:1))
   },(_,v)=>root?gold:v===0?taupe:v===.2?inner:v>.7?inner:porcelain,0,[1,1,0],side<0)
  }
 }
}
function battlements(b:Clay,w:number,y:number,z:number,count:number){
 b.box(0,y,z,w,1.325,5.07,0x294381)
 b.box(0,y+.746,z,w+.224,.472,5.54,gold)
 b.box(0,y-.843,z,w+.127,.395,5.331,cream)
 const step=w/count
 for(let j=0;j<count;j++){
  const x=(j-.5*(count-1))*step
  b.box(x,y+1.954,z,step*.644,2.591,4.776,rise(cream))
  b.box(x,y+3.187,z,step*.731,.473,5.093,porcelain)
  b.disc(x,y,z+2.553,.511,gold,0,4)
 }
}
function entrance(b:Clay){
 gateway(b,11,6.124,6,22.02)
 battlements(b,26.402,22.264,.289,7)
 b.box(0,21.484,.035,26,.917,5.542,porcelain)
 for(const s of [-1,1]){
  for(let j=0;j<3;j++)b.at(s*(4.471+2.971*j),18.731,2.807,0,()=>watchWindow(b,2.731,2.202))
  // Fluted gilt wings hold the seal clear of the arch keystone.
  for(let j=0;j<3;j++)b.at(s*2.218,19.956-.684*j,3.682,[0,0,s*(.328-.117*j)],()=>{
   b.bulb(s*1.415,0,0,2.724-.729*j,.44,.351,rise(0xffdc63),8,5)
  })
 }
 b.drum(0,19.773,3.423,3.096,.964,0x233661,24,.936,[pi/2,0,0])
 b.crest(0,19.773,3.934,2.78)
 b.at(0,18.118,-3.601,pi,()=>seal(b,0,0,0,1.267,10))
 crown(b,0,25.286,1.102,2.67)
}
function clock(b:Clay){
 b.drum(0,0,0,6.68,1.169,0x422345,32,.978,[pi/2,0,0])
 b.disc(0,0,.611,6.432,gold,0,32)
 b.disc(0,0,.65,5.913,0x1a386b,0,32)
 b.disc(0,0,.697,4.954,white,9,32)
 b.ring(0,0,.687,6.277,.321,0xffdc5d,28)
 for(let i=0;i<12;i++)b.at(0,0,0,[0,0,i*pi/6],()=>{
  b.disc(0,5.429,.712,i%3?.297:.405,cream,0,4)
 })
 for(const [angle,reach] of [[-.897,4.392],[.994,3.428]])b.at(0,0,0,[0,0,angle],()=>{
  b.box(0,reach*.45,.881,.766,reach,.272,navy)
  b.box(0,reach*.45,1.067,.296,reach,.239,gold)
 })
 b.bulb(0,0,1.207,.772,.772,.416,red,8,5)
}
function keep(b:Clay){
 b.box(0,20,4.24,21,48,18.98,0xffe8af,0,6,5)
 for(const s of [-1,1]){
  b.box(8.47*s,24.257,14,2.31,38.742,2,cream)
  for(const y of [22.878,26.374,40.871])b.box(8.47*s,y,14.27,2.87,.857,2.761,gold)
 }
 b.box(0,33.302,13.026,16.294,19.882,3.106,0x255386)
 b.at(0,33.087,15.135,0,()=>clock(b))
 for(const x of [-5.868,5.868])for(const y of [26.792,39.412]){
  b.disc(x,y,14.654,.696,gold,0,4)
  b.disc(x,y,14.723,.326,cream,0,4)
 }
 battlements(b,22.089,43.411,12.893,5)
 crown(b,0,46.321,13,3.947)
 b.at(0,0,14,0,()=>gateway(b,6.377,16.072,3.549,24.709))
}
function doors(b:Clay){
 b.disc(0,16.031,15.047,6.369,0x32274d,0,24)
 b.disc(0,16.031,15.082,5.86,white,12,24)
 for(let j=-2;j<=2;j++)b.at(0,16.031,15.158,[0,0,j*pi/6],()=>{
  b.face(0,2.826,0,.123,5.927,gold)
 })
 b.box(0,7.129,14.601,12.739,17.29,1.387,0x3b2149)
 for(const side of [-1,1]){
  for(let i=0;i<4;i++)b.box(side*(.831+i*1.566),7.817,15.276,1.477,16.14,.409,i%2?0xcc6441:0xa35042,0,3,1)
  for(const y of [4.273,11.881,15.708]){
   b.box(side*3.244,y,15.531,6.114,.681,.436,navy)
   for(const x of [.824,5.584])b.disc(x*side,y,15.781,.274,gold,0,8)
  }
  b.ring(1.389*side,8.868,15.799,.796,.221,gold,12)
  b.bulb(1.389*side,9.673,15.799,.412,.461,.338,0xffdf76,7,5)
 }
 b.box(0,16.007,15.736,12.936,.373,.644,gold)
 // A shallow landing sets the heavy doors against the grass bank.
 for(let i=0;i<3;i++){
  b.box(0,2.937-i*.369,16.16+i*.784,16.64+i*.774,.968,1.688,rise(cream))
  b.box(0,3.392-i*.369,16.289+i*.784,16.983+i*.774,.184,1.732,0xffcb6e)
 }
}
function wing(b:Clay){
 b.box(0,10,0,31,34,23,rise(porcelain,.134),0,6,4)
 b.at(0,0,8.988,0,()=>battlements(b,31.02,26.544,0,8))
 b.box(0,6.872,11.708,31,2.113,.819,0x263573)
 for(const y of [5.814,7.766,13.936])b.box(0,y,11.899,31,.519,1.027,gold)
 for(const x of [-1.481,2.542,6.565]){
  b.at(x,8.612,11.497,0,()=>watchWindow(b,3.607,4.696))
  banner(b,x,25.034,11.589,3.516,8.246,scarlet,false)
 }
}
export function palace(world:Diorama){
 // The first skyline and the two portals use the same casting for their
 // window drums. A pair of mirrored guards no longer doubles the asset.
 const bell=world.part('palace lantern',b=>lantern(b,1,1.704))
 const turret=world.part('attic lantern',b=>lantern(b,1,1.617,true))
 const shaftId=world.part('palace stone',b=>shaft(b,5,24,16))
 const sash=world.part('palace sash',b=>profile(b,16,[
  [-.36,1.002,taupe],[-.312,1.086,brass],[-.227,1.084,0xffde67],
  [-.194,1.057,0x243275],[.047,1.044,0x2959aa],[.082,1.061,brass],[.179,1.07,gold],[.216,.997,cream]
 ]))
 const standard=world.part('tower banner',b=>banner(b,0,-.562,5.023,3.947,9.066))
 const main=world.part('bell palace',b=>{keep(b);doors(b)})
 const side=world.part('palace wing',wing)
 const gate=world.part('racing drawbridge',entrance)
 const cluster=(x:number,y:number,z:number,yaw:number,k:number,city:boolean)=>{
  const put=(id:number,l:number,h:number,d:number,scale:V=[1,1,1])=>{
   world.place(id,x+k*(l*Math.cos(yaw)+d*Math.sin(yaw)),y+k*h,z+k*(d*Math.cos(yaw)-l*Math.sin(yaw)),yaw,
    [scale[0]*k,scale[1]*k,scale[2]*k],0)
  }
  const guard=(l:number,h:number,d:number,r:number,H:number,col:number,lite=false,big=false)=>{
   const cap=H*.42+r*.63,cornice=Math.min(H*.353,r*1.704),base=H-cornice
   const roof=world.part('spire '+col+(lite?' small':' large'),b=>spire(b,1,3.647,col,lite))
   put(shaftId,l,h,d,[r/5,base/24,r/5])
   if(!city&&!lite)put(shaftId,l,h-24,d,[r/5,1,r/5])
   put(lite?turret:bell,l,h+base,d,[r,cornice/(lite?1.617:1.704),r])
   put(roof,l,h+H,d,[r,cap/3.647,r])
   if(!lite)put(sash,l,h+base*.364,d,[r,r,r])
   if(big)put(standard,l,h+base,d,[r/5,r/5,r/5])
  }
  if(city){
   put(main,0,0,0)
   guard(0,39,-3,8.33,26,cornflower)
   for(const s of [-1,1]){
    put(side,s*24,0,0,[s,1,1])
    guard(s*39,-8,6,6.9,37,0x2055b8,false,true)
    guard(s*26,18,-9,5.7,29,0x7a46be,true)
    guard(s*14,26,-2,3.6,33,cornflower,true)
    guard(s*16,0,12,5.1,29,0x1f91dd,false,true)
   }
  }else{
   put(gate,0,0,0)
   for(const s of [-1,1]){
    guard(s*18.26,-6,0,6.3,34.5,0x264cdf,false,true)
    guard(s*9.41,20.562,-.324,3,10.628,0x8328bb,true)
   }
  }
 }
 cluster(-2,18.64,-205,.016,.789,true)
 const outer=world.part('west guard',b=>{
  tower(b,0,-6,0,4.72,28,0x1567c9)
  profile(b,16,[[-.39,1,taupe],[-.237,1.055,0xffd448],[-.043,1.051,0x2b3476],[.061,1.061,gold],[.126,.997,cream]],3.136,4.72)
  banner(b,0,13.097,4.737,3.374,8.357)
 })
 for(const s of [-1,1]){
  world.place(outer,s*32,15.5,s<0?-85:-140,-.398*s,.815,0)
  world.place(outer,s*66,13,s<0?-112:-149,-.053*s,.92,0)
 }
 for(const a of [636,908]){
  const p=world.course.at(a)
  cluster(p.x,p.y-.8,p.z,-p.yaw+(a===636?0:pi),1,false)
 }
}
