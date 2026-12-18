import type {Create} from '../platform/types'
import {Race} from './physics'
import {Tape,lookUp,readLine,saveLine} from './replay'
import type {Ghost} from './replay'
import {buildCity} from './visual'

export {broadcast as score} from './broadcast'

export const create:Create=(launch,cue)=>{
  let race=new Race(launch,cue)
  let tape=new Tape()
  let previous:Ghost|undefined
  let city:Awaited<ReturnType<typeof buildCity>>|undefined
  let film=false,index=0
  const track=race.track
  return {
    async mount(host,signal,loaded){
      if(launch.ghost){
        readLine(launch,track.length).then(g=>{if(!signal.aborted)previous=g}).catch(()=>{})
      }
      city=await buildCity(host,track,launch,signal,loaded)
      if(signal.aborted){city.destroy();city=undefined;return}
      loaded(1)
    },
    resize(view){city?.resize(view)},
    step(keys,prefs){
      if(race.state!=='playing')return
      if(film){
        const frame=tape.input(index++)
        if(frame)race.step(frame.controls,frame.prefs)
      }else{
        tape.add(keys,prefs)
        race.step(keys,prefs)
        tape.record(race.ticks,race.car)
      }
    },
    render(alpha){
      const ghost=previous&&!film?lookUp(previous,race.ticks-1+alpha):undefined
      city?.frame(race,alpha,film,ghost)
    },
    sound:()=>race.sound(),
    hud:()=>race.hud(),
    status:()=>race.state,
    result:()=>race.result(),
    replay(){
      film=true
      index=0
      race=new Race(launch,cue,track)
    },
    watching:()=>film,
    async saveReplay(){
      if(film||race.state!=='won')return
      const ghost=tape.export(track.length,race.elapsed)
      if(launch.ghost&&(!previous||previous.time>ghost.time))previous=ghost
      await saveLine(launch,ghost)
    },
    restart(){
      film=false
      race=new Race(launch,cue,track)
      tape=new Tape()
    },
    summary(){
      if(race.car.s<track.length)return 'Time ran out with '+Math.ceil(track.length-race.car.s).toLocaleString('en-US')+' m to go.'
      if(race.target>race.driftPoints)return 'Link opposite slides to reach '+race.target.toLocaleString('en-US')+' points.'
      if(track.course.required>race.caught)return race.caught+' of '+track.course.required+' required signals. Aim between the gold posts.'
      const count=(n:number,label:string)=>n+' '+label+(n===1?'':'s')
      return [count(race.caught,'signal'),count(race.passCount,'close call'),count(race.crashCount,'impact')].join(' · ')
    },
    debug:()=>({car:race.car,elapsed:race.elapsed,signals:race.caught,hits:race.crashCount,stats:city?.stats(),hasGhost:!!previous}),
    destroy(){city?.destroy();city=undefined}
  }
}
