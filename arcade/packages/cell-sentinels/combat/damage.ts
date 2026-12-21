import {vulnerable} from '../coverage'
import {hit} from '../outcomes'
import {fx,home,type Enemy,type Unit,type World} from '../world'
import {actor,combat,due,later,schedule,status,unitById} from './state'
import {applyTag,nearestExposed,slow} from './status'
import {linked,onLine} from './targeting'

type DamageKind='weapon'|'bonus'|'splash'|'shared'|'eat'
type Outcome=ReturnType<typeof hit>
const miss=():Outcome=>({dealt:0,killed:false,children:[]})

function onDirectHit(w:World,u:Unit,e:Enemy,amount:number,dealt:number){
  for(const supporter of w.units){
    if(supporter.hero!=='Helio'||!linked(w,supporter).includes(u))continue
    const a=actor(w,supporter)
    a.linkedHits++
    const [,coolant,prism]=supporter.build
    const source=actor(w,u)
    const attacks=source.attacks+Number(source.firing)
    // A weapon can make several hits in one pass. Shade and Cold Front
    // apply to just one target on that pass, independently for each link.
    const frost=a.frost[u.id]
    if(coolant&&(frost===undefined||coolant>=2&&attacks%5===0&&attacks!==frost)){
      slow(w,e,.2,2)
      a.frost[u.id]=attacks
    }
    if(prism&&a.linkedHits%4===0){
      fx(w,'sparkle',e,e,1,14,'Helio')
      schedule(w,supporter,e,e,1,{kind:'sunspot'},e)
    }
  }

  // A shared hit or wake bonus never enters this path. Crossing several
  // wakes or nets at once therefore cannot multiply the same attack.
  const mesh=combat(w).zones.find(z=>z.kind==='thread'&&z.until>w.time&&z.snaredUntil[e.id]>w.time&&
    (unitById(w,z.owner)?.build[1]??0)>=4)
  if(mesh?.kind==='thread'){
    for(const other of w.enemies){
      if(other!==e&&mesh.snaredUntil[other.id]>w.time&&vulnerable(w,other)){
        strike(w,u,other,dealt*.25,'shared')
        fx(w,'net',e,other,.12,0,'Zip')
      }
    }
  }
  if(combat(w).zones.some(z=>z.kind==='wake'&&z.owner!==u.id&&onLine(z,home(u),e,z.radius))){
    const bonus=nearestExposed(w,e,105)[0]
    if(bonus){
      strike(w,u,bonus,amount,'bonus')
      fx(w,'spark',e,bonus,.12,0,'Zip')
    }
  }
}

/** Single damage gateway, including bonus and splash attacks. Only Vesper's
 * daggers may contact a closed mask. They cannot carry statuses through it. */
export function strike(w:World,u:Unit,e:Enemy,amount:number,kind:DamageKind='weapon',privateSight=false):Outcome {
  const exposed=vulnerable(w,e)
  if(!exposed&&!(privateSight&&u.stats.privateSight&&e.protection==='Reveal'&&e.hp>0&&due(e.immuneUntil,w.time)))return miss()
  const before=e.act,s=status(w,e)
  const tag=e.tagUntil-w.time
  let damage=amount
  if(exposed&&kind!=='shared'){
    if(tag>0&&(kind==='weapon'||kind==='bonus'))damage*=1.2
    if((s.boostUntil??0)>w.time)damage*=1.3
    if((s.faultUntil??0)>w.time)damage*=1.25
    if(e.markUntil>w.time&&s.marks){
      // Signal and Pinpoint can coexist without multiplying identical
      // copies or letting a later mark cancel an earlier one.
      let signal=false,pinpoint=false
      for(const marker of w.units){
        if(marker.id===u.id||(s.marks[marker.id]??0)<=w.time)continue
        if(marker.hero==='Gulp'&&marker.build[2]>=2)signal=true
        if(!pinpoint&&marker.hero==='Atlas'&&marker.build[1]>=2&&due(actor(w,marker).pinpointAt,w.time)){
          actor(w,marker).pinpointAt=later(w,1)
          pinpoint=true
        }
      }
      if(signal)damage*=1.2
      if(pinpoint)damage*=2
    }
  }
  // Film resists damage, but cannot split a whole swallow or an execution.
  const outcome=hit(w,e,u,kind==='eat'?Math.max(e.maxHp,e.hp)*2:damage,privateSight)
  if(outcome.dealt<=0)return outcome
  s.attacker=s.attacker===undefined||s.attacker===u.id?u.id:-1
  if(outcome.killed&&s.bloom&&s.bloom.until>w.time){
    const {owner,until,build}=s.bloom
    const source=unitById(w,owner)
    if(source)for(const next of nearestExposed(w,e,100).slice(0,2))applyTag(w,source,next,until-w.time,{free:true,build})
  }
  if(kind==='weapon'&&exposed&&before===e.act)onDirectHit(w,u,e,amount,outcome.dealt)
  return outcome
}
