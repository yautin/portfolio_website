import type {GameMeta} from '../platform/types'
import {catalogue} from '../platform/catalogue'
import {cups,tracks} from './grid'
export const derby:GameMeta={
 id:'long-dog-grand-prix',...catalogue['long-dog-grand-prix'],genre:'Arcade racing',
 controls:{left:['Steer left','KeyA','←'],right:['Steer right','KeyD','→'],up:['Throttle','KeyW','Go'],down:['Brake','KeyS','Brake'],a:['Drift','Space','Drift'],b:['Use item','KeyE','Item']},
 levels:tracks.map(([,name,goal],i)=>({name,area:cups[i>>2]+' Cup',goal})),
 load:()=>import('./index')
}
