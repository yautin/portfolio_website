import {counters,type Counter,type Hero,type Kind} from './content'
import {at,clamp,dist,epsilon,gateDistance,routes,type Lane,type Vec} from './geometry'
import {fx,notify,type World,type Enemy,type Unit} from './world'
import {escorts,foes} from './waves'

export function runResult(w:World){
  return {
    score:w.defeated*10+w.hearts*100+w.intercepts*25,
    time:w.elapsed,
    medal:w.state!=='won'?0:w.hearts>=10?3:w.hearts>=5?2:1
  }
}

export function moveTo(e:Enemy,d:number){
  e.d=clamp(d,0,routes[e.lane].length)
  Object.assign(e,at(e.lane,e.d))
}
export function inFilm(w:World,p:Vec){
  return w.film.some(f=>f.until>w.time&&dist(f,p)<=f.radius+epsilon)
}

export function spawn(w:World,kind:Kind,lane:Lane,d=0,segment=0,group=w.nextId){
  const spec=foes[kind]
  // A tiny seeded spread separates the march. Retry restores the seed.
  w.seed=(Math.imul(1664525,w.seed)+1013904223)>>>0
  const speed=spec.speed*(kind==='Prince'||kind==='Wriggles'?1:.975+.05*w.seed/4294967296)
  const hp=kind==='Prince'?spec.hp:Math.round(spec.hp*(1+Math.max(w.wave-4,0)*.047))
  const e:Enemy={
    ...at(lane,d),id:w.nextId++,kind,lane,d,hp,maxHp:hp,speed,large:spec.large,protection:spec.armor,
    act:0,segment,group,immuneUntil:0,tagUntil:0,markUntil:0,slowUntil:0,slow:0,stunUntil:0,
    bound:false,hitAt:-10,openedAt:-10,dropped:false,passedGate:d>=gateDistance,nextFilm:0,dashUntil:0
  }
  w.enemies.push(e)
  return e
}

export function escort(w:World,boss:Enemy) {
  // Small escorts enter ahead of the gate, staggered behind the parade.
  // New acts may begin early. Never put an escort past the interception point.
  const lane=boss.act===1?'upper':'lower'
  for(const [i,kind] of escorts[boss.act].entries()){
    const start=Math.min(gateDistance-10,boss.d)-i*48
    if(start>=0)spawn(w,kind,lane,start)
    else w.queue.push({tick:w.tick+Math.ceil(-start*60/foes[kind].speed),kind,lane})
  }
  w.queue.sort((a,b)=>a.tick-b.tick)
}
function learn(w:World,counter:Counter,hero:Hero){
  if(w.learned[counter])return
  w.learned[counter]=hero
  notify(w,hero+' learned '+counter+' · Recall next wave')
}
function strip(w:World,e:Enemy,counter:Counter,hero:Hero){
  e.protection=null
  e.openedAt=w.time
  fx(w,counter,e,e,.64,e.kind==='Prince'?56:32,hero)
}
/** Every opening, including a memory, has exactly one transition. */
export function open(w:World,e:Enemy,u:Unit,counter:Counter){
  if(e.hp<=0||e.immuneUntil>w.time+epsilon||e.protection!==counter)return false
  strip(w,e,counter,u.hero)
  learn(w,counter,u.hero)
  u.opened++
  return true
}
export function intercept(w:World,e:Enemy){
  if(e.passedGate||e.d<gateDistance||e.hp<=0)return false
  e.passedGate=true
  if(!e.protection||e.kind==='Prince')return false
  const gate=w.recall.find(g=>g.charges>0&&e.lane===g.lane&&e.protection===g.counter)
  if(!gate)return false
  strip(w,e,gate.counter,gate.hero)
  gate.charges--
  w.intercepts++
  const p=at(e.lane,gateDistance)
  fx(w,'recall',p,e,.84,36,gate.hero)
  return true
}
function transform(w:World,e:Enemy){
  e.act++
  e.hp=e.maxHp
  e.protection=counters[e.act]
  e.tagUntil=e.markUntil=e.slowUntil=e.stunUntil=e.slow=0
  e.bound=false
  e.immuneUntil=w.time+1.2
  fx(w,'transform',e,e,1.2,65)
  notify(w,'Act '+(e.act+1)+' · '+e.protection+' the Prince')
  escort(w,e)
}
export function hit(w:World,e:Enemy,u:Unit,damage:number,privateSight=false){
  const result={dealt:0,killed:false,children:[] as Enemy[]}
  if(e.hp<=0||e.immuneUntil>w.time+epsilon||damage<=0)return result
  const solo=privateSight&&u.stats.privateSight&&e.protection==='Reveal'
  if(e.protection&&!solo)return result
  const amount=Math.min(e.hp,damage*(inFilm(w,e)?.5:1))
  e.hp-=amount
  e.hitAt=w.time
  u.damage+=amount
  result.dealt=amount
  fx(w,'hit',e,e,.16,Math.min(23,8+amount*.33),u.hero)
  if(e.hp>epsilon)return result
  if(solo)openSolo(w,e,u)
  if(e.kind==='Prince'&&e.act<2){
    transform(w,e)
    return result
  }
  e.hp=0
  result.killed=true
  u.kills++
  w.defeated++
  fx(w,'pop',e,e,.32,e.large?40:24,u.hero)
  if(e.kind==='Splitzy'&&!e.bound){
    for(const offset of [-14,14])result.children.push(spawn(w,'Dashbug',e.lane,Math.max(0,e.d+offset)))
  }
  return result
}
function openSolo(w:World,e:Enemy,u:Unit){
  strip(w,e,'Reveal',u.hero)
  learn(w,'Reveal',u.hero)
  u.opened++
}
