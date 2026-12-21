import {Clay,Diorama,cream,gold,wood,teal,oak,pi,turn,shade,tint,rise,type V} from './clay'
import {flag,lancet} from './royal'
import {knoll,planting,shoulder} from './land'
import {bloom,lathe,leaf} from './foliage'
import {fields,plant} from './meadow'
import {rng,smooth} from '../../packages/platform/math'

const {sin,cos}=Math
function bells(b:Clay,colour:number){
 // A single bent green stem. The head hangs from the curl, so the glow
 // still has a plausible support in the lower-detail lighting tier.
 const path=[[0,-.61],[.051,1.29],[.139,2.31],[.251,2.739],[.519,2.924],[.819,2.893],[1.069,2.596]]
 lathe(b,6,path.length-1,(a,v)=>{
  const i=Math.round((path.length-1)*v),[x,y]=path[i]
  const q=path[Math.max(0,i-1)],p=path[Math.min(path.length-1,i+1)]
  const normal=Math.atan2(p[0]-q[0],p[1]-q[1])
  const radius=.103-.039*v
  return [x+sin(a)*radius*cos(normal),y-sin(a)*radius*sin(normal),cos(a)*radius]
 },(_a,v)=>tint(0x087564,0x46edbc,v))
 for(const s of [-1,1]){
  leaf(b,0,-.254,0,s*1.53,1.079,1.692,.753,0x26daba)
  leaf(b,0,-.207,0,s>0?.58:3.54,1.296,1.05,.923,0x9bd83e)
 }
 b.at(1.091,2.497,0,[0,0,.29],()=>{
  b.wind=201
  b.glow(0,-.661,.12,colour,1.68,.42)
  b.glow(0,-.786,.12,0x38f3ff,.957,.58)
  b.bulb(0,-.61,0,.275,.409,.277,0x99faff,8,5)
  lathe(b,20,6,(a,v)=>{
   const lobe=cos(5*a)
   const r=(.217+.46*v**3+.198*sin(pi*v))*(1+.16*lobe)
   return [sin(a)*r,.122-.839*v-.147*lobe*v**3,cos(a)*r]
  },(a,v)=>tint(shade(colour,.815),0xc4ffff,(.69+.31*cos(a*5))*v**2.67),0,[1,1,0],true)
  b.wind=0
  b.bulb(0,.081,0,.339,.178,.34,rise(0x20bc89),7,4)
 })
}
function elder(b:Clay,seed:number){
 const r=rng(3746+seed)
 const colors=[0x19b998,0x1aaeb7,0x3784b5]
 const bark=0x904655
 // Continuous flutes run up and around the tree. Root and crown shadows
 // leave a warm band around the middle of the trunk.
 lathe(b,18,8,(a,v)=>{
  const wave=sin(5*a+v*1.64)
  const radius=1.69+2.53*(1-v)**6+.32*wave+.18*sin(a*3-.7*v)+1.16*v**5
  return [radius*sin(a)-v*1.51,19*v-3,radius*cos(a)]
 },(a,v)=>tint(0x292047,bark,.47+.38*sin(pi*v)+.141*sin(5*a+v*1.64)),16,[3,2,0])
 for(let i=0;i<6;i++){
  const a=i*turn/6
  const x=sin(a)*4.62,z=cos(a)*4.62
  b.strut([-.1,2.59,.1],[x*.77,-1.66,z*.884],.84,shade(bark,.86),7,.65)
  b.strut([-1.19,4.83+3*r(),0],[x,12.6,z],1.067,bark,7,.424)
  b.bulb(x,14.194+r()*2.39,z,4.556,4.76,4.758,(_u,v)=>tint(0x171c53,colors[seed],smooth(.03,.938,v)),9,6,[.173,a,.2],14)
  if(i%2===1)b.bulb(x*.774,18.27,z*.819,4.36,4.17,4.54,rise(0x28b59c,.46),8,5,0,14)
 }
 // Graduated brackets grow from the same section of bark. A thin turquoise
 // margin picks up the colour of the hanging lanterns.
 for(let i=0;i<6;i++){
  const a=i*.781+seed,k=i%3===0?1:.69
  const radius=1.746+.29*sin(5*a+.491)
  const x=sin(a)*radius-.391,z=cos(a)*radius
  const y=2.226+i*.718
  b.at(x,y,z,[.059,a,.174*cos(i)],()=>{
   lathe(b,9,4,(a,v)=>{
    const r=[0,1,1.029,.912,0][Math.round(v*4)]*k
    return [r*sin(a),(.623*v-.247)*k,r*cos(a)*.928+.24*k]
   },(_a,v)=>tint(0x174277,0x47e1c1,.181+.821*sin(v*pi)))
  })
 }
}
function garland(b:Clay){
 for(const side of [-1,1]){
  b.strut([15.336*side,9.826,0],[20.67*side,13.91,0],.062,0x0d694d,5)
 }
 for(let j=0;j<9;j++){
  const p=(u:number):V=>[(u-4.5)*3.408,9.826-2.426*Math.sin(u*pi/9),.429*Math.sin(u*pi/3)]
  b.strut(p(j),p(j+1),.039,0x0d694d,5)
  if(!j)continue
  const [x,y,z]=p(j),drop=1.052+.51*Math.sin(j*1.27)
  b.drum(x,y-drop/2,z,.032,drop,teal,5)
  b.drum(x,y-drop+.052,z,.391,.264,rise(gold),8,.479)
  b.drum(x,y-drop-.68,z,.156,.212,0xe59b1b,7,1.81)
  b.wind=201
  b.glow(x,y-drop-.32,z,j%2?0x48fff7:0xffbb31,1.98,.67)
  b.bulb(x,y-drop-.32,z,.333,.476,.333,j%2?0x48fff7:0xffdc54,9,5)
  b.wind=0
 }
}
// Share the masonry, lantern windows and gallery across all five windmills.
// Their coloured tiled caps and spinning sails are separate castings.
function mill(b:Clay){
 b.drum(0,6.9,0,5.249,21.2,rise(cream),15,.691,0,6,5,3)
 b.drum(0,-4.64,0,5.644,12.37,rise(0xad6752),15,.9,0,6,5,2)
 b.drum(0,1.51,0,5.118,.342,rise(0xffdf91),15,.988)
 b.drum(0,8.64,0,5.599,.591,oak,15)
 b.drum(0,8.841,0,5.667,.168,0xf3ae57,15)
 for(let j=0;j<15;j++)b.at(0,0,0,j*turn/15,()=>{
  b.box(0,9.54,5.359,.211,2.46,.204,wood)
  b.box(0,10.505,5.245,2.34,.178,.201,0xcc6a36)
  b.box(0,9.746,5.245,2.24,.126,.158,oak)
  b.strut([0,6.569,4.264],[0,8.523,5.381],.187,wood,6)
  b.strut([0,14.991,3.76],[0,17.236,4.156],.121,wood,5)
  // Follow the actual taper and apothem so the stone sills sit flush.
  if(j%3===1)for(const [y,width,h] of [[11.41,1.48,2.72],[3.16,1.716,3.18]]){
   const z=(5.249-.0765*(y+3.7))*cos(pi/15)
   b.at(0,0,0,pi/15,()=>b.at(0,y,z,[-.0765,0,0],()=>{
    lancet(b,0,0,0,width,h)
    for(const k of [-1,1]){
     const x=(width*.5+.363)*k
     b.box(x,.448*h,-.035,.495,h*.847,.136,0x147b8c)
     for(const v of [.224,.661])b.box(x,v*h,.049,.524,.132,.08,0x48b9bb)
    }
   }))
  }
 })
 b.drum(0,15,4.54,.562,5.41,oak,10,1,[pi/2,0,0])
 b.drum(0,15,5.619,.682,.492,gold,10,1,[pi/2,0,0])
 flag(b,0,23.29,0,1.37,teal)
}
function millCap(b:Clay,col:number){
 b.drum(0,16.719,0,3.925,.67,wood,15,1.037)
 b.drum(0,17.158,0,4.452,.373,rise(0xffce70),15)
 b.drum(0,17.586,0,4.459,.644,rise(shade(col,.83)),15,.947)
 b.drum(0,20.586,0,4.363,5.872,rise(col,.31),15,.13,0,4,5,2)
 b.drum(0,22.994,0,.924,.407,gold,15,.821)
 b.bulb(0,23.52,0,.484,.562,.472,rise(gold),9,6)
}
function wheel(b:Clay,col:number){
 for(let j=0;j<4;j++)b.at(0,0,0,[0,0,j*pi/2],()=>{
  b.box(0,5.249,0,.244,10.61,.242,oak)
  b.box(-1.928,6.886,0,.159,7.416,.168,wood)
  b.box(0,2.539,.009,.317,.886,.301,0xf5a43b)
  // Tensioned cloth bows between battens. The tip stripes share the same
  // surface, eliminating the flicker of a stack of coplanar decals.
  const cloth=(u:number,v:number):V=>{
   const sag=sin(pi*u)
   return [-1.928+1.928*u,3.31+7.156*v+sag*.076*sin(pi*5*v),.065+sag*(.09+.177*sin(pi*5*v)**2)]
  }
  for(const [a,d,c,n] of [[0,.049,col,1],[.049,.072,gold,1],[.072,.789,cream,8],[.789,.855,col,2],
   [.855,.888,cream,1],[.888,.989,col,2],[.989,1,gold,1]]){
   b.grid(4,n,(u,v)=>cloth(u,a+v*(d-a)),(u,v)=>tint(shade(c,.792),c,.284+.72*sin(u*pi)+.11*v))
  }
  for(let q=0;q<6;q++){
   b.box(-.949,3.31+q*1.431,.151,2.236,.091,.113,0xf3b258)
   b.box(-.954,3.31+q*1.431,-.108,2.205,.089,.103,wood)
  }
 })
 b.drum(0,0,.153,1.033,.821,col,14,.891,[pi/2,0,0])
 b.crest(0,0,.607,.81)
}
function heads(b:Clay){
 // Seed disks tip towards the low sun in groups of three, varying their
 // incline and height. Keep the stems planted while the flowers sway.
 for(let k=0;k<3;k++){
  const x=(k-1)*.899,z=.448*sin(k*2.28),h=[1.14,1.369,.913][k]
  b.strut([x,-.538,z],[x+.084,h,z],.052,0x3e9d34,5)
  for(const side of [-1,1]){
   leaf(b,x,.174+.126*side,z,side*1.916,.508,.364,.356,side>0?0x52b526:0x9cd13b)
  }
  b.at(x+.088,h,z,[-.233-.096*k,.461*sin(1.983*k),.182*cos(k)],()=>{
   b.wind=14
   lathe(b,27,2,(a,v)=>{
    const tip=cos(9*a)
    const d=(.404-.096*tip*v)*v
    return [sin(a)*d,cos(a)*d,(.12-.066*tip)*v*v]
   },(_a,v)=>tint(0xff8212,0xffec56,v))
   b.bulb(0,0,.057,.199,.197,.112,rise(0x913816),8,5)
   b.wind=0
  })
 }
}
export function woodland(w:Diorama){
 const r=rng(45)
 const tree=[0,1,2].map(i=>w.part('elder'+i,b=>elder(b,i)))
 const clear=planting(w.course)
 const lamp=w.part('forest canopy',garland)
 const bell=[0x3078ff,0x9045ff,0xfa45d9].map(col=>w.part('bluebell'+col,b=>bells(b,col)))
 const plants=w.part('bluebud0',b=>{
  for(let i=0;i<5;i++){
   const x=.436*sin(i*2.71),z=(i-2)*.562
   const y=.511+.098*cos(i*1.625)
   b.bulb(x,.102,z,.684,.425,.542,rise(0x41ad74,.58),6,4,0,14)
   b.at(x,y,z,[-.994,.87*sin(i),i],()=>bloom(b,[0x56dfff,0x785cff,cream][i%3],.32))
  }
 })
 const flower=w.part('sunflower',heads)
 for(let s=274;s<422;s+=10.21){
  for(const a of [-1,1]){
   const p=w.course.at(s)
   const apron=Math.max(...[-4,0,4].map(k=>w.course.grass(s+k,a)))
   const index=Math.floor(tree.length*r()),d=7.05+apron+r()*.68
   const angle=r()*turn,k=.927+r()*.381
   const depth=clear(s,a,d,2.17+2.67*k)
   if(depth<shoulder(w.course,s,a))w.at(tree[index],s,a*(p.width+depth),knoll(w.course,s,a,depth)-1.891,angle,k,1)
   for(let k=0;k<3;k++){
    const j=s+3.473*k
    const q=w.course.at(j),gap=w.course.grass(j,a)+2.761+r()*.488
    w.at(bell[Math.floor(r()*3)],j,a*(q.width+gap),knoll(w.course,j,a,gap)-.161,a>0?pi-.492:.492,.653+.426*r(),2)
    if(k!==1)plant(w,plants,j+.964,a,2.753,.95,.069)
   }
  }
 }
 for(const s of [303,371,410])w.at(lamp,s,0,1.77,0,1,1)
 // Windmill construction. Their sails rotate with a separate propeller pivot.
 const base=w.part('mill',mill)
 const red=0xed4825
 // Allow a full rotation of the blade tips across the sloping bank. The
 // far mill stands on the high mesa behind the first row of barley.
 for(const [x,y,z,s,a,col] of [[279,45,-295,1.222,-.694,red],[293,34.25,-189,1.04,-1.976,red],
  [236,31.63,-161,1.342,2.766,0x186ac4],[319,36.5,-119,1.09,-1.896,red],[266,39.48,-90,.96,2.517,teal]]){
  const roof=w.part('mill roof'+col,b=>millCap(b,col))
  const cloth=col===red?col:0x157daf
  const fan=w.part('fan'+cloth,b=>wheel(b,cloth))
  w.place(base,x,y,z,a,s,0)
  w.place(roof,x,y,z,a,s,0)
  w.place(fan,x+Math.sin(a)*6.78*s,y+15*s,z+Math.cos(a)*6.78*s,a,s,5)
 }
 for(let i=0;i<20;i++){
  const s=423+i*9.424+2.17*Math.sin(i*2.13)
  for(const a of [-1,1]){
   const j=s+(a===-1?1.22:4.66)
   if(i%4===(a<0?3:1))continue
   plant(w,flower,j,a,3.142+r()*1.519,.895+r()*.477,.044)
  }
 }
 fields(w)
}
