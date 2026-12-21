import {Clay,Diorama,pi,turn,tint,type V} from './clay'
import {lathe} from './foliage'
import {mix,smooth} from '../../packages/platform/math'

const {sin,cos,abs}=Math

// Wind-cut sandstone. A broad foot, a shallow incision in the warm rock and
// overhanging turf all share the same rim, even on the small offshore stacks.
function outcrop(b:Clay,n:number,seed:number,shape:'stack'|'spur'|'reef'='stack'){
 const green=shape!=='reef',spur=shape==='spur'
 const wall=spur?[[.57,-.25],[.724,.166],[.986,.58],[.772,.814]]:
  green?[[1.09,-.38],[1.065,.043],[.95,.107],[.871,.35],[.89,.45],[.81,.49],[.828,.73],[.772,.814]]:
  [[1.09,-.36],[1.04,.18],[.883,.46],[.82,.74],[.638,.93],[.302,1],[0,1.03]]
 const cap=[[.772,.814],[.843,.843],[.886,.895],[.843,.963],[.606,1.014],[0,1.046]]
 function form(a:number,v:number,p:number[][]):V{
  const [r,y]=p[Math.round(v*(p.length-1))]
  const flutes=.065*sin(3*a+seed)+.058*cos(5*a+seed+1.37*y)+.039*sin(7*a-2*y)
  const width=r*(1+(.43+.57*smooth(.06,.51,y))*(flutes+.06*cos(2*a+4.2*y)))
  const tilt=.053*sin(2*a+seed+.81*y)+.033*cos(4*a-1.18*y)-.027*cos(a)
  return [width*sin(a)+.063*y,y+tilt*r*(.22+.71*smooth(0,.24,y)),width*cos(a)-.083*y]
 }
 const warmth=spur?[.07,.39,.762,.583]:[.05,.79,.43,.45,.886,.4,.877,.533]
 lathe(b,n,wall.length-1,(a,v)=>form(a,v,wall),
  (a,v)=>tint(0x624f74,0xffbc83,(green?warmth[Math.round(v*(wall.length-1))]:v)+.093*cos(3*a+seed)),16,[5,3,0])
 if(green)lathe(b,n,cap.length-1,(a,v)=>form(a,v,cap),
  (a,v)=>tint(0x1c654d,0xbada44,smooth(.09,.83,v+.076*cos(4*a+seed))),5,[5,1,0])
}

export function crag(b:Clay){
 b.at(0,0,0,0,()=>outcrop(b,15,1.68),[13.36,32.61,13.12])
 // Unequal shoulders break the tall faces. The crowns tuck into the main
 // rock, leaving a rounded patch of grass at either end of the fault.
 b.at(-9.76,0,1.24,.63,()=>outcrop(b,9,.332,'spur'),[6.18,22.17,6.72])
 b.at(7.018,0,8.266,-.34,()=>outcrop(b,9,2.27,'spur'),[6.98,12.16,5.72])
}

// Follow the arch with a separate strip of turf. It wraps over both
// shoulders and turns under at the lip instead of ending on a cut plane.
function windowRock(b:Clay){
 const section=(u:number,t:number,turf=0):V=>{
  const a=u*(pi+.54)-.27
  const f=1+.061*sin(6*a-.51)+.047*cos(11*a+.5)+.033*sin(t*5+6*a)
  const width=(13.4+5.7*(1-sin(a)))*f,depth=(15.2+3.6*cos(2*a))*f
  const p=cos(t),edge=sin(t)
  return [cos(a)*(38+width*p)+sin(a)*5.8,
   (41+(11.88+2.3*cos(a))*f*p)*sin(a)+1.41*cos(a*3+1)+turf,
   7.7*cos(a*2)+edge*(depth+.52*turf)]
 }
 b.grid(34,14,(u,v)=>section(u,v*turn),(_u,v,p)=>{
  const side=cos(turn*v)
  return tint(0x59517d,0xffbf8b,.11+.734*smooth(-5,51,p.y)+.178*side)
 },16,[11,6,0])
 b.grid(24,8,(u,v)=>{
  const start=.11+.025*cos(v*turn)
  const x=start+u*(1-2*start),t=(v-.5)*2.36
  return section(x,t,6.19*(sin(pi*u)*sin(pi*v))**.36-1.59)
 },(u,v)=>tint(0x15624d,0xbde04a,smooth(.04,.79,sin(pi*v)*sin(pi*u)**.29)),5,[7,3,0])
}
function saltPine(b:Clay){
 b.strut([0,-1.73,0],[.399,2.28,0],.399,0x773e35,7,.6)
 b.strut([.39,2.28,0],[1.816,4.275,0],.257,0x773e35,7,.32)
 b.strut([.39,2.28,0],[-1.234,3.346,0],.198,0x773e35,6,.52)
 for(const [x,y,k] of [[-1.26,3.38,.72],[1.093,4.14,1],[2.43,5.21,.9]]){
  b.bulb(x,y,0,k*2.36,k*1.359,k*1.76,(_u,v)=>tint(0x096451,0x98d93b,smooth(.26,.91,v)),9,5,[0,0,.131],14)
 }
}

export function coast(w:Diorama){
 const arch=w.part('Window cape',windowRock)
 const rock=w.part('Reef',b=>outcrop(b,11,.83,'reef'))
 const skerry=w.part('Salt meadow',b=>outcrop(b,14,2.67))
 const pine=w.part('Salt pine',saltPine)
 w.place(arch,4,0,368,-.1,1,0)
 for(const [x,y,k] of [[-16,48,1.42],[-11,51,2.42],[-2,54,1.26]]){
  w.place(pine,x,y,359,-.344,k,0)
 }
 for(const [x,z,r,k,tilt] of [
  [-45,375,23,24,-.35],[-64,364,13,11,-.81],[42,376,28,34,.36],[63,365,18,19,.418],
  [-256,260,31,40,.36],[-231,266,25,15,.72],
  [-255,77,39,30,-.149],[-256,99,15,16,.68],[-235,114,7,4,.12],
  [-164,-5,24,33,-.58],[-150,13,14,13,.449],[-150,-29,23,28,.081],[-175,11,14,7,.72],
  [-128,-50,11,8,.56],[-110,35,8.38,5.59,-.31]
 ]){
  w.place(skerry,x,-.62,z,tilt,[r,k,r*.81],0)
  w.place(rock,x+.64*r,-.69,z+.84*r,tilt,[r*.54,k*.284,r*.45],0)
  w.place(rock,x+1.32*r,-.406,z+.64*r,tilt,[r*.243,k*.14,r*.23],0)
  // The small reefs tucked behind the cape and beneath the headland
  // sit below the adjoining rock. Keep their silhouettes bare.
  if(x===63||k<5)continue
  for(let j=0;j<(k>22?3:1);j++){
   const a=(j-.83)*.453
   w.place(pine,x+.49*a*r,k*(1.018-.049*abs(a))-.48,z+.68*abs(a)*r,tilt,mix(.49,1.83,k/38)*(1.36-.627*abs(a)),0)
  }
 }
}
