import {Race} from '../packages/long-dog-grand-prix/race'
import {Course} from '../packages/long-dog-grand-prix/track'
import {defaultPrefs} from '../packages/platform/settings'
import type {Launch} from '../packages/platform/types'
export const defaults=defaultPrefs()
export const testDrive=(level=0,vehicle=0):Launch=>({id:'long-dog-grand-prix',level,vehicle,paint:0,trial:false,profile:'test',ghost:false})
export function drive(r:Race){
 const k=r.pilot({...r.me,risk:.84})
 k.up=1;k.left=+(k.left>.18);k.right=+(k.right>.18);k.b=+(r.me.item>=0)
 return k
}
export function run(level=0,breed=0,trial=false){
 const r=new Race(new Course(level),breed,trial)
 while(!r.me.finish&&r.tick<15000)r.step(drive(r),defaults)
 return r
}
