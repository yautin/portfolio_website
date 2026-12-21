import type {Build} from '../content'
import {vulnerable} from '../coverage'
import {at,dist,nearest,nextBend,routes} from '../geometry'
import {families} from '../waves'
import {moveTo} from '../outcomes'
import {fx,home,type Enemy,type Unit,type World} from '../world'
import {addZone,combat,due,later,point,status} from './state'
import {first,nearby} from './targeting'

export function slow(w:World,e:Enemy,fraction:number,seconds:number){
  if(!vulnerable(w,e))return
  const effects=status(w,e).slows??=[]
  const old=effects.find(effect=>effect.fraction===fraction)
  const until=later(w,seconds)
  if(old)old.until=Math.max(old.until,until)
  else effects.push({fraction,until})
  if(e.slowUntil<=w.time||fraction>=e.slow){
    e.slow=fraction
    e.slowUntil=old?.until??until
  }
}

/** Short, stronger slows take precedence only for their own lifetime. */
export function refreshSlows(w:World){
  for(const e of w.enemies){
    if(!e.slow||e.slowUntil>w.time)continue
    e.slow=0
    const s=status(w,e)
    if(!s.slows||!vulnerable(w,e))continue
    s.slows=s.slows.filter(effect=>effect.until>w.time)
    for(const effect of s.slows)if(effect.fraction>e.slow){
      e.slow=effect.fraction
      e.slowUntil=effect.until
    }
  }
}
export function hold(w:World,e:Enemy,seconds:number){
  if(!vulnerable(w,e)||e.kind==='Prince')return
  e.stunUntil=Math.max(e.stunUntil,later(w,seconds))
}
export function displace(w:World,e:Enemy,d:number){
  if(!vulnerable(w,e)||e.kind==='Prince')return false
  const from=point(e)
  moveTo(e,Math.max(0,d))
  fx(w,'push',from,e,.23)
  return true
}
type TagOptions={free?:boolean;visual?:boolean;build?:Build}
export function applyTag(w:World,u:Unit,e:Enemy,seconds=u.stats.tag,options:TagOptions={}){
  const {free=false,visual=true,build=u.build}=options
  if(!vulnerable(w,e))return false
  const memory=u.hero==='Pip'&&build[2]>=1&&w.recall.some(g=>
    e.kind===families[g.counter])
  // The shared damage tag and the upgrades attached to one application
  // expire independently. A basic tag cannot erase or extend Crosslink.
  const until=later(w,memory?1e6:seconds)
  e.tagUntil=Math.max(e.tagUntil,until)
  const s=status(w,e)
  s.doubleTake=!free||!!s.doubleTake&&(s.tagEnd??0)>w.time
  s.tagEnd=e.tagUntil
  if(u.hero==='Pip'){
    if(build[0]>=2&&!e.large)slow(w,e,.15,until-w.time)
    if(build[0]>=3&&until>=(s.bloom?.until??0))s.bloom={owner:u.id,build,until}
    if(build[0]>=4)s.crosslinkUntil=Math.max(s.crosslinkUntil??0,until)
  }
  if(visual)fx(w,'tag',home(u),e,.18,0,u.hero)
  u.assists++
  return true
}

export function mark(w:World,u:Unit,e:Enemy,seconds=4){
  if(!vulnerable(w,e))return
  const marks=status(w,e).marks??={}
  const until=Math.max(marks[u.id]??0,later(w,seconds))
  marks[u.id]=until
  e.markUntil=Math.max(e.markUntil,until)
  fx(w,'mark',home(u),e,.2,0,u.hero)
  u.assists++
  if(u.hero!=='Atlas'||u.build[2]===0)return
  const old=combat(w).zones.find(z=>z.kind==='trail'&&z.source===e.id&&z.owner===u.id&&!z.mirrored)
  if(old){old.until=until+2;return}
  addZone(w,{
    ...point(e),owner:u.id,lane:e.lane,d:e.d,kind:'trail',radius:27,until:until+2,
    end:e.d,source:e.id,mirrored:false,reflected:false,next:later(w,1),snagged:false,inside:[],
  })
}

/** Track Prints links two moving positions along the route. A mirrored trail
 * starts at the corresponding point on the opposite route, once per print. */
export function trails(w:World){
  for(const z of combat(w).zones){
    if(z.kind!=='trail'||due(z.until,w.time))continue
    const u=w.units.find(other=>other.id===z.owner)
    if(!u)continue
    const rank=u.build[2]
    const lead=w.enemies.find(e=>e.id===z.source&&vulnerable(w,e)&&(status(w,e).marks?.[u.id]??0)>w.time)
    if(!lead&&!z.mirrored)z.until=Math.min(z.until,later(w,2))
    if(lead&&!z.mirrored){
      z.end=Math.max(z.end,lead.d)
      z.d=Math.max(z.d,z.end-lead.speed*2)
      Object.assign(z,at(z.lane,z.d))
      if(rank===5&&nextBend(z.lane,z.d)<=z.end&&!z.reflected){
        const lane=z.lane==='upper'?'lower':'upper'
        const d=nearest(at(z.lane,z.end),lane).d
        addZone(w,{...z,...at(lane,d),lane,d,end:Math.min(d+lead.speed*2,routes[lane].length),
          mirrored:true,until:later(w,4),inside:[],snagged:false})
        z.reflected=true
      }
    }
    if(rank<2)continue
    const followers=w.enemies.filter(e=>e.lane===z.lane&&e.id!==z.source&&vulnerable(w,e)&&
      e.d>=z.d-z.radius&&e.d<=z.end+z.radius)
    for(const e of followers)slow(w,e,.2,.08)
    if(rank>=3&&due(z.next,w.time)&&followers.length){
      applyTag(w,u,followers.sort(first)[0],4)
      z.next=later(w,1)
    }
    if(rank>=4&&!z.snagged){
      const leaving=w.enemies.find(e=>e.lane===z.lane&&!e.large&&vulnerable(w,e)&&
        z.inside.includes(e.id)&&!followers.includes(e))
      if(leaving)z.snagged=displace(w,leaving,z.d)
    }
    z.inside=followers.map(e=>e.id)
  }
}

export function linkedSpeed(w:World,e:Enemy,speed:number):number {
  if(e.tagUntil<=w.time||!vulnerable(w,e))return speed
  const linked=(other:Enemy)=>(w.combat?.statuses[other.id]?.crosslinkUntil??0)>w.time
  const mine=linked(e)
  for(const b of w.enemies){
    if(e===b||b.tagUntil<=w.time||!vulnerable(w,b)||dist(e,b)>78)continue
    if(!mine&&!linked(b))continue
    // Crosslink can share a slow with the Prince, never a hard stop.
    if(b.stunUntil>w.time&&e.kind!=='Prince')return 0
    speed=Math.min(speed,b.speed*(b.dashUntil>w.time?2:1)*(1-(b.slowUntil>w.time?b.slow:0)))
  }
  return speed
}

export function nearestExposed(w:World,e:Enemy,radius:number){
  return nearby(w,e,radius).filter(other=>other!==e).sort((a,b)=>dist(e,a)-dist(e,b)||a.id-b.id)
}
