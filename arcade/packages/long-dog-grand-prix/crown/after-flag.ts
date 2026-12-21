import {neutral} from '../../input/controls'
import {defaultPrefs} from '../../platform/settings'
import {clamp} from '../../platform/math'
import type {Finisher} from '../../platform/types'
import {order,type Race} from './race'
import {blend,pose,type Frame} from './display'
import {machines} from './fleet'

export const rollTime=12
const stride=3,limit=60*60

// The film has already closed at the player's interpolated crossing.
// Hand that same grid over to the pilots. Save a short, independent
// strip of the coasting karts and let the other five finish their laps.
// The player's result is final before the first frame of this sequence.
export class AfterFlag{
 private strip:Frame[][]
 private controls=neutral()
 private prefs=defaultPrefs(false)
 private step=0
 private settled=false
 readonly origin:number
 constructor(private race:Race){
  this.origin=race.tick/60
  this.strip=[race.field.map(pose)]
 }
 standings():Finisher[]{
  const {vehicles,field,rider}=this.race
  return field.slice().sort(order).map(d=>({
   id:d.id,rider:d.id?machines[vehicles[d.id]].owner:rider,model:vehicles[d.id],time:d.finish
  }))
 }
 advance(t:number){
  // Separate the cost of resolving the pack from the visual playhead.
  // At normal speed these batches finish inside the opening camera shot.
  const wait=Math.ceil(clamp(t/rollTime)*rollTime*60/stride)*stride
  const next=this.settled?wait:t>=rollTime?limit:Math.max(wait,Math.min(limit,this.step+45))
  while(this.step<next){
   this.race.step(this.controls,this.prefs)
   this.step++
   if(this.step<=rollTime*60&&this.step%stride===0)this.strip.push(this.race.field.map(pose))
   if(!this.settled&&(this.step===limit||this.race.field.every(d=>d.finish)))this.settled=true
   if(this.settled&&this.step>=wait)break
  }
  return this.settled
 }
 at(t:number){
  const f=Math.min(this.strip.length-1,Math.max(0,t*60/stride))
  const i=Math.floor(f),a=this.strip[i],b=this.strip[i+1]
  return b?a.map((d,k)=>blend(d,b[k],f-i)):a
 }
}
