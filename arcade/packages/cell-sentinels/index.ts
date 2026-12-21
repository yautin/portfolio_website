import type {Create,Session} from '../platform/types'
import {Desk,type CellLaunch} from './desk'
import {runResult} from './outcomes'
import {Stage} from './render/stage'
import {voices} from './sound'
export {score} from './sound'

export const create:Create=(launch,cue):Session=>{
  const desk=(launch as CellLaunch).desk??new Desk()
  let stage:Stage|undefined
  let lastEvent=0
  const result=()=>runResult(desk.w)
  return {
    async mount(host,signal,loaded){
      loaded(.2)
      if(signal.aborted)return
      stage=new Stage(host,desk,signal)
      loaded(1)
    },
    resize(view){stage?.resize(view)},
    step(keys,prefs){
      desk.step(keys,prefs)
      const w=desk.w
      for(const f of w.effects){
        if(f.id<=lastEvent)continue
        const voice=voices[f.type]
        if(voice)cue(voice,(f.to.x-600)/600)
      }
      lastEvent=w.fxId
    },
    render(){stage?.render()},
    sound(){
      const w=desk.w
      return {area:w.wave,energy:desk.planning?.05:1,danger:1-w.hearts/12,finale:w.wave===15}
    },
    hud(){
      const w=desk.w
      return {time:w.elapsed,score:result().score,progress:w.cleared/15,hearts:w.hearts,message:w.message}
    },
    status(){return desk.w.state==='won'?'won':desk.w.state==='lost'?'lost':'playing'},
    result,
    summary(){
      const w=desk.w
      return w.state==='won'?'All 15 waves cleared · '+w.hearts+' hearts · '+w.intercepts+' Recall openings':
        'Wave '+w.wave+' · '+w.leak
    },
    restart(){lastEvent=0;desk.reset()},
    canRetryWave(){return desk.battle.canRetry},
    retryWave(){desk.reset(true);lastEvent=desk.w.fxId},
    cancel(){desk.cancel()},
    destroy(){desk.cancel();stage?.dispose();stage=undefined},
    debug(){
      const w=desk.w
      return {wave:w.wave,state:w.state,tick:w.tick,wallet:w.wallet,hearts:w.hearts,
        units:w.units.map(u=>({id:u.id,hero:u.hero,x:u.x,y:u.y,build:u.build,spent:u.spent})),
        cursor:desk.cursor,intent:desk.intent,world:w,stats:stage?.debug()}
    }
  }
}
