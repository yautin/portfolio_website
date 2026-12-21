import {reaches,vulnerable} from '../coverage'
import {at,dist,routes,type Lane,type Vec} from '../geometry'
import {open} from '../outcomes'
import {fx,type Unit,type World} from '../world'
import {strike} from './damage'
import {actor,addZone,later,point,schedule,status,tracked,type Shot} from './state'
import {displace} from './status'
import {along,closest,targets} from './targeting'

export function rocco(w:World,u:Unit,barrel:0|1){
  const e=targets(w,u)[0]
  if(!e)return false
  const a=actor(w,u)
  a.winch[barrel]=false
  u.attackPoint=point(e)
  const travel=dist(u,e)/u.stats.projectile
  fx(w,'bolt',u,e,travel,0,'Rocco')
  schedule(w,u,u,e,travel,{kind:'bolt',barrel},e)
  if(u.build[2]===5&&(a.attacks+1)%2===0){
    const d=routes[e.lane].merge
    addZone(w,{...at(e.lane,d),kind:'skyhook',owner:u.id,lane:e.lane,d,radius:43,until:later(w,5)})
  }
  return true
}

function linedUp(p:Vec,from:Vec,to:Vec){
  const t=along(p,from,to)
  return t>=0&&Math.hypot(p.x-from.x-t*(to.x-from.x),p.y-from.y-t*(to.y-from.y))<=22
}

export function bolt(w:World,u:Unit,shot:Extract<Shot,{kind:'bolt'}>){
  const [siege,big,ballista]=shot.build
  const a=actor(w,u)
  const focus=tracked(w,shot)
  const center=focus??shot.to
  const end=focus?{...point(focus),d:focus.d,lane:focus.lane}:{...center,d:shot.d,lane:shot.lane}
  if(ballista>=4){
    addZone(w,{...end,from:shot.from,kind:'trawl',owner:u.id,radius:20,capacity:2,members:[],until:later(w,2)})
  }
  if(!focus&&ballista<2)return
  const atLaunch={...u,build:shot.build,stats:shot.stats}
  const inline=w.enemies.filter(e=>e.id!==shot.target&&e.hp>0&&e.immuneUntil<=w.time&&
    (focus||along(e,shot.from,center)>=1)&&linedUp(e,shot.from,center)&&reaches(atLaunch,e,e.lane,e.d)).sort(closest(shot.from))
  if(focus?.protection==='Peel'){
    const count=siege===5?3:siege>=3?2:1
    const convoy=[focus,...inline.filter(e=>e.protection==='Peel')].slice(0,count)
    const peeled=convoy.filter(e=>open(w,e,u,'Peel'))
    if(!peeled.length)return
    if(siege>=1)a.winch[shot.barrel]=true
    if(siege>=4&&peeled[1]&&peeled[0].lane===peeled[1].lane){
      displace(w,peeled[0],Math.min(peeled[0].d,peeled[1].d+28))
    }
    if(siege>=2)for(const e of peeled)strike(w,u,e,shot.stats.damage*.5,'bonus')
    return
  }
  const valid=inline.filter(e=>vulnerable(w,e))
  const primary=focus??valid.shift()
  if(!primary||!vulnerable(w,primary))return
  const pierce=[primary,...valid].slice(0,shot.stats.pierce)
  const victims=primary.kind==='Wriggles'&&big===5?
    w.enemies.filter(e=>e.kind==='Wriggles'&&e.group===primary.group&&vulnerable(w,e)):pierce
  let reloaded=false
  for(const e of victims){
    if(e!==focus)fx(w,'bolt',center,e,.12,0,'Rocco')
    const result=strike(w,u,e,shot.stats.damage)
    if(!result.killed||e.kind!=='Wriggles')continue
    if(big>=3){
      for(const other of w.enemies)if(other.kind==='Wriggles'&&other.group===e.group&&
        Math.abs(other.segment-e.segment)===1&&vulnerable(w,other))status(w,other).faultUntil=later(w,3)
    }
    if(big>=4&&!reloaded){
      if(shot.barrel===1)a.second=0
      else u.cooldown=0
      reloaded=true
    }
  }
}
export function broadside(w:World,u:Unit,lane:Lane,start:number,end:number){
  const live=w.enemies.filter(e=>e.lane===lane&&e.d>=start&&e.d<=end&&e.hp>0)
  for(const e of live){
    if(e.protection==='Peel'){
      if(open(w,e,u,'Peel')&&u.build[0]>=2)strike(w,u,e,u.stats.damage*.5,'bonus')
    }else if(vulnerable(w,e))strike(w,u,e,u.stats.damage)
  }
  fx(w,'bolt',at(lane,start),at(lane,end),.38,0,'Rocco')
}
