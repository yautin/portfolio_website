import {midnight} from '../../packages/after-midnight/meta'
import {lantern} from '../../packages/last-lantern/meta'
import type {GameID,RecordBook} from '../../packages/platform/types'

export const titles=[midnight,lantern]
export const feature=(id?:string)=>titles.find(g=>g.id===id)
export type Collection=Record<GameID,RecordBook>
