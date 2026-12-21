import {DT} from '../../platform/math'
import {vulnerable} from '../coverage'
import {at,dist,nearest,type Vec} from '../geometry'
import {fx,home,type Unit,type World} from '../world'
import {field} from './boomi'
import {strike} from './damage'
import {combat,due,later,unitById,type Zone} from './state'
import {displace,hold,slow,trails} from './status'
import {first,nearby,onLine} from './targeting'

export const canFilm=(w:World,p:Vec)=>!w.combat?.zones.some(z=>z.kind==='foam'&&z.until>w.time&&dist(p,z)<=z.radius)

function trap(w:World,u:Unit,z:Extract<Zone,{kind:'wire'|'thread'|'trawl'}>){
  const foes=w.enemies.filter(e=>vulnerable(w,e)&&(z.kind==='trawl'?onLine(e,z.from,z,z.radius):
    z.lane===e.lane&&Math.abs(z.d-e.d)<=z.radius)).sort(first)
  for(const e of foes){
    if(z.kind==='wire'&&e.large){
      slow(w,e,.5,.09)
      continue
    }
    if(z.members.includes(e.id)||z.capacity<=0||z.kind==='trawl'&&e.large)continue
    z.members.push(e.id)
    z.capacity--
    fx(w,'snare',z,e,.26,20,u.hero)
    if(z.kind==='thread'){
      const pin=u.build[1]>=3&&!e.large?1:0
      if(pin)hold(w,e,pin)
      slow(w,e,.25,pin+2)
      z.snaredUntil[e.id]=later(w,pin+2)
      if(u.build[1]>=2&&e.kind==='Splitzy')e.bound=true
    }else hold(w,e,z.kind==='wire'?z.until-w.time:.65)
  }
}

export function stepZones(w:World){
  const state=combat(w)
  if(state.zones.length===0)return
  state.zones=state.zones.filter(z=>!due(z.until,w.time))
  trails(w)
  for(const z of state.zones){
    const u=unitById(w,z.owner)
    if(!u)continue
    switch(z.kind){
      case 'wire':case 'thread':case 'trawl':trap(w,u,z);break
      case 'foam':case 'mine':field(w,z);break
      case 'screen':
        for(const e of nearby(w,z,z.radius))slow(w,e,.35,.1)
        break
      case 'wall':
        for(const e of nearby(w,z,z.radius)){
          if(e.kind==='Prince')slow(w,e,.3,.1)
          else hold(w,e,z.until-w.time)
        }
        break
      case 'wheel':
        if(due(z.next,w.time)){
          z.next=later(w,.5)
          for(const e of nearby(w,z,z.radius)){
            strike(w,u,e,u.stats.damage,'splash')
            fx(w,'slash',z,e,.22,0,'Raze')
          }
        }
        break
      case 'skyhook':{
        const e=nearby(w,z,z.radius).filter(e=>e.kind!=='Prince').sort(first)[0]
        if(!e)break
        let nearestBase=Infinity,target=e.d
        for(const ally of w.units){
          if(!ally.stats.cycle)continue
          const pos=nearest(home(ally),e.lane)
          const delta=dist(home(ally),e)
          if(pos.d<e.d&&delta<nearestBase){nearestBase=delta;target=pos.d}
        }
        if(target<e.d&&displace(w,e,target))z.until=w.time
        break
      }
      case 'choir':{
        z.d=Math.min(z.end,z.d+380*DT)
        Object.assign(z,at(z.lane,z.d))
        for(const e of nearby(w,z,z.radius)){
          if(z.members.includes(e.id))continue
          z.members.push(e.id)
          strike(w,u,e,u.stats.damage,'splash')
          fx(w,'beam',z,e,.22,0,'Helio')
        }
        if(z.d>=z.end)z.until=w.time
        break
      }
    }
  }
}
