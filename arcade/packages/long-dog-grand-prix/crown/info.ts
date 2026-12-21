import type {GameMeta} from '../../platform/types'
import {catalogue} from '../../platform/catalogue'

export const title:GameMeta={
 id:'long-dog-grand-prix',...catalogue['long-dog-grand-prix'],genre:'Arcade racing',
 controls:{
  left:['Steer left','KeyA','←'],right:['Steer right','KeyD','→'],up:['Throttle / dive','KeyW','Gas'],
  down:['Reverse / flare','KeyS','Brake'],a:['Drift','Space','Drift'],b:['Use item','KeyE','Item'],
  c:['Recover','KeyR','Recover'],d:['Brake','KeyH','Brake']
 },
 levels:[{name:'Crownpaw Kingdom',area:catalogue['long-dog-grand-prix'].title,goal:'Hold drift through a bend, then release for a boost. Fly through the rings to reach the high road.'}],
 load:()=>import('./index')
}
export {cast,animals,gridRider,machines,signature} from './fleet'
export {version,storagePrefix,recordKey,crownBook,rememberBest} from './records'
