import {catalogue} from '../content'
import {intervals,linkable} from '../coverage'
import {at,dist,fork,lanes,nextBend,routes,type Lane,type Span,type Vec} from '../geometry'
import {home,type Unit,type World} from '../world'
import type {Desk} from '../desk'
import {dot,line,ring,type Ink} from './tissue'

export function segment(c:Ink,lane:Lane,start:number,end:number,color:string,size:number){
  const points=[at(lane,start)]
  for(const p of routes[lane].points)if(p.d>start&&p.d<end)points.push(p)
  points.push(at(lane,end))
  line(c,points,color,size)
}
function sector(c:Ink,p:Vec,r:number,aim:number,angle:number,border:string,fill:string,dashed=false){
  if(!r)return
  const half=angle*Math.PI/360
  c.save()
  c.beginPath()
  if(angle<360)c.moveTo(p.x,p.y)
  c.arc(p.x,p.y,r,aim-half,aim+half)
  c.closePath()
  c.fillStyle=fill;c.fill()
  c.lineWidth=3.2;c.strokeStyle=border
  if(dashed)c.setLineDash([9,7])
  c.stroke()
  c.restore()
}
function allyRings(c:Ink,w:World,u:Unit,before?:Unit){
  const allies=linkable(w,u),limit=u.hero==='Mito'?u.stats.links:allies.length
  const first=before&&linkable(w,before).slice(0,!before.stats.links||before.hero==='Mito'?before.stats.links:Infinity)
  for(const ally of allies.slice(0,limit)){
    const p=home(ally),o=home(u)
    const added=first&&!first.includes(ally)
    if(first&&!added)continue
    const color=added?'#fff37a':'#fff7c6'
    if(added)c.setLineDash([9,5])
    ring(c,p,38,'#156e6f',7)
    ring(c,p,38,color,4)
    c.setLineDash([6,8]);line(c,[o,p],color,3);c.setLineDash([])
  }
}
function extraSpans(u:Unit,lane:Lane,spans:Span[]){
  const echo=u.hero==='Vesper'?u.build[0]:0
  if(echo===5)return [{start:fork,end:routes[lane].length}]
  if(!u.stats.pursuit&&echo<4)return []
  return spans.map(({end})=>({start:end,
    end:Math.min(nextBend(lane,end),end+(u.hero==='Raze'?160:Infinity))
  })).filter(span=>span.end>span.start)
}
function conditional(c:Ink,lane:Lane,spans:Span[],added=false){
  c.save()
  c.setLineDash([4,9])
  for(const span of spans){
    segment(c,lane,span.start,span.end,'#563d83',8)
    segment(c,lane,span.start,span.end,added?'#fff37a':'#e5deff',4)
  }
  c.restore()
}
function extend(u:Unit){
  const {stats:s}=u
  if(s.sight<=s.reach&&s.pull<=s.reach)return u
  return {...u,stats:{...s,reach:Math.max(s.sight,s.pull)}}
}
function split(spans:Span[],other:Span[]){
  let result=spans
  for(const b of other){
    const rest:Span[]=[]
    for(const a of result){
      if(a.start<b.start)rest.push({start:a.start,end:Math.min(a.end,b.start)})
      if(a.end>b.end)rest.push({start:Math.max(a.start,b.end),end:a.end})
    }
    result=rest
  }
  return result
}
function glow(c:Ink,lane:Lane,span:Span,border:string,core:string,weight:number){
  segment(c,lane,span.start,span.end,border,weight+4)
  segment(c,lane,span.start,span.end,core,weight)
  for(const p of [at(lane,span.start),at(lane,span.end)])dot(c,p.x,p.y,5,core,border,2)
}
// Coverage is static until a pivot, build, aim or patrol changes. In
// particular the conditional shot-line tests never run on a render timer.
export class Ranges{
  private cache=new Map<string,Span[]>()
  private get(u:Unit,lane:Lane){
    const origin=home(u)
    const key=[u.hero,u.build,origin.x,origin.y,u.aim,u.stats.reach,u.stats.angle,u.patrol?.lane,u.patrol?.start,u.patrol?.end,lane].join(':')
    const cached=this.cache.get(key)
    if(cached)return cached
    const spans=intervals(u,lane)
    if(this.cache.size>30)this.cache.clear()
    this.cache.set(key,spans)
    return spans
  }
  paint(c:Ink,desk:Desk){
    const u=desk.selected,ghost=desk.ghost
    const current=ghost??u
    if(desk.aiming){
      const target=desk.aimArea
      if(target){
        if(target.radius)sector(c,target.point,target.radius,0,360,'#870e52','#ff458e47',true)
        else segment(c,target.lane,target.start,target.end,'#94476999',45)
        ring(c,target.point,21,'#fff3c7',4)
      }
      return
    }
    if(!current)return
    const err=!!(ghost&&desk.error),p=home(current),radius=catalogue[current.hero].footprint
    const s=current.stats,other=desk.candidate
    const support=current.hero==='Mito'||current.hero==='Helio'
    if(support||current.hero==='Atlas'){
      if(s.links)allyRings(c,desk.w,current)
      if(other?.stats.links)allyRings(c,desk.w,other,current)
    }
    // Keep both footprints visible when placing an auxiliary scanner or
    // perch. An inactive perch only becomes a firing position after a leap.
    const pair=u&&(desk.intent?.kind==='beacon'||desk.intent?.kind==='perch')?u:
      u?.beacon?{...u,...u.beacon}:u?.perch?{...u,atPerch:!u.atPerch}:undefined
    if(pair){
      sector(c,home(pair),pair.stats.reach,pair.aim,pair.stats.angle,'#335586','#33558616',true)
      for(const lane of lanes)for(const span of this.get(pair,lane))
        glow(c,lane,span,'#335586','#aaddff',7)
    }
    if(s.reach){
      const border=err?'#b53151':support?'#b47a14':'#106f76'
      sector(c,p,s.reach,current.aim,s.angle,border,err?'#e6335236':support?'#ffcf494b':'#1b7a8838')
      if(s.sight>s.reach||s.pull>s.reach)sector(c,p,Math.max(s.sight,s.pull),0,360,'#585291','#5365a512',true)
    }
    if(other){
      const k=other.stats
      sector(c,p,Math.max(k.reach,k.sight,k.pull),current.aim,k.angle,'#514098','#775cb42a',true)
    }
    if(!support){
      for(const lane of lanes){
        const spans=this.get(current,lane)
        const extra=extraSpans(current,lane,spans)
        if(extra.length)conditional(c,lane,extra)
        if(other){
          const next=extraSpans(other,lane,this.get(other,lane))
          if(next.length)conditional(c,lane,split(next,extra),true)
        }
        for(const span of spans)glow(c,lane,span,err?'#9c264c':'#146d6c',err?'#ffbdc2':'#86ffe1',10)
        if(s.pull||s.sight>s.reach)for(const span of split(this.get(extend(current),lane),spans))
          glow(c,lane,span,'#524592','#e5deff',7)
        if(other){
          const proposed=this.get(extend(other),lane)
          for(const span of split(proposed,this.get(extend(current),lane)))glow(c,lane,span,'#553690','#fff37a',13)
          for(const span of split(spans,proposed))glow(c,lane,span,'#ab3144','#ffad9e',7)
        }
      }
      if(current.hero==='Boomi'){
        const impact=this.nearestHit(current)
        if(impact){
          sector(c,impact,s.burst,0,360,'#a64d3a','#f9885438',true)
          if(current.build[0]>=1||other?.build[0])ring(c,impact,20,'#fff39e',3)
        }
      }
    }
    if(u&&ghost&&(pair===u||desk.intent?.kind==='move')){
      c.setLineDash([6,6]);line(c,[home(u),ghost],'#255257',3);c.setLineDash([])
    }
    if(err){
      c.setLineDash([5,3]);ring(c,p,radius+5,'#99233e',4);c.setLineDash([])
    }
    const r=desk.intent?.kind==='beacon'?12:radius
    ring(c,p,r,err?'#99233e':'#093f54',6)
    ring(c,p,r,err?'#ffb6ac':'#fbfff6',3.5)
  }
  private nearestHit(u:Unit){
    let point:Vec|undefined,closest=u.stats.reach
    for(const lane of lanes)for(const span of this.get(u,lane)){
      const p=at(lane,(span.start+span.end)*.5)
      if(dist(p,u)<=closest){point=p;closest=dist(p,u)}
    }
    return point
  }
}
