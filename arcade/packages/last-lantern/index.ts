import type {Create} from '../platform/types'
import {chapters} from './chapters'
import {Journey} from './journey'
import {theatre} from './theatre'

export {carillon as score} from './carillon'

export const create:Create=(launch,cue)=>{
  let g=new Journey(launch,cue)
  let world:Awaited<ReturnType<typeof theatre>>|undefined
  return {
    async mount(host,signal,loaded){
      world=await theatre(host,g,signal,loaded)
      if(signal.aborted){world.destroy();world=undefined;return}
      loaded(1)
    },
    resize:view=>world?.resize(view),
    step(k,prefs){
      g.step(k,prefs)
      world?.tick(g)
    },
    render:alpha=>world?.frame(alpha),
    sound:()=>g.sound(),
    hud:()=>g.hud(),
    status:()=>g.won?'won':'playing',
    result:()=>g.result(),
    restart(){
      g=new Journey(launch,cue)
      world?.tick(g,true)
    },
    summary(){
      const note=g.memory?chapters[launch.level].memory:'The paper crane is still hidden here.'
      return note+'  ·  '+g.kills+' defeated  ·  '+g.parries+' parried'
    },
    debug:()=>({x:g.p.x,y:g.p.y,feet:g.p.grounded?.id,vx:g.p.vx,vy:g.p.vy,light:g.lamp.mode,
      health:g.p.hp,clock:g.clock,ticks:g.ticks,memory:g.memory,falls:g.falls,deaths:g.deaths,
      gate:g.next?.x,foes:g.kills,boss:g.boss?.hp,stats:world?.stats()}),
    destroy(){world?.destroy();world=undefined}
  }
}
