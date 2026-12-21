import {Clay,Diorama,navy,red,blue,cream,gold,teal,pi,turn,wood,oak,rise,tint,white,type V} from './clay'
import {banner,flag,span,tower} from './royal'
import {hardwood} from './land'
import {facade} from './market'
import {balloons} from './pageant'
import {rng} from '../../packages/platform/math'
import {cascade} from './springs'
import {crag} from './coast'
import {lathe} from './foliage'
import {porthole} from './rigging'

const {sin,cos}=Math
function lighthouse(b:Clay){
 const radius=(y:number)=>4.48-.046*y
 b.drum(0,1.12,0,5.33,4.73,rise(0xb26247),16,.918,0,6,6,1)
 b.drum(0,3.29,0,5.032,.799,navy,16)
 b.drum(0,3.733,0,4.995,.414,gold,16)
 for(let i=0;i<3;i++){
  const y=3.9+8.49*i
  b.drum(0,y+2.086,0,radius(y),4.172,rise(red,.18),18,radius(y+4.172)/radius(y))
  b.drum(0,y+4.12,0,radius(y+4.12)+.087,.229,0xf58a45,18)
  b.drum(0,y+6.331,0,radius(y+4.17),4.322,rise(0xfff9de,.12),18,radius(y+8.49)/radius(y+4.17))
  for(let j=0;j<4;j++)b.at(0,0,0,turn*j/4,()=>{
   porthole(b,0,y+6.284,radius(y+6.284)+.072,.877)
  })
 }
 // Turned corbels carry the gallery and its continuous brass handrail.
 b.drum(0,29.64,0,3.316,1.61,navy,18,1.36)
 b.drum(0,29.437,0,4.156,.224,gold,18)
 b.drum(0,30.453,0,4.667,.602,cream,18)
 b.drum(0,30.819,0,4.733,.233,red,18)
 b.glow(0,32.9,0,0xffca56,11,.51)
 b.wind=201
 lathe(b,12,8,(a,v)=>{
  const r=1.6+.277*cos(8*pi*v)
  return [r*sin(a),30.713+4.56*v,r*cos(a)]
 },(_a,v)=>tint(0xff9236,0xffff9a,.5+.5*cos(8*pi*v)))
 b.wind=242;b.drum(0,32.862,0,2.536,4.482,cream,12,1,0,0,1,1,true);b.wind=0
 for(let j=0;j<12;j++)b.at(0,0,0,j*pi/6,()=>{
  b.box(0,32.97,2.598,.21,4.421,.206,navy)
  b.box(0,31.538,4.258,.148,1.411,.14,navy)
  b.at(0,0,0,pi/12,()=>b.box(0,32.23,4.113,2.28,.156,.177,gold))
 })
 b.drum(0,35.314,0,3.822,.693,navy,18)
 b.drum(0,35.626,0,3.898,.221,gold,18)
 lathe(b,18,5,(a,v)=>{
  const r=3.91*(1-v)**1.66
  return [r*sin(a),35.721+3.73*v,r*cos(a)]
 },(_a,v)=>tint(0xb11b39,0xff4d28,.24+v))
 b.bulb(0,38.994,0,.52,.608,.521,gold,9,5)
 flag(b,0,39,0,1.84,red)
}
function ketch(b:Clay,col:number){
 // Paint the strakes in separate pieces to keep their edges crisp at speed.
 function hull(u:number,v:number):V{
  const a=turn*u,k=.732+.37*v
  return [k*2.352*sin(a)*(1-.447*cos(a)),v*3.147-1.163+.437*v*cos(a*2),k*6.383*cos(a)]
 }
 for(const [lo,hi,paint] of [[0,.51,navy],[.51,.57,cream],[.57,.92,col],[.92,.971,gold],[.971,1,wood]]){
  b.grid(20,1,(u,v)=>hull(u,lo+(hi-lo)*v),rise(paint,.087))
 }
 b.grid(20,1,(u,v)=>{const [x,y,z]=hull(u,1);return [x*(1-v),y+(1.71-y)*v,z*(1-v)]},0xf4c277)
 b.drum(0,10.22,0,.131,17.41,wood,8,.57)
 b.box(0,2.685,-1.636,2.981,1.687,3.81,cream)
 b.box(0,3.543,-1.636,3.24,.267,4.171,col)
 b.box(0,3.369,-1.636,3.133,.107,4.029,wood)
 for(let j=-1;j<=1;j++)for(const s of [-1,1]){
  porthole(b,s*1.511,2.709,-1.718+j,.373,s*pi*.5)
 }
 for(const side of [-1,1]){
  const main=side<0,span=main?5.927:5.684,height=main?13.11:10.921
  const width=(v:number)=>span*(1-.977*Math.pow(v,main?1.11:1))
  const sail=(u:number,v:number):V=>{
   const breadth=width(v)
   const belly=breadth*.279*sin(pi*u)*(.691+.37*sin(v*pi))
   return [belly,4.48+height*v+u*(1-v)*(main?-.272:.807),side*(.184+breadth*u)]
  }
  for(const [lo,hi,paint,rows] of [[0,.119,col,1],[.119,.158,gold,1],[.158,.782,cream,5],[.782,1,col,2]]){
   b.grid(6,rows,(u,v)=>sail(u,lo+(hi-lo)*v),
    (u,v)=>tint(paint,white,.19*sin(pi*u)*sin(v*pi)),0,[1,1,0],side>0)
  }
  if(main){
   // A two-tone compass rose sewn to each side of the curved mainsail.
   for(const face of [-1,1]){
    b.grid(16,1,(u,v)=>{
     const a=turn*u,r=v*(Math.round(u*16)%2?.308:.837+.163*cos(4*a))
     const t=.397+r*.101*cos(a)
     const p=sail((1.817+r*1.093*sin(a))/width(t),t)
     p[0]+=.087*face-.03
     return p
    },(_u,v)=>v===0?gold:col===gold?0xe96020:col,0,[1,1,0],face<0)
   }
  }
  b.strut([0,4.339,0],[0,main?4.059:5.214,6.411*side],.114,wood)
  b.strut([0,main?17.68:15.45,0],[0,2.347,6.963*side],.045,cream,4)
 }
 flag(b,0,17.708,0,1.217,col)
}
function pier(b:Clay){
 for(let i=-1;i<=1;i++){
  const z=-2.73*i
  b.drum(0,2,z,.407,12.361,rise(wood),9,.904)
  b.drum(0,7.62,z,.459,.698,cream,9)
  b.drum(0,8.015,z,.507,.203,navy,9)
  b.drum(0,8.228,z,.438,.274,gold,9,.309)
  b.drum(0,6.41,z,.438,.373,0xd79053,9)
  if(i<1){
   const rope=(u:number):V=>[0,6.421-.453*sin(pi*u),z-2.73*u]
   for(let k=0;k<3;k++)b.strut(rope(k/3),rope((k+1)/3),.092,0xffd389,4)
  }
 }
 b.box(0,5.321,0,2.38,.864,8.463,0xc69768,0,3,2)
 b.box(0,4.58,0,1.988,.625,8.63,wood)
 b.box(0,4.122,0,.819,.427,8.81,oak)
 b.ring(-1.386,4.111,.397,1.198,.308,0x172946,16,pi*.5)
 for(const z of [-.368,1.162])b.strut([-1.489,5.032,z],[-1.082,5.774,z],.099,0xeaba6e,5)
}
function piles(b:Clay){
 b.box(0,.543,0,2.496,2.34,7.127,rise(wood))
 b.box(0,1.53,0,2.561,.57,7.194,navy)
 b.box(0,1.808,0,2.66,.219,7.236,cream)
 b.box(0,2.073,0,2.58,.367,7.116,0xe44920)
 b.drum(0,3.388,0,.19,2.33,oak,8)
 b.drum(0,4.542,0,.697,.22,navy,8)
 b.wind=201;b.drum(0,5.226,0,.512,1.143,0xffef7f,8,1.13);b.wind=0
 for(let j=0;j<4;j++)b.at(0,0,0,.5*pi*j,()=>b.box(0,5.181,.555,.083,1.195,.092,wood))
 b.drum(0,5.833,0,.756,.216,gold,8)
 b.drum(0,6.138,0,.693,.559,red,8,.128)
 b.bulb(0,6.464,0,.151,.219,.151,gold,6,4)
}
export function harbour(w:Diorama){
 const r=rng(849)
 const rock=w.part('crag',crag)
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
  w.place(rock,x,y,z,x*.079,[1.69,k,1.67],0)
  for(let j=0;j<4;j++){
   const a=j*1.973,sz=.789+r()*1.624
   w.place(tree,x+9*Math.sin(a),y+k*32.32,z+11*Math.cos(a),a,sz,1)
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
 for(const [x,z,h,k] of [[-46,97,22.19,1.16],[-57,99,22.94,.872],[-96,89,17.94,1.038]]){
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
 for(const [x,z,base] of [[109,56,20.62],[119,134,26.81],[208,70,20.62],[209,118,32.66]]){
  w.place(rock,x,-2,z,x*.094,[.842,.696,.861],0)
  w.place(belfry,x,base,z,0,1,0)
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
