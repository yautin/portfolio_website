import {canTarget,vulnerable} from '../coverage'
import {at,fork,lanes,nextBend,routes,type Lane,type Vec} from '../geometry'
import {inFilm} from '../outcomes'
import {fx,type Enemy,type Unit,type World} from '../world'
import {strike} from './damage'
import {actor,addZone,later,point,schedule,tracked,type Shot} from './state'
import {nearestExposed} from './status'
import {first,targets} from './targeting'

export function tripwire(w:World,u:Unit,lane:Lane,d:number){
  addZone(w,{...at(lane,d),kind:'wire',owner:u.id,lane,d,radius:45,
    until:later(w,4),capacity:8,members:[]})
  fx(w,'net',u,at(lane,d),.25,45,'Zip')
}
function thread(w:World,u:Unit,lane:Lane,d:number){
  const a=actor(w,u)
  a.trapCount++
  const great=u.build[1]===5&&a.trapCount%3===0
  for(const side of great?lanes:[lane]){
    const along=side===lane?d:fork+(d-fork)*(routes[side].merge-fork)/(routes[lane].merge-fork)
    const anchor=at(side,along)
    addZone(w,{...anchor,kind:'thread',owner:u.id,lane:side,d:along,radius:39,
      until:later(w,4),capacity:great?10:3,members:[],snaredUntil:{}})
    fx(w,'net',u,anchor,.22,39,'Zip')
  }
}

export function pursue(w:World,u:Unit){
  if(!u.stats.pursuit)return
  const a=actor(w,u)
  for(const e of w.enemies){
    if(!vulnerable(w,e)||e.large||!canTarget(w,u,e))continue
    a.pursuits[e.id]=nextBend(e.lane,e.d)
  }
}

export function zip(w:World,u:Unit){
  const e=targets(w,u)[0]
  if(!e)return false
  u.attackPoint=point(e)
  const a=actor(w,u)
  const count=u.stats.sparks*(a.charge?2:1)
  a.charge=false
  const {d,lane}=e
  if(u.build[1]&&(a.attacks+1)%2===0)thread(w,u,lane,d)
  if(u.build[0]>=4)addZone(w,{...point(e),kind:'wake',owner:u.id,d,lane,radius:48,until:later(w,1.2)})
  // A pass can change target as runners fall. Its cadence and count are fixed
  // on take-off, even if the player buys speed while Zip is in the lane.
  for(let i=0;i<count;i++)schedule(w,u,u,e,.075*i,{kind:'spark',index:i,last:i===count-1},e)
  return true
}

function burn(w:World,u:Unit,e:Enemy){
  if(!inFilm(w,e))return
  w.film=w.film.filter(patch=>Math.hypot(e.x-patch.x,e.y-patch.y)>patch.radius)
  addZone(w,{...point(e),kind:'foam',owner:u.id,lane:e.lane,d:e.d,radius:23,members:[],until:later(w,2)})
  fx(w,'foam',e,e,.34,23,'Zip')
}
export function spark(w:World,u:Unit,shot:Extract<Shot,{kind:'spark'}>){
  const [rush,,electric]=shot.build
  const e=targets(w,u)[0]??tracked(w,shot)
  if(!e||!vulnerable(w,e))return
  const a=actor(w,u)
  const damage=shot.stats.damage
  let origin:Vec=shot.index===0?shot.from:at(e.lane,Math.max(0,e.d-22))
  const chain:Enemy[]=[e]
  if(electric>=3||electric&&shot.last){
    const jumps=electric>=3?2:1
    for(let i=0;i<jumps;i++){
      const next=nearestExposed(w,chain.at(-1)!,shot.stats.chain).find(other=>!chain.includes(other))
      if(!next)break
      chain.push(next)
    }
  }
  for(const [i,enemy] of chain.entries()){
    if(i>0){
      if(electric>=2)burn(w,u,enemy)
      if(electric>=4&&++a.jumps>=6){
        a.charge=true
        a.jumps=0
      }
    }
    fx(w,'spark',origin,enemy,.13,0,'Zip')
    strike(w,u,enemy,damage*(electric>=3?.7:.5)**i,i?'bonus':'weapon')
    origin=enemy
  }
  if(electric===5&&chain.length>1){
    for(let i=chain.length-1;i>=0;i--){
      fx(w,'spark',chain[i],i?chain[i-1]:u,.2,0,'Zip')
      strike(w,u,chain[i],damage*.7**i,'bonus')
    }
  }
  if(shot.last&&rush>=2){
    const other=targets(w,u).filter(other=>other.id!==e.id).sort(first)[0]
    if(other){
      fx(w,'spark',e,other,.12,0,'Zip')
      strike(w,u,other,damage,'bonus')
    }
  }
}

