import {midnight} from '../../packages/after-midnight/meta'
import {lantern} from '../../packages/last-lantern/meta'
export type {Collection} from '../../packages/platform/library'

export const titles=[midnight,lantern]
export const feature=(id?:string)=>titles.find(g=>g.id===id)
