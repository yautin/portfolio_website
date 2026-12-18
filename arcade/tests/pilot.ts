import {Race} from '../packages/after-midnight/physics'
import {rng,clamp} from '../packages/platform/math'
import {neutral} from '../packages/input/controls'
import {testDrive,defaults} from './drive'

// Deliberately coarse controller. It reacts every 120–230 ms with full digital
// pulses, no precision adjustments. This probes forgiveness, not player skill.
export function roughPilot(level:number,seed:number,assist:boolean){
  const race=new Race(testDrive(level),()=>{})
  const r=rng(seed)
  const key=neutral()
  key.up=1
  let next=0
  while(race.state==='playing'){
    if(race.ticks>=next){
      const car=race.car
      const p=race.track.at(car.s+car.speed*.3)
      const force=car.speed**2*p.k
      const signal=race.track.course.signals[race.nextSignal]
      let aim=clamp(force/13,-1.37,1.37)
      const near=race.traffic.find(o=>o.s>car.s-7&&o.s<car.s+65)
      if(near&&Math.abs(near.u-aim)<2.4)aim=near.u===0?(force>=0?3.1:-3.1):0
      if(signal&&signal[0]-car.s<car.speed*1.86)aim=signal[1]
      const error=aim-car.u+(r()-.5)*1.4
      const desired=error*.134-car.slip*.097+force*(assist?.019:.026)
      key.left=+(desired<-.205)
      key.right=+(desired>.205)
      key.a=+(race.target>0&&Math.abs(force)>9&&Math.abs(car.u)<4.5)
      key.b=+(Math.abs(force)<4&&race.charge>.3&&car.speed>25)
      key.down=+(Math.abs(force)>24&&car.speed>44)
      next=race.ticks+7+Math.floor(8*r())
    }
    race.step(key,{...defaults,assist})
  }
  return {level,assist,time:race.elapsed,signals:race.caught,hits:race.crashCount,points:race.result().score,medal:race.result().medal}
}
