import {clamp,mix,smooth} from '../platform/math'

export type Span=[start:number,end:number]
type Turn=[distance:number,heading:number,elevation:number]
export type Course={
  name:string; area:0|1|2; turns:Turn[]; tunnels:Span[]; bridges:Span[]
  kind:'run'|'drift'|'sprint'|'finale'; cutoff:number; silver:number; gold:number; target:number
  transfers?:[number,number]; signals:Span[]; required:number; spacing:number; seed:number; wet:number; narrative:string
}
export const districts=['Harbour','Central','Summit']
export const models=[
  {name:'Arc 86',type:'Grand tourer',power:12.8,top:52,grip:1,yaw:1,catch:1,length:4.48,shift:1},
  {name:'Kite S',type:'Rally special',power:14,top:50,grip:1.15,yaw:1.18,catch:1.14,length:4.08,shift:1.09},
  {name:'Tempest',type:'Longtail',power:13.8,top:57,grip:.95,yaw:1.08,catch:.84,length:4.85,shift:.93}
]
export const finishes=[
  {name:'Porcelain',hex:'#fff5e4'},{name:'Saffron',hex:'#ff9b29'},{name:'Cerulean',hex:'#62c1ed'},
  {name:'Cinnabar',hex:'#ed3a35'},{name:'Orchid',hex:'#cc94f8'},{name:'Graphite',hex:'#50526a'}
]
const first:Course={
  signals:[[285,-4.55],[915,4.5],[1420,-3.4],[1890,-4.2],[2390,4.55],[3100,-4.45],[3800,-4.6],[4410,4.1]],required:3,
  name:'Signal found',area:0,kind:'run',seed:1238,wet:.75,cutoff:146,silver:110,gold:93,target:0,spacing:300,
  narrative:'The last ferry has gone. Pick up the signal across the bay.',
  turns:[
    [170,0,1],[320,-32,5],[260,14,2],[225,37,-3],[225,6,-2],
    [205,-22,1],[350,17,4],[280,-24,3],[180,-12,1],[265,33,-3],
    [200,38,-2],[210,-9,1],[185,-40,2],[280,23,3],[200,14,1],
    [225,-27,-1],[235,-26,2],[310,23,6],[280,0,5],[230,0,2]
  ],
  tunnels:[[1190,1540],[3100,3410]],bridges:[[260,800],[3740,4500]]
}
export const courses:Course[]=[first]

export const distance=(course:Course)=>course.turns.reduce((n,k)=>n+k[0],0)
export const spans=(ranges:Span[],s:number)=>ranges.some(([a,b])=>a<=s&&s<b)
export function environment(course:Course,s:number){
  if(!course.transfers)return course.area
  return s<course.transfers[0]?0:s<course.transfers[1]?1:2
}
export const width=(area:number)=>[8.15,7.9,7.2][area]

/** Road-fixed coordinates. s measures distance along the centre, u to the right. */
export type Point={x:number;y:number;z:number;h:number;grade:number;k:number}
export class Track {
  readonly length:number
  private samples:Point[]=[]
  constructor(readonly course:Course){
    this.length=distance(course)
    let x=0,z=0,h=0,y=0
    const events:Turn[]=[...course.turns,[600,0,course.turns.at(-1)![2]]]
    for(const [d,target,altitude] of events){
      const from=h,base=y
      for(let i=0;i<d;i++){
        const v=(i+1)/d
        const next=mix(from,target*Math.PI/180,smooth(0,1,v))
        const height=mix(base,altitude,smooth(0,1,v))
        this.samples.push({x,y,z,h,grade:height-y,k:next-h})
        x+=Math.sin((h+next)*.5)
        z-=Math.cos((h+next)*.5)
        h=next
        y=height
      }
    }
  }
  at(s:number,u=0):Point{
    if(s<0)return {x:u,y:0,z:-s,k:0,grade:0,h:0}
    const i=Math.min(Math.floor(s),this.samples.length-2)
    const a=this.samples[i],b=this.samples[i+1],f=clamp(s-i)
    const h=mix(a.h,b.h,f)
    return {
      x:mix(a.x,b.x,f)+u*Math.cos(h),
      z:mix(a.z,b.z,f)+u*Math.sin(h),
      y:mix(a.y,b.y,f),h,
      grade:mix(a.grade,b.grade,f),
      k:mix(a.k,b.k,f)
    }
  }
  area(s:number){return environment(this.course,s)}
  half(s:number){return width(this.area(s))}
  tunnel(s:number){return spans(this.course.tunnels,s)}
  bridge(s:number){return spans(this.course.bridges,s)}
}
