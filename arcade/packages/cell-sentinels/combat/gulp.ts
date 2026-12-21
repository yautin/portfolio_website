import {vulnerable} from '../coverage'
import {dist,inSector,nearest} from '../geometry'
import {open} from '../outcomes'
import {fx,home,type Enemy,type Unit,type World} from '../world'
import {strike} from './damage'
import {actor,addZone,combat,due,later,point,status} from './state'
import {displace,hold,mark,slow} from './status'
import {bonusShot} from './support'
import {first,nearby,order,strongest,targets} from './targeting'

export function fortress(w:World,u:Unit){
  const tier=u.build[1]
  if(!tier)return
  const a=actor(w,u)
  if(tier===5&&due(a.wallAt,w.time)){
    a.wallAt=later(w,10)
    const anchor=nearest(u)
    if(anchor.distance<=u.stats.reach){
      addZone(w,{...anchor.point,owner:u.id,kind:'wall',lane:anchor.lane,d:anchor.d,radius:42,until:later(w,3)})
      fx(w,'wall',u,anchor.point,3,42,'Gulp')
    }
  }
  if(u.cooldown<=0||a.braceAt>a.attacks||tier<4&&u.cooldown*u.stats.cycle>1)return
  const foes=nearby(w,u,u.stats.reach).filter(e=>e.kind!=='Prince').sort(first).slice(0,tier>=4?3:1)
  if(!foes.length)return
  a.braceAt=a.attacks+1
  for(const e of foes){
    hold(w,e,1)
    fx(w,'brace',u,e,.6,22,'Gulp')
  }
}

function command(w:World,u:Unit){
  const a=actor(w,u),tier=u.build[2]
  a.meals++
  if(!tier)return
  const foe=nearby(w,u,u.stats.reach).sort(strongest)[0]
  if(foe)mark(w,u,foe)
  if(tier>=4&&foe){
    const ally=w.units.filter(other=>['Rocco','Pip','Vesper','Zip','Boomi'].includes(other.hero))
      .sort((a,b)=>dist(home(a),u)-dist(home(b),u)||a.id-b.id)[0]
    if(ally)bonusShot(w,ally,foe)
  }
  if(tier===5&&a.meals%5===0){
    combat(w).marshalUntil=later(w,5)
    for(const ally of w.units)if(ally.stats.cycle)fx(w,'boost',u,home(ally),.32,0,'Gulp')
  }
}
function bite(w:World,u:Unit,prey:Enemy[],captain=false){
  const a=actor(w,u)
  const worldEater=!captain&&u.build[0]===5&&(a.bites+1)%3===0
  const capacity=captain?4:worldEater?6:u.stats.targets
  const batch=prey.filter(e=>vulnerable(w,e)&&!e.large).slice(0,capacity)
  if(!batch.length)return false
  a.bites++
  for(const e of batch){
    fx(w,'bite',e,u,.24,20,'Gulp')
    strike(w,u,e,e.hp,'eat')
  }
  command(w,u)
  if(worldEater){
    const large=nearby(w,u,u.stats.pull).sort(strongest)[0]
    if(large){
      fx(w,'spark',u,large,.16,0,'Gulp')
      strike(w,u,large,u.stats.damage,'bonus')
    }
  }
  return batch.length===capacity
}
function punch(w:World,u:Unit,large:Enemy){
  fx(w,'punch',u,large,.21,20,'Gulp')
  strike(w,u,large,u.stats.damage)
  if(u.build[1]>=2&&!status(w,large).bumped&&displace(w,large,large.d-22))status(w,large).bumped=true
  if(u.build[1]>=3){
    fx(w,'burst',large,large,.34,74,'Gulp')
    for(const e of nearby(w,large,74))slow(w,e,.35,2)
  }
}

export function gulp(w:World,u:Unit){
  // The scanner and acid work even when the bite would otherwise be empty.
  let choices=targets(w,u)
  if(!choices.length)return false
  const [devourer,,commander]=u.build
  const mask=choices.find(e=>e.protection==='Reveal')
  if(mask&&commander>=3){
    const aim=Math.atan2(mask.y-u.y,mask.x-u.x)
    fx(w,'scan',u,mask,.28,u.stats.reach,'Gulp')
    for(const enemy of choices)if(enemy.protection==='Reveal'&&inSector(u,enemy,aim,90))open(w,enemy,u,'Reveal')
  }
  const helmet=choices.find(e=>e.protection==='Peel')
  if(devourer>=2&&helmet)open(w,helmet,u,'Peel')
  choices=targets(w,u).filter(e=>vulnerable(w,e))
  const target=choices[0]??helmet??mask
  if(!target)return false
  u.attackPoint=point(target)
  if(target.large)punch(w,u,target)
  else if(bite(w,u,choices)&&devourer>=4){
    // A free bite still peels one dome. It cannot trigger another bite.
    const second=targets(w,u).find(e=>e.protection==='Peel')
    if(second)open(w,second,u,'Peel')
    bite(w,u,targets(w,u))
  }
  return true
}

export function squeeze(w:World,u:Unit){
  const prey=w.enemies.filter(e=>vulnerable(w,e)&&!e.large)
    .sort((a,b)=>order(w,u,a,b))
  if(!prey.length)return false
  u.cooldown=0
  u.attackPoint=point(prey[0])
  bite(w,u,prey,true)
  u.cooldown=1
  return true
}
