import {Clay,Diorama,pi,turn,tint,type V} from './clay'
import {mix,smooth} from '../../packages/platform/math'

const {sin,cos,abs}=Math
// Break up the open water with one recognisable silhouette. The window
// closes as the rider passes the harbour and opens again during the climb.
function windowRock(b:Clay){
 const section=(u:number,v:number):V=>{
  const a=u*(pi+.32)-.16,t=v*turn
  const f=.82+.12*cos(6*a-1)+.12*sin(11*a+.5)+.07*sin(t*5+6*a)
  const width=13.8*f+5.9*(1-sin(a))
  const height=12.1*f+3.89*cos(a)
  return [cos(a)*(38+width*cos(t))+sin(a)*6,
   (42+height*cos(t))*sin(a)+1.9*cos(a*3+1),
   8.9*cos(a*2)+15.7*sin(t)*f]
 }
 b.grid(40,15,section,(_u,_v,p)=>tint(0x595781,0xdfb291,smooth(-6,46,p.y)),16,[11,7,0])
 b.grid(26,8,(u,v)=>{
  const [x,y,z]=section(.204+.604*u,(v-.5)*.471)
  const bloom=sin(pi*u)**.56
  return [x,y-1.77+6*bloom*sin(pi*v)**.42,z*(.94+.18*bloom)]
 },(_u,v)=>tint(0x297957,0xa7da4a,sin(pi*v)),5,[6,3,0])
}

// Weathering leaves a thin pale ledge just above the high-water mark.
function stack(b:Clay,green:boolean){
 const profile=[[1.12,-.36],[1.08,.081],[.934,.123],[.906,.32],[.937,.661],[.814,.884],[.72,.958],[.029,1]]
 function surface(u:number,v:number):V{
  const [r,y]=profile[Math.round(v*(profile.length-1))],a=turn*u
  const radius=r*(1+.072*sin(3*a+.6)+.047*cos(2*a+v)+.091*cos(5*a+v*.76))
  return [sin(a)*radius+.1*y,y*(1+.048*sin(a*4+.8)),cos(a)*radius]
 }
 b.grid(15,profile.length-1,surface,(_u,v)=>v<.22?0xffcf94:tint(0x765d80,0xe6b577,v),16,[6,3,0])
 if(green)b.grid(15,4,(u,v)=>{
  const [x,,z]=surface(u,5/7)
  return [x*(1.18-1.13*v*v)+.064*v,.78+.356*v+.027*cos(turn*3*u),z*(1.18-1.13*v*v)]
 },(_u,v)=>tint(0x377846,0xb4dc49,smooth(.11,.78,v)),5,[5,1,0])
}
function saltPine(b:Clay){
 b.strut([0,-1.73,0],[.399,2.28,0],.399,0x773e35,7,.6)
 b.strut([.39,2.28,0],[1.816,4.275,0],.257,0x773e35,7,.32)
 b.strut([.39,2.28,0],[-1.234,3.346,0],.198,0x773e35,6,.52)
 for(const [x,y,k] of [[-1.26,3.38,.72],[1.093,4.14,1],[2.43,5.21,.9]]){
  b.bulb(x,y,0,k*2.091,k*1.469,k*1.76,(_u,v)=>tint(0x0c7659,0x83cd39,smooth(.26,.91,v)),9,6,0,14)
 }
}

export function coast(w:Diorama){
 const arch=w.part('Window cape',windowRock)
 const rock=w.part('Reef',b=>stack(b,false))
 const skerry=w.part('Salt meadow',b=>stack(b,true))
 const pine=w.part('Salt pine',saltPine)
 w.place(arch,4,0,368,-.1,1,0)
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
  for(let j=0;j<(k>22?3:1);j++){
   const a=(j-.83)*.453
   w.place(pine,x+.49*a*r,k*(.927-.143*abs(a)),z+.68*abs(a)*r,tilt,mix(.49,1.83,k/38)*(1.36-.627*abs(a)),0)
  }
 }
}
