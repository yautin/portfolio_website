import type {GameMeta} from '../platform/types'
import {catalogue} from '../platform/catalogue'
import {chapters,areaOf,provinces} from './chapters'

export const lantern:GameMeta={
  id:'last-lantern',...catalogue['last-lantern'],genre:'Action platformer',
  controls:{
    left:['Move left','KeyA','←'],right:['Move right','KeyD','→'],
    a:['Jump','Space','Jump'],b:['Strike / parry','KeyJ','Strike'],
    c:['Dash','ShiftLeft','Dash'],d:['Place / recall','KeyK','Light']
  },
  levels:chapters.map((c,i)=>({name:c.name,goal:c.goal,area:provinces[areaOf(i)]})),
  load:()=>import('./index')
}
