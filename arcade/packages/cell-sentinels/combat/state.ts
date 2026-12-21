import type {Build,Stats} from '../content'
import {point,type Lane,type Vec} from '../geometry'
import type {Enemy,Unit,World} from '../world'

/** All deadlines use the simulation clock. A wave can be cloned or discarded
 * without retaining closures, renderer objects or references to an old run. */
export type Zone = Vec & {
  owner:number
  lane:Lane
  d:number
  radius:number
  until:number
} & (
  | {kind:'wall'|'screen'|'wake'}
  | {kind:'wire';capacity:number;members:number[]}
  | {kind:'trawl';capacity:number;members:number[];from:Vec}
  | {kind:'thread';capacity:number;members:number[];snaredUntil:Record<number,number>}
  | {kind:'foam';members:number[]}
  | {kind:'mine';small:boolean}
  | {kind:'wheel';next:number}
  | {kind:'trail';end:number;source:number;mirrored:boolean;reflected:boolean;next:number;snagged:boolean;inside:number[]}
  | {kind:'choir';end:number;members:number[]}
  | {kind:'skyhook'}
)

// Snapshot the weapon at launch. Buying a tier while a shot travels cannot
// retroactively change its strength, reach or the identity of its target.
export type Shot = {
  owner:number
  build:Build
  stats:Stats
  from:Vec
  to:Vec
  lane:Lane
  d:number
  at:number
  target:number
  act:number
} & (
  | {kind:'bolt';barrel:0|1}
  | {kind:'antibody';free:boolean;refill:number}
  | {kind:'granule';mine:boolean}
  | {kind:'cluster'|'ring';radius:number}
  | {kind:'double'|'finale';radius:number;small:boolean}
  | {kind:'spark';index:number;last:boolean}
  | {kind:'blade'|'sunspot'}
)
type Payload<T> = T extends Shot ? Omit<T,'owner'|'build'|'stats'|'from'|'to'|'lane'|'d'|'at'|'target'|'act'> : never

export type Actor = {
  attacks:number
  firing:boolean
  meals:number
  bites:number
  braceAt:number
  wallAt:number
  trapCount:number
  jumps:number
  charge:boolean
  pursuits:Record<number,number>
  catches:Partial<Record<Lane,boolean>>
  refill:boolean
  shielded:boolean
  seen:number[]
  owlsAt:number
  orbit:number
  orbitUntil:number
  cuts:number
  follow?:{id:number;act:number;end:number}
  duel?:{id:number;act:number;side:number}
  guardian:boolean
  leapAt:number
  pulseAt:number
  huntAt:number
  moonFang:boolean
  rescueAt:number
  downbeat:number
  saved:boolean
  pinpointAt:number
  wideUntil:number
  finale:boolean
  linkedHits:number
  linkedAttacks:number
  pops:number
  frost:Record<number,number>
  second:number
  winch:[boolean,boolean]
  released:boolean
}
type Status = {
  act:number
  bumped?:boolean
  marks?:Record<number,number>
  boostUntil?:number
  faultUntil?:number
  tagEnd?:number
  bloom?:{owner:number;build:Build;until:number}
  doubleTake?:boolean
  crosslinkUntil?:number
  imprint?:number
  attacker?:number
  slows?:{fraction:number;until:number}[]
}
export type CombatState = {
  actors:Record<number,Actor>
  statuses:Record<number,Status>
  zones:Zone[]
  shots:Shot[]
  marshalUntil:number
  rallyUntil:number
  echoUsed:boolean
}

export function combat(w:World):CombatState {
  return w.combat??={actors:{},statuses:{},zones:[],shots:[],marshalUntil:0,rallyUntil:0,echoUsed:false}
}
export function actor(w:World,u:Unit):Actor {
  return combat(w).actors[u.id]??={
    attacks:0,firing:false,meals:0,bites:0,braceAt:0,wallAt:10,trapCount:0,jumps:0,charge:false,
    pursuits:{},catches:{},refill:false,shielded:false,seen:[],owlsAt:0,orbit:0,
    orbitUntil:0,cuts:0,guardian:false,leapAt:0,pulseAt:0,huntAt:0,moonFang:false,
    rescueAt:0,downbeat:0,saved:false,pinpointAt:0,wideUntil:0,finale:false,linkedHits:0,
    linkedAttacks:0,pops:0,frost:{},second:.5,winch:[false,false],released:false,
  }
}
export function status(w:World,e:Enemy):Status {
  const statuses=combat(w).statuses
  if(statuses[e.id]?.act!==e.act)statuses[e.id]={act:e.act}
  return statuses[e.id]
}

export {point}

export const unitById=(w:World,id:number)=>w.units.find(u=>u.id===id)
export const due=(time:number,now:number)=>time<=now+1e-8
export const later=(w:World,seconds:number)=>w.time+seconds
export function tracked(w:World,shot:Shot){
  return w.enemies.find(e=>e.id===shot.target&&e.act===shot.act&&e.hp>0&&due(e.immuneUntil,w.time))
}
export function schedule(w:World,u:Unit,from:Vec,to:Vec & {lane:Lane;d:number},delay:number,what:Payload<Shot>,target?:Enemy){
  const shot:Shot={
    ...what,owner:u.id,from:point(from),to:point(to),lane:to.lane,d:to.d,
    at:later(w,delay),target:target?.id??-1,act:target?.act??-1,
    build:[...u.build],stats:u.stats,
  }
  combat(w).shots.push(shot)
  return shot
}

export function addZone(w:World,z:Zone) {
  combat(w).zones.push(z)
  return z
}
