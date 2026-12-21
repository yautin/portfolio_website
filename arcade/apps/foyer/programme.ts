import {derby} from '../../packages/long-dog-grand-prix/meta'
import {lantern} from '../../packages/last-lantern/meta'
import {sentinels} from '../../packages/cell-sentinels/meta'
import {slug} from '../../packages/platform/catalogue'
import type {GameID} from '../../packages/platform/types'
export type {Collection} from '../../packages/platform/library'

export const titles=[derby,lantern,sentinels]
export const feature=(id?:string)=>titles.find(g=>slug(g.id)===id||g.id===id)
export const playable=(id:GameID)=>id===derby.id
