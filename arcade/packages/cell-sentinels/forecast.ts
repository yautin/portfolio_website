import {catalogue,heroes,paths,preview,resolve,type Build,type Counter,type Hero,type Kind,type Path} from './content'
import {linked} from './combat/targeting'
import {intervals} from './coverage'
import {lanes,type Lane} from './geometry'
import {escorts,foes,waves} from './waves'
import type {Unit,World} from './world'

export function forecast(n:number,lane:Lane){
  const tally=new Map<Kind,number>()
  const fill=(k:Kind)=>tally.set(k,(tally.get(k)??0)+1)
  waves[n-1].spawns.forEach(group=>{if(group.lane===lane)fill(group.kind)})
  if(n===15)for(const i of lane==='upper'?[1]:[0,2])escorts[i].forEach(fill)
  return [...tally].map(([kind,count])=>({kind,count,need:foes[kind].armor}))
}
export function needs(n:number,lane:Lane){
  const result=new Set<Counter>()
  for(const {kind,need} of forecast(n,lane)){
    if(need)result.add(need)
    if(kind==='Prince'){result.add('Reveal');result.add('Extract')}
  }
  return [...result]
}
type Offer={hero:Hero;cost:number;source?:Unit;path?:Path;tier?:number;condition:string}
function handles(hero:Hero,build:Build,need:Counter){
  const stats=resolve(hero,build)
  return stats.counters.includes(need)||need==='Reveal'&&stats.privateSight
}

export function condition(hero:Hero,need:Counter,build:Build){
  if(need==='Reveal'){
    if(hero==='Vesper'&&build[0]<2)return 'private sight'
    if(hero==='Helio')return 'needs a linked hit near a mask'
    if(hero==='Gulp')return 'before a bite'
  }
  if(need==='Extract'&&hero==='Vesper')return 'every third attack'
  if(need==='Peel'&&hero==='Boomi')return 'centre hit'
  return ''
}
function inLane(u:Unit,lane:Lane){
  if(u.hero==='Vesper'&&u.build[0]===5)return true
  return intervals(u,lane).length>0||
    !!(u.perch&&intervals({...u,atPerch:!u.atPerch},lane).length)||
    !!(u.beacon&&intervals({...u,...u.beacon},lane).length)
}
function covers(w:World,u:Unit,lane:Lane){
  // A prism starts at the linked attacker's victim, never at Helio's feet.
  if(u.hero==='Helio')return linked(w,u).some(ally=>ally.stats.damage&&inLane(ally,lane))
  return inLane(u,lane)
}
function offers(hero:Hero,need:Counter,source?:Unit,test?:(candidate:Unit)=>boolean,cap=Infinity):Offer[]{
  const base:Build=source?.build??[0,0,0]
  const initial=source?0:catalogue[hero].price
  if(handles(hero,base,need)&&(!source||test?.(source))){
    return [{hero,cost:initial,source,condition:condition(hero,need,base)}]
  }
  // Search past an already unlocked counter that cannot reach this route.
  // Cost is incremental for a placed unit and includes placement for a recruit.
  const choices:Offer[]=[]
  for(const path of paths){
    let build=base,total=initial
    while(build[path]<5){
      const step=preview(hero,build,path,Infinity)
      if(step.reason||total+step.next.cost>cap)break
      build=step.candidate
      total+=step.next.cost
      if(!handles(hero,build,need))continue
      if(source&&!test?.({...source,build,stats:step.stats}))continue
      const rule=hero==='Rocco'&&path===2&&build[path]===1?'across a vessel':condition(hero,need,build)
      choices.push({hero,cost:total,source,path,tier:build[path],condition:rule})
      break
    }
  }
  return choices
}
const fresh=Object.fromEntries((['Peel','Reveal','Extract'] as Counter[]).map(need=>
  [need,heroes.flatMap(h=>offers(h,need)).sort((a,b)=>a.cost-b.cost)])) as Record<Counter,Offer[]>

type Plan={covers:Unit[];best:Offer;direct?:Offer}
const cache=new WeakMap<World,{key:string;plans:Map<string,Plan>}>()
function responses(w:World,lane:Lane,need:Counter):Plan{
  // Three consecutive waves often ask the same question. Avoid repeating
  // the shot-line search on every spawn or HUD tick while the panel is open.
  const key=w.units.map(u=>[u.id,u.hero,u.x,u.y,u.aim,u.build,u.links,u.atPerch,u.perch?.x,u.perch?.y,
    u.beacon?.x,u.beacon?.y,u.patrol?.lane,u.patrol?.start,u.patrol?.end].join(',')).join('|')
  let entry=cache.get(w)
  if(!entry||entry.key!==key)cache.set(w,entry={key,plans:new Map()})
  const id=lane+need
  const saved=entry.plans.get(id)
  if(saved)return saved
  const covered:Unit[]=[]
  const choices=[...fresh[need]]
  for(const u of w.units){
    for(const offer of offers(u.hero,need,u,v=>covers(w,v,lane),fresh[need][0].cost)){
      if(!offer.cost)covered.push(u)
      else choices.push(offer)
    }
  }
  const best=choices.sort((a,b)=>a.cost-b.cost)[0]
  const direct=best.condition?choices.find(option=>!option.condition):undefined
  const value={covers:covered,best,direct}
  entry.plans.set(id,value)
  return value
}
export function response(w:World,lane:Lane,need:Counter){
  const gate=w.recall.find(g=>g.lane===lane&&g.counter===need&&g.charges>0)
  return {...responses(w,lane,need),gate}
}

/** Flag one uncovered defence at a time. Gate capacity is counted only
 * for escorts. The Prince's three acts always need an active Sentinel. */
export function firstGap(w:World){
  if(w.state!=='planning')return
  for(const lane of lanes){
    const incoming=forecast(w.wave,lane)
    const prince=incoming.some(e=>e.kind==='Prince')
    for(const need of needs(w.wave,lane)){
      const {covers,best,gate}=response(w,lane,need)
      if(covers.length)continue
      const count=incoming.filter(e=>e.need===need).reduce((n,e)=>n+e.count,0)
      if(!prince&&gate&&gate.charges>=count)continue
      return {lane,need,best}
    }
  }
}
