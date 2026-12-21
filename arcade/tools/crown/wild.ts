import {Clay,Diorama,cream,gold,wood,teal,oak,pi,turn,shade,tint,rise,type V} from './clay'
import {flag,lancet} from './royal'
import {flowers} from './pageant'
import {knoll} from './land'
import {fields} from './meadow'
import {rng} from '../../packages/platform/math'

function bells(b:Clay,colour:number){
 b.strut([0,-.5,0],[.12,2.61,0],.108,0x029773,7,.8)
 b.strut([.12,2.61,0],[.44,3.08,0],.093,0x03ca95,6)
 b.strut([.44,3.08,0],[.91,2.997,0],.074,0x04b280,6)
 b.strut([.91,2.997,0],[1.103,2.65,0],.062,0x06ab97,6)
 for(const s of [-1,1]){
  b.bulb(.414*s,.572,0,.359,.998,.279,rise(0x1acd92),6,5,[0,0,-.56*s])
  b.bulb(.209*s,.366,.504*s,.229,.796,.242,rise(0x93cf3e),6,4,[.76*s,0,-.142*s])
 }
 b.at(1.156,2.598,0,[0,0,.367],()=>{
  b.wind=201
  b.glow(0,-.71,.12,colour,2.03,.54)
  b.glow(0,-.78,.12,0x38f3ff,1.16,.64)
  b.bulb(0,-.475,0,.324,.464,.345,0x86f6ff,9,6)
  b.grid(16,7,(u,v)=>{
   const a=u*turn,r=(.336+.411*v**3+.141*Math.sin(pi*v))*(1+.122*Math.cos(5*a))
   return [Math.sin(a)*r,.21-.924*v+(.11*Math.cos(5*a)*v*v),Math.cos(a)*r]
  },(_u,v)=>tint(colour,0xa2ffff,v**3),0,[1,1,0],true)
  b.wind=0
  b.bulb(0,.168,0,.364,.148,.352,0x1d8376,7,4)
 })
}
function elder(b:Clay,seed:number){
 const r=rng(3746+seed)
 const colors=[0x119583,0x0095a2,0x068f87,0x17478a,0x1bad92]
 const bark=0x633547
 b.grid(18,9,(u,v)=>{
  const a=u*turn,r=(1.89+2.25*(1-v)**7+.461*Math.sin(a*4.71))*(1+.041*Math.sin(a*7))
  return [r*Math.sin(a)-v*1.51,19*v-3,r*Math.cos(a)]
 },(u,v)=>tint(0x351e3e,bark,v+.35*Math.sin(31.4*u)),6,[1,1,0])
 for(let i=0;i<7;i++){
  const a=i*turn/7
  const x=Math.sin(a)*4.6,z=Math.cos(a)*4.6
  b.strut([-.1,2.76,.1],[x*.77,-1.267,z*.885],.887,shade(bark,.874),7,.65)
  b.strut([-1.19,5+3*r(),0],[x,12.6,z],1.044,bark,8,.39)
  b.bulb(x,13.9+r()*2.39,z,4.185,4.69,4.712,(_u,v)=>tint(0x11194c,colors[seed],v),9,6,0,14)
  if(i%2===1)b.bulb(x+1.3,17.673,z-1.84,4,4.62,4.5,rise(0x24a383,.46),9,6,0,14)
 }
 for(let i=0;i<5;i++){
  const a=turn*r()
  const x=Math.sin(a)*1.97,z=Math.cos(a)*1.97
  b.bulb(x,1.8+i*1.14,z,1.24,.329,1.336,i%2?0x15a3c8:0x13748b,8,4)
 }
}
function garland(b:Clay){
 for(let j=0;j<9;j++){
  const p=(u:number):V=>[(u-4.5)*3.408,9.826-2.426*Math.sin(u*pi/9),.429*Math.sin(u*pi/3)]
  b.strut(p(j),p(j+1),.039,0x0d694d,5)
  if(!j)continue
  const [x,y,z]=p(j),drop=1.052+.51*Math.sin(j*1.27)
  b.drum(x,y-drop/2,z,.032,drop,teal,5)
  b.drum(x,y-drop,z,.39,.143,gold,8)
  b.drum(x,y-drop-.68,z,.244,.125,0xad5621,7)
  b.wind=201
  b.glow(x,y-drop-.32,z,j%2?0x48fff7:0xffbb31,1.98,.67)
  b.bulb(x,y-drop-.32,z,.333,.476,.333,j%2?0x48fff7:0xffdc54,9,5)
  b.wind=0
 }
}
function mill(b:Clay,col:number){
 b.drum(0,6.9,0,5.249,21.2,rise(cream),14,.691,0,6,5,3)
 b.drum(0,16.97,0,3.747,.998,col,15)
 b.drum(0,20.45,0,4.399,6.249,col,15,.141,0,4,5,2)
 b.drum(0,8.64,0,5.599,.724,oak,15)
 for(let j=0;j<15;j++)b.at(0,0,0,j*turn/15,()=>{
  b.box(0,9.54,5.36,.21,2.456,.17,wood)
  b.box(0,10.505,5.303,2.309,.165,.187,oak)
  b.strut([0,7.019,4.187],[0,8.644,5.406],.158,wood,6)
  if(j%3===0){
   lancet(b,0,11.756,3.898,1.484,2.739)
   lancet(b,0,3.496,4.756,1.663,2.993)
  }
 })
 b.drum(0,15,4.54,.551,5.41,oak,10,1,[pi/2,0,0])
 flag(b,0,23.29,0,1.37,teal)
 b.box(0,.663,1.5,5.572,1.62,9.179,shade(wood,.87))
}
function wheel(b:Clay,col:number){
 // Custom mesh of taut duck cloth on four latticed spars.
 for(let j=0;j<4;j++)b.at(0,0,0,[0,0,j*pi/2],()=>{
  b.box(0,5.249,0,.218,10.61,.232,wood)
  b.box(-1.82,6.902,0,.157,7.248,.165,oak)
  b.face(-.9,6.856,.054,1.694,7.251,cream,0)
  b.face(-.9,9.379,.059,1.724,1.038,col)
  for(let q=0;q<6;q++)b.box(-.919,3.572+q*1.353,.103,2.101,.095,.124,0xf1a245)
 })
 b.drum(0,0,.26,.924,.664,col,12,.921,[pi/2,0,0])
 b.crest(0,0,.587,.798)
}
function heads(b:Clay){
 for(let k=0;k<4;k++){
  const x=(k-1.5)*.815,z=.4*Math.sin(k)
  b.strut([x,-.34,z],[x+.08,.88,z],.046,0x399734)
  for(const side of [-1,1]){
   b.bulb(x+.158*side,.164+(k%2)*.12,z,.109,.287,.123,rise(side>0?0x50bb17:0x8ccb27),5,4,[.09,0,side*-.972])
  }
  b.at(x+.08,.9,z,[-.127,-1.268,.215*Math.sin(1.4*k)],()=>{
   b.wind=17
   for(let j=0;j<8;j++){
    const a=turn*j/8
    b.bulb(Math.sin(a)*.266,Math.cos(a)*.266,.126,.121,.199,.082,0xffdb34,5,3,[0,0,-a])
   }
   b.bulb(0,0,.181,.189,.176,.089,0x7b361d,7,4)
   b.wind=0
  })
 }
}
export function woodland(w:Diorama){
 const r=rng(45)
 const tree=[0,1,2,3,4].map(i=>w.part('elder'+i,b=>elder(b,i)))
 const lamp=w.part('forest canopy',garland)
 const bell=[0x1664ec,0x7c28e9,0xfd39c8].map(col=>w.part('bluebell'+col,b=>bells(b,col)))
 const plants=[0x2673ff,0x8d58ff].map(col=>w.part('bluebud'+col,b=>flowers(b,col)))
 const flower=w.part('sunflower',heads)
 for(let s=274;s<422;s+=10.21){
  for(const a of [-1,1]){
   const p=w.course.at(s)
   const apron=w.course.grass(s,a)
   w.at(tree[Math.floor(5*r())],s,a*(p.width+6.35+apron+r()*.68),-1,r()*6.2,.927+r()*.381,1)
   for(let k=0;k<3;k++){
    const j=s+3.473*k
    w.at(bell[Math.floor(r()*3)],j,a*(p.width+w.course.grass(j,a)+3.233+r()*.512),.312,-a*.87,.716+.524*r(),2)
    w.at(plants[k%2],j+1.07,a*(p.width+w.course.grass(j,a)+2.844),.324,0,.918,2,true)
   }
  }
 }
 for(const s of [303,371,410])w.at(lamp,s,0,1.77,0,1,1)
 // Windmill construction. Their sails rotate with a separate propeller pivot.
 for(const [x,y,z,s,a,col] of [[279,22,-295,1.51,-.694,0xe94827],[293,27.6,-189,1.04,-1.976,0xe74a30],
  [236,29.8,-161,1.342,2.766,0x186ac4],[319,34,-119,1.09,-1.896,0xfc5348],[266,33,-90,.96,2.517,teal]]){
  const base=w.part('mill'+col,b=>mill(b,col))
  const fan=w.part('fan'+col,b=>wheel(b,col))
  w.place(base,x,y,z,a,s,0)
  w.place(fan,x+Math.sin(a)*6.78*s,y+15*s,z+Math.cos(a)*6.78*s,a,s,5)
 }
 for(let i=0;i<20;i++){
  const s=423+i*9.424+2.17*Math.sin(i*2.13)
  for(const a of [-1,1]){
   const j=s+(a===-1?1.22:4.66)
   if(i%4===(a<0?3:1))continue
   const p=w.course.at(j),off=3.332+r()*1.462+w.course.grass(j,a)
   w.at(flower,j,a*(p.width+off),knoll(w.course,j,a,off)-.31,pi*.37+r()*.477,.941+r()*.603,2)
  }
 }
 fields(w)
}
