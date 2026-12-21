import {Clay,Diorama,cream,navy,pi,shade,oak,tint,type V} from './clay'
import {rng} from '../../packages/platform/math'

const brass=0xe4963b,light=0xffd365,plum=0x542447,pine=0x175053
const colour=[0xe7423c,0x328ac2,0xf4962d,0xa54da1]

/** A midnight post office in the old elms. Letter boxes, mail satchels and
 * brass lamps share warm enamel, to stand out beneath the indigo canopy. */
function seal(b:Clay,w:number,h:number){
 b.round(0,0,0,w,h,.14,.06,0xffe5bd)
 for(const s of [-1,1]){
  b.strut([0,-h*.137,.079],[w*.45*s,h*.405,.079],.021,brass,5)
 }
 b.disc(0,-h*.138,.098,h*.184,0xeb2e42,0,9)
}
function nest(b:Clay,n:number){
 const col=colour[n%4]
 b.drum(0,0,0,1.868,.72,plum,13,1.17)
 b.drum(0,.416,0,2.142,.496,brass,14,1)
 b.drum(0,1.76,0,1.94,2.79,0x9b4434,14,1.026,0,6)
 b.drum(0,2.973,0,2.532,.448,plum,16,.92)
 b.drum(0,3.202,0,2.434,.29,brass,16,.934)
 for(let j=0;j<3;j++){
  const h=3.33+j*.651
  const r=2.78-.739*j
  b.drum(0,h+.332,0,r,.692,tint(col,0xff7b4f,j*.21),12,1-.966/r,0,4,4)
  b.drum(0,h-.04,0,r,.161,shade(col,.77),12,1.026)
 }
 b.drum(0,5.385,0,.13,1.082,brass,6)
 b.bulb(0,5.931,0,.263,.303,.263,light,7,5)
 b.wind=201
 b.bulb(0,.33,0,2.187,.151,2.187,light,14,5)
 b.wind=0
 for(let j=-2;j<=2;j++){
  b.at(0,0,0,j*1.19,()=>{
   if(j!==0||n%2===0){
    b.disc(0,1.783,1.998,.826,pine)
    b.ring(0,1.783,2,.785,.126,brass,12)
    b.wind=201
    b.disc(0,1.783,2.033,.621,0xffc365,0,17)
    b.wind=0
    b.box(0,1.78,2.06,.092,1.34,.163,plum)
    b.box(0,1.78,2.06,1.34,.096,.163,plum)
    b.glow(0,1.78,2.197,0xff8223,2.923,.56)
    return
   }
   b.round(0,1.769,1.949,2.269,2.51,.43,.18,col)
   b.round(0,2.369,2.158,1.624,.373,.163,.077,light)
   b.box(0,2.361,2.262,1.395,.191,.137,navy)
   b.at(0,1.551,2.227,[0,.15,-.132],()=>seal(b,1.373,.781))
   b.glow(.306,1.922,2.469,0xffaa42,2.81,.19)
  })
 }
}
function courier(b:Clay){
 // An owl with a gold post horn crest and a leather messenger bag.
 for(const s of [-1,1]){
  b.bulb(.43*s,0,.54,.373,.219,.453,brass,8,5)
  b.bulb(1.01*s,1.31,-.12,.591,1.31,.66,0x6c2e60,8,6,[.31,0,.391*s])
 }
 b.bulb(0,1.24,0,1.259,1.543,1.014,0x743854,13,9)
 b.bulb(0,1.171,.51,.934,1.106,.68,cream,12,8)
 b.bulb(0,2.681,.132,1.487,1.218,1.184,0x95432e,16,10)
 for(const s of [-1,1]){
  b.drum(1.03*s,3.362,0,.468,1.269,0x773850,8,.041,[0,0,-s*.44])
  b.bulb(.565*s,2.683,.919,.839,.814,.561,cream,12,8)
  b.bulb(.565*s,2.683,1.32,.545,.554,.194,brass,12,8)
  b.bulb(.573*s,2.659,1.411,.448,.482,.229,0x301837,13,8)
  b.wind=201
  b.bulb(.573*s-.152,2.838,1.606,.139,.151,.094,0xfff8c9,8,5)
  b.bulb(.573*s+.173,2.534,1.621,.075,.079,.055,0x1eb8da,7,5)
  b.wind=0
  b.bulb(.819*s,2.187,1.382,.229,.117,.066,0xfc806d,8,4)
 }
 b.drum(0,2.179,1.476,.024,.65,0xff8722,7,12,[.01,0,0])
 b.bulb(0,3.76,.071,1.039,.478,1.1,navy,13,8)
 b.drum(0,3.65,.211,.902,.201,light,15)
 b.bulb(0,3.632,.845,.926,.083,.834,0x2289d1,14,6)
 b.wind=201
 b.disc(0,3.928,1.13,.235,light,0,12)
 b.wind=0
 b.at(-.376,1.073,1.224,[0,-.31,-.21],()=>seal(b,1.84,1.167))
 b.glow(0,1.33,2,0xffc441,3.35,.237)
}
function cable(b:Clay){
 // Rope walkway on two curved wooden spars above the safe chase-camera height.
 function run(u:number,z:number,h:number):V{
  return [(u-.5)*31,10.91-3.264*Math.sin(pi*u)+h,z]
 }
 for(let j=0;j<24;j++){
  const u=(j+.5)/24
  const [x,y]=run(u,0,0)
  b.box(x,y,0,1.246,.272,2.6,tint(0x8c3826,0xdd6932,Math.sin(j*3.246)*.48+.5),[0,0,-.281*Math.cos(u*pi)])
  for(const s of [-1,1]){
   for(const h of [-.228,1.4])b.strut(run(j/24,s*1.2,h),run((j+1)/24,s*1.2,h),.118,oak,6)
   if(j%2===0)b.strut([x,y-.12,s*1.2],[x,y+1.54,s*1.2],.096,brass,5)
  }
  if(j%2===0){
   b.wind=201
   b.bulb(x,y-.45,1.31,.157,.211,.15,0xffdb62,7,4)
   b.wind=0
   b.glow(x,y-.45,1.31,0xffce58,1.584,.749)
  }
 }
}
export function post(w:Diorama){
 const r=rng(94911)
 const nests=colour.map((_,i)=>w.part('nest'+i,b=>nest(b,i)))
 const bird=w.part('post owl',courier)
 const bridge=w.part('walkway',cable)
 for(let i=0;i<8;i++){
  const s=280+i*17.379
  const sign=i%2?1:-1
  w.at(nests[i%4],s,sign*(w.course.at(s).width+4.58+w.course.grass(s,sign)),1.05+3.39*r(),-sign*1.136,.86+r()*.263,2)
 }
 w.at(bridge,348,0,0,0,1,1)
 w.at(bird,347.8,-.753,8.064,-.24,1.47,1)
 w.at(bird,294.3,-18.71,2.106,.731,.943,2)
 w.at(bird,395.82,22.06,1.78,-.679,.84,2)
}
