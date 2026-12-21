import {Clay,Diorama,wood,red,blue,navy,gold,cream,white,pi,turn,shade,rise,type V} from './clay'
import {flag} from './royal'

const tangerine=0xf9731e,ivory=0xffecca,sea=0x005689

function float(b:Clay){
 // The bow of the duck ferry is part of the hull casting.
 const hull=(u:number,v:number):V=>{
  const a=turn*u,w=.763+.238*v
  return [18*w*Math.sin(a),v*6-1.8+(1.32*v+.42)*Math.pow(Math.sin(a),8),7.32*w*Math.cos(a)]
 }
 b.grid(50,11,hull,(_u,v)=>v<.38?navy:v<.52?red:v<.62?ivory:blue)
 b.bulb(0,4,0,17.83,.72,7.381,rise(wood),30,7)
 for(let j=0;j<32;j++){
  const u=j/32
  const a=hull(u,1),c=hull(u+1/32,1)
  const s:V=[a[0],a[1]+1.36,a[2]],e:V=[c[0],c[1]+1.36,c[2]]
  b.strut(a,s,.128,cream)
  b.strut(s,e,.126,cream)
 }
 b.round(-3.63,6.69,0,13.75,4.54,10.59,.51,ivory)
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
  for(let i=0;i<2;i++){
   b.ring(i?-8.91:1.52,6.298,5.736*side,1.011,.249,red,14)
   for(let k=0;k<4;k++)b.bulb((i?-8.91:1.52)+Math.sin(k*pi/2),6.298+Math.cos(k*pi/2),5.736*side,.31,.335,.294,cream,6,4)
  }
  for(const x of [-9,8.4])b.ring(x,3.1,6.393*side,1.016,.344,navy,12)
  b.drum(-8.7,13.36,side*3.114,1.333,8.613,rise(red),13,1,[-.016,0,.132])
  for(const [h,col] of [[14.3,ivory],[16.923,navy]]){
   b.drum(-8.7-(h-13.36)*.13,h,side*3.114,1.493,1.464,col,13,1,[0,0,.132])
  }
 }
 // Sun-yellow figurehead in a sailor cap.
 b.bulb(11.54,8.24,0,5.721,5.43,5.91,rise(gold,.31),18,12)
 b.bulb(14.652,10.337,0,6.345,6.89,6.508,rise(0xffd832),23,15)
 b.bulb(20.21,8.25,0,3.191,1.304,3.988,tangerine,16,8)
 b.bulb(20.287,8.748,0,3.04,.912,3.831,0xff9944,16,8)
 for(const s of [-1,1]){
  b.bulb(18.165,11.821,4.973*s,1.021,1.282,.602,navy,12,8,[0,s*.545,0])
  b.bulb(18.733,12.255,5.343*s,.277,.277,.277,white,7,5)
  b.bulb(16.858,9.44,6.093*s,1.166,.619,.251,0xf68851,10,7,[0,s*.39,0])
 }
 b.at(13.534,16.714,0,[.096,0,.169],()=>{
  b.drum(0,0,0,4.68,1.815,navy,20)
  b.bulb(1.62,-.567,0,5.026,.318,4.312,navy,19,7)
  b.bulb(0,1.112,0,5.535,1.453,5.761,white,19,8)
  b.crest(.227,.098,-4.722,.855,12,pi)
 })
 flag(b,-1.5,13.011,0,2.146,red)
}
function paddle(b:Clay){
 b.drum(0,0,0,.864,3.892,navy,9,1,[pi/2,0,0])
 for(const side of [-1,1]){
  b.ring(0,0,side*1.27,3.994,.226,gold,22)
  b.ring(0,0,side*1.27,3.482,.248,red,20)
  for(let j=0;j<12;j++){
   const a=j*turn/12
   const q:V=[Math.sin(a)*3.735,Math.cos(a)*3.735,1.207*side]
   b.strut([0,0,1.2*side],q,.167,red,6)
   if(side===1)b.box(q[0],q[1],0,1.398,.392,2.378,j%2?red:cream,[0,0,-a])
  }
  b.crest(0,0,side*1.88,1.252,10,side>0?0:pi)
 }
}
function mooring(b:Clay){
 // Painted poles, naval rope and a life buoy.
 b.drum(0,0,0,.171,9.72,sea,7)
 for(let i=0;i<4;i++)b.drum(0,1.049+i*.944,0,.18,.425,white,7)
 b.bulb(0,4.98,0,.297,.418,.29,gold,8,5)
 b.ring(0,2.573,.254,.969,.297,red,20)
 for(let i=0;i<4;i++){
  const a=i*pi/2
  b.bulb(.976*Math.cos(a),2.573+.976*Math.sin(a),.254,.318,.323,.315,cream,6,4)
 }
 b.ring(0,2.573,.195,1.312,.048,wood,16)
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
