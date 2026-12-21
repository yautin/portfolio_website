import {bankUnit,settle} from './bank'
import {canFilm,linkedSpeed,preventLeak,recallTag,stepCombat} from './combat'
import {nextBend,point,pump,routes} from './geometry'
import {escort,intercept,moveTo,spawn} from './outcomes'
import {waves} from './waves'
import {fx,notify,type World,type Enemy} from './world'

export function refreshGates(w:World){
  const extra=w.units.some(u=>u.stats.charges>0)
  if(!w.units.some(u=>u.stats.secondGate))w.recall.splice(1)
  for(const [i,g] of w.recall.entries())g.charges=i===0?3+Number(extra):2
}
export function launch(w:World){
  w.state='running'
  w.time=w.tick=0
  w.combat=undefined
  w.queue=waves[w.wave-1].spawns.slice()
  w.bank.eligible=!!bankUnit(w)&&w.wave<15
  w.casts=w.shield=0
  w.castAt=-10
  w.leak=w.message=''
  w.effects=[]
  refreshGates(w)
  for(const u of w.units){
    u.atPerch=false
    u.attackAt=-10
    u.cooldown=0
    u.attackPoint=undefined
  }
  fx(w,'start',pump,pump)
}
function clear(w:World){
  if(w.cleared>=w.wave)return
  w.cleared=w.wave
  if(w.wave===15){
    w.state='won'
    fx(w,'win',pump,pump)
    return
  }
  const earned=settle(w)
  w.wallet+=120
  if(w.locked)w.heat=0
  else if(w.casts<2){
    const coolant=w.units.some(u=>u.hero==='Helio'&&u.build[1]>=3)
    w.heat=Math.max(0,w.heat-(coolant?2:1))
  }
  w.locked=w.heat>=3
  const learned=Object.keys(w.learned).length>Object.keys(w.available).length
  w.available={...w.learned}
  refreshGates(w)
  w.wave++
  w.state='planning'
  w.film=[]
  w.shield=0
  w.combat=undefined
  w.time=w.tick=0
  for(const u of w.units){
    u.attackAt=-10
    u.atPerch=false
    u.cooldown=0
  }
  const gain=earned?'120 ATP + '+earned+' from Mito':'120 ATP'
  notify(w,'Wave clear · '+gain+(learned?' · New Recall ready':''),learned?4:2.6)
  fx(w,'clear',pump,pump,.8)
}
function arrive(w:World){
  while(w.queue.length&&w.queue[0].tick<=w.tick){
    const {kind,lane,segment,group}=w.queue.shift()!
    const e=spawn(w,kind,lane,0,segment,group)
    if(kind==='Prince')escort(w,e)
    if(kind==='Wriggles'&&!segment){
      for(let i=1;i<4;i++){
        w.queue.push({tick:w.tick+30*i,kind,lane,segment:i,group:e.id})
      }
      w.queue.sort((a,b)=>a.tick-b.tick)
    }
  }
}
function leak(w:World,e:Enemy){
  if(e.kind!=='Prince'&&preventLeak(w,e))return
  const boss=e.kind==='Prince'
  const cost=boss?w.hearts:e.large&&e.kind!=='Wriggles'?2:1
  const saved=boss?0:Math.min(cost,w.shield)
  w.shield-=saved
  e.hp=0
  w.hearts=Math.max(0,w.hearts-cost+saved)
  const cause=e.protection?'Needs '+e.protection:'Escaped the last bend'
  w.leak=(e.kind==='Prince'?'The Prince':e.kind)+' · '+e.lane+' · '+cause
  notify(w,w.leak+(cost===saved?' · Shielded':' · −'+(cost-saved)+' ♥'))
  fx(w,saved?'shield':'leak',e,pump,.53)
  if(!w.hearts){
    w.failure={kind:e.kind,lane:e.lane,protection:e.protection}
    w.state='lost'
    fx(w,'lose',pump,pump)
  }
}
function travel(w:World,e:Enemy,assist:boolean){
  if(e.hp<=0||e.immuneUntil>w.time||e.stunUntil>w.time)return
  const speed=e.speed*(e.dashUntil>w.time?2:1)*(e.slowUntil>w.time?1-e.slow:1)
  const d=e.d+linkedSpeed(w,e,speed)*(assist?.8:1)/60
  if(e.kind==='Dashbug'&&d>=nextBend(e.lane,e.d)){
    e.dashUntil=w.time+.64
    fx(w,'dash',e,e,.25,15)
  }
  moveTo(e,d)
  if(intercept(w,e))recallTag(w,e)
  if(e.kind==='Sludge'&&d>=e.nextFilm){
    e.nextFilm=d+22
    if(canFilm(w,e))w.film.push({...point(e),radius:35,until:w.time+5})
  }
  if(e.kind==='Sporeball'&&!e.dropped&&d>=routes[e.lane].bends[1]){
    e.dropped=true
    for(const offset of [-41,0,41])spawn(w,'Blip',e.lane,d+offset)
    fx(w,'pop',e,e,.38,44)
  }
  if(d>=routes[e.lane].length)leak(w,e)
}
export function step(w:World,assist=false){
  if(w.state==='lost'||w.state==='won')return
  w.anim+=1/60
  if(w.effects.length)w.effects=w.effects.filter(f=>w.anim-f.start<f.duration)
  if(w.state!=='running')return
  arrive(w)
  w.time=++w.tick/60
  w.elapsed+=1/60
  if(w.film.length)w.film=w.film.filter(f=>f.until>w.time)
  stepCombat(w)
  const count=w.enemies.length
  for(let i=0;i<count;i++){
    travel(w,w.enemies[i],assist)
    if(!w.hearts)return
  }
  w.enemies=w.enemies.filter(e=>e.hp>0)
  if(!w.enemies.length&&!w.queue.length)clear(w)
}
