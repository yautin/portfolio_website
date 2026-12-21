import type {Hero} from '../content'
import {canTarget,eligible,reaches,vulnerable} from '../coverage'
import {dist,epsilon,fork,nearest,routes,segmentDistance,type Vec} from '../geometry'
import {home,type Enemy,type Unit,type World} from '../world'

export const remaining=(e:Enemy)=>routes[e.lane].length-e.d
export const first=(a:Enemy,b:Enemy)=>remaining(a)-remaining(b)||a.id-b.id
export const strongest=(a:Enemy,b:Enemy)=>b.hp-a.hp||a.id-b.id
export const closest=(p:Vec)=>(a:Enemy,b:Enemy)=>dist(p,a)-dist(p,b)||a.id-b.id
export const nearby=(w:World,p:Vec,radius:number)=>w.enemies.filter(e=>vulnerable(w,e)&&dist(e,p)<=radius+1e-7)
export const along=(p:Vec,from:Vec,to:Vec)=>{
  const x=to.x-from.x,y=to.y-from.y
  return ((p.x-from.x)*x+(p.y-from.y)*y)/(x*x+y*y||1)
}
export function onLine(p:Vec,from:Vec,to:Vec,radius:number){
  return segmentDistance(p,from,to)<=radius
}
// Both routes have exactly the same inlet and trunk coordinates. On these
// shared edges, select the compatible enemy under the pointer, then use
// the side of the centreline to disambiguate an empty stretch.
function aimedRoute(hero:Hero,pos:Vec,w?:World){
  const picked=nearest(pos)
  if(picked.d>fork+epsilon&&picked.d<routes[picked.lane].merge-epsilon)return picked
  const target=w?.enemies.filter(e=>e.hp>0&&e.immuneUntil<=w.time&&dist(e,pos)<=45&&
    (hero==='Vesper'?e.protection==='Reveal'||e.kind==='Mimic':
      !e.protection||hero==='Raze'&&e.protection==='Extract'||hero==='Rocco'&&e.protection==='Peel'))
    .sort(closest(pos))[0]
  return nearest(pos,target?.lane??(pos.y>picked.point.y?'lower':'upper'))
}
export function captainAim(hero:Hero,pos:Vec,w?:World){
  if(!['Zip','Raze','Rocco','Boomi','Vesper'].includes(hero))return
  const {lane,d,point}=aimedRoute(hero,pos,w)
  const spread=hero==='Raze'?150:hero==='Rocco'?220:hero==='Vesper'?routes[lane].length:0
  return {
    lane,d,point,radius:hero==='Zip'?45:hero==='Boomi'?132:0,
    start:Math.max(0,d-spread),end:Math.min(routes[lane].length,d+spread),
  }
}

/** Pure aim preview. Persistent traps and timed spells can be placed
 * ahead of traffic. Instant attacks need a real recipient now. */
export function castHasTarget(w:World,u:Unit,p:Vec){
  const area=captainAim(u.hero,p,w)
  if(u.hero==='Mito')return false
  if(u.hero==='Zip'||u.hero==='Pip'||u.hero==='Boomi')return true
  if(u.hero==='Helio')return w.units.some(other=>other.stats.cycle>0)
  return w.enemies.some(e=>{
    if(e.hp<=0||e.immuneUntil>w.time+1e-6)return false
    if(area&&(area.lane!==e.lane||e.d<area.start||e.d>area.end))return false
    switch(u.hero){
      case 'Gulp':return !e.large&&!e.protection
      case 'Vesper':return e.protection==='Reveal'||!e.protection&&e.kind==='Mimic'
      case 'Atlas':return !e.protection||e.protection==='Reveal'
      case 'Raze':return !e.protection||e.protection==='Extract'
      case 'Rocco':return !e.protection||e.protection==='Peel'
      default:return false
    }
  })
}

export function linked(w:World,u:Unit){
  return u.links.slice(0,u.stats.links).flatMap(id=>{
    const ally=w.units.find(other=>other.id===id&&other.id!==u.id&&other.stats.cycle>0)
    if(!ally||u.hero==='Helio'&&dist(home(u),home(ally))>u.stats.reach+1e-7)return []
    return [ally]
  })
}

function priority(w:World,u:Unit,e:Enemy){
  if(e.protection)return 4
  if(u.hero==='Rocco'&&e.large)return 3
  if(e.markUntil>w.time)return 2
  return 0
}
export function order(w:World,u:Unit,a:Enemy,b:Enemy){
  const rank=priority(w,u,b)-priority(w,u,a)
  if(rank!==0)return rank
  switch(u.policy){
    case 'First': return first(a,b)
    case 'Last': return remaining(b)-remaining(a)||a.id-b.id
    case 'Strongest': return strongest(a,b)
    case 'Closest': return closest(home(u))(a,b)
  }
}

/** Conditional extensions apply only to the qualifying combatant. They do
 * not increase a tower's ordinary reach or a bank's support radius. */
export function extended(w:World,u:Unit,e:Enemy){
  if(!eligible(w,u,e))return false
  const a=w.combat?.actors[u.id]
  if(u.hero==='Raze'&&a?.follow?.id===e.id&&a.follow.act===e.act&&e.d<=a.follow.end)return true
  if(u.hero==='Zip'&&a?.pursuits[e.id]!==undefined&&e.d<=a.pursuits[e.id])return true
  if(e.markUntil<=w.time)return false
  if((w.combat?.marshalUntil??0)>w.time)return true
  return w.units.some(source=>source.hero==='Atlas'&&(
    (source.build[1]>=3&&source.links.includes(u.id)&&reaches(source,e,e.lane,e.d))||
    ((w.combat?.actors[source.id]?.wideUntil??0)>w.time&&dist(source,home(u))<=source.stats.reach)
  ))
}
export function targets(w:World,u:Unit):Enemy[]{
  if(u.hero==='Helio'||u.hero==='Mito')return []
  return w.enemies.filter(e=>canTarget(w,u,e)||extended(w,u,e)).sort((a,b)=>order(w,u,a,b))
}
