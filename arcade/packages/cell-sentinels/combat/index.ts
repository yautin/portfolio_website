import {DT} from '../../platform/math'
import {intervals,vulnerable} from '../coverage'
import {fork,point,type Vec} from '../geometry'
import {fx,type Enemy,type Unit,type World} from '../world'
import {atlas,wideScan} from './atlas'
import {boomi,detonate,fireworks,granule,popOff} from './boomi'
import {fortress,gulp,squeeze} from './gulp'
import {antibody,flock,pip,satellites} from './pip'
import {blade,crosscut,guardian,raze} from './raze'
import {bolt,broadside,rocco} from './rocco'
import {actor,combat,due,unitById} from './state'
import {displace,refreshSlows} from './status'
import {afterAttack,rally,speedBonus,sunspot} from './support'
import {captainAim,castHasTarget} from './targeting'
import {listen,nightfall,vesper} from './vesper'
import {pursue,spark,tripwire,zip} from './zip'
import {stepZones} from './zones'

export {captainAim,castHasTarget,targets} from './targeting'
export {speedBonus} from './support'
export {linkedSpeed} from './status'
export {recallTag} from './pip'
export {canFilm} from './zones'

function fire(w:World,u:Unit,barrel:0|1){
  switch(u.hero){
    case 'Gulp':return gulp(w,u)
    case 'Zip':return zip(w,u)
    case 'Pip':return pip(w,u)
    case 'Raze':return raze(w,u)
    case 'Boomi':return boomi(w,u)
    case 'Vesper':return vesper(w,u)
    case 'Atlas':return atlas(w,u)
    case 'Rocco':return rocco(w,u,barrel)
    default:return false
  }
}

function cadence(w:World,u:Unit,barrel:0|1){
  const a=actor(w,u)
  const remaining=(barrel?a.second:u.cooldown)-DT*(1+speedBonus(w,u,barrel))/u.stats.cycle
  if(barrel)a.second=Math.max(0,remaining)
  else u.cooldown=Math.max(0,remaining)
  if(remaining>1e-8)return
  // The second barrel waits after an idle gap. Both winches recharge
  // independently, but cannot discharge at the same target on one tick.
  if(barrel&&u.attackAt===w.time){a.second=.5;return}
  a.firing=true
  const fired=fire(w,u,barrel)
  a.firing=false
  if(!fired)return
  u.attackAt=w.time
  if(barrel)a.second=1
  else if(u.cooldown<=1e-8)u.cooldown=1
  a.attacks++
  afterAttack(w,u)
}

function impact(w:World){
  const state=combat(w)
  if(!state.shots.length)return
  const shots=state.shots
  state.shots=[]
  for(const s of shots){
    if(!due(s.at,w.time)){
      state.shots.push(s)
      continue
    }
    const u=unitById(w,s.owner)
    if(!u)continue
    switch(s.kind){
      case 'bolt':bolt(w,u,s);break
      case 'spark':spark(w,u,s);break
      case 'antibody':antibody(w,u,s);break
      case 'blade':blade(w,u,s);break
      case 'granule':granule(w,u,s);break
      case 'ring':case 'cluster':case 'double':case 'finale':detonate(w,u,s);break
      case 'sunspot':sunspot(w,u,s);break
    }
  }
}

export function stepCombat(w:World){
  refreshSlows(w)
  impact(w)
  stepZones(w)
  for(const u of w.units){
    if(!u.stats.cycle)continue
    switch(u.hero){
      case 'Gulp':fortress(w,u);break
      case 'Zip':pursue(w,u);break
      case 'Pip':satellites(w,u);break
      case 'Boomi':fireworks(w,u);break
      case 'Vesper':listen(w,u);break
      case 'Raze':guardian(w,u);break
    }
    cadence(w,u,0)
    if(u.hero==='Rocco'&&u.build[0]===5)cadence(w,u,1)
  }
}

export function activate(w:World,u:Unit,p:Vec){
  if(!castHasTarget(w,u,p))return false
  const aim=captainAim(u.hero,p,w)
  switch(u.hero){
    case 'Gulp':if(!squeeze(w,u))return false;break
    case 'Zip':tripwire(w,u,aim!.lane,aim!.d);break
    case 'Pip':flock(w,u);break
    case 'Raze':crosscut(w,u,aim!.lane,aim!.start,aim!.end);break
    case 'Boomi':popOff(w,u,aim!.lane,aim!.d);break
    case 'Vesper':nightfall(w,u,aim!.lane);break
    case 'Atlas':wideScan(w,u);break
    case 'Rocco':broadside(w,u,aim!.lane,aim!.start,aim!.end);break
    case 'Helio':rally(w,u);break
    default:return false
  }
  u.attackAt=w.time
  if(aim)u.attackPoint=point(aim.point)
  return true
}

export function preventLeak(w:World,e:Enemy){
  if(!vulnerable(w,e)||e.kind==='Prince')return false
  for(const u of w.units){
    const a=actor(w,u)
    let to:number|undefined
    if(u.hero==='Zip'&&u.build[0]===5&&!e.large&&!a.catches[e.lane]){
      to=fork
      a.catches[e.lane]=true
    }
    if(u.hero==='Vesper'&&u.build[2]===5&&!a.saved){
      to=intervals(u,e.lane)[0]?.start
      if(to!==undefined)a.saved=true
    }
    if(to===undefined||!displace(w,e,to))continue
    fx(w,'return',u,e,.52,0,u.hero)
    u.assists++
    return true
  }
  return false
}
