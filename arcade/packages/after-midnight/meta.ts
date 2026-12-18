import type {GameMeta} from '../platform/types'
import {courses,districts} from './routes'
import {time} from '../platform/math'

export const midnight:GameMeta={
 id:'after-midnight',title:'After Midnight',genre:'Arcade racing',
 description:'Ride the harbour expressway. Link drifts to bring a pirate radio station to life.',
 controls:{
   left:['Steer left','KeyA','←'], right:['Steer right','KeyD','→'],
   up:['Accelerate','KeyW','Gas'],down:['Brake','KeyS','Brake'],
   a:['Handbrake','Space','Drift'],b:['Boost','ShiftLeft','Boost']
 },
 levels:courses.map(c=>({name:c.name,area:districts[c.area],
   goal:c.target?'Drift for '+c.target.toLocaleString('en-US')+' points and finish in '+time(c.cutoff):'Catch '+c.required+' signals and finish in '+time(c.cutoff)})),
 load:()=>import('./index')
}
