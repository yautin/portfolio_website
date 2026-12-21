import {Clay,Diorama,pi,turn,cream,white,gold,red,navy,rise,tint,type V} from './clay'
import {banner,crown,seal} from './royal'
import {corgi} from './pageant'
import {mix} from '../../packages/platform/math'

const tile=0x695295,pillar=0xb39be8,stone=0xe4dafa,gilt=0xffb534,bronze=0xb96625
const midnight=0x272768,lapis=0x334898,azure=0x2198c7
const {cos,sin}=Math

/** Turned mouldings share a lip between successive colours. Avoid hidden
 * cylinder caps and the little rectangles of gold that used to poke through
 * the square feet of the columns. A profile row gives height, radius and dye. */
function turned(b:Clay,profile:V[],n=12){
 const last=profile.length-1
 b.grid(n,last,(u,v)=>{
  const [h,r]=profile[Math.round(last*v)]
  return [-sin(turn*u)*r,h,-cos(turn*u)*r]
 },(_,v)=>profile[Math.round(last*v)][2])
}
function plinth(b:Clay){
 // A chamfered, stepped stone socle with inset blue panels on all four sides.
 const points=[[-.8,-1],[-1,-.8],[-1,.8],[-.8,1],[.8,1],[1,.8],[1,-.8],[.8,-1]]
 const profile=[
  [-.894,1,midnight],[.46,1,lapis],[.64,1,bronze],[.78,.986,gold],
  [.839,.887,cream],[.91,.862,navy],[1.784,.862,lapis],[1.827,.948,bronze],
  [1.94,.987,gilt],[2.02,.97,cream],[2.093,.878,stone],[2.093,.001,stone]]
 b.grid(8,profile.length-1,(u,v)=>{
  const [x,z]=points[Math.round(u*8)%8],[h,r]=profile[Math.round(v*(profile.length-1))]
  return [r*x,h,r*z]
 },(_,v)=>profile[Math.round(v*(profile.length-1))][2])
 for(let i=0;i<4;i++)b.at(0,1.34,0,i*pi/2,()=>{
  b.face(0,0,.872,1.23,.674,midnight)
  for(const s of [-1,1])b.face(s*.394,0,.887,.372,.074,gilt)
  b.disc(0,0,.888,.204,gold,0,4)
  b.disc(0,0,.898,.119,cream,0,4)
 })
}
function column(b:Clay){
 b.at(0,0,0,0,()=>plinth(b),[1.537,1.175,1.537])
 turned(b,[[2.418,1.316,midnight],[2.734,1.438,gold],
  [2.907,1.344,cream],[3.214,1.188,stone],[3.507,1.291,gold],
  [3.616,1.204,cream],[3.708,1.194,0x7462a6],[10.157,1.092,pillar],
  [10.441,1.23,gilt],[10.829,1.154,lapis],[10.868,1.316,bronze],[11.086,1.52,gold],
  [11.174,1.57,cream],[11.535,1.692,pillar],
  [11.72,1.733,gilt],[11.84,1.661,cream],[11.88,.02,cream]],12)
 for(let i=-2;i<=2;i++)b.at(0,0,0,i*pi/4,()=>{
  b.grid(3,1,(u,v)=>{
   const a=(u-.5)*.252,r=1.208-.101*v
   return [r*sin(a),3.693+6.491*v,r*cos(a)]
  },u=>u===0||u===1?stone:0x624890)
  b.disc(0,9.559,1.141,.137,gold,0,4)
 })
}
const spring=11.1,radius=14.84,depth=8.474
/** A transverse arch returns all the way into the vault. The underside,
 * bead and raised gold fillet are continuous even across the centreline. */
function arch(b:Clay){
 const profile=[
  [1.096,1.043,pillar],[.922,.89,stone],[.865,.824,gold],
  [.702,.754,lapis],[.671,.323,azure],
  [.763,.243,gilt],[.751,.13,cream],[.54,0,0xb99ae0],
  [-.54,0,stone],[-.701,.184,gilt],[-.713,1.041,midnight]]
 b.grid(24,profile.length-1,(u,v)=>{
  const [z,q]=profile[Math.round(v*(profile.length-1))],a=(u-.5)*pi
  return [sin(a)*mix(12.12,radius,q),spring+cos(a)*mix(6.291,depth,q),z]
 },(_,v)=>profile[Math.round(v*(profile.length-1))][2],0,[1,1,0],true)
 for(let j=-5;j<=5;j++){
  const a=j*.249
  b.at(sin(a)*13.48,spring+cos(a)*7.397,.75,[0,0,-Math.atan2(sin(a)*7.397,cos(a)*13.48)],()=>{
   b.disc(0,0,0,.29,gold,0,4)
   b.disc(0,0,.022,.157,cream,0,4)
  },[1.77,1,1])
 }
}
function medallion(b:Clay){
 b.drum(0,16.95,0,.079,2.115,gilt,7)
 b.drum(0,17.313,0,.492,.372,bronze,10,1.574)
 seal(b,0,15.123,.062,1.664,12)
 b.bulb(0,13.455,.079,.183,.292,.182,gold,7,4)
}
// A painted star ceiling, modelled once and stamped in the centre of each
// vault. Follow the grade so the gilding never crosses a rising stone soffit.
function stars(b:Clay){
 const disc=(x:number,z:number,r:number,stretch:number)=>{
  b.at(x,depth*Math.sqrt(1-(x/radius)**2)-.403,z,[pi/2,0,-x*.04],()=>{
   b.disc(0,0,0,r,gilt,0,4)
   b.disc(0,0,.022,r*.49,cream,0,4)
  },[1,stretch,1])
 }
 b.at(0,depth-.616,0,[pi/2,0,0],()=>{
  b.disc(0,0,0,2.97,0x372b75,0,16)
  b.disc(0,0,.046,2.7,white,12,24)
 },[1,1.398,1])
 for(const s of [-1,1]){
  disc(0,5.42*s,.397,2.09)
  disc(7.98*s,0,.444,2.16)
  for(const k of [-1,1]){
   disc(4.74*s,3.211*k,.382,1.846)
   disc(9.376*s,4.308*k,.217,1.423)
   disc(11.502*s,2*k,.312,1.684)
  }
 }
}
function panes(b:Clay,niche=false){
 const col=0x13275a
 b.box(0,7.12,0,7.19,7.969,.449,col)
 b.disc(0,10.764,.255,3.771,col,0,24)
 // A single chamfered stone frame and a raised inner band of brass.
 const trim=[[4.013,.278,pillar],[3.974,.55,stone],[3.721,.677,cream],
  [3.62,.642,bronze],[3.509,.73,gold],[3.384,.476,0x642f52]]
 b.grid(24,5,(u,v)=>{
  const [r,z]=trim[Math.round(v*5)]
  return [r*cos(turn*u),10.764+r*sin(turn*u),z]
 },(_,v)=>trim[Math.round(v*5)][2])
 b.wind=201
 b.disc(0,10.764,.483,3.441,white,9,32)
 b.wind=241
 b.disc(0,10.764,.543,3.441,white,9,32)
 b.wind=0
 b.glow(0,10.76,1.07,0x7ee0ff,7.821,.397)
 b.glow(0,5.98,.97,0xffc453,5.373,.245)
 // Draw the stone sill down to the floor behind the crowned hounds.
 // A pair of side lights and a gathered velvet hanging frame each figure.
 if(niche){
  b.grid(16,2,(u,v)=>[(u-.5)*6.537,1.628+v*6.427,.296+.067*cos(turn*u*8)],
   (u,v)=>tint(0x281353,0x694298,.56+.34*cos(turn*u*8)+.1*v))
  for(const side of [-1,1]){
   b.wind=201
   b.face(side*2.711,5.266,.438,1.182,5.929,0xffbf58)
   b.wind=0
   b.face(side*2.711,5.266,.453,.088,5.953,bronze)
   for(let j=0;j<4;j++)b.disc(side*2.711,3.036+j*1.532,.479,.426,gold,0,4)
  }
 }else for(let i=-1;i<=1;i++){
  b.wind=201
  b.face(2.18*i,5.98,.276,1.95,4.776,i?white:0xffda47,i?11:0)
  if(i===0)for(let row=0;row<6;row++)for(const side of [-1,1]){
   const y=4.121+row*.759
   b.disc(side*.472,y,.283,.374,0xffab21,0,4)
   b.disc(side*.472,y,.286,.079,cream,0,7)
  }
  b.wind=241
  b.face(2.18*i,5.98,.322,1.95,4.776,i?white:0xffbd41,i?11:0)
  b.wind=0
  b.face(2.18*i,5.98,.364,.117,4.745,gold)
  for(let j=0;j<3;j++)b.face(2.18*i,3.7+j*1.587,.38,2.024,.112,bronze)
 }
 for(const s of [-1,1]){
  b.drum(s*3.722,niche?6.237:6.997,.159,.3,niche?8.891:7.372,stone,8,1,0,0,1,1,true)
  b.drum(s*3.722,10.826,.159,.434,.425,gold,9)
  const x=niche?s*2.039:s*1.09
  b.box(x,5.548,.334,.202,4.344,.236,navy)
  b.face(x,5.548,.475,.063,4.353,gold)
 }
 if(niche){
  b.box(0,1.142,.016,8.516,1.867,.688,lapis)
  b.box(0,2.107,.089,8.587,.217,.715,gilt)
  return
 }
 b.box(0,2.822,.218,8.103,.415,1.067,midnight)
 b.box(0,3.036,.382,8.597,.235,1.431,gilt)
 b.box(0,3.267,.386,8.84,.296,1.54,stone)
}
function torch(b:Clay){
 turned(b,[[-.282,.41,navy],[.316,.41,lapis],[.474,.388,gilt],[.737,.223,bronze],
  [.861,.164,lapis],[3.651,.126,navy],[3.803,.33,gold],[3.948,.373,bronze],
  [4.172,.634,gilt],[4.303,.652,cream],[4.416,.536,gold]],8)
 b.wind=201
 b.bulb(0,4.87,0,.554,.846,.554,0xff9936,8,5,[0,0,-.12])
 b.bulb(.082,4.83,.201,.367,.667,.364,0xfff6b5,7,5,[0,0,-.16])
 b.glow(0,4.863,0,0xff841b,3.16,.64)
 b.glow(.11,4.867,.37,0xffe889,1.41,.88)
 b.wind=0
 for(const s of [-1,1])b.strut([s*.494,4,.009],[s*.712,4.74,.009],.141,gilt,6,.217)
}
function hound(b:Clay){
 b.at(0,0,0,0,()=>plinth(b),[1.98,1,1.98])
 b.bulb(0,2.177,0,1.838,.16,1.753,0x742845,12,4)
 b.bulb(0,3.977,0,1.586,2.171,1.405,rise(0xeb8925),10,6)
 b.bulb(0,3.852,1.231,.941,1.347,.359,rise(0xffe8ac),9,6)
 // Velvet cape, haunches, paws and a rolled collar with the royal seal.
 b.grid(12,3,(u,v)=>{
  const a=(u-.5)*4.459,r=1.847-.287*v+.073*cos(a*8)
  return [sin(a)*r,2.674+v*2.573+.197*cos(2*a)*(1-v),-cos(a)*r*.802]
 },(_,v)=>v===0?gold:v<.5?0x711846:red,0,[1,1,0],true)
 for(const s of [-1,1]){
  const x=s*.799
  b.bulb(s*1.144,2.816,.192,.565,.676,.768,0xffaa38,9,5)
  b.bulb(x,3.367,1.177,.496,1.221,.544,rise(0xffb638),8,5,[0,0,-s*.119])
  b.bulb(x,2.499,1.456,.581,.372,.575,rise(0xffe8ac),8,5)
  for(const d of [-1,0,1])b.bulb(x+d*.284,2.426,1.879,.163,.184,.19,cream,5,3)
 }
 turned(b,[[4.991,1.527,bronze],[5.051,1.698,gold],[5.122,1.717,navy],[5.433,1.697,lapis],[5.519,1.722,gold],[5.602,1.607,cream]])
 seal(b,0,4.811,1.778,.6,10)
 b.at(0,7.039,.396,0,()=>corgi(b,0xffb434,0xffe89e,1),[2.249,2.274,2.233])
 crown(b,0,8.42,.392,1.004)
}
export function gallery(w:Diorama){
 const c=w.course,start=636,end=908
 const rib=w.part('arch',arch),light=w.part('torch',torch),window=w.part('vitrail',panes)
 const regal=w.part('statue',hound),post=w.part('hall column',column)
 const throne=w.part('velvet niche',b=>panes(b,true))
 const ceiling=w.part('hall stars',stars),coin=w.part('crown pendant',medallion)
 const cloth=w.part('standard',b=>banner(b,0,11,0,3.542,7.94,red))
 // Over the open fork, return the exposed end of each ceiling rib
 // into a gilt bracket. No post or pendant descends into the sightline.
 const bracket=w.part('loggia console',b=>{
  b.box(13.524,spring-.13,0,2.911,.349,1.579,cream)
  b.box(13.537,spring-.403,0,2.956,.277,1.69,gold)
  b.at(13.544,spring-.573,0,0,()=>turned(b,[[-1.261,.074,bronze],[-1.079,.305,gold],
   [-.864,.325,cream],[-.623,.499,lapis],[-.316,.598,midnight],[-.204,.691,gold],[.099,.83,cream]],8),[1.632,1,1])
 })
 const total=16,span=(end-start)/total
 for(let j=0;j<total;j++){
  const a=start+span*j,z=a+span/2,p=c.at(z)
  const open=(j>=1&&j<=4)||(j>=11&&j<=14)
  const wall=w.part('nave'+j,b=>{
   const pt=(d:number,h:number,f:number):V=>{
    const k=c.at(a+span*f)
    return [k.x+cos(k.yaw)*d,k.y+h,k.z+sin(k.yaw)*d]
   }
   // Both the longitudinal ribs and the gold edge of the open loggia
   // follow the real bend and grade of the road, even above the fork.
   b.wind=202
   b.grid(24,6,(u,v)=>pt(radius*sin((u-.5)*pi),spring+depth*cos((u-.5)*pi),v),
    (u,v)=>tint(0x302267,0x558adb,.38*sin(u*pi)+.46*sin(v*pi)**2),7,[6,3,0],true)
   b.wind=0
   for(const side of [-1,1]){
    b.grid(3,6,(u,v)=>{
     const t=.788+.036*(u-.5)
     return pt(side*(radius-.135)*sin(t),spring+(depth-.148)*cos(t),v)
    },u=>u===0||u===1?bronze:gold,0,[1,1,0],side>0)
    if(side>0&&open){
     b.grid(4,6,(u,v)=>pt(side*(radius-.116),spring-.45+u*1.21,v),
      u=>u===0||u===1?gold:u===.5?lapis:stone)
     continue
    }
    b.grid(4,6,(u,v)=>pt(side*14.79,mix(-3,12,u),v),u=>tint(0x2d2960,tile,u),6,[1.85,2,0],side<0)
    for(const y of [1.436,2.021,11.32])b.grid(1,6,(u,v)=>pt(side*14.61,y+u*.237,v),gilt,0,[1,1,0],side<0)
   }
  })
  w.place(wall,0,0,0,0,1,0)
  if(j)w.at(rib,a,0,0,0,1,1)
  if(open)w.at(bracket,a,0,0,0,1,1)
  if(j%2===1&&j>1&&j<15)w.at(coin,a,0,0,0,1,1)
  w.place(ceiling,p.x,p.y+spring,p.z,[p.tilt,-p.yaw,0],1,1)
  for(const s of [-1,1]){
   if(s>0&&open)continue
   const yaw=pi*-.5*s
   const paired=j%3===0,d=s*(paired?14.141:13.664),y=-Math.tan(p.bank)*d
   w.at(paired?throne:window,z,d,y,yaw,[1-p.curve*d*.83,1,1],1)
   // The Sun Court side opens for the diverging route. Its two outside
   // turrets take the load at the break in the wall.
   const pier=j>0&&(s<0||j>5&&j<11)
   if(pier)w.at(post,a,12.969*s,-Math.tan(c.at(a).bank)*12.969*s,yaw,1,1)
   if(paired)w.at(regal,z,s*12.443,.07,yaw*.78,.834,2)
   else{
    if(pier)w.at(cloth,a,11.203*s,.124,yaw*.938,.927,1)
    w.at(light,a+4.741,s*(p.width+1.372),.168,yaw,1,2)
   }
  }
 }
}
