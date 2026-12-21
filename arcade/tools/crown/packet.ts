import {Clay,Diorama,wood,red,blue,navy,gold,cream,white,pi,turn,shade,rise,tint,type V} from './clay'
import {flag} from './royal'
import {lifering,porthole} from './rigging'

const ivory=0xffecca,sea=0x005689
const {sin,cos}=Math

// A broad spoon bill with a turned-up mouth. Both halves and the dark
// strip between them follow the same smile when seen in profile or head on.
function bill(b:Clay){
 const casting=(u:number,w:number,h:number):V=>{
  const a=u*turn,x=sin(a)*w,z=cos(a)*w
  return [20.197+x*3.29,8.248+.716*z*z-.222*x+h,4.044*z]
 }
 b.grid(22,3,(u,v)=>{
  const a=v*pi*.5
  return casting(u,.942*sin(a),-.141-.933*cos(a))
 },(_u,v)=>tint(0xe74722,0xff8023,v))
 b.grid(22,1,(u,v)=>casting(u,.934,.36*v-.167),0x812133)
 b.grid(22,4,(u,v)=>{
  const a=v*pi*.5
  return casting(u,cos(a),.127+1.296*sin(a))
 },(_u,v)=>tint(0xff7322,0xffae3c,v))
 for(const side of [-1,1]){
  b.bulb(21.489,9.465,1.472*side,.241,.092,.153,0xa74021,7,4,[0,-side*.292,-.143])
 }
}
function captain(b:Clay){
 // A little wing overlaps the foredeck and hides the join at the neck.
 b.bulb(11.54,8.24,0,5.721,5.43,5.91,rise(gold,.31),16,10)
 for(const side of [-1,1]){
  b.bulb(9.153,7.655,4.912*side,3.76,1.812,1.161,rise(0xffc42b),11,6,[0,-side*.129,-.255])
  b.bulb(8.482,8.263,5.129*side,2.983,1.056,1.19,rise(0xffe15a),9,5,[0,-side*.131,-.31])
 }
 b.bulb(14.652,10.337,0,6.345,6.89,6.508,(_u,v)=>tint(0xf39721,0xffde35,.03+1.56*v),28,18)
 bill(b)
 for(const s of [-1,1]){
  b.at(18.619,11.651,s*4.864,[-s*.193,s*.679,0],()=>{
   b.bulb(0,0,0,1.179,1.391,.445,(_u,v)=>tint(0x334883,0x151636,v*1.64),12,8)
   b.bulb(.214,.492,s*.409,.323,.317,.136,white,9,5)
   b.bulb(-.414,-.501,s*.396,.142,.15,.079,0xafebff,7,4)
  })
  b.at(16.669,9.612,6.087*s,[s*.069,s*.354,0],()=>{
   b.bulb(0,0,0,1.279,.714,.296,rise(0xff8650,.15),12,7)
   for(const x of [-.353,.079])b.bulb(x,.119,.271*s,.108,.198,.059,0xffbb65,6,3,[0,0,-.276])
  })
 }
 // Tipped mariner's cap. Badges on both sides can be read on the approach,
 // across the harbour and as the wheels draw level with the race camera.
 b.at(13.738,16.584,0,[.067,0,.135],()=>{
  b.drum(0,0,0,4.7,1.692,navy,24,1.03)
  b.bulb(2.53,-.783,0,4.166,.224,3.912,navy,18,5)
  b.drum(0,-.397,0,4.841,.189,gold,24)
  b.drum(0,.732,0,4.963,.209,gold,24)
  b.bulb(0,1.655,0,5.574,1.463,5.703,white,20,8)
  for(const a of [.202,pi-.202,pi/2])b.at(0,0,0,a,()=>{
   const bow=a===pi/2,h=bow?.428:.213
   b.drum(0,h,4.903,bow?.928:1.049,.567,navy,16,1,[pi/2,0,0])
   b.disc(0,h,5.204,bow?.851:.959,white,bow?10:12,16)
  })
 })
}
function float(b:Clay){
 const hull=(u:number,v:number):V=>{
  const a=turn*u,w=.763+.238*v
  return [18*w*sin(a),v*6-1.8+(1.32*v+.42)*sin(a)**8,7.32*w*cos(a)]
 }
 // Preserve the silhouette at the waterline so the moving wake stays snug.
 for(const [lo,hi,c] of [[0,.367,navy],[.367,.51,red],[.51,.586,ivory],[.586,.922,blue],[.922,.958,gold],[.958,1,navy]]){
  b.grid(32,1,(u,v)=>hull(u,lo+(hi-lo)*v),rise(c,.126))
 }
 b.grid(32,1,(u,v)=>{const [x,y,z]=hull(u,1);return [x*(1-v),y+(4.17-y)*v,z*(1-v)]},0xcb7844)
 b.grid(32,5,(u,v)=>{
  const [x,y,z]=hull(u,1),r=.122*cos(turn*v)
  return [x+sin(turn*u)*r,y+1.36+.122*sin(turn*v),z+cos(turn*u)*r]
 },cream)
 for(let j=0;j<20;j++){
  const a=hull(j/20,1)
  b.strut(a,[a[0],a[1]+1.36,a[2]],.119,cream,5)
 }
 b.round(-3.63,6.611,0,13.75,4.972,10.59,.51,ivory)
 b.round(-3.857,9.1,0,15.38,.916,11.728,.422,red)
 b.round(-1.86,10.773,0,7.951,3.79,8.586,.47,cream)
 b.round(-1.86,12.753,0,8.943,.753,9.26,.353,navy)
 for(const side of [-1,1]){
  for(let j=0;j<5;j++){
   b.box(-8.646+j*2.538,6.911,5.32*side,1.584,2.187,.173,sea)
   b.box(-4.571+j*1.31,10.97,4.287*side,1.111,2.093,.132,sea)
   b.wind=240
   b.face(-8.646+j*2.538,6.911,5.444*side,1.584,2.187,white,0,side<0?pi:0)
   b.face(-4.571+j*1.31,10.97,4.39*side,1.111,2.093,white,0,side<0?pi:0)
   b.wind=0
  }
  for(const x of [-8.91,1.52])lifering(b,x,6.348,5.754*side,.939)
  for(const x of [-9,8.4]){
   b.ring(x,3.1,6.393*side,1.016,.344,navy,14)
   b.strut([x,4.073,6.592*side],[x,5.534,6.317*side],.105,ivory)
  }
  b.box(-1.86,9.754,4.336*side,7.771,.241,.171,gold)
  b.box(-3.546,5.62,5.306*side,13.192,.218,.244,blue)
  // Keep the open mouths under the two animated steam sources.
  b.at(-8.7,13.36,side*3.114,[0,0,.132],()=>{
   b.drum(0,0,0,1.333,8.52,rise(red),14)
   b.drum(0,.991,0,1.372,1.302,ivory,14)
   b.drum(0,3.526,0,1.46,1.513,navy,14)
   b.drum(0,2.834,0,1.487,.229,gold,14)
   b.drum(0,4.159,0,1.597,.342,navy,14)
   b.disc(0,4.343,0,1.281,0x291632,0,14,[-pi/2,0,0])
  })
 }
 // Glazed wheelhouse and an aft door towards the stern.
 for(const end of [-1,1]){
  b.at(-1.86+3.976*end,10.917,0,end*pi/2,()=>{
   for(const x of [-2.341,0,2.341]){
    b.face(x,0,.033,1.967,1.97,sea)
    b.wind=240;b.face(x,0,.066,1.967,1.97,white);b.wind=0
   }
   b.box(0,-1.181,.026,7.77,.241,.171,gold)
  })
 }
 b.at(-10.52,4.346,0,-pi/2,()=>{
  b.box(0,1.91,0,2.141,3.877,.183,wood)
  porthole(b,0,2.538,.198,.664)
  for(const x of [-3.24,3.24])porthole(b,x,2.488,.078,.862)
 })
 captain(b)
 flag(b,-1.5,13.011,0,2.146,red)
}
function paddle(b:Clay){
 b.drum(0,0,0,.864,3.414,navy,9,1,[pi/2,0,0])
 for(const side of [-1,1]){
  b.ring(0,0,side*1.27,3.994,.226,gold,24)
  b.ring(0,0,side*1.27,3.482,.248,red,20)
  for(let j=0;j<12;j++){
   const a=j*turn/12
   const q:V=[Math.sin(a)*3.735,Math.cos(a)*3.735,1.207*side]
   b.strut([0,0,1.2*side],q,.167,red,6)
   if(side===1)b.box(q[0],q[1],0,1.398,.392,2.378,j%2?red:cream,[0,0,-a])
  }
  b.drum(0,0,side*1.582,1.26,.464,red,16,1,[pi/2,0,0])
  b.disc(0,0,side*1.84,1.133,white,10,18,side>0?0:pi)
 }
}
function mooring(b:Clay){
 // Painted poles, naval rope and a life buoy.
 b.drum(0,0,0,.171,9.72,sea,7)
 for(let i=0;i<4;i++)b.drum(0,1.049+i*.944,0,.18,.425,white,7)
 b.bulb(0,4.98,0,.297,.381,.29,gold,10,6)
 b.box(0,3.461,.277,.287,.184,.726,navy)
 lifering(b,0,2.573,.572,.969)
 b.ring(0,2.573,.449,1.32,.059,0xe9ac61,24)
}
function sign(b:Clay,i:number){
 const colour=[0x2183e3,0xe73538,0x11aba8][i]
 // Shipwrights' quarter. Each pennant shows a different enamel crest.
 b.drum(0,2.793,0,.134,6.394,wood,7)
 b.strut([0,5.616,0],[-1.441,5.616,0],.116,wood)
 b.bulb(0,6.029,0,.263,.381,.272,gold,7,4)
 b.box(-.692,4.376,0,1.335,2.418,.21,colour)
 b.crest(-.699,4.661,.127,.626,[10,12,9][i])
 b.face(-.688,3.575,.137,1.296,.415,white,11)
 b.box(0,.643,0,.773,1.663,.823,shade(wood,.94))
}
export function packet(w:Diorama){
 const boat=w.part('Daffodil',float)
 const wheel=w.part('Daffodil paddle',paddle)
 w.place(boat,-12,.015,220,0,1,9)
 for(const s of [-1,1])w.place(wheel,-15.6,3.83,220+8.166*s,0,1,10)
 const ring=w.part('mooring',mooring)
 const shop=[0,1,2].map(i=>w.part('chandler'+i,b=>sign(b,i)))
 for(let j=0;j<12;j++){
  const s=1132.36+j*20.419
  if(s>1268)break
  if(w.course.edge(s,-1)!=='drop')w.at(ring,s,-w.course.at(s).width-1.614,0,1.031,.92,2)
  if(j%3!==0)w.at(shop[j%3],s+7,w.course.at(s+7).width+2.87,0,-.627,1.14,2)
 }
}
