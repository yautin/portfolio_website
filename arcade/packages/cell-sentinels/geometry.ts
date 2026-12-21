/** All simulation distances and inputs are expressed on this ground plane. */
export type Vec={x:number;y:number}
export type Lane='upper'|'lower'
export const lanes=['upper','lower'] as const
export const width=1200, height=810, rim=42, epsilon=1e-6
export const inspectionWidth=176
export const pump={x:1127,y:405,radius:56}
export const dist=(a:Vec,b:Vec)=>Math.hypot(a.x-b.x,a.y-b.y)
export const lerp=(a:Vec,b:Vec,t:number):Vec=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t})
export const point=(v:Vec):Vec=>({x:v.x,y:v.y})
export const clamp=(n:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,n))
const midpoint=(a:Vec,b:Vec)=>lerp(a,b,.5)
export const fraction=(p:Vec,a:Vec,b:Vec)=>{
  const dx=b.x-a.x, dy=b.y-a.y
  return clamp(((p.x-a.x)*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy||1),0,1)
}
export function segmentDistance(p:Vec,a:Vec,b:Vec){
  const t=fraction(p,a,b)
  return Math.hypot(p.x-a.x-t*(b.x-a.x),p.y-a.y-t*(b.y-a.y))
}

type Node = Vec & {d:number}
type Curve=[number,number,number,number,number,number]
// The entire Bezier is inside its control hull. Both controls within .22
// of the finite chord therefore bound the centreline error by .22 units.
function flatten(out:Node[],a:Vec,b:Vec,c:Vec,d:Vec){
  if(Math.max(segmentDistance(b,a,d),segmentDistance(c,a,d))<=.22){
    out.push({...d,d:out.at(-1)!.d+dist(a,d)})
    return
  }
  const ab=midpoint(a,b),bc=midpoint(b,c),cd=midpoint(c,d)
  const abc=midpoint(ab,bc),bcd=midpoint(bc,cd),m=midpoint(abc,bcd)
  flatten(out,a,ab,abc,m)
  flatten(out,m,bcd,cd,d)
}
function edge(a:Vec,curves:Curve[]){
  const points:Node[]=[{...a,d:0}], bends:number[]=[]
  for(const [bx,by,cx,cy,x,y] of curves){
    flatten(points,points.at(-1)!,{x:bx,y:by},{x:cx,y:cy},{x,y})
    bends.push(points.at(-1)!.d)
  }
  return {points,bends,length:points.at(-1)!.d}
}
const start={x:188,y:405}, join={x:1008,y:405}
const inlet=edge({x:0,y:405},[[62,405,124,405,start.x,start.y]])
const upper=edge(start,[
  [243,405,195,164,328,164],
  [355,164,377,164,405,164],
  [529,164,436,333,577,333],
  [597,333,614,333,632,333],
  [781,333,678,143,819,143],
  [971,143,916,405,join.x,join.y],
])
const lower=edge(start,[
  [259,405,140,684,317,684],
  [343,684,360,684,384,684],
  [525,684,422,500,569,500],
  [590,500,613,500,634,500],
  [770,500,683,695,813,695],
  [824,695,848,695,862,695],
  [1003,695,901,405,join.x,join.y],
])
const trunk=edge(join,[[1048,405,1086,405,pump.x,pump.y]])
export const edges=[inlet,upper,lower,trunk]
export const fork=inlet.length
export const gateDistance=fork+82
function route(branch:ReturnType<typeof edge>){
  const merge=fork+branch.length
  return {
    points:[...inlet.points,...branch.points.slice(1).map(p=>({...p,d:fork+p.d})),
      ...trunk.points.slice(1).map(p=>({...p,d:merge+p.d}))],
    bends:[fork,...branch.bends.map(d=>fork+d)],merge,length:merge+trunk.length
  }
}
export const routes={upper:route(upper),lower:route(lower)}
export function nextBend(lane:Lane,d:number){
  const route=routes[lane]
  return route.bends.find(b=>b>d+epsilon)??route.length
}
export function at(lane:Lane,d:number):Vec {
  const {points,length}=routes[lane]
  if(d<=0)return point(points[0])
  if(d>=length)return point(pump)
  let lo=0,hi=points.length-1
  while(hi>lo+1){
    const n=(hi+lo)>>1
    if(points[n].d<=d)lo=n
    else hi=n
  }
  const a=points[lo],b=points[hi]
  return lerp(a,b,(d-a.d)/(b.d-a.d))
}
export function nearest(p:Vec,only?:Lane){
  let distance=Infinity,lane:Lane='upper',d=0
  for(const side of lanes){
    if(only&&only!==side)continue
    const {points}=routes[side]
    for(let i=1;i<points.length;i++){
      const a=points[i-1],b=points[i]
      const t=fraction(p,a,b), dx=(a.x-p.x)+t*(b.x-a.x),dy=(a.y-p.y)+t*(b.y-a.y)
      const r=dx*dx+dy*dy
      if(r<distance){distance=r;lane=side;d=a.d+t*(b.d-a.d)}
    }
  }
  return {lane,d,point:at(lane,d),distance:Math.sqrt(distance)}
}
export function inSector(origin:Vec,p:Vec,aim:number,angle:number) {
  if(angle>=360)return true
  const x=p.x-origin.x,y=p.y-origin.y
  return x*Math.cos(aim)+y*Math.sin(aim)+epsilon>=Math.hypot(x,y)*Math.cos(angle*Math.PI/360)
}
export type Disc=Vec & {radius:number}
export function locationError(center:Vec,radius:number,obstacles:Disc[]=[]){
  const {x,y}=center
  if(!Number.isFinite(x+y)||Math.min(x,y,width-x,height-y)+epsilon<radius)return 'Outside field'
  if(dist(center,pump)+epsilon<pump.radius+radius||nearest(center).distance+epsilon<rim+radius)return 'On vessel'
  if(obstacles.some(o=>dist(o,center)+epsilon<radius+o.radius))return 'Too close'
  return ''
}

export type Span={start:number;end:number}
/** Intersections of the shot ray and the exact union of rim capsules.
 * A shared fork, straight turned sideways or double-counted join can
 * never qualify as two stretches without a real gap of tissue. */
export function crossesVessel(origin:Vec,p:Vec) {
  const length=dist(origin,p)
  if(length<epsilon)return false
  const dx=(p.x-origin.x)/length,dy=(p.y-origin.y)/length
  const intervals:Span[]=[]
  function add(start:number,end:number){
    if(start<=end+epsilon&&end>=0&&start<=length)intervals.push({start:Math.max(0,start),end:Math.min(length,end)})
  }
  for(const {points} of edges){
    let u=0,v=0
    for(let i=0;i<points.length;i++){
      const x=points[i].x-origin.x,y=points[i].y-origin.y
      // Local basis: u along the shot ray, v perpendicular to it.
      const a=x*dx+y*dy,b=y*dx-x*dy
      if(Math.abs(b)<=rim){
        const offset=Math.sqrt(rim*rim-b*b)
        add(a-offset,a+offset)
      }
      if(i>0&&Math.min(b,v)<=rim&&Math.max(b,v)>=-rim){
        const du=a-u,dv=b-v, len=Math.hypot(du,dv)
        if(Math.abs(du)>epsilon&&Math.abs(dv)>epsilon){
          // Rectangle of the segment intersected with the line v'=0.
          const t=u+v*dv/du, s=u-v*du/dv
          const w=Math.abs(rim*len/dv), h=len*len/du
          add(Math.max(s-w,t+Math.min(0,h)),Math.min(s+w,t+Math.max(0,h)))
        }else if(Math.abs(dv)<=epsilon)add(Math.min(a,u),Math.max(a,u))
        else if(v*b<=0)add(a-rim,a+rim)
      }
      u=a;v=b
    }
  }
  intervals.sort((a,b)=>a.start-b.start)
  let end=-Infinity,count=0
  for(const span of intervals){
    if(span.start>end+epsilon)count++
    end=Math.max(end,span.end)
  }
  return count>=2&&end>=length-epsilon
}

/** A single projection for event coordinates, letterboxing, DPR and render size. */
export type Frame={left:number;top:number;width:number;height:number}
export function fit(rect:Frame){
  const scale=Math.min(rect.width/width,rect.height/height)
  const left=rect.left+(rect.width-scale*width)/2,top=rect.top+(rect.height-scale*height)/2
  return {
    left,top,scale,width:width*scale,height:height*scale,
    screen:(p:Vec)=>({x:left+p.x*scale,y:top+p.y*scale}),
    world:(p:Vec,offset=0)=>({x:(p.x-left)/scale,y:(p.y-offset-top)/scale})
  }
}
