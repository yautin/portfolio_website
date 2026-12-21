import {DT} from '../../platform/math'
import {vulnerable} from '../coverage'
import {at,dist,fork,lanes,point,routes,type Lane,type Vec} from '../geometry'
import {open} from '../outcomes'
import {fx,type Enemy,type Unit,type World} from '../world'
import {strike} from './damage'
import {actor,addZone,combat,due,later,schedule,tracked,unitById,type Shot,type Zone} from './state'
import {hold,slow} from './status'
import {closest,first,nearby,targets} from './targeting'

type Anchor=Vec & {lane:Lane;d:number}
type Payload=Pick<Shot,'stats'|'build'>
const anchor=(lane:Lane,d:number):Anchor=>({...at(lane,d),lane,d})
const scrub=(w:World,p:Vec,radius:number)=>{
  w.film=w.film.filter(patch=>dist(p,patch)>radius+patch.radius)
}

function mine(w:World,u:Unit,p:Anchor,small=false){
  const radius=u.stats.burst*(small?.65:1)
  addZone(w,{...point(p),owner:u.id,kind:'mine',radius,small,lane:p.lane,d:p.d,until:later(w,120)})
  fx(w,'mine',u,p,.32,radius,'Boomi')
}
function blast(w:World,u:Unit,p:Anchor,radius:number,damage:number,payload:Payload,
  mode:'shell'|'mine'|'small'|'blast'){
  scrub(w,p,radius)
  fx(w,'burst',p,p,.36,radius,'Boomi')
  const [demolition,,fireworks]=payload.build
  const exposed=nearby(w,p,radius)
  if(mode==='shell'&&demolition>=2){
    const candidates=w.enemies.filter(e=>e.protection==='Peel'&&e.hp>0&&e.immuneUntil<=w.time&&
      (dist(e,p)<=20||demolition>=4&&e.lane===p.lane&&Math.abs(e.d-p.d)<=96))
    candidates.sort((a,b)=>Number(b.kind==='Capsulo')-Number(a.kind==='Capsulo')||closest(p)(a,b))
    for(const e of candidates.slice(0,demolition>=4?3:1))open(w,e,u,'Peel')
  }
  let dropped=false
  for(const e of exposed){
    const center=dist(e,p)<=20
    const power=mode==='shell'&&center&&demolition?damage*1.4:damage
    const result=strike(w,u,e,power,mode==='shell'&&center?'weapon':'splash')
    if(!result.killed||mode!=='mine'&&mode!=='small')continue
    if(fireworks>=3&&mode==='mine'&&!dropped){
      mine(w,u,e,true)
      dropped=true
    }
    if(fireworks>=4)for(const child of result.children)strike(w,u,child,damage,'splash')
  }
}

/** Visit connected reefs once, even when three foam circles form a loop. */
function reef(w:World,u:Unit,p:Anchor,radius:number){
  const patches=combat(w).zones.filter(z=>z.kind==='foam'&&z.owner===u.id&&z.until>w.time)
  const visited=new Set<Zone>()
  const queue=[{...p,radius}]
  while(queue.length){
    const current=queue.pop()!
    for(const z of patches){
      if(visited.has(z)||dist(current,z)>z.radius+current.radius)continue
      visited.add(z)
      queue.push({...point(z),d:z.d,lane:z.lane,radius:z.radius})
      blast(w,u,z,z.radius,u.stats.damage,u,'blast')
    }
  }
}
function shell(w:World,u:Unit,p:Anchor,target:Enemy|undefined,layMine:boolean){
  const duration=dist(u,p)/u.stats.projectile
  schedule(w,u,u,p,duration,{kind:'granule',mine:layMine},target)
  fx(w,'granule',u,p,duration,u.stats.burst,'Boomi')
}
export function boomi(w:World,u:Unit){
  const choices=targets(w,u)
  if(!choices.length)return false
  const [demolition,,fireworks]=u.build
  const n=actor(w,u).attacks+1
  const layMine=fireworks>=1&&n%3===0
  const target=choices[0]
  u.attackPoint=point(target)
  if(demolition===5&&n%4===0){
    for(const lane of lanes)shell(w,u,anchor(lane,fork+65),undefined,layMine)
  }else shell(w,u,target,target,layMine)
  return true
}

export function granule(w:World,u:Unit,shot:Extract<Shot,{kind:'granule'}>){
  const target=tracked(w,shot)
  const p=target??{...shot.to,lane:shot.lane,d:shot.d}
  const radius=shot.stats.burst
  const [demolition,foam]=shot.build
  blast(w,u,p,radius,shot.stats.damage,shot,'shell')
  if(demolition>=3){
    for(let i=-1;i<=1;i++){
      const center=anchor(p.lane,p.d+i*38)
      const burst=schedule(w,u,p,center,.24+.13*i,{kind:'cluster',radius:radius*.72})
      burst.stats=shot.stats
      burst.build=shot.build
    }
  }
  if(foam===5)reef(w,u,p,radius)
  if(foam>0){
    addZone(w,{...point(p),owner:u.id,kind:'foam',radius,lane:p.lane,d:p.d,members:[],until:later(w,2)})
    fx(w,'foam',p,p,.44,radius,'Boomi')
  }
  if(shot.mine)mine(w,u,p)
}
export function detonate(w:World,u:Unit,shot:Extract<Shot,{kind:'ring'|'cluster'|'double'|'finale'}>){
  const center={...shot.to,lane:shot.lane,d:shot.d}
  if(shot.kind==='finale'){
    explodeMine(w,u,tracked(w,shot)??center,shot.radius,shot.small)
    return
  }
  const small=shot.kind==='cluster'||shot.kind==='double'&&shot.small
  const damage=shot.stats.damage*(small?.65:1)
  blast(w,u,center,shot.radius,damage,shot,shot.kind==='double'?'small':'blast')
}

export function bonusGranule(w:World,u:Unit,e:Enemy){
  blast(w,u,e,u.stats.burst,u.stats.damage,u,'blast')
  if(e.protection==='Peel'&&u.build[0]>=2)open(w,e,u,'Peel')
}
export function popOff(w:World,u:Unit,lane:Lane,d:number){
  const p=anchor(lane,d)
  for(const [i,radius] of [52,92,132].entries())schedule(w,u,u,p,i*.26,{kind:'ring',radius})
}

function explodeMine(w:World,u:Unit,p:Anchor,radius:number,small:boolean){
  blast(w,u,p,radius,u.stats.damage*(small?.65:1),u,small?'small':'mine')
  if(u.build[2]>=2)schedule(w,u,p,p,.5,{kind:'double',radius,small})
}
export function fireworks(w:World,u:Unit){
  if(u.build[2]<5||actor(w,u).finale)return
  const foes=w.enemies.filter(e=>vulnerable(w,e)).sort(first)
  if(!foes.some(e=>e.d>=routes[e.lane].merge))return
  const unused=combat(w).zones.filter(z=>z.kind==='mine'&&z.owner===u.id&&z.until>w.time)
  if(!unused.length)return
  actor(w,u).finale=true
  for(const z of unused){
    const e=foes.shift()
    if(!e||z.kind!=='mine')break
    fx(w,'granule',z,e,.3,z.radius,'Boomi')
    z.until=w.time
    schedule(w,u,z,e,.3,{kind:'finale',radius:z.radius,small:z.small},e)
  }
}

export function field(w:World,z:Extract<Zone,{kind:'foam'|'mine'}>){
  if(due(z.until,w.time))return
  const u=unitById(w,z.owner)
  if(!u)return
  if(z.kind==='mine'){
    if(nearby(w,z,28).length){
      z.until=w.time
      explodeMine(w,u,z,z.radius,z.small)
    }
    return
  }
  const foam=u.build[1]
  if(u.hero==='Boomi'&&foam>=4){
    z.d=Math.max(0,z.d-44*DT)
    Object.assign(z,at(z.lane,z.d))
  }
  scrub(w,z,z.radius)
  if(u.hero!=='Boomi'||foam<2)return
  for(const e of nearby(w,z,z.radius)){
    slow(w,e,.25,.1)
    if(foam>=3&&!e.large&&!z.members.includes(e.id)&&z.members.length<3){
      z.members.push(e.id)
      hold(w,e,1)
    }
  }
}
