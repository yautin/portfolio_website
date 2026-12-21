import {lengthOf} from './grid'
import {mix} from '../platform/math'

export const mod=(x:number,l:number)=>((x%l)+l)%l
type Knot=[number,number]
const sunsetBay:Knot[]=[[0,0],[0,48],[22,84],[64,90],[110,58],[144,52],[167,18],[152,-34],[106,-53],[59,-39],[22,-51],[0,-33]]
function cubic(p:number,q:number,r:number,s:number,t:number){
 return q+.5*t*((r-p)+t*((2*p-5*q+4*r-s)+t*(-p+3*q-3*r+s)))
}
export type Point={x:number;y:number;z:number;angle:number;bank:number}
export type Ramp=[number,number,number]
export const moving=[1,3,5,7,9,11,14,15]
export const hazardX=(t:number,id:number)=>8.4*Math.sin(t*(.98+(id%4)*.13)+id)
export class Course {
 length:number
 points:Point[]=[]
 boxes:number[]=[]
 islands:number[]=[]
 ramps:Ramp[]=[]
 hoops:Knot[]=[]
 feature:number
 shortcut:number
 inside=1
 constructor(public id:number){
  this.length=lengthOf(id)
  this.feature=Math.round(this.length*.34)
  const knots=route(id), n=knots.length
  const samples: {x:number;z:number;d:number}[]=[]
  let distance=0
  for(let i=0;i<=n*100;i++){
   const j=Math.floor(i/100),t=i%100/100
   const at=(k:number)=>knots[mod(j+k,n)]
   const coord=(k:number)=>cubic(at(-1)[k],at(0)[k],at(1)[k],at(2)[k],t)
   const x=coord(0),z=-coord(1)
   if(i)distance+=Math.hypot(x-samples[i-1].x,z-samples[i-1].z)
   samples.push({x,z,d:distance})
  }
  const scale=this.length/distance
  let j=1
  for(let i=0;i<this.length*2;i++){
   const d=i*.5/scale
   while(samples[j].d<d)j++
   const a=samples[j-1],b=samples[j],t=(d-a.d)/(b.d-a.d)
   this.points.push({x:scale*mix(a.x,b.x,t),z:scale*mix(a.z,b.z,t),y:0,angle:0,bank:0})
  }
  // Low-pass the closed line in metres. Tight bends must still leave a
  // positive inner radius for the kerb, verge and camera. Resample by arc.
  const size=this.points.length
  const smooth=(axis:'x'|'z')=>{
   let values=this.points.map(p=>p[axis])
   for(let pass=0;pass<3;pass++){
    let sum=0
    const radius=[7,9,14,15].includes(id)?60:43
    for(let i=-radius;i<=radius;i++)sum+=values[mod(i,size)]
    values=values.map((_,i)=>{
     const v=sum/(radius*2+1)
     sum+=values[mod(i+radius+1,size)]-values[mod(i-radius,size)]
     return v
    })
   }
   return values
  }
  const x=smooth('x'),z=smooth('z'),arc=[0]
  for(let i=0;i<size;i++)arc.push(arc[i]+Math.hypot(x[(i+1)%size]-x[i],z[(i+1)%size]-z[i]))
  const factor=this.length/arc[size]
  j=1
  for(let i=0;i<size;i++){
   const d=i*.5/factor
   while(arc[j]<d)j++
   const t=(d-arc[j-1])/(arc[j]-arc[j-1])
   this.points[i].x=mix(x[j-1],x[j%size],t)*factor
   this.points[i].z=mix(z[j-1],z[j%size],t)*factor
  }
  for(let i=0;i<this.points.length;i++){
   const p=this.points[i],a=this.points[mod(i-3,this.points.length)],b=this.points[(i+3)%this.points.length]
   p.angle=Math.atan2(b.x-a.x,a.z-b.z)
   const f=Math.PI*i/this.length
   // The grid sits on a crest. The vertical profile closes with the spline.
   const h=[19,23,17,11,20,14,27,25,31,13,25,19,21,33,11,23][id]
   p.y=58+h*Math.cos(f)+(5+id%4)*Math.sin(3*f+id)+4*Math.cos(5*f)
  }
  this.points.forEach((p,i)=>{
   p.bank=-Math.max(-.115,Math.min(.115,this.turn(i/2,7)*.245))
  })
  const at=(f:number)=>Math.round(f*this.length/4)*4
  this.boxes=[.12,.395,.64,.89].map(at)
  this.islands=[at(.25+.011*(id%5)),at(.73+.009*(id%4))]
  this.shortcut=at(.524+.012*(id%4))
  this.feature=at(.457)
  this.inside=this.turn(this.shortcut+10,22)<0?-1:1
  this.ramps=[[at(.17),id%2?6:-6,4.6],[this.shortcut,this.inside*7,4.1],[at(.82),id%3===0?4:-3,5.4]]
  this.hoops=this.ramps.map(([s,x],i)=>[s+([8,13].includes(id)?24:16),x+(i===1?0:i===2?2:-1)])
 }
 width(s:number){
  const f=mod(s,this.length)
  const split=Math.max(0,...this.islands.map(i=>1-Math.abs(f-i)/53))
  return 11.1+2.5*Math.sin(Math.PI*f*4/this.length+this.id)**2+5*split
 }
 // The outer lanes take the longer arc. The narrow line is guarded by the jump.
 fork(s:number){
  const v=(mod(s,this.length)-this.shortcut)/49
  return v>0&&v<1?Math.sin(Math.PI*v)**2:0
 }
 at(s:number,x=0):Point{
  if(this.shortcut)x-=this.inside*this.fork(s)*4*Math.max(0,Math.min(1,(6-x*this.inside)/9))
  const f=mod(s*2,this.points.length),i=Math.floor(f)
  const a=this.points[i],b=this.points[(i+1)%this.points.length],t=f-i
  const angle=a.angle+Math.atan2(Math.sin(b.angle-a.angle),Math.cos(b.angle-a.angle))*t
  const bank=mix(a.bank,b.bank,t)
  return {x:mix(a.x,b.x,t)+Math.cos(angle)*x*Math.cos(bank),z:mix(a.z,b.z,t)+Math.sin(angle)*x*Math.cos(bank),angle,y:mix(a.y,b.y,t)+x*Math.sin(bank),bank}
 }
 turn(s:number,span=7){
  const angle=this.at(s+span).angle-this.at(s-span).angle
  return Math.atan2(Math.sin(angle),Math.cos(angle))
 }
}
function route(id:number):Knot[]{
 const lines:Knot[][]=[
  sunsetBay,
  [[0,0],[0,50],[33,78],[62,56],[98,86],[143,72],[152,32],[103,5],[83,-47],[43,-66],[3,-43]],
  [[0,0],[0,58],[30,88],[118,88],[148,60],[144,18],[106,-2],[99,-45],[50,-66],[6,-43]],
  [[0,0],[0,47],[45,76],[93,75],[123,41],[164,30],[163,-26],[120,-48],[86,-31],[59,-4],[17,-28]],
  [[0,0],[0,40],[26,66],[92,53],[140,85],[174,53],[148,2],[83,-13],[60,-49],[22,-49]],
  [[0,0],[0,48],[32,87],[65,60],[90,27],[131,62],[162,37],[141,-12],[88,-18],[51,-52],[2,-38]],
  [[0,0],[0,62],[36,89],[72,84],[95,45],[143,47],[163,14],[147,-21],[97,-22],[72,-63],[19,-50]],
  [[0,0],[0,38],[23,64],[63,40],[106,70],[153,53],[164,-2],[131,-49],[83,-53],[74,-14],[38,-22],[0,-43]],
  [[0,0],[0,58],[36,76],[72,63],[105,85],[146,61],[126,21],[159,-17],[127,-57],[74,-33],[33,-60],[0,-38]],
  [[0,0],[0,52],[42,64],[68,32],[90,66],[126,54],[158,8],[115,-17],[112,-60],[56,-61],[27,-29],[0,-25]],
  [[0,0],[0,57],[40,80],[85,55],[133,76],[157,30],[126,-22],[87,-48],[46,-24],[10,-45]],
  [[0,0],[0,53],[49,74],[92,43],[117,72],[159,47],[142,8],[156,-29],[123,-56],[77,-30],[37,-55],[0,-39]],
  [[0,0],[0,61],[27,96],[56,83],[67,42],[112,61],[155,42],[138,-6],[77,-54],[22,-42]],
  [[0,0],[0,42],[41,79],[94,88],[129,51],[101,16],[146,-21],[108,-64],[63,-34],[22,-55]],
  [[0,0],[0,58],[54,81],[114,74],[160,38],[143,-15],[106,-49],[76,-49],[51,-13],[23,-29],[0,-31]],
  [[0,0],[0,49],[35,94],[79,53],[130,93],[161,36],[124,-7],[144,-54],[95,-54],[54,-25],[21,-58],[0,-35]],
 ]
 return lines[id]||sunsetBay
}
