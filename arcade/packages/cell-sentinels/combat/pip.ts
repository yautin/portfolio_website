import {counters} from '../content'
import {families} from '../waves'
import {vulnerable} from '../coverage'
import {dist,lanes,pump} from '../geometry'
import {open} from '../outcomes'
import {fx,home,type Enemy,type Unit,type World} from '../world'
import {strike} from './damage'
import {actor,combat,due,later,point,schedule,status,tracked,type Shot} from './state'
import {applyTag,hold} from './status'
import {first,nearby,targets} from './targeting'

function launch(w:World,u:Unit,e:Enemy,free:boolean,refill=0,from=home(u)){
  const delay=dist(from,e)/u.stats.projectile
  fx(w,'tag',from,e,delay,0,'Pip')
  schedule(w,u,from,e,delay,{kind:'antibody',free,refill},e)
}

export function pip(w:World,u:Unit){
  const choices=targets(w,u)
  if(!choices.length)return false
  let focus=choices[0]
  if(u.build[1]&&!focus.protection){
    focus=choices.filter(e=>e.tagUntil<=w.time).sort(first)[0]??focus
  }
  u.attackPoint=point(focus)
  const a=actor(w,u)
  const refill=u.build[1]>=4&&!a.refill?a.attacks+1:0
  a.refill=false
  launch(w,u,focus,false,refill)
  if(u.stats.targets>1){
    const second=choices.find(e=>e!==focus)
    if(second)launch(w,u,second,false,refill)
  }
  return true
}

export function antibody(w:World,u:Unit,shot:Extract<Shot,{kind:'antibody'}>){
  const e=tracked(w,shot)
  if(!e)return
  const rescue=shot.build[1]
  if(e.protection==='Extract'&&rescue>=2&&open(w,e,u,'Extract')){
    if(rescue>=3)hold(w,e,1.5)
    const a=actor(w,u)
    if(shot.refill&&shot.refill===a.attacks&&!a.refill){
      a.refill=true
      u.cooldown=0
    }
    if(rescue===5){
      for(const other of nearby(w,e,78))if(other!==e)applyTag(w,u,other,shot.stats.tag,{build:shot.build})
      if(!a.shielded){
        a.shielded=true
        w.shield++
        fx(w,'boost',u,pump,.5,44,'Pip')
      }
    }
  }
  if(!vulnerable(w,e))return
  applyTag(w,u,e,shot.stats.tag,{free:shot.free,visual:false,build:shot.build})
  strike(w,u,e,shot.stats.damage,shot.free?'bonus':'weapon')
}
export function recallTag(w:World,e:Enemy){
  if(combat(w).echoUsed||!vulnerable(w,e))return
  const source=w.units.find(u=>u.hero==='Pip'&&u.build[2]>=2)
  if(source&&applyTag(w,source,e,source.stats.tag,{free:true}))combat(w).echoUsed=true
}
function untagged(w:World){
  return w.enemies.filter(e=>vulnerable(w,e)&&e.tagUntil<=w.time&&
    !w.combat?.shots.some(s=>s.kind==='antibody'&&s.target===e.id)).sort(first)
}
export function flock(w:World,u:Unit){
  const choices=w.enemies.filter(e=>vulnerable(w,e)).sort((a,b)=>
    Number(a.tagUntil>w.time)-Number(b.tagUntil>w.time)||first(a,b)).slice(0,6)
  for(const e of choices)launch(w,u,e,true)
  if(choices.length<6){
    const a=actor(w,u)
    a.orbit=6-choices.length
    a.orbitUntil=later(w,3)
    fx(w,'flock',pump,pump,3,45,'Pip')
  }
}
export function satellites(w:World,u:Unit){
  const a=actor(w,u)
  if(u.build[0]===5&&due(a.owlsAt,w.time)){
    const choices=untagged(w)
    for(const lane of lanes){
      const e=choices.find(other=>other.lane===lane&&!a.seen.includes(other.id))
      if(!e)continue
      a.seen.push(e.id)
      applyTag(w,u,e)
    }
    a.owlsAt=later(w,2)
  }
  if(a.orbit>0&&a.orbitUntil>w.time){
    for(const e of untagged(w).slice(0,a.orbit)){
      launch(w,u,e,true,0,pump)
      a.orbit--
    }
  }
  if(u.build[2]<3)return
  for(const e of w.enemies){
    const kind=counters.find(counter=>families[counter]===e.kind)
    if(!kind||!w.learned[kind]||!vulnerable(w,e))continue
    const s=status(w,e)
    if(!s.doubleTake||!s.tagEnd||!due(s.tagEnd,w.time))continue
    s.doubleTake=false
    launch(w,u,e,true)
  }
}
