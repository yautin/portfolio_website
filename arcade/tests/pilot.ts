import {Race} from '../packages/long-dog-grand-prix/race'
import {Course} from '../packages/long-dog-grand-prix/track'
import {rng} from '../packages/platform/math'
import {drive,defaults} from './drive'
export function roughPilot(level:number,seed:number,assist:boolean){
 const r=new Race(new Course(level),1),roll=rng(seed),prefs={...defaults,assist}
 let k=drive(r),next=0
 while(!r.me.finish&&r.tick<14000){
  if(r.tick>=next){k=drive(r);next=r.tick+Math.floor(7+roll()*8)}
  r.step(k,prefs)
 }
 return r.result()
}
