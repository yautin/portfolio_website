import {canTarget,vulnerable} from '../coverage'
import {dist,nextBend,routes,type Lane,type Vec} from '../geometry'
import {open} from '../outcomes'
import {fx,type Enemy,type Unit,type World} from '../world'
import {strike} from './damage'
import {actor,addZone,later,point,schedule,type Shot} from './state'
import {hold,nearestExposed} from './status'
import {closest,first,onLine,targets} from './targeting'

function cut(w:World,u:Unit,e:Enemy,second=false){
  if(!vulnerable(w,e))return
  const a=actor(w,u)
  const tier=u.build[0]
  a.cuts++
  let power=u.stats.damage*(second&&tier>0?1.4:1)
  if(tier>=4&&a.cuts%4===0)power+=Math.min(e.hp*.03,u.stats.damage*2)
  if(tier>=2&&e.kind!=='Prince'&&e.hp<.1*e.maxHp){
    strike(w,u,e,e.hp,'eat')
    return
  }
  strike(w,u,e,power)
  if(tier>=2&&e.hp<e.maxHp*.1&&vulnerable(w,e)&&e.kind!=='Prince')strike(w,u,e,e.hp,'eat')
}

function rescue(w:World,u:Unit,e:Enemy){
  if(!open(w,e,u,'Extract'))return false
  const tier=u.build[1]
  if(tier>=2)hold(w,e,1)
  if(tier>=4){
    const target=w.enemies.filter(other=>vulnerable(w,other)).sort(first)[0]
    if(target){
      fx(w,'blade',e,target,.17,0,'Raze')
      strike(w,u,target,u.stats.damage,'bonus')
    }
  }
  return true
}

function wheel(w:World,u:Unit,p:Vec,e:Enemy){
  addZone(w,{...point(p),kind:'wheel',owner:u.id,lane:e.lane,d:e.d,radius:p===u?92:44,next:w.time,until:later(w,3)})
}
function carousel(w:World,u:Unit,e:Enemy){
  const tier=u.build[2]
  if(tier>=3){
    for(const foe of w.enemies)if(foe!==e&&vulnerable(w,foe)&&onLine(foe,u,e,22))cut(w,u,foe)
  }
  if(tier>=4){
    const size=dist(e,u)||1
    const via={x:(u.x+e.x)/2-52*(e.y-u.y)/size,y:(u.y+e.y)/2+52*(e.x-u.x)/size}
    fx(w,'slash',e,via,.18,0,'Raze')
    fx(w,'slash',via,u,.2,0,'Raze')
    for(const foe of w.enemies)if(foe!==e&&vulnerable(w,foe)&&(onLine(foe,e,via,20)||onLine(foe,via,u,20)))cut(w,u,foe)
  }
  if(tier===5){
    wheel(w,u,u,e)
    wheel(w,u,e,e)
  }
}

export function raze(w:World,u:Unit){
  const a=actor(w,u)
  const choices=targets(w,u)
  const pursuit=choices.find(other=>other.id===a.follow?.id&&other.act===a.follow.act)
  const duel=choices.find(other=>other.id===a.duel?.id&&other.act===a.duel.act)
  const e=choices[0]?.protection?choices[0]:duel??pursuit??choices[0]
  if(!e){a.duel=undefined;return false}
  const [duelist,lifeline,ricochet]=u.build
  u.attackPoint=point(e)
  // The Last Word stays on one victim even as other, stronger foes
  // enter. Only Challenge can carry a duel beyond normal reach.
  if(duelist===5&&!e.protection){
    const side=e===duel&&a.duel?-a.duel.side:1
    a.duel={id:e.id,act:e.act,side}
    const offset=side*24/(dist(u,e)||1)
    const hand={x:u.x+(e.y-u.y)*offset,y:u.y-(e.x-u.x)*offset}
    fx(w,'slash',hand,e,.23,0,'Raze')
  }else{
    a.duel=undefined
    fx(w,'slash',u,e,.23,0,'Raze')
  }
  if(u.stats.pursuit&&e.large&&canTarget(w,u,e)){
    a.follow={id:e.id,act:e.act,end:Math.min(e.d+160,nextBend(e.lane,e.d))}
  }else if(e!==pursuit)a.follow=undefined
  a.released=false
  if(e.protection==='Extract'){
    if(!rescue(w,u,e))return false
    a.released=lifeline>0
    if(lifeline>=3){
      const relay=w.enemies.filter(other=>other.protection==='Extract'&&other.hp>0&&other.immuneUntil<=w.time&&
        dist(e,other)<=u.stats.chain+1e-7).sort(closest(e))[0]
      if(relay&&rescue(w,u,relay))fx(w,'slash',e,relay,.19,0,'Raze')
    }
  }else{
    cut(w,u,e)
    cut(w,u,e,true)
    if(duelist===5&&vulnerable(w,e))u.cooldown=.5
    else a.duel=undefined
  }
  if(ricochet)schedule(w,u,u,e,u.stats.cycle*.5,{kind:'blade'},e)
  carousel(w,u,e)
  return true
}

export function blade(w:World,u:Unit,shot:Shot){
  const e=targets(w,u).find(other=>vulnerable(w,other))
  if(!e)return
  fx(w,'blade',u,e,.17,0,'Raze')
  strike(w,u,e,shot.stats.damage,'bonus')
  if(shot.build[2]>=2){
    const next=nearestExposed(w,e,95)[0]
    if(next){
      fx(w,'blade',e,next,.15,0,'Raze')
      strike(w,u,next,shot.stats.damage*.5,'bonus')
    }
  }
}
export function guardian(w:World,u:Unit){
  const a=actor(w,u)
  if(u.build[1]!==5||a.guardian)return
  const target=w.enemies.find(e=>e.protection==='Extract'&&e.d>=routes[e.lane].merge&&e.hp>0&&e.immuneUntil<=w.time)
  if(!target)return
  a.guardian=true
  u.attackPoint=point(target)
  u.attackAt=w.time
  for(const e of w.enemies)if(e.protection==='Extract'&&dist(e,target)<=125&&rescue(w,u,e))fx(w,'slash',u,e,.2,0,'Raze')
}
export function crosscut(w:World,u:Unit,lane:Lane,start:number,end:number){
  const choices=w.enemies.filter(e=>e.lane===lane&&e.d>=start&&e.d<=end)
  for(const e of choices)if(e.protection==='Extract')rescue(w,u,e)
  for(const e of choices)if(vulnerable(w,e)){
    fx(w,'slash',u,e,.22,0,'Raze')
    cut(w,u,e)
    cut(w,u,e,true)
  }
}
