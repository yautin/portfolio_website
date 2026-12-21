import {smooth} from '../../platform/math'
import {forks,mod,offset,ribbon,type Fork,type Kingdom,type PathPoint} from './course'

type Position={x:number;z:number}
type Driver=Position & {s:number;route:number;heading:number}
const join=7

// The map opens up the two roads at small sizes. Translate the whole branch
// by the same amount as its centre, keeping the driver's real steering offset.
// At either route change the extra displacement must be zero, even in reverse.
function onBranch(p:PathPoint,f:Fork,actual?:Position){
 const centre=ribbon(p,f).d
 const from=actual??offset(p,centre)
 const scale=f.id==='canopy'?2.16:1.29
 const blend=smooth(0,join,Math.min(p.s-f.start,f.end-p.s))
 const shift=centre*(scale-1)*blend
 return {x:from.x+Math.cos(p.yaw)*shift,z:from.z+Math.sin(p.yaw)*shift}
}

// Live runs and sampled ghosts both store the route and cumulative station.
// Never infer a route from XZ proximity where the upper road crosses the lower.
export function compassDot(c:Kingdom,d:Driver,rider:number){
 const f=forks[d.route-1]
 const s=mod(d.s,c.length)
 const {x,z}=f&&s>f.start&&s<f.end?onBranch(c.at(s),f,d):d
 return {x,z,yaw:d.heading,rider}
}

function draw(points:Position[]){
 return 'M'+points.map(p=>Math.round(p.x)+','+Math.round(p.z)).join('L')
}

export function outline(c:Kingdom){
 const line=c.points.filter((_,i)=>!(i%12))
 const xs=line.map(p=>p.x),zs=line.map(p=>p.z)
 const left=Math.min(...xs)-28,top=Math.min(...zs)-28
 const box=[left,top,Math.max(...xs)-left+28,Math.max(...zs)-top+28].join(' ')
 const branches=forks.map(f=>{
  const inside=c.points.filter(p=>p.s>f.start&&p.s<f.end).filter((_,i)=>i>0&&!(i%7))
  const branch=[c.at(f.start),...inside,c.at(f.end)].map(p=>onBranch(p,f))
  return draw([c.at(f.start-join),...branch,c.at(f.end+join)])
 })
 const overpass=draw(line.filter(p=>p.s>c.marks[33]&&p.s<c.marks[35]))
 return {box,path:draw(line)+'Z',forks:branches,overpass}
}
