import {Clay,cream,gold,red,white,turn,tint} from './clay'

// Brass bezel, blue well and a single sheet of reflective glass. The lens
// normal always faces out, including on the port side of a moving boat.
export function porthole(b:Clay,x:number,y:number,z:number,r:number,yaw=0){
 b.at(x,y,z,yaw,()=>{
  b.grid(12,2,(u,v)=>{
   const a=turn*u,k=v===0?1.19:v===.5?1.061:.836
   return [Math.sin(a)*k,Math.cos(a)*k,v===0?-.118:v===.5?.21:.167]
  },(_u,v)=>v===.5?0xffeb82:gold,0,[1,1,0],true)
  b.disc(0,0,.057,.931,0x123561,0,12)
  b.wind=240
  b.disc(0,0,.14,.909,white,0,12)
  b.wind=0
 },[r,r,r])
}

// Alternate sections of the same tube so the painted bands wrap around
// both faces without poking through the centre of the ring.
export function lifering(b:Clay,x:number,y:number,z:number,r:number){
 b.at(x,y,z,0,()=>{
  for(let i=0;i<8;i++){
   const band=i%2===0
   b.grid(band?2:5,6,(u,v)=>{
    const a=(i-(band?.245:.755)+u*(band?.49:1.51))*turn/8
    const f=1+.29*Math.cos(turn*v)
    return [Math.cos(a)*f,Math.sin(a)*f,.29*Math.sin(turn*v)]
   },(_u,v)=>tint(band?0xf6b481:0xb31135,band?cream:red,.764+.256*Math.sin(turn*v)))
  }
 },[r,r,r])
}
