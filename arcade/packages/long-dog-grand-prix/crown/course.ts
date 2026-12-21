import {clamp,mix,smooth} from '../../platform/math'
import {angleMix,wrap} from './drive'

export const mod=(n:number,by:number)=>((n%by)+by)%by
export interface PathPoint{
 s:number;x:number;y:number;z:number;yaw:number;tilt:number;width:number;bank:number;curve:number
}
type Knot=[x:number,z:number,height:number,halfWidth:number]
export type Site='gardens'|'market'|'woods'|'mills'|'castle'|'falls'|'harbour'|'home'
export const locations:Record<Site,string>={
 gardens:'The Royal Mile',market:'Biscuit Market',woods:'Bluebell Wood',mills:'Windmill Heights',
 castle:'Hall of Crowns',falls:'The Sky Falls',harbour:'Bell Harbour',home:'Crownpaw Gardens'
}
// The wood and pasture are a slalom with two reversing arcs. Prescribing
// compass headings at equal spacing gives predictable radii at the hairpin
// and keeps the outside verge from folding back on itself. Both ends meet
// the same position and tangent as the adjoining market and mill splines.
const headings=[30.854,-11.335,-37.758,-18.76,24.53,69.863,112.838,118.333,79.86,66.76,113.226,154.725,174.35]
 .map(a=>a*Math.PI/180)
function slalom(t:number){
 const stride=238.28282/(headings.length-1)
 let x=154,z=-155
 const run=t*(headings.length-1)
 for(let i=0;i<run;i++){
  const a=headings[i],delta=headings[i+1]-a
  const b=a+delta*Math.min(1,run-i)
  x+=stride*(Math.cos(a)-Math.cos(b))/delta
  z+=stride*(Math.sin(a)-Math.sin(b))/delta
 }
 return {x,z}
}
// The rest of the loop is a fair curve through the district landmarks.
// Use the vertical and width keys across both kinds of section.
const knots:Knot[]=[
 [0,0,16,9.5],[0,-39,16.5,9.4],[3,-70,19,9.4],[23,-107,15.1,9.4],
 [63,-123,9,8.5],[116,-128,7,7.8],[154,-155,9,8.4],[162,-205,19.8,8.8],
 [178,-248,15.2,9.6],[218,-270,11.6,9.1],[257,-250,22.7,9.5],[269,-203,30,8],
 [266,-159,27,8.3],[292,-105,37,9.4],[350,-53,40,9.9],
 [377,-4,34.4,9.5],[362,52,40,9.5],[316,89,34,9.2],[263,94,34,9.2],
 [205,94,34,9.2],[154,94,23,16],[98,94,11,16],[57,103,10,13],
 [20,154,8,9.9],[-23,190,7.1,9.3],[-62,176,7.4,9.4],
 // Dive under the high viaduct, then climb nearly a full storey per
 // quarter turn. The exit crosses the incoming pier from above.
 [-83,136,8.6,9.6],[-116,112,12.3,9.4],[-157,119,19,9],
 [-178,157,26,8.7],[-164,195,33,9],[-126,211,39,9.7],
 [-86,197,45,10.3],[-63,159,49,9.6],[-69,119,48,9.4],
 [-74,85,38,9.3],[-52,62,28,8.8],[-18,57,19,9.5],[-1.6,30,15.4,9.4]
]
function spline(a:number,b:number,c:number,d:number,v:number){
 const f=v*v
 return b+.5*((c-a)*v+(2*a-5*b+4*c-d)*f+(3*(b-c)+d-a)*f*v)
}
function interpolate(p:PathPoint,q:PathPoint,t:number,s:number):PathPoint{
 return {s,x:mix(p.x,q.x,t),y:mix(p.y,q.y,t),z:mix(p.z,q.z,t),yaw:angleMix(p.yaw,q.yaw,t),
  tilt:mix(p.tilt,q.tilt,t),width:mix(p.width,q.width,t),bank:mix(p.bank,q.bank,t),curve:mix(p.curve,q.curve,t)}
}
export const offset=(p:PathPoint,lateral=0,height=0)=>({
 x:p.x+Math.cos(p.yaw)*lateral,z:p.z+Math.sin(p.yaw)*lateral,y:p.y+Math.tan(p.bank)*lateral+height
})
export const lane=(p:PathPoint,x:number,z:number)=>Math.cos(p.yaw)*(x-p.x)+Math.sin(p.yaw)*(z-p.z)
const n=knots.length
// Both the moulded starters and their paper bursts follow the camber of
// the final bend. The spout is measured from the tilted barrel pivot.
export function cannons(course:Kingdom){
 return [3.458,14.66,33.041].flatMap(depth=>[-1,1].map(side=>{
  const p=course.at(-depth)
  const d=side*(p.width+2.34)
  return {depth,d,side,lip:offset(p,d-side*.651,3.737)}
 }))
}

// Longitudinal stations are shared by each choice. A fork is a second
// surface, never a steering spline. Progress still comes from the free XZ
// coordinates. This keeps gates, ghosts and the order of the pack comparable.
export interface Fork {
 id:'canopy'|'court';name:string;start:number;end:number;exit:1|-1
}
export const canopy:Fork={id:'canopy',name:'Canopy Run',start:133,end:262,exit:-1}
export const court:Fork={id:'court',name:'Sun Court',start:656,end:885,exit:1}
export const forks=[canopy,court] as const
type Edge='rail'|'grass'|'drop'|'spill'
export type Bounds={lo:number;hi:number}
const vergeZones=[
 // start, end, side, clear grass outside the painted line, in metres
 [48,127,1,10.8],[64,119,-1,6.2],[280,329,-1,5.6],
 [367,501,1,7.6],[393,535,-1,7.6],[507,611,1,10.1],[555,606,-1,6.5],
 [1726,1776,1,6.8]
]
export const ledges=[[1143,1210,-1],[1220,1263,-1],[1346,1464,-1],[1496,1550,-1],[1583,1660,-1]]
export const courtLedges=[717,820]
// An open exit above the street, after the arch. The other edge
// faces the shopfronts and stays railed as the canopy sweeps left.
export const spillway=[199,227]
export const edgeBreaks=[
 ...vergeZones.flatMap(([a,b])=>[a,b]),
 ...ledges.flatMap(([a,b])=>[a,b]),...forks.flatMap(f=>[f.start,f.end])
]
// Make a long clear run-off at speed, rolling into the hedges at its
// outermost edge. The road surface and grass share a tangent at the kerb.
export function turf(d:number){
 return d>0?.046*smooth(0,1,d)+.011*d*d:0
}
const phase=(s:number,f:Fork)=>Math.min(s-f.start,f.end-s)
export function ribbon(p:PathPoint,f:Fork,s=p.s){
 const inRun=s-f.start,out=f.end-s
 const edge=phase(s,f)
 const open=f.id==='court'
 const span=open?Math.sin(Math.PI*clamp(inRun/(f.end-f.start))):0
 const side=inRun<out?1:f.exit
 const split=smooth(0,open?77:34,edge)
 const width=mix((p.width-1.65)*.5,open?4.38:4.61,smooth(0,32,edge))
 const centre=(p.width+1.65)*.5*side
 if(open){
  // Sweeping outside the gallery, the inner chord loses the protection
  // of its rail before the tightest part of the turn.
  const d=mix(centre,22.34+1.1*span,split)
  return {d,width,h:-7.5*split+2.1*span**4,bank:mix(p.bank,-.20,split)}
 }
 // A skywalk above the awnings crosses the market from right to left.
 // At either end it splits the existing street exactly at the white line.
 const across=1-2*smooth(32,94,inRun)
 const d=mix(centre,7.68*across,split)
 const bank=mix(p.bank,.095*Math.sin(inRun*.082),split)
 return {d,width,h:12.9*smooth(0,42,edge),bank}
}

export type Pad={s:number;d:number;span:number;kind:'turbo'|'jump'|'sail'}
// A fast grassy apex. Drivers must still cross the grass on either side.
export const flowerPad:Pad={s:461,d:12.17,span:4.47,kind:'turbo'}
export const lip=(pad:Pad)=>pad.kind==='sail'?1.62:pad.kind==='jump'?.649:0
export const rampRun=(pad:Pad)=>pad.kind==='sail'?10.5:pad===flowerPad?9.1:6.5
export const takeoff=(pad:Pad)=>pad.s+1.5
export function rampHeight(pad:Pad,s:number){
 const t=clamp(1+(s-takeoff(pad))/rampRun(pad))
 return t*t*lip(pad)
}
export class Kingdom {
 points:PathPoint[]=[]
 marks:number[]=[]
 length=0;step=0
 launch:number
 chime:{s:number;d:number;y:number}
 pads:Pad[]=[]
 crates:number[]=[]
 posts:number[]=[]
 boundaries:number[]
 constructor(){
  const raw:PathPoint[]=[]
  let s=0
  for(let i=0;i<n;i++)for(let j=0;j<96;j++){
   const [px,pz,y,w]=knots[i].map((k,h)=>spline(knots[mod(i-1,n)][h],k,knots[(i+1)%n][h],knots[(i+2)%n][h],j/96))
   const {x,z}=i>=6&&i<11?slalom((i-6+j/96)/5):{x:px,z:pz}
   const prev=raw.at(-1)
   if(prev)s+=Math.hypot(x-prev.x,z-prev.z)
   if(j===0)this.marks.push(s)
   raw.push({s,x,y,z,width:w,yaw:0,tilt:0,bank:0,curve:0})
  }
  const end=raw.at(-1)!
  this.length=s+Math.hypot(end.x,end.z)
  raw.push({...raw[0],s:this.length})
  const size=Math.ceil(this.length/.8)
  this.step=this.length/size
  // Sample uniformly so projecting physical positions takes constant work.
  for(let i=0,j=0;i<size;i++){
   const a=i*this.step
   while(raw[j+1].s<a)j++
   const p=raw[j],q=raw[j+1]
   this.points.push(interpolate(p,q,(a-p.s)/(q.s-p.s),a))
  }
  const near=(i:number)=>this.points[mod(i,size)]
  this.points.forEach((p,i)=>{
   const a=near(i-3),b=near(i+3)
   p.yaw=Math.atan2(b.x-a.x,a.z-b.z)
   p.tilt=Math.atan2(b.y-a.y,6*this.step)
  })
  this.points.forEach((p,i)=>{
   p.curve=wrap(near(i+7).yaw-near(i-7).yaw)/(14*this.step)
   // Smooth, high outside banking on the carillon and in the meadow.
   const coil=smooth(this.marks[25],this.marks[27],p.s)*smooth(this.marks[36],this.marks[34],p.s)
   const hill=smooth(332,373,p.s)*smooth(499,458,p.s)
   const gain=4+hill*4+coil*15
   const limit=.132+hill*.104+coil*.317
   const sweep=wrap(near(i+18).yaw-near(i-18).yaw)/(36*this.step)
   p.bank=clamp(-gain*mix(p.curve,sweep,Math.max(hill,coil)),-limit,limit)
  })
  const m=this.marks
  this.launch=m[19]
  // The final blue kicker is an optional jump. The bell sits above
  // the descending road, reachable only by carrying speed over the lip.
  this.chime={s:m[34]+22.6,d:-2.77,y:49.81}
  // The elevated landing has a narrow, ground-level mail route to its
  // starboard side. Flare the wharf before the bend, then merge gently.
  for(const p of this.points){
   const u=p.s-this.launch
   p.width+=4.15*smooth(88,141,u)*smooth(190,149,u)
  }
  this.boundaries=[m[3]+20,m[6]+18,m[9]+10,m[13]+18,m[18]+10,m[21]+33,m[35]+15]
  this.pads=[
   {s:m[4]+14,d:-4.9,span:3.9,kind:'turbo'},
   {s:m[6]+31,d:-3.7,span:5.1,kind:'jump'},
   {s:m[8]+14,d:3.7,span:4.6,kind:'turbo'},
   {s:m[11]+8,d:3.18,span:6.1,kind:'sail'},
   {s:m[13]-9,d:5,span:4.7,kind:'turbo'},
   {s:m[16]+19,d:2.2,span:4.8,kind:'turbo'},
   {s:this.launch+138.5,d:14.34,span:3.785,kind:'turbo'},
   {s:m[22]+21,d:5.4,span:5.2,kind:'turbo'},
   {s:m[26]+13,d:3.45,span:5.1,kind:'turbo'},
   {s:m[30]-1,d:-3.6,span:4.9,kind:'turbo'},
   {s:m[34]-3,d:-3.71,span:4.8,kind:'jump'},
   {s:m[37]+15,d:3.6,span:4.5,kind:'turbo'},
   {s:m[15]-31,d:-2.4,span:6.4,kind:'turbo'},flowerPad
  ]
  this.crates=[m[1]+6,m[5]+2,m[8]+33,m[12]+14,m[15]+6,m[18]+12,m[23]+29,m[27]-8,m[32]-12,m[36]+4]
  this.posts=Array.from({length:24},(_,i)=>this.length*(i+1)/24)
 }
 at(s:number){
  const k=mod(s,this.length)/this.step
  const i=Math.min(this.points.length-1,Math.floor(k))
  return interpolate(this.points[i],this.points[(i+1)%this.points.length],k-i,s)
 }
 site(s:number):Site{
  const a=mod(s,this.length),b=this.boundaries
  return a<b[0]?'gardens':a<b[1]?'market':a<b[2]?'woods':a<b[3]?'mills':a<b[4]?'castle':a<b[5]?'falls':a<b[6]?'harbour':'home'
 }
 project(x:number,z:number,from:number,range=5){
  const start=Math.round(from/this.step)
  let bestDistance=Infinity,best=from
  for(let i=start-range;i<=start+range;i++){
   const a=this.points[mod(i,this.points.length)],b=this.points[mod(i+1,this.points.length)]
   const dx=b.x-a.x,dz=b.z-a.z
   const t=clamp(((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz))
   const dist=(x-a.x-dx*t)**2+(z-a.z-dz*t)**2
   if(dist<bestDistance){bestDistance=dist;best=(i+t)*this.step}
  }
  return best
 }
 nose(s:number,x:number,z:number,yaw:number){
  return this.project(x+Math.sin(yaw)*1.43,z-Math.cos(yaw)*1.43,s,6)
 }
 get windmillRamp(){return this.pads[3]}
 get bellRamp(){return this.pads[10]}
 get windmill(){return takeoff(this.windmillRamp)}
 get express(){return this.pads[6]}
 sky(s:number){
  const u=mod(s,this.length)-this.launch
  // At exact mesh joints, wrapping across a lap can move a vertex a few
  // ulps past the lip. Snap that rounding error before testing the gap.
  return Math.abs(u-Math.round(u))<1e-8?Math.round(u):u
 }
 deck(s:number){
  const u=this.sky(s)
  return u<78||u>156?0:13.6*(1-smooth(105,156,u))
 }
 fork(s:number){
  const u=mod(s,this.length)
  return forks.find(f=>u>=f.start&&u<f.end)
 }
 // At a split the main street briefly narrows. It can extend back
 // underneath the ramp as soon as there is enough headroom.
 bounds(p:PathPoint,via?:Fork):Bounds{
  const u=mod(p.s,this.length)
  const f=via??this.fork(u)
  const w=p.width
  if(!f)return {lo:-w,hi:w}
  if(via){
   const r=ribbon(p,f,u)
   return {lo:r.d-r.width,hi:r.d+r.width}
  }
  const side=u-f.start<f.end-u?1:f.exit
  const edge=phase(u,f)
  const r=ribbon(p,f,u)
  const boundary=Math.abs(r.d)-r.width-1.54
  const cut=f.id==='canopy'?mix(.11,w,smooth(21,38,edge)):
   Math.min(w,boundary)
  return {lo:side===-1?-cut:-w,hi:side===1?cut:w}
 }
 grass(s:number,side:number){
  const u=mod(s,this.length)
  for(const [a,b,k,w] of vergeZones)if(k===side&&u>=a&&u<=b)return w*smooth(0,17,Math.min(u-a,b-u))
  return 0
 }
 edge(s:number,side:number,via?:Fork):Edge{
  const u=mod(s,this.length)
  if(via===court&&u>=courtLedges[0]&&u<courtLedges[1]&&side>0)return 'drop'
  if(via===canopy&&side>0&&u>=spillway[0]&&u<spillway[1])return 'spill'
  if(via)return 'rail'
  if(this.grass(s,side)>0)return 'grass'
  if(ledges.some(([a,b,k])=>k===side&&u>=a&&u<b))return 'drop'
  return 'rail'
 }
 tower(s:number){
  const u=mod(s,this.length)
  return u>this.marks[25]&&u<this.marks[35]
 }
 surface(p:PathPoint,d:number,via?:Fork){
  if(via){
   const r=ribbon(p,via,mod(p.s,this.length))
   return p.y+r.h+Math.tan(r.bank)*d
  }
  const off=Math.abs(d)-p.width
  return this.floor(p,d)+(off>0&&this.grass(p.s,Math.sign(d))?turf(off):0)
 }
 // Derivatives include the banking transition and the length difference
 // between an inside and outside tyre. Keep the branch on the correct lap.
 grade(p:PathPoint,d:number,via?:Fork){
  const u=mod(p.s,this.length)
  const before=this.at(p.s-.55),after=this.at(p.s+.55)
  const a=this.surface(before,d,via&&u-.55>=via.start?via:undefined)
  const b=this.surface(after,d,via&&u+.55<=via.end?via:undefined)
  const rise=(b-a)/(1.1*clamp(1-p.curve*d,.32,2))
  return {rise,cross:this.surface(p,d+.5,via)-this.surface(p,d-.5,via)}
 }
 // Common surface lookup for the tyres, road mesh, decoration and the replay.
 floor(p:PathPoint,d:number,upper=false){
  const u=this.sky(p.s)
  let y=p.y+d*Math.tan(p.bank)
  if(u>=-36&&u<-16)y=mix(y,34,smooth(-36,-16,u))
  if(u>=-16&&u<=0)y=34+2.95*((u+16)/16)**1.65
  if(u>0&&u<78)return -4
  if(u>=78&&u<113)y=mix(11.6,y,smooth(83,113,u))
  if(upper)y+=this.deck(p.s)
  return y
 }
 level(s:number,d=0,upper=false){
  const p=this.at(s)
  return {...offset(p,d),y:this.floor(p,d,upper)}
 }
}
