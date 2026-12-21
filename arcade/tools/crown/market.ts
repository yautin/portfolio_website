import {Clay,Diorama,cream,white,wood,navy,teal,red,gold,blue,pi,shade,rise,turn} from './clay'
import {bush} from './land'
import {casement,storefront,patisserie} from './interiors'
import {swag} from './pageant'
import {flag,lancet} from './royal'
import {rng} from '../../packages/platform/math'

const palms=[0xffd471,0xff8e66,0x72d9c2,0xffc8cb,0x7ac8e8,0xffe18c]
const awning=[0xe83d28,0x0097ac,0xff9321,0x156eb5,0xd9396c,0x00ab8c]
const frame=0x64334a
function paned(b:Clay,x:number,y:number,z:number,c:number,box:boolean,mini:boolean){
 casement(b,x,y,z-.079)
 if(mini){
  // The maritime side uses broad slatted shutters, deep ledges and
  // thinner frames than the pastry shops in the market.
  b.box(x,y-1.113,z+.133,2.614,.219,.502,cream)
  for(const s of [-1,1])b.box(x+s*1.061,y,z+.093,.395,2.124,.226,shade(c,1.29),[.01,-s*.49,0],3,1)
  return
 }
 for(const s of [-1,1]){
  b.box(x+s*1.126,y,z,.519,2.032,.146,c)
  for(let i=0;i<5;i++)b.face(x+1.126*s,y-.772+i*.383,z+.083,.452,.104,shade(c,.69))
 }
 b.box(x,y-1.073,z+.116,2.067,.189,.39,0xffebc9)
 b.box(x,y+1.042,z+.091,1.838,.151,.334,white)
 if(box){
  b.box(x,y-1.246,z+.327,1.744,.436,.641,0xab5130)
  for(let j=0;j<6;j++){
   b.bulb(x-.731+j*.284,y-.94+.077*Math.sin(j),z+.426,.263,.243,.192,0x379952,6,4)
   b.bulb(x-.735+j*.29,y-.844+.052*Math.cos(j),z+.459,.181,.238,.196,j%2?0xff5384:red,6,4)
  }
 }
}
function snack(b:Clay,type:number,y:number,z:number){
 b.at(0,y,z,0,()=>{
  if(type===0){
   // chocolate biscuit
   b.drum(0,0,0,1.514,.521,0xc16b29,24,1,[pi/2,0,0])
   b.disc(0,0,.269,1.322,0xffb947,0,24)
   for(let i=0;i<12;i++){
    const a=2.4*i,r=i%3*.287+.484
    b.drum(Math.cos(a)*r,Math.sin(a)*r,.312,.144,.131,0x743323,7,1,[pi/2,0,0])
   }
  }else if(type===1){
   b.ring(0,0,0,1,.481,0xffaa28,24)
   b.ring(0,0,.187,1.012,.419,0xff7a9f,24)
   for(let j=0;j<24;j++){
    const a=turn*j/24,r=j%2?1.13:.88
    b.box(Math.cos(a)*r,Math.sin(a)*r,.581,.231,.074,.075,[gold,white,blue,teal][j%4],[0,0,j])
   }
  }else if(type===2){
   b.round(0,0,0,3.32,.942,.558,.32,cream)
   for(const s of [-1,1])for(const h of [-1,1])
    b.bulb(1.51*s,.364*h,0,.64,.64,.483,cream,9,6)
  }else{
   b.drum(0,-.558,0,.098,2.33,0xf7ac38,12,8.46)
   b.bulb(0,.715,0,1.103,.956,1.101,0xffc6cb,14,7)
   b.bulb(.15,1.671,0,.417,.41,.417,rise(red),10,6)
  }
 },[1.069,1.069,.876])
}
function gable(b:Clay,c:number,edge:number,h:number,mini:boolean){
 const span=4.42
 b.grid(2,1,(u,v)=>[(u-.5)*span*2,h+v*3.47*(1-Math.abs(u-.5)*2),0],c)
 for(const s of [-1,1]){
  b.box(s*2.49,h+1.745,-3.62,6.44,.357,9,edge,[0,0,-s*.638],4,1.47)
  b.box(s*2.49,h+1.644,.87,6.478,.417,.268,cream,[0,0,-s*.638])
  b.box(s*4.38,h*.5,0,.307,h,.32,cream)
  if(!mini)b.box(s*2.97,h+.294,.097,.201,2.24,.279,wood)
 }
 b.box(0,h+3.723,-3.636,.449,.443,9.12,shade(edge,.73))
 b.box(0,h-.228,0,9,.43,.371,cream)
 b.box(2.7,h+2.37,-4.84,1.184,2.91,1.25,0xc16947)
 b.box(2.7,h+3.849,-4.84,1.442,.355,1.561,cream)
 if(mini)return
 b.disc(0,h+1.452,.02,.932,0x183865)
 b.wind=238
 b.disc(0,h+1.452,.146,.92,white,0,24)
 b.wind=0
 b.ring(0,h+1.452,.192,.943,.169,cream,18)
 b.box(0,h+1.452,.21,.127,1.878,.115,cream)
 b.box(0,h+1.452,.21,1.878,.13,.116,cream)
}
export function facade(b:Clay,i:number,mini=false){
 const c=palms[i%palms.length],colour=awning[i%6]
 const floors=[2,3,2,3,3,2][i%6]
 const h=floors*3.448+5.22
 const tile=[0xe9512b,0x1286ba,0xe33a3d,0x5478c1,0x177895,0xcd3654][i%6]
 storefront(b,h,c,shade(frame,1.096),i,mini)
 gable(b,c,tile,h,mini)
 // The roof road passes above the ground-floor shopfronts. Carry
 // the parapets and shutters around the exposed return walls.
 for(const k of [-1,1])b.at(k*4.445,0,-4,k*pi/2,()=>{
  b.box(0,.248,0,8.08,.651,.233,frame)
  b.box(0,4.43,0,8.133,.32,.293,cream)
  b.box(0,h-.26,0,8.232,.3,.23,cream)
  b.box(0,2.326,.063,7.675,3.513,.043,shade(colour,.714))
  for(const s of [-1,1]){
   casement(b,s*2.334,2.292,.089,true)
   for(let j=0;j<floors;j++)paned(b,s*1.953,6.527+3.451*j,.086,shade(colour,.79),false,true)
  }
  b.ring(0,2.354,.188,.721,.108,gold,12)
  b.disc(0,2.354,.192,.672,white,i%2?10:12,15)
 })
 for(let j=0;j<floors;j++){
  const y=6.508+3.456*j
  for(let a=-1;a<2;a++)paned(b,a*2.782,y,.095,shade(colour,.739),i===1||j===0,mini)
 }
 b.box(0,1.81,.28,2.286,3.566,.293,0x2e6377)
 for(const s of [-1,1])b.box(s*1.154,2.002,.39,.166,4.153,.371,cream)
 b.box(0,3.145,.439,2.024,.155,.1,cream)
 b.box(0,1.508,.425,1.88,2.52,.135,shade(colour,.681))
 b.bulb(.654,1.37,.596,.142,.145,.144,gold,6,4)
 // A little brass-framed sight glass above each handle.
 b.disc(0,2.098,.505,.427,navy,0,16)
 b.wind=207
 b.grid(16,2,(u,v)=>{
  const a=turn*u,r=.501-.139*v
  return [Math.cos(a)*r,2.098+Math.sin(a)*r,v===.5?.653:.519+.049*v]
 },(_,v)=>v===.5?0xffcb68:0x99521b)
 b.wind=238
 b.disc(0,2.098,.558,.41,white,0,16)
 b.wind=0
 b.box(0,.799,.512,1.353,.145,.083,0xce8342)
 b.face(0,.799,.559,1.116,.063,navy)
 if(mini){
  const trim=[0x238289,navy,0xe55132,0xf3a320,0x1478bf][i%5]
  b.box(0,.161,.133,8.79,.458,.881,wood)
  b.box(0,4.529,.54,8.963,.343,.861,cream)
  for(let k=-1;k<=1;k++){
   const o=k*2.907
   for(let j=-1;j<=1;j++){
    const col=(j===0)===(k===0)?cream:trim
    b.box(o+j*.938,4.108,1.106,.95,.158,1.674,col,[.383,0,0])
    b.bulb(o+j*.938,3.73,1.865,.479,.234,.116,col,7,4)
   }
  }
  for(const x of [-3.96,3.96])b.box(x,1.967,.477,.251,3.831,.221,trim)
  if(i%2===1){
   b.ring(0,3.644,.629,.665,.118,gold,14)
   b.disc(0,3.644,.626,.62,white,12,17)
  }
  return
 }
 b.box(0,4.457,.38,8.953,.261,.779,cream)
 for(let j=0;j<12;j++){
  const x=(j-5.5)*.716
  const col=j%2?colour:0xfff4dd
  b.grid(1,4,(u,v)=>[x+(u-.5)*.725,3.4+v*.959+.09*Math.sin(v*pi),2.586-v*2.366],rise(col,.129))
  b.box(x,3.29,2.598,.719,.337,.152,col)
  b.bulb(x,3.11,2.58,.36,.334,.115,col,8,4)
 }
 snack(b,i%4,h+.81,1.311)
 if(i%2===0){
  b.box(0,4.961,.641,6.7,.303,1.461,0xe0a473)
  b.box(0,5.739,1.395,6.68,.105,.191,wood)
  for(let j=-6;j<=6;j++)b.drum(j*.53,5.334,1.4,.056,.824,wood,6)
 }
}
function stall(b:Clay,i:number){
 for(const s of [-1,1])b.drum(1.78*s,1.554,-.25,.093,3.364,wood,7)
 b.box(0,1.873,-1,3.864,2.985,.096,0x9e5129)
 b.box(0,.601,0,3.908,1.234,2.284,wood)
 b.box(0,1.283,0,4.069,.182,2.437,0xffcc7f)
 for(let j=-1;j<=1;j++){
  b.box(j*1.213,1.518,.452,1.162,.336,.961,0xd49947)
  for(let k=0;k<6;k++)b.bulb(j*1.213-.337+(k%3)*.337,1.767+.116*(k%2),.24+.39*(k%2),.24,.232,.24,[red,gold,0x93d431][(i+j+1)%3],7,4)
 }
 for(let j=0;j<8;j++){
  const col=j%2?awning[i]:cream
  b.box((j-3.5)*.56,3.292,0,.567,.191,3.56,col,[.187,0,0])
  b.bulb((j-3.5)*.56,2.912,1.753,.284,.32,.137,col,7,5)
 }
}
export function market(w:Diorama){
 const random=rng(2719)
 const shops=palms.map((_,i)=>w.part('shop'+i,b=>facade(b,i)))
 const displays=[0,1].map(i=>w.part('patisserie'+i,b=>patisserie(b,i)))
 const stalls=palms.slice(0,4).map((_,i)=>w.part('produce'+i,b=>stall(b,i)))
 // A short sign and a suspended pastry frame the entrance to each run of
 // stalls. Leave a broad opening across the square for the town clock.
 const signs=[0,1,2,3].map(i=>w.part('hanging pastry'+i,b=>{
  b.strut([0,8.73,-4.61],[0,8.73,2.39],.127,frame,8)
  b.strut([0,6.36,-4.5],[0,8.72,-1.62],.083,gold,6)
  b.strut([0,8.76,.056],[0,7.64,.056],.118,gold,8)
  b.bulb(0,8.76,2.58,.224,.225,.246,gold)
  b.at(0,0,0,pi*.5,()=>snack(b,i,6.536,0),[1.066,1,.86])
 }))
 const ribbon=w.part('stall garland',b=>swag(b,30,1.284,true))
 for(const s of [151,248])w.at(ribbon,s,0,15.17,0,[1,.85,1],1)
 for(const side of [-1,1]){
  for(let j=0,s=148+(side+1)*4;j<13&&s<275;j++){
   const p=w.course.at(s),street=-side*pi*.5
   const d=side*(p.width+7.1+random()*1.153)
   const size=.917+.184*random()
   const height=.809+.342*random()
   const plaza=side===1&&s>221&&s<244
   if(!plaza){
    const id=(j+(side===1?2:0))%6
    w.at(shops[id],s,d,-.1,street,[size,height,1],1)
    w.at(displays[id%2],s,d,-.1,street,[id<3?size:-size,height,1],1)
    if((side===1?j===2||j===3||j===7:j===1||j===5||j===6||j===10)){
     w.at(stalls[(j+side+1)%4],s-2.73,side*(p.width+3.625),.192,street,.943,2)
    }
    if(side===1?(j===3||j===7):(j===1||j===5||j===10)){
     w.at(signs[side===1?(j===3?1:2):j===5?3:0],s,side*(p.width+3.33),-.12,street,side>0?[1,1,1]:[-1,1,1],1)
    }
   }
   s+=10*size/(1-p.curve*d)
  }
 }
 const clock=w.part('clock',b=>{
  b.box(0,10,0,8,25,8,rise(0xe9975b),0,6,4)
  for(const y of [14,22,30])b.box(0,y,0,8.55,1.143,8.55,cream)
  b.box(0,26,0,7.84,7.635,7.84,cream)
  for(let i=0;i<4;i++)b.at(0,0,0,i*pi/2,()=>{
   lancet(b,0,11.32,4.129,4.7,9.296)
   b.drum(0,13.341,4.342,1.348,2.197,0xffad31,16,.526)
   b.drum(0,12.221,4.342,1.566,.391,gold,16,.94)
   b.bulb(0,11.86,4.468,.419,.526,.455,wood)
   b.bulb(0,14.47,4.33,.721,.818,.742,gold,12,7)
   b.box(0,15.9,4.365,.248,2.46,.31,wood)
   b.box(0,16.961,4.414,3.698,.379,.399,wood)
   for(const s of [-1,1])b.drum(s*3.407,10,4.074,.498,23.372,cream,10)
   lancet(b,0,1.264,4.168,4.817,7.891,frame)
   b.crest(0,6.59,4.511,1.382)
   b.box(0,9.85,4.05,8.47,.433,.639,gold)
   for(const s of [-1,1])b.drum(3.36*s,5,4.1,.57,10,0xd06837,12,.864)
   b.disc(0,26,4.138,3.142,cream,0,30)
   b.ring(0,26,4.139,3.159,.26,gold)
   for(let j=0;j<12;j++)b.box(2.611*Math.sin(j*pi/6),26+2.611*Math.cos(j*pi/6),4.17,.15,.426,.184,navy,[0,0,-j*pi/6])
   b.box(.777,26.22,4.29,1.98,.21,.28,navy,[0,0,.27])
   b.box(-.65,26.7,4.29,.23,2.296,.28,navy,[0,0,.749])
   b.disc(0,26,4.44,.25,red)
   b.wind=242
   b.disc(0,26,4.462,3.048,white,0,30)
   b.wind=0
  })
  b.drum(0,34,0,6.36,8.45,rise(0x008fad),4,.045,[0,pi/4,0],4,5,2)
  flag(b,0,38,0,1.727)
 })
 w.place(clock,147.74,5.653,-119.294,-1.794,1.042,0)
 const kiosk=w.part('clock arcade',b=>{
  b.box(0,4,0,20.79,11.5,6.597,rise(0xffc578),0,6,5)
  for(const s of [-1,1]){
   b.box(s*9.46,4.12,3.378,.429,11.21,.43,cream)
   b.box(s*7.53,9.662,0,5.92,1.481,7.67,0xe47351)
   b.box(s*7.53,8.854,0,6.02,.448,7.79,cream)
   lancet(b,s*7.237,1,3.387,3.468,7,navy)
   b.crest(s*7.237,5.927,3.65,1.05)
   b.at(s*7.711,2.061,4.167,0,()=>bush(b,4),[1.15,1.4,1.62])
   b.box(s*7.746,1.108,4.46,6.665,2.252,2.559,0xfebb8b)
   b.box(s*7.746,2.208,4.46,6.764,.404,2.771,cream)
  }
 })
 w.place(kiosk,147.74,5.653,-119.294,-1.794,1,1)
}
