import type {Build,Counter,Hero,Kind} from '../content'
import {Sculpt,type Part,type Pattern} from './sculpt'
import {articulate,inks} from './ink'
import {gulp} from './gulp'
import {zip} from './zip'
import {pip} from './pip'
import {raze} from './raze'
import {mito} from './mito'
import {atlas} from './atlas'
import {rocco} from './rocco'
import {vesper} from './vesper'
import {helio} from './helio'
import {boomi} from './boomi'
import {invader} from './invaders'

export type {Rig} from './ink'
export type {Pose} from './sculpt'

type ModelBuilder = (root:Part,build:Build)=>void
const creators:Record<Hero,ModelBuilder>={
  Gulp:gulp, Zip:zip, Pip:pip, Raze:raze, Vesper:vesper,
  Atlas:atlas, Boomi:boomi, Helio:helio, Rocco:rocco, Mito:mito
}
type Recipe = Pattern & {users:number}

/** Each workshop belongs to a single game session. Identical builds share
 * geometry, but neither their joint matrices nor their event clocks. */
export function createWorkshop(){
  const materials=inks()
  const cache=new Map<string,Recipe>()
  let disposed=false
  function forget(key:string,recipe:Recipe){
    recipe.solid.dispose()
    recipe.glass?.dispose()
    cache.delete(key)
  }
  function issue(key:string,build:(root:Part)=>void){
    if(disposed)throw Error('Closed Cell Sentinels workshop')
    let pattern=cache.get(key)
    if(!pattern){
      const sculpt=new Sculpt()
      build(sculpt.root('ground'))
      pattern={...sculpt.finish(),users:0}
    }
    cache.delete(key)
    cache.set(key,pattern)
    pattern.users++
    return articulate(key,pattern,materials,()=>{
      pattern.users--
      if(cache.size<=32)return
      // Evict the least recently requested inactive preview first.
      for(const [id,other] of cache)if(!other.users){
        forget(id,other)
        if(cache.size<=32)break
      }
    })
  }
  return {
    hero(hero:Hero,build:Build){
      return issue(hero+'-'+build.join(''),root=>{
        creators[hero](root,[...build])
      })
    },
    enemy(kind:Kind,protection:Counter|null,act:number,segment:number){
      const key=[kind,protection,act,segment].join('-')
      return issue(key,root=>invader(root,kind,protection,act,segment))
    },
    dispose(){
      if(disposed)return
      disposed=true
      for(const [key,value] of cache)forget(key,value)
      for(const material of Object.values(materials))material.dispose()
    }
  }
}
