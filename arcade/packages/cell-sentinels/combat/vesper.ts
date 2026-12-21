import {eligible,intervals,reaches,vulnerable} from '../coverage'
import {dist,fork,nextBend,point,pump,type Lane} from '../geometry'
import {open} from '../outcomes'
import {fx,home,type Enemy,type Unit,type World} from '../world'
import {strike} from './damage'
import {actor,addZone,due,later,status} from './state'
import {displace,hold,mark} from './status'
import {first,targets} from './targeting'

function sonar(w:World,u:Unit){
  const a=actor(w,u),rank=u.build[0]
  if(rank<3||!due(a.pulseAt,w.time))return
  const p=home(u)
  a.pulseAt=later(w,4)
  fx(w,'scan',p,p,.48,u.stats.reach,'Vesper')
  if(rank===5)fx(w,'return',pump,p,.64,u.stats.reach,'Vesper')
  for(const e of w.enemies){
    if(e.protection!=='Reveal'||!eligible(w,u,e))continue
    const echo=rank===5&&e.d>=fork
    const tunnel=rank>=4&&intervals(u,e.lane).some(span=>e.d>=span.end&&e.d<=nextBend(e.lane,span.end))
    if(!echo&&!tunnel&&!reaches(u,e,e.lane,e.d))continue
    if(open(w,e,u,'Reveal')&&echo)mark(w,u,e)
  }
}

function switchPerch(w:World,u:Unit){
  if(!u.perch||u.build[1]<3)return
  const a=actor(w,u)
  if(!due(a.leapAt,w.time))return
  const alt={...u,atPerch:!u.atPerch}
  const now=targets(w,u).sort(first)[0]
  const next=targets(w,alt).sort(first)[0]
  if(!next||now&&first(now,next)<=0)return
  fx(w,'return',home(u),home(alt),.25,0,'Vesper')
  u.atPerch=alt.atPerch
  a.leapAt=later(w,.7)
  a.moonFang=u.build[1]>=4
}

export function listen(w:World,u:Unit){
  const a=actor(w,u)
  switchPerch(w,u)
  sonar(w,u)
  if(u.cooldown>0)return
  if(u.build[0]>=1){
    const sensed=w.enemies.filter(e=>e.protection==='Reveal'&&eligible(w,u,e)&&dist(home(u),e)<=u.stats.sight).sort(first)[0]
    if(sensed&&!reaches(u,sensed,sensed.lane,sensed.d)){
      u.attackPoint=point(sensed)
      const s=status(w,sensed)
      if(!s.imprint||due(s.imprint,w.time)){
        s.imprint=later(w,1)
        fx(w,'target',home(u),sensed,.64,22,'Vesper')
      }
    }
  }
  // A flight of hosts alone must still be rescuable. Count listening beats
  // without shooting at a closed host or wasting the ready dagger cooldown.
  if(u.build[2]>=3&&due(a.rescueAt,w.time)&&a.downbeat<2){
    const choices=targets(w,u)
    if(choices.length&&choices.every(e=>e.protection==='Extract')){
      a.downbeat++
      a.rescueAt=later(w,u.stats.cycle)
    }
  }
}
function screen(w:World,u:Unit,e:Enemy){
  if(u.build[2]>=4)addZone(w,{...point(e),owner:u.id,lane:e.lane,d:e.d,kind:'screen',radius:58,until:later(w,2)})
}

function dagger(w:World,u:Unit,e:Enemy,damage:number,free=false){
  const from=home(u)
  fx(w,'dagger',from,e,.16,0,'Vesper')
  if(u.build[0]>=2&&e.protection==='Reveal')open(w,e,u,'Reveal')
  return strike(w,u,e,damage,free?'bonus':'weapon',true)
}

export function vesper(w:World,u:Unit){
  const choices=targets(w,u)
  const a=actor(w,u)
  const [,ambush,guard]=u.build
  const downbeat=a.downbeat>=2&&due(a.rescueAt,w.time)
  const host=downbeat?choices.find(enemy=>enemy.protection==='Extract'):undefined
  const e=host??choices.find(enemy=>enemy.protection!=='Extract')
  if(!e)return false
  a.downbeat=downbeat?0:Math.min(2,a.downbeat+1)
  a.rescueAt=w.time
  u.attackPoint=point(e)
  if(e.protection==='Extract'){
    if(!open(w,e,u,'Extract'))return false
    fx(w,'slash',home(u),e,.25,0,'Vesper')
    screen(w,u,e)
    return true
  }
  const fresh=!a.seen.includes(e.id)
  if(fresh)a.seen.push(e.id)
  const isolated=!w.enemies.some(other=>other.id!==e.id&&other.hp>0&&dist(other,e)<=48)
  const power=u.stats.damage*(ambush>=2&&isolated?1.3:1)
  const solo=!status(w,e).attacker||status(w,e).attacker===u.id
  const result=dagger(w,u,e,power*(ambush&&fresh?2:1))
  const follow=dagger(w,u,e,power)
  if(a.moonFang){hold(w,e,1);a.moonFang=false}
  if(downbeat&&guard>0){
    for(const foe of choices.filter(other=>vulnerable(w,other)&&!other.large).slice(0,guard>=2?3:1)){
      if(displace(w,foe,foe.d-34))screen(w,u,foe)
    }
  }
  if(ambush===5&&solo&&(result.killed||follow.killed)&&due(a.huntAt,w.time)){
    a.huntAt=later(w,2)
    a.leapAt=w.time
    switchPerch(w,u)
    const next=targets(w,u)[0]
    if(next)for(let i=0;i<3&&next.hp>0;i++)dagger(w,u,next,u.stats.damage,true)
  }
  return true
}
export function nightfall(w:World,u:Unit,lane:Lane){
  for(const e of w.enemies){
    if(e.lane!==lane||e.hp<=0)continue
    const masked=e.protection==='Reveal'
    if(masked)open(w,e,u,'Reveal')
    if((masked||e.kind==='Mimic')&&vulnerable(w,e))dagger(w,u,e,u.stats.damage,true)
  }
}
