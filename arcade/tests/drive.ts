import {neutral} from '../packages/input/controls'
import {Race} from '../packages/after-midnight/physics'
import {clamp} from '../packages/platform/math'
import type {Launch} from '../packages/platform/types'
export const defaults={assist:false,throttle:false,sensitivity:1}
export const testDrive=(level=0,vehicle=0):Launch=>({id:'after-midnight',level,vehicle,paint:0,trial:false,profile:'test',ghost:false})
export function drive(race:Race,mode:'cruise'|'slide'|'untouched'|'digital'='slide'){
  const keys=neutral(),c=race.car
  keys.up=1
  if(mode==='untouched')return keys
  const preview=race.track.at(c.s+Math.max(6,c.speed*.24))
  const curve=preview.k*c.speed**2
  // Follow open traffic gaps. Read only conditions visible through the windscreen.
  const cars=race.traffic.filter(o=>o.s>c.s-9&&o.s<c.s+94)
  let target=clamp(curve/11,-1.35,1.35)
  for(const o of cars){
    if(Math.abs(o.u-target)<2.8){
      target=o.u===0?(curve>0?3.3:-3.3):0
    }
  }
  const gate=race.track.course.signals[race.nextSignal]
  if(gate&&gate[0]-c.s<Math.max(40,c.speed*1.7))target=gate[1]
  const error=(target-c.u)
  const turn=(curve*(mode==='slide'?.68:.96)+error*5.7-c.slip*2.25)/32
  keys.a=+(mode==='slide'&&Math.abs(curve)>5&&c.speed>24&&Math.abs(c.u)<4.6)
  const sign=Math.sign(turn)
  const pressure=mode==='digital'?Number(Math.abs(turn)>.12):clamp(Math.abs(turn))
  if(sign<0)keys.left=pressure
  else keys.right=pressure
  if(race.charge>.31&&Math.abs(curve)<4.8&&c.speed>15||c.jet>.4&&race.charge>.01&&Math.abs(curve)<12)keys.b=1
  return keys
}
export function run(level=0,mode:Parameters<typeof drive>[1]='slide',vehicle=0){
  const race=new Race(testDrive(level,vehicle),()=>{})
  let drift=0, high=0, chain=0
  while(race.state==='playing'){
    race.step(drive(race,mode),{...defaults,assist:mode==='untouched'})
    if(race.drifting)drift++
    high=Math.max(high,race.car.speed*3.6)
    chain=Math.max(chain,race.combo)
  }
  return {level,mode,vehicle,caught:race.caught,...race.result(),speed:Math.round(high),drift:Math.round(drift/60),chain,hits:race.crashCount,passes:race.passCount,distance:Math.round(race.car.s)}
}
