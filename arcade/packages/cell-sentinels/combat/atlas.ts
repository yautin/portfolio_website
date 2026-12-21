import {reaches,vulnerable} from '../coverage'
import {dist,lanes,type Vec} from '../geometry'
import {open} from '../outcomes'
import {fx,type Enemy,type Unit,type World} from '../world'
import {actor,later,point,status} from './state'
import {mark} from './status'
import {bonusShot} from './support'
import {linked,strongest,targets} from './targeting'

function scan(w:World,u:Unit,origin:Vec,seen:Enemy[]){
  const tip={x:origin.x+u.stats.reach*Math.cos(u.aim),y:origin.y+u.stats.reach*Math.sin(u.aim)}
  fx(w,'scan',origin,tip,.45,u.stats.reach,'Atlas')
  for(const e of seen)if(e.protection==='Reveal')open(w,e,u,'Reveal')
  const foe=seen.filter(e=>vulnerable(w,e)).sort(strongest)[0]
  if(foe)mark(w,u,foe,u.build[1]?6:4)
  return foe
}

export function atlas(w:World,u:Unit){
  const primary=targets(w,u)
  const [lookout,tactician]=u.build
  const beacon=lookout>=4?u.beacon:undefined
  const extra=beacon?w.enemies.filter(e=>e.hp>0&&e.immuneUntil<=w.time&&
    (e.protection==='Reveal'||!e.protection)&&dist(e,beacon)<=u.stats.reach+1e-6):[]
  if(!primary.length&&!extra.length)return false
  u.attackPoint={x:u.x+u.stats.reach*Math.cos(u.aim),y:u.y+u.stats.reach*Math.sin(u.aim)}
  const main=scan(w,u,u,primary)
  if(beacon&&(lookout===5||actor(w,u).attacks%2===1)){
    scan(w,u,beacon,extra)
    if(lookout===5)for(const e of extra)if(vulnerable(w,e)&&reaches(u,e,e.lane,e.d))status(w,e).boostUntil=later(w,4)
  }
  if(tactician===5&&main)for(const ally of linked(w,u))bonusShot(w,ally,main)
  return true
}

export function wideScan(w:World,u:Unit){
  for(const e of w.enemies)if(e.protection==='Reveal')open(w,e,u,'Reveal')
  actor(w,u).wideUntil=later(w,6)
  for(const lane of lanes){
    const e=w.enemies.filter(e=>e.lane===lane&&vulnerable(w,e)).sort(strongest)[0]
    if(!e)continue
    mark(w,u,e,6)
    fx(w,'scan',point(u),e,.6,u.stats.reach,'Atlas')
  }
}
