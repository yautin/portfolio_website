import {storagePrefix} from './crown/records'
import {tracks,dogs} from './grid'
import type {Launch} from '../platform/types'
import {pose,racer,type Pose} from './race'

const prefix=(profile:string)=>'long-dog-grand-prix:ghost:kart-1:'+encodeURIComponent(profile)+':'
const key=(l:Launch)=>prefix(l.profile)+(l.generation||0)+':trial:'+tracks[l.level][0]
export type Ghost={time:number;breed:number;frames:Pose[]}

// A solo line has no items or rivals. Store only mutable solo coordinates
// and animation channels at 15 Hz. Never use quantized poses for scoring.
const channels=['s','x','heading','slipAngle','lean','steer','y','v','banked','boost','land','stun','skid'] as const
export function encodeLine(g:Ghost){
 const frames=g.frames.map(d=>channels.map(k=>Math.round(d[k]*100)))
 return JSON.stringify({breed:g.breed,time:g.time,frames})
}
export function decodeLine(raw:string):Ghost|undefined{
 try{
  const {breed,time,frames}=JSON.parse(raw)
  if(!Number.isInteger(breed)||!dogs[breed]||!Number.isFinite(time)||time<=0||
   !Array.isArray(frames)||!frames.length||frames.length>5401)return
  const base=pose(racer(0,breed))
  const data:Pose[]=[]
  for(const row of frames){
   if(!Array.isArray(row)||row.length!==channels.length||
      !row.every(n=>Number.isInteger(n)&&Math.abs(n)<1e6))return
   const d={...base}
   channels.forEach((k,i)=>{d[k]=row[i]/100})
   d.carving=d.banked>0;data.push(d)
  }
  return {time,breed,frames:data}
 }catch{/* Discard a malformed or incompatible local record. */}
}
export function loadLine(l:Launch):Ghost|undefined{
 try{return decodeLine(localStorage.getItem(key(l))||'null')}catch{/* Optional device-only record. */}
}
export function keep(l:Launch,g:Ghost){
 if(l.trial&&g.time<(loadLine(l)?.time??Infinity))localStorage.setItem(key(l),encodeLine(g))
}
export function clearLines(profile:string,generation:number){
 for(const base of [prefix(profile),tour(profile),storagePrefix(profile)])for(const k of Object.keys(localStorage))if(k.startsWith(base)&&Number(k.slice(base.length).split(':')[0])<generation)localStorage.removeItem(k)
}
export {key as routeKey}

// A checkpoint always points to the next round. Tapping retry rebuilds it
// from the original incoming table, so the same round cannot score twice.
import type {Standing} from '../platform/types'
type Checkpoint={level:number;vehicle:number;table:Standing[]}
const tour=(profile:string)=>'long-dog-grand-prix:tour:kart-1:'+encodeURIComponent(profile)+':'
const tourKey=(profile:string,generation:number,level:number)=>tour(profile)+generation+':'+(level>>2)
export function checkpoint(l:Launch,table:Standing[]){
 if(!l.cup||l.trial)return
 const id=tourKey(l.profile,l.generation||0,l.level)
 if(l.level%4===3)localStorage.removeItem(id)
 else localStorage.setItem(id,JSON.stringify({level:l.level+1,vehicle:l.vehicle,table}))
}
export function resumeCup(profile:string,generation:number,start:number):Checkpoint|undefined{
 try{
  const item:Checkpoint=JSON.parse(localStorage.getItem(tourKey(profile,generation,start))||'null')
  if(!item||!Number.isInteger(item.level)||item.level<=start||item.level>start+3||
     !Number.isInteger(item.vehicle)||!dogs[item.vehicle]||item.table?.length!==6)return
  if(item.table.every(d=>Number.isInteger(d.id)&&d.id>=0&&d.id<6&&
    [d.last,d.wins,d.points,d.elapsed].every(v=>Number.isFinite(v)&&v>=0))&&
    new Set(item.table.map(d=>d.id)).size===6)return item
 }catch{/* Storage may be blocked. */}
}
