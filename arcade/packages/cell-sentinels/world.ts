import type {CombatState} from './combat/state'
import {resolve, type Hero,type Build,type Kind,type Counter,type Stats} from './content'
import {nearest,point,type Vec,type Lane,type Span} from './geometry'
import type {Spawn} from './waves'

export const policies=['First','Last','Closest','Strongest'] as const
export type Policy=typeof policies[number]
export type Unit=Vec & {
  id:number; hero:Hero; build:Build; stats:Stats; spent:number; policy:Policy; aim:number
  links:number[]; patrol?:Span & {lane:Lane}; perch?:Vec; beacon?:Vec; beaconId?:number
  atPerch:boolean; cooldown:number; attackAt:number; attackPoint?:Vec; evolvedAt:number
  damage:number; kills:number; opened:number; assists:number
}
export type Enemy=Vec & {
  id:number;kind:Kind;lane:Lane;d:number;hp:number;maxHp:number;speed:number;large:boolean
  protection:Counter|null;act:number;segment:number;group:number;immuneUntil:number
  tagUntil:number;markUntil:number;slowUntil:number;slow:number;stunUntil:number;bound:boolean
  hitAt:number;openedAt:number;dropped:boolean;passedGate:boolean;nextFilm:number;dashUntil:number
}
export type Film=Vec & {radius:number;until:number}
export type Gate={lane:Lane;counter:Counter;hero:Hero;charges:number}
export type Bank={
  eligible:boolean;pearls:number;spent:boolean;advanceUsed:boolean;advanced:boolean
  glow:number;glowUntil:number;paid:number;clears:number
}
export type Effect={
  id:number;type:string;from:Vec;to:Vec;start:number;duration:number;radius:number;hero?:Hero
}
export type World={
  state:'planning'|'running'|'won'|'lost'
  time:number;tick:number;elapsed:number;anim:number;wave:number;seed:number;nextId:number
  wallet:number;hearts:number;units:Unit[];enemies:Enemy[];film:Film[];queue:Spawn[];combat?:CombatState
  recall:Gate[];learned:Partial<Record<Counter,Hero>>;available:Partial<Record<Counter,Hero>>
  captain?:number;heat:number;locked:boolean;casts:number;castAt:number;heatSinkUsed:boolean;shield:number
  bank:Bank;effects:Effect[];fxId:number;leak:string;defeated:number;intercepts:number;cleared:number
  message:string;messageUntil:number
  failure?:Pick<Enemy,'kind'|'lane'|'protection'>
}
export const home=(u:Unit):Vec=>u.atPerch&&u.perch?u.perch:u
export function newWorld(seed=0xce115):World {
  return {
    state:'planning',time:0,tick:0,elapsed:0,anim:0,wave:1,seed,nextId:1,
    wallet:360,hearts:12,units:[],enemies:[],film:[],queue:[],
    recall:[],learned:{},available:{},heat:0,locked:false,casts:0,castAt:-10,heatSinkUsed:false,shield:0,
    bank:{eligible:false,pearls:0,spent:false,advanceUsed:false,advanced:false,glow:0,glowUntil:0,paid:0,clears:0},
    effects:[],fxId:0,leak:'',defeated:0,intercepts:0,cleared:0,message:'',messageUntil:0,
  }
}
export function makeUnit(hero:Hero,p:Vec,id:number,build:Build=[0,0,0]):Unit {
  const close=nearest(p).point
  return {
    ...point(p),id,hero,build,stats:resolve(hero,build),spent:0,
    policy:hero==='Raze'||hero==='Rocco'?'Strongest':'First',
    aim:Math.atan2(close.y-p.y,close.x-p.x),links:[],atPerch:false,cooldown:0,
    attackAt:-10,evolvedAt:-10,damage:0,kills:0,opened:0,assists:0
  }
}
export function fx(w:World,type:string,from:Vec,to:Vec,duration=.35,radius=24,hero?:Hero){
  if(w.effects.length>=150)w.effects.shift()
  w.effects.push({id:++w.fxId,type,from:point(from),to:point(to),duration,radius,hero,start:w.anim})
}
export function notify(w:World,text:string,duration=3.6){
  w.message=text
  w.messageUntil=w.anim+duration
}
