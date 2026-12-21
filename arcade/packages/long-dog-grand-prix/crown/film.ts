import {angleMix} from './drive'
import {clamp,mix} from '../../platform/math'
import type {Launch} from '../../platform/types'
import {pose,blend,still,type Frame} from './display'
import {propsSnapshot,type Props} from './tokens'
import type {Race} from './race'
import {photoSpan} from './rules'
import {crownBook,recordKey,isCurrent} from './records'
import {capacity,channels,matchingLine,parseLine,stride} from './recording'
export {capacity} from './recording'

export type Exposure={frames:Frame[];props:Props}
export const expose=(race:Race):Exposure=>({frames:race.field.map(pose),props:propsSnapshot(race)})

// Match moving shots by their launch ID. A ricochet or impact can change
// the array order between any two exposures. Never mutate a recorded pose.
export function between(a:Props,b:Props,t:number):Props{
 const near=t<.5?a:b
 if(!near.shots.length||t===0||t===1||a===b)return near
 const shots=near.shots.map(q=>{
  const x=a.shots.find(s=>s.id===q.id),y=b.shots.find(s=>s.id===q.id)
  if(!x||!y)return q
  return {...q,x:mix(x.x,y.x,t),y:mix(x.y,y.y,t),z:mix(x.z,y.z,t),s:mix(x.s,y.s,t),
   warning:x.warning!=null&&y.warning!=null&&x.target===y.target?mix(x.warning,y.warning,t):q.warning,
   yaw:angleMix(x.yaw,y.yaw,t),age:mix(x.age,y.age,t),life:mix(x.life,y.life,t)}
 })
 return {...near,shots}
}

/** Consider both recorded times and positions. A racer slowing beyond the line
 * or still missing a gate cannot start an unrelated photo sequence. */
export function photoRivals(race:Race,crossing:Frame[]){
 const me=race.me
 return race.field.filter(d=>{
  if(!me.finish||!d.id||Math.abs(crossing[d.id].s-crossing[0].s)>photoSpan)return false
  if(d.finish)return Math.abs(me.finish-d.finish)<=.19
  return d.gates===me.gates-1&&d.speed>7&&d.nose<me.goal&&me.goal-d.nose<=d.speed*.19
 })
}

/** Trailing six minutes in a ring, plus a full-rate strip of the finish line.
 * Cameras only read exposures. They never step a second simulation. */
export class Film{
 shots:Exposure[]=[]
 strip:Exposure[]=[]
 count=0
 end=0
 get start(){return Math.max(0,this.count-capacity)*stride}
 shot(n:number){return this.shots[Math.min(n,this.count-1)%capacity]}
 push(race:Race){
  if(race.tick<0)return
  const sample=expose(race)
  if(race.tick%stride===0||race.me.finish)this.shots[this.count++%capacity]=sample
  this.end=race.tick
  this.strip.push(sample)
  if(this.strip.length>49)this.strip.shift()
 }
 at(tick:number,photo=false):Exposure{
  const f=photo?clamp(tick-this.end+this.strip.length-1,0,this.strip.length-1):clamp(tick,this.start,this.end)/stride
  const i=Math.floor(f)
  const a=photo?this.strip[i]:this.shot(i)
  const b=photo?this.strip[i+1]??a:this.shot(i+1)
  const t=photo?f-i:clamp((tick-a.props.tick)/Math.max(1,b.props.tick-a.props.tick))
  return {frames:a.frames.map((x,k)=>blend(x,b.frames[k],t)),props:between(a.props,b.props,t)}
 }
}

export type Ghost={time:number;type:number;rider?:number;frames:Frame[]}
// Enough channels to reconstruct a solo performance. Quantisation is limited
// to the saved visual line and is never consulted for medals or other results.
export function encode(g:Ghost){
 return JSON.stringify({type:g.type,rider:g.rider,time:g.time,frames:g.frames.map(d=>channels.map((k,i)=>Math.round(d[k]*(i>=7?1000:100))))})
}
function poses(line:ReturnType<typeof parseLine>):Ghost|undefined{
 if(!line)return
 return {...line,frames:line.frames.map(row=>{
  const d=still()
  channels.forEach((k,i)=>{d[k]=row[i]/(i>=7?1000:100)})
  return d
 })}
}
export const decode=(raw:string)=>poses(parseLine(raw))
export function loadGhost(l:Launch,bestThisSession=Infinity){
 if(!l.trial||!l.ghost)return
 const line=matchingLine(l)
 if(line&&line.time<=bestThisSession)return poses(line)
}
export function saveGhost(l:Launch,time:number,film:Film){
 // The host records the result first. Never replace a faster ghost, or
 // write over a different profile's data if the result was discarded.
 if(!l.trial||film.start||time<=0||film.count<2||time!==crownBook(l).results[0]?.trialTime)return
 if(isCurrent(l)&&!matchingLine(l,time)){
  localStorage.setItem(recordKey(l,true),encode({time,type:l.vehicle,rider:l.rider,frames:film.shots.map(e=>e.frames[0])}))
 }
}
export function sampleGhost(line:Ghost,tick:number){
 if(tick<0||tick>line.time*60)return
 const f=tick/stride,i=Math.floor(f)
 const d=line.frames[i]
 if(!d)return
 const span=i===line.frames.length-2?clamp(line.time*60/stride-i,.001,1):1
 return blend(d,line.frames[i+1]||d,clamp((f-i)/span))
}
