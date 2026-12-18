import type {GameMeta} from '../platform/types'
import {chapters,areaOf,provinces} from './chapters'

export const lantern:GameMeta={
  id:'last-lantern',title:'The Last Lantern',genre:'Action platformer',
  description:'Leave a light behind. Call it back through shadows to wake a city above the clouds.',
  controls:{
    left:['Move left','KeyA','←'],right:['Move right','KeyD','→'],
    a:['Jump','Space','Jump'],b:['Strike / parry','KeyJ','Strike'],
    c:['Dash','ShiftLeft','Dash'],d:['Place / recall','KeyK','Light']
  },
  levels:chapters.map((c,i)=>({name:c.name,goal:c.goal,area:provinces[areaOf(i)]})),
  load:()=>import('./index')
}
