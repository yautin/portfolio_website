import {Euler,Matrix4,Vector3} from 'three'
import {forks,lane,offset,rampHeight,rampRun,takeoff,type Fork,type Kingdom,type PathPoint} from '../../packages/long-dog-grand-prix/crown/course'
import type {Diorama} from './clay'

const cell=6,spacing=1.25
const key=(i:number,j:number)=>i*3072+j
const margin=.03,body=.18,head=4.38,seam=.0001

function limits(c:Kingdom,p:PathPoint,via?:Fork){
 const {lo,hi}=c.bounds(p,via)
 return via?{lo,hi}:{lo:lo-c.grass(p.s,-1),hi:hi+c.grass(p.s,1)}
}

function section(c:Kingdom,p:PathPoint){
 const main=limits(c,p),fork=c.fork(p.s),other=fork?limits(c,p,fork):main
 const left=offset(p,Math.min(main.lo,other.lo)),right=offset(p,Math.max(main.hi,other.hi))
 return {p,left,right,sin:Math.sin(p.yaw),cos:Math.cos(p.yaw)}
}
type Section=ReturnType<typeof section>
type Strip={a:Section;b:Section}

/** Index the full span between each pair of consecutive road cross sections.
 * A position can lie on several strips in plan. Keep all of them, even if
 * the nearest centreline belongs to a different level of the viaduct. */
function index(c:Kingdom){
 const cells=new Map<number,Strip[]>()
 const stations=c.points.map(p=>section(c,p))
 for(let i=0;i<stations.length;i++){
  const a=stations[i],b=stations[(i+1)%stations.length],strip={a,b}
  const x=[a.left.x,a.right.x,b.left.x,b.right.x],z=[a.left.z,a.right.z,b.left.z,b.right.z]
  // Extra room for curvature and the widening of a fork between samples.
  const left=Math.floor((Math.min(...x)-1)/cell),right=Math.floor((Math.max(...x)+1)/cell)
  const front=Math.floor((Math.min(...z)-1)/cell),back=Math.floor((Math.max(...z)+1)/cell)
  for(let u=left;u<=right;u++)for(let v=front;v<=back;v++){
   const k=key(u,v)
   if(!cells.has(k))cells.set(k,[])
   cells.get(k)!.push(strip)
  }
 }
 return cells
}

const along=(a:Section,v:Vector3)=>(v.x-a.p.x)*a.sin-(v.z-a.p.z)*a.cos

// A float32 vertex on a road joint can project a few microns past it.
// Evaluate the end of each splitter on its divided side and the ends of
// the flight on their solid sides. Never move a scenery placement.
function roadJoint(c:Kingdom,s:number){
 if(Math.abs(s-c.launch)<seam)return c.launch
 if(Math.abs(s-c.launch-78)<seam)return c.launch+78
 for(const f of forks){
  if(Math.abs(s-f.start)<seam)return f.start+seam
  if(Math.abs(s-f.end)<seam)return f.end-seam
 }
 return s
}

/** Check the uncompressed placements, including the outside faces of the
 * road itself. A wall supporting one route may cut across another. */
export function inspect(d:Diorama){
 const road=d.course,near=index(road)
 const stretches=Math.max(1,Math.round(road.length/24))
 const ramps=road.pads.filter(pad=>pad.kind!=='turbo')
 const v=new Vector3(),left=new Vector3(),right=new Vector3()
 const m=new Matrix4(),e=new Euler(),vertices:Vector3[]=[]
 const names=[...d.names.keys()]
 const bad:string[]=[]
 for(const item of d.spots){
  const {i,r,k}=item
  const shape=d.parts[i],name=names[i]
  const soft=/^(barley|meadow flower|bluebud|dahlia)\d+$/.test(name)
  const mesh=name.startsWith('road ')
  m.makeRotationFromEuler(typeof r==='number'?e.set(0,r,0):e.set(...r,'YXZ')).scale(v.set(...k)).setPosition(...item.p)
  // Report a representative deep intrusion per stretch and per route.
  const hits=new Map<string,{inset:number;info:string}>()
  const checkSurface=(q:Vector3,p:PathPoint,x:number,via?:Fork)=>{
   let {lo,hi}=limits(road,p,via)
   if(x<lo+margin||x>hi-margin)return
   const u=road.sky(p.s),air=u>0&&u<78
   const grass=!via&&Math.abs(x)>p.width
   let route=via?.id??(grass?'grass':'main')
   let floor=air?0:road.surface(p,x,via)
   if(air){
    // The masonry closes the leading edge of the upper landing.
    if(q.y<18||q.y>45)return
    if((name==='abutment'||name==='sky bridge')&&u>77.05&&q.y<25.68&&x>1.03&&x<11.9)return
    route='flight'
   }else if(u>=78&&u<156){
    // The two lanes at ground level end at the raised deck's walls.
    if(x<=1.96)hi=1.96
    else if(x>=11.36){
     lo=11.36
     route='mail'
    }else{
     lo=2.34;hi=10.6
     floor=road.floor(p,x,true)
     route='skyway'
    }
   }else if(!via){
    // Straight edges joining ramp vertices chord across bends. Allow the
    // usual lateral mesh tolerance, but keep the takeoff plane precise.
    for(const pad of ramps){
     const end=takeoff(pad)
     if(p.s>=end-rampRun(pad)&&p.s<=end+(mesh?seam:0)&&Math.abs(x-pad.d)<=pad.span*.5+(mesh?margin:0))floor+=rampHeight(pad,p.s)
    }
   }
   const inset=Math.min(x-lo,hi-x),h=q.y-floor
   if(inset<margin||!air&&(h<body||h>head))return
   if(soft&&grass&&h<=1.6)return
   // Centre the first stretch on the shared finish/start line.
   const group=route+Math.round(p.s*stretches/road.length)%stretches
   if((hits.get(group)?.inset??0)>=inset)return
   const info=[name,'@',item.p.map(Math.round),p.s.toFixed(2)+'m',route,'lane',x.toFixed(2),air?'altitude':'clearance',h.toFixed(2),
    'overhang',inset.toFixed(2),'xyz',q.toArray().map(n=>n.toFixed(2))].join(' ')
   hits.set(group,{inset,info})
  }
  const check=(q:Vector3)=>{
   const strips=near.get(key(Math.floor(q.x/cell),Math.floor(q.z/cell)))
   if(!strips)return
   for(const {a,b} of strips){
    // The normal lines at the ends bracket a local station. The half-open
    // interval visits a shared joint once, including the finish seam.
    const from=along(a,q),to=along(b,q)
    if((from<0)===(to<0))continue
    const s=a.p.s+road.step*from/(from-to)
    const p=road.at(mesh?roadJoint(road,s):s),x=lane(p,q.x,q.z)
    checkSurface(q,p,x)
    const fork=road.fork(p.s)
    if(fork)checkSurface(q,p,x,fork)
   }
  }
  for(let j=0;j<shape.positions.length;j+=3){
   const q=vertices[j/3]??=new Vector3()
   check(q.fromArray(shape.positions,j).applyMatrix4(m))
  }
  const edge=(a:Vector3,b:Vector3)=>{
   const count=Math.ceil(a.distanceTo(b)/spacing)
   for(let j=1;j<count;j++)check(v.lerpVectors(a,b,j/count))
  }
  for(let j=0;j<shape.indices.length;j+=3){
   const a=vertices[shape.indices[j]],b=vertices[shape.indices[j+1]],c=vertices[shape.indices[j+2]]
   const ab=a.distanceToSquared(b),ac=a.distanceToSquared(c),bc=b.distanceToSquared(c)
   if(Math.max(ab,ac,bc)<=spacing*spacing)continue
   edge(a,b);edge(a,c);edge(b,c)
   // Broad triangles can straddle the entire lane with all three edges clear.
   const longest=Math.max(ab,ac,bc)
   const rows=Math.ceil(Math.sqrt(Math.max(0,ab*ac-((ab+ac-bc)*.5)**2)/longest)/spacing)
   if(rows<2)continue
   const [base,end,tip]=longest===ab?[a,b,c]:longest===bc?[b,c,a]:[a,c,b]
   for(let n=1;n<rows;n++){
    left.lerpVectors(base,tip,n/rows)
    right.lerpVectors(end,tip,n/rows)
    edge(left,right)
   }
  }
  for(const hit of hits.values())bad.push(hit.info)
 }
 console.log(bad.length+' kart clearance flags')
 if(bad.length)console.log(bad.join('\n'))
 return bad
}
