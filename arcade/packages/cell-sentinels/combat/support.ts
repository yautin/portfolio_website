import {pulseBonus} from '../bank'
import {eligible,vulnerable} from '../coverage'
import {dist,nextBend} from '../geometry'
import {open} from '../outcomes'
import {fx,home,type Enemy,type Unit,type World} from '../world'
import {bonusGranule} from './boomi'
import {strike} from './damage'
import {actor,addZone,combat,later,point,tracked,type Shot} from './state'
import {applyTag,mark} from './status'
import {closest,linked,nearby,targets} from './targeting'

/** Resolve rate on every step, never by replacing the remaining cooldown.
 * Timed haste and permanent tethers can start and end part-way through a shot. */
export function speedBonus(w:World,u:Unit,barrel:0|1=0){
  if(!u.stats.cycle)return 0
  const a=w.combat?.actors[u.id]
  const rally=(w.combat?.rallyUntil??0)>w.time
  let rate=rally?.4:0
  if((w.combat?.marshalUntil??0)>w.time)rate+=.3
  if(u.hero==='Rocco'&&a?.winch[barrel])rate+=.2
  if(u.hero==='Raze'&&a?.released)rate+=.3
  if(!rally)for(const support of w.units){
    if(support.hero!=='Helio')continue
    if(w.locked&&support.build[1]===5){
      rate+=support.stats.rate
      continue
    }
    if(!linked(w,support).includes(u))continue
    // A hopping Vesper cannot promote the second ray into the first slot.
    const duet=support.build[0]===2&&support.links[1]===u.id
    rate+=support.stats.rate*(duet?.5:1)
  }
  return Math.min(.75,rate+pulseBonus(w,u))
}

/** A granted attack has no reload, no on-attack triggers and no secondary
 * projectiles. The same fundamental protections still apply. */
export function bonusShot(w:World,u:Unit,target?:Enemy){
  // Rescue Dive belongs to the downbeat. A free dagger neither advances
  // the beat nor extracts, even if a host leads the normal target list.
  const ready=(other:Enemy)=>u.hero!=='Vesper'||other.protection!=='Extract'
  const e=target??targets(w,u).find(ready)
  if(!e||!ready(e)||!eligible(w,u,e)||!u.stats.cycle)return false
  fx(w,'beam',home(u),e,.16,0,u.hero)
  if(u.hero==='Boomi'){
    bonusGranule(w,u,e)
    return true
  }
  if(e.protection){
    if(u.hero==='Vesper'&&e.protection==='Reveal'&&u.build[0]<2){
      strike(w,u,e,u.stats.damage,'bonus',true)
      return true
    }
    if(!u.stats.counters.includes(e.protection))return false
    if(!open(w,e,u,e.protection))return false
    if(u.hero!=='Pip'&&u.hero!=='Atlas'&&u.hero!=='Vesper'&&u.hero!=='Gulp')return true
  }
  if(u.hero==='Pip')applyTag(w,u,e,u.stats.tag,{free:true,visual:false})
  if(u.hero==='Atlas')mark(w,u,e,u.build[1]?6:4)
  else if(u.hero==='Gulp'&&!e.large){
    fx(w,'bite',e,u,.22,20,u.hero)
    strike(w,u,e,e.hp,'eat')
  }else strike(w,u,e,u.stats.damage,'bonus')
  return true
}

export function afterAttack(w:World,u:Unit){
  for(const support of w.units){
    if(support.hero!=='Helio')continue
    const partners=linked(w,support)
    if(!partners.includes(u))continue
    const a=actor(w,support)
    a.linkedAttacks++
    support.assists++
    if(support.build[0]<4||a.linkedAttacks%5!==0)continue
    for(const partner of partners){
      if(partner!==u&&bonusShot(w,partner))fx(w,'boost',home(support),home(partner),.32,0,'Helio')
    }
  }
}
export function rally(w:World,u:Unit){
  combat(w).rallyUntil=later(w,5)
  for(const ally of w.units)if(ally.stats.cycle){
    fx(w,'rally',u,home(ally),.5,0,'Helio')
    u.assists++
  }
}

export function sunspot(w:World,u:Unit,shot:Shot){
  const e=tracked(w,shot)
  const center=e??shot.to
  const prism=shot.build[2]
  const damage=shot.stats.damage
  const radius=prism>=2?48:12
  const a=actor(w,u)
  a.pops++
  const exposed=nearby(w,center,radius)
  fx(w,'burst',center,center,.28,radius,'Helio')
  if(prism>=3){
    for(const foe of w.enemies)if(foe.protection==='Reveal'&&dist(center,foe)<=radius)open(w,foe,u,'Reveal')
  }
  if(prism===1){
    if(e&&vulnerable(w,e))strike(w,u,e,damage,'splash')
    return
  }
  for(const foe of exposed)strike(w,u,foe,damage,'splash')
  if(prism>=4){
    const other=w.enemies.filter(foe=>vulnerable(w,foe)&&dist(foe,center)>radius).sort(closest(center))[0]
    if(other){
      fx(w,'beam',center,other,.24,0,'Helio')
      strike(w,u,other,damage,'bonus')
    }
  }
  if(prism===5&&a.pops%3===0){
    const d=e?.d??shot.d
    addZone(w,{...point(center),kind:'choir',owner:u.id,lane:shot.lane,d,radius:25,
      end:nextBend(shot.lane,d),members:[],until:later(w,3)})
  }
}
