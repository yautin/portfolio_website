import {Clay,Diorama,navy,red,blue,cream,gold,teal,pi,turn,wood,oak,rise} from './clay'
import {banner,flag,span,tower} from './royal'
import {hardwood} from './land'
import {facade} from './market'
import {balloons} from './pageant'
import {rng} from '../../packages/platform/math'

import {cascade} from './springs'

function rocky(b:Clay){
 b.drum(0,14,0,14,36,rise(0xc58168),9,.837,.22,16,7,6)
 b.drum(0,28.481,0,12.983,4.67,rise(0x8ec638),9,.926,.22)
 b.bulb(0,31.4,0,12.233,2.986,12.33,rise(0x9aca4f,.44),12,7)
}
function lighthouse(b:Clay,small=false){
 b.drum(0,14,0,4.313,30.627,rise(cream),16,.642,0,6,6,5)
 for(let i=0;i<3;i++){
  b.drum(0,5+9.37*i,0,4.389-.469*i,4.062,red,16,.954)
  for(let j=0;j<6;j++)b.at(0,0,0,turn*j/6,()=>{
   b.disc(0,9+8.92*i,3.991-i*.443,.693,navy,0,12)
   b.wind=240
   b.disc(0,9+8.92*i,4.024-i*.443,.693,cream,0,12)
   b.wind=0
   b.ring(0,9+8.92*i,3.997-i*.443,.696,.106,gold,14)
  })
 }
 b.drum(0,29.67,0,3.266,1.767,navy,16,1.353)
 b.drum(0,30.556,0,4.523,.617,cream,16)
 b.glow(0,32.9,0,0xffca56,11,.51)
 b.wind=201;b.drum(0,32.862,0,1.611,4.487,0xffea76,12)
 b.wind=242;b.drum(0,32.862,0,2.536,4.482,cream,12,1,0,0,1,1,true);b.wind=0
 for(let j=0;j<12;j++)b.at(0,0,0,j*pi/6,()=>{
  b.box(0,32.97,2.598,.238,4.421,.242,navy)
  if(!small){
   b.box(0,31.538,4.111,.13,1.411,.126,0x872938)
   b.box(0,32.23,3.96,2.26,.139,.177,navy)
  }
 })
 b.drum(0,35.314,0,3.822,.693,navy,16)
 b.drum(0,37.133,0,3.849,3.538,red,16,.064)
 b.bulb(0,39.01,0,.45,.52,.454,gold,9,6)
 flag(b,0,39,0,1.84,red)
}
function ketch(b:Clay,col:number){
 function hull(u:number,v:number){
  const a=turn*u,k=.693+.406*v
  return [k*2.352*Math.sin(a)*(1-.49*Math.cos(a)),v*2.767-.799+.478*Math.cos(a*2),k*6.383*Math.cos(a)] as [number,number,number]
 }
 b.grid(26,4,hull,(_u,v)=>v>.61?col:navy)
 b.grid(26,1,(u,v)=>{const [x,y,z]=hull(u,1);return [x*v,y,z*v]},cream)
 b.drum(0,10.362,0,.143,17.41,wood,10,.541)
 b.box(0,2.714,-1.636,2.959,1.496,3.76,cream)
 for(let j=-1;j<=1;j++)for(const s of [-1,1]){
  b.disc(s*1.487,2.82,-1.718+j,.391,0x385695,0,10,pi*.5)
  b.wind=240
  b.disc(s*1.512,2.82,-1.718+j,.389,cream,0,10,s*pi*.5)
  b.wind=0
  b.ring(s*1.503,2.82,-1.718+j,.389,.053,gold,12,pi*.5)
 }
 for(const j of [-1,1]){
  b.grid(7,11,(u,v)=>{
   const f=1-.95*v
   return [f*1.664*Math.sin(u*pi),4.562+13.124*v+.875*u*(j===1?1:-1),j*(.285+5.739*f*u)]
  },(_u,v)=>v>.81||v<.12?col:cream)
  b.strut([0,4.385,0],[0,4.337+j*.793,6.452*j],.134,wood)
 }
 flag(b,0,18.282,0,1.346,col)
}
function pier(b:Clay){
 for(let i=-1;i<=1;i++){
  b.drum(0,2,-2.73*i,.388,12.361,rise(wood),9,.883)
  b.drum(0,7.802,-2.73*i,.45,.491,cream,9)
 }
 b.box(0,5.321,0,2.38,.864,8.463,0xc69768,0,3,2)
 b.box(0,4.022,0,.519,.427,8.81,oak)
 b.ring(1.08,4.391,.397,1.378,.291,0x1c283d,18,pi*.5)
}
function piles(b:Clay){
 b.box(0,.085,0,2.496,3.259,7.127,rise(0xce923b,.17))
 b.box(0,1.718,0,2.66,.189,7.236,cream)
 b.box(0,2.053,0,2.58,.425,7.116,0xe44920)
 b.drum(0,4.321,0,.171,4.475,oak,8)
 b.bulb(0,5.21,0,.512,.586,.511,0xffee85)
 b.drum(0,5.958,0,.693,.559,0xa43a20,8,.128)
}
export function harbour(w:Diorama){
 const r=rng(849)
 const rock=w.part('crag',rocky)
 const tree=w.part('harbour tree',b=>hardwood(b,2))
 const fall=w.part('waterfall',b=>cascade(b,216))
 const lantern=w.part('beacon',b=>lighthouse(b))
 const viaduct=w.part('sky bridge',b=>{
  span(b,0,-12.2,0,19.72,10,8.3,cream,0xdd9653)
  b.box(0,-1.529,0,23,.937,9.351,cream)
  b.box(0,-2.339,0,23,.231,9.498,gold)
 })
 for(const [x,z,y,k] of [[200,34,1,1.336],[168,29,.1,1.26],[135,31,.2,1.058],[101,23,2,1.54],
  [124,146,0,.87],[156,149,1,.924],[199,145,0,1.357],[219,123,1,1.021]]){
  w.place(rock,x,y,z,.0,[1.69,k,1.67],0)
  for(let j=0;j<4;j++){
   const a=j*1.973,sz=.789+r()*1.624
   w.place(tree,x+9*Math.sin(a),y+k*31,z+11*Math.cos(a),a,sz,1)
  }
 }
 for(const [x,z,h,a] of [[185,59,1.043,-.11],[156,61,1.246,.351],[131,54,.793,.38],[166,124,1.187,pi+.24],[138,124,.918,pi-.274]]){
  w.place(fall,x,0,z,a,[1.495,h,.928],0)
 }
 // Beyond the crossing the last pier carries a mountain spring.
 // The bank and rock faces sit behind the entire raised track.
 w.place(fall,-73.57,0,94,-.057,[1.11,.849,.981],0)
 w.place(rock,-53,0,94,-.4,[1.037,.706,.899],0)
 w.place(rock,-89,0,87,.7,[.814,.583,.743],0)
 for(const [x,z,h,k] of [[-46,97,20.67,1.16],[-57,99,21.79,.872],[-96,89,16.78,1.038]]){
  w.place(tree,x,h,z,0,k,1)
 }
 // The landing ledge and arched supports run alongside the safe quay.
 const landing=w.course.launch+78
 // Close the cut end of the lower viaduct with the three working arches
 // of the Royal Waterworks. Everything stays below the lowest landing.
 const locks=w.part('tide gates',b=>{
  const sand=0xffd497
  b.box(0,3.766,-4.35,36.81,15.56,6.5,0xa65a46,0,6,4)
  b.box(0,9.369,-.821,37.015,1.892,2.168,sand,0,6,4)
  b.box(0,10.431,-.629,37.032,.721,2.959,teal)
  b.box(0,10.916,-.466,37.097,.25,3.113,gold)
  b.box(0,11.331,-.713,37.144,.515,3.794,cream)
  for(const i of [-1,0,1]){
   const x=11.69*i
   b.box(x,3.863,-.619,10.713,11.14,.197,0x283858)
   for(let j=-3;j<=3;j++)b.box(x+j*1.339,3.371,-.348,.325,11.48,.421,0x177699)
   span(b,x,-2.28,.224,9.52,10.677,1.624,sand,0xd57a39)
   b.crest(x,8.707,1.301,.935,10)
  }
  for(let i=-1.5;i<2;i++){
   const x=i*11.69
   b.drum(x,2.642,1.006,1.117,9.684,0xcc7948,10,.823,0,6,2,3)
   b.drum(x,6.183,1.006,1.103,.519,teal,10)
   b.drum(x,7.457,1.006,1.181,.88,gold,10)
   b.bulb(x,8.06,1.006,.987,.931,.987,cream)
   b.drum(x,1.413,1.006,1.382,1.188,cream,12)
  }
 })
 const origin=w.course.level(landing+.019,0)
 w.place(locks,origin.x,0,origin.z,-w.course.at(landing).yaw,1,0)
 const center=landing+11.2,q=w.course.level(center,6.44,true)
 w.place(viaduct,q.x,q.y,q.z,-w.course.at(center).yaw-pi/2,[1,.85,.807],1)
 const abutment=w.part('abutment',b=>{
  b.box(0,-7.56,-.28,10.239,13.32,1.605,0xf0bb7a,0,6,2)
  for(const i of [-1,1]){
   b.box(4.847*i,-7.42,.469,.769,12.521,.866,cream)
   b.box(4.847*i,-7.314,.548,1.013,.641,1.24,gold)
  }
  b.box(0,-7.37,.463,10.4,.394,.79,gold)
  for(const i of [-1,1]){
   b.drum(i*2.423,-11.209,.723,1.261,5.163,rise(cream),10,1.22)
   b.drum(i*2.423,-9.307,.723,1.629,.891,teal,10)
   b.drum(i*2.423,-8.441,.723,1.788,.951,cream,10)
  }
  b.box(0,-1.256,0,10.614,.844,1.163,0x276fb6)
  b.box(0,-.335,0,10.552,.761,1.293,gold)
  // The route cue is on the high deck's leading face, in the pilot's
  // sightline while the road markings on top are still foreshortened.
  b.round(0,-4.493,.654,9.162,5.23,.296,.126,gold)
  b.round(0,-4.493,.798,8.692,4.843,.244,.107,0x134672)
  b.wind=201
  for(let j=0;j<2;j++){
   b.grid(2,1,(u,v)=>[(u-.5)*6.487,-6.58+1.962*j+v*.718+1.407*(1-Math.abs(2*u-1)),.962],j?cream:gold)
  }
  b.wind=0
 })
 const edge=w.course.level(landing+.36,6.48,true)
 w.place(abutment,edge.x,edge.y,edge.z,-w.course.at(landing).yaw,[.753,1,1],1)
 const belfry=w.part('fall tower',b=>tower(b,0,0,0,4.33,19.2,0x197aca))
 for(const [x,z] of [[109,56],[119,134],[208,70],[209,118]]){
  w.place(rock,x,-2,z,0,[.842,.696,.861],0)
  w.place(belfry,x,19,z,0,1,0)
 }
 for(const side of [-1,1]){
  const herald=w.part('flight sign',b=>{
   b.drum(0,6,0,.191,12.319,wood,9)
   b.bulb(0,12.321,0,.417,.46,.419,gold)
   banner(b,0,11,.317,2.586,7.414,teal)
   flag(b,0,12.533,0,1.281,red)
  })
  for(let j=0;j<3;j++)w.at(herald,919+j*18,11.674*side,0,0,1,1)
 }
 w.place(rock,-4,-7,110,.4,[1.417,.471,1.44],0)
 w.place(lantern,-4,7.79,110,.5,1.014,0)
 w.place(rock,-218,-4,116,.38,[1.55,.343,1.239],0)
 w.place(lantern,-218,6.6,116,.17,.82,0)
 const boats=[red,blue,gold,teal].map(col=>w.part('sails'+col,b=>ketch(b,col)))
 const deck=w.part('pilings',pier),lamp=w.part('lantern mooring',piles)
 const buoy=w.part('buoy',b=>{
  b.drum(0,.41,0,.846,1.942,red,10,.724)
  b.drum(0,.81,0,.823,.453,cream,10,.873)
  b.drum(0,1.753,0,.148,.99,red,8)
  b.bulb(0,2.293,0,.288,.33,.288,gold,8,5)
 })
 for(const [i,[x,z,yaw,k]] of [[-90,246,1.58,.91],[-11,275,-.52,1.12],[-61,247,.67,1.625],[38,229,-1.777,1.527],[62,152,-.904,1.527],
  [86,144,-1.591,1.16],[76,189,.43,1.9],[-103,65,.385,1.133],[-236,174,1.73,1.97],[131,194,-1.491,1.863],[-18,104,1.923,1.018],
  [-187,45,1.334,.987],[98,228,0,1.313],[-63,270,-.46,1.552],[104,186,.634,1.36],[-39,234,1,.748]].entries()){
  w.place(boats[i%4],x,.12,z,yaw,k,7)
 }
 const facades=[0,1,2,3,4].map((col,i)=>w.part('wharf'+i,b=>facade(b,col,true)))
 const pierBase=w.part('quay',b=>{
  b.box(0,-8,-4.2,15.4,15.76,16.8,0xd6ac93,0,6,2)
  b.box(0,-.59,-4.2,15.478,1.064,17.39,cream)
 })
 for(let i=0;i<20;i++){
  const s=1144+i*12.263
  if(s>1270)break
  const p=w.course.at(s)
  const d=p.width+6.63
  if(s>1201&&s<1250||s>1336&&s<1362)continue
  const height=r()>.5?.827:1.36
  w.at(pierBase,s,d,-.14,-pi/2,1,1)
  w.at(facades[i%5],s,d,-.3,-pi/2,[1.37*(1-d*p.curve),height,1.19],1)
 }
 for(let i=0;i<28;i++){
  const s=1128+i*9.39,p=w.course.at(s),q=w.course.level(s,-p.width-2.49)
  if(s>1270)break
  if(w.course.edge(s,-1)==='drop')continue
  w.at(deck,s,-p.width-(i===0?2.756:2.23),-5.623,0,1,2)
  if(i%3===1)w.at(lamp,s,-p.width-2.364,-1.339,0,1,2)
  if(i%2===0)w.place(buoy,q.x-11.99*Math.cos(p.yaw),0,q.z-11.99*Math.sin(p.yaw),0,1.17,1)
 }
 const bunch=w.part('wharf kites',b=>balloons(b,red,17))
 for(let j=0;j<3;j++)w.at(bunch,1164+j*39,13.68,.11,0,1.8,1)
}
