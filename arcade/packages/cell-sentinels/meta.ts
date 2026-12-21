import {catalogue} from '../platform/catalogue'
import type {GameMeta} from '../platform/types'

export const sentinels:GameMeta={
  id:'cell-sentinels',...catalogue['cell-sentinels'],genre:'Tower defence',
  controls:{
    left:['Cursor left','KeyA','←'],right:['Cursor right','KeyD','→'],
    up:['Cursor up','KeyW','↑'],down:['Cursor down','KeyS','↓'],
    a:['Select or confirm','Space','Confirm'],b:['Focus controls','KeyX','Focus'],
    c:['Cancel','KeyC','Back'],d:['Fine movement','ShiftLeft','Fine']
  },
  levels:[{
    name:'Capillary Crossing',area:'Cell Sentinels',
    goal:'Place sentinels beside the vessel and protect the heart through all 15 waves.'
  }],
  load:()=>import('./index')
}
