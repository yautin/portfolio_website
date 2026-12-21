import {clamp,DT} from '../../platform/math'
import type {Create,Result} from '../../platform/types'
import {Kingdom,locations,mod,canopy,court} from './course'
import {compassDot,outline} from './compass'
import {galeWarning,galeRadius,nearMail} from './parcels'
import {Race} from './race'
import {AfterFlag,rollTime} from './after-flag'
import {releaseSalute} from './salute'
import {victory} from './victory'
import {prizes,ready,reel} from './reels'
import {machines} from './fleet'
import {Display,Theatre,blend,pose} from './display'
import {Film,photoRivals,loadGhost,sampleGhost,saveGhost} from './film'
export {score} from './score'

export const create:Create=(l,cue)=>{
 const course=new Kingdom()
 const map=outline(course)
 const world=new Theatre(course)
 let display:Display|undefined
 let flag:AfterFlag|undefined
 const fresh=()=>new Race(course,l.vehicle,l.trial,(event,pan)=>{
  // Only the live driver can sound a cue. AI finish times continue to be
  // measured off camera while the podium music plays on its own bus.
  if(!flag)cue(event,pan)
 },!!l.paint,l.rider??0)
 let race=fresh(),prev=race.field.map(pose),exposure=prev
 let film=new Film(),ghost=loadGhost(l),bestTrial=Infinity
 let result:Result={time:0,score:0,medal:0}
 let done=false,watch=-1,slow=-1,armed=false
 let lastLap=1,lastGate=0
 let photoGap:number|undefined
 let reduce=false
 const end=()=>{
  if(!done)cue(result.medal===3?'win':'lose')
  done=true
 }
 const finish=()=>{
  result=race.result()
  flag=new AfterFlag(race)
  if(!l.trial)result.kingdom!.order=flag.standings()
  if(l.trial)bestTrial=Math.min(bestTrial,result.time)
  if(reduce||l.trial){end();return}
  exposure=film.at(result.time/DT,true).frames
  const rivals=photoRivals(race,exposure)
  if(!rivals.length){end();return}
  const ahead=result.kingdom?.ahead
  photoGap=ahead&&rivals.some(r=>r.id===ahead.id)?ahead.gap:undefined
  armed=false;slow=0;cue('light')
 }
 return {
  async mount(host,signal,advance){
   advance(.11)
   await world.load(signal,advance)
   signal.throwIfAborted()
   display=new Display(host,course,world,race.vehicles,false,false,l.rider)
   display.setGhost(ghost?.type,ghost?.rider)
   advance(1)
  },
  resize(view){reduce=view.reduce;display?.resize(view)},
  cancel(action){
   // Losing one captured drift must not release the other thumb's brake.
   if(!action)race.cancel()
   else if(action==='a')race.me.resetGrip()
  },
  restart(){
   if(display)releaseSalute(display.cars[0])
   flag=undefined
   film=new Film();watch=slow=-1;done=false;armed=false
   race=fresh();prev=race.field.map(pose)
   ghost=loadGhost(l,bestTrial)
   display?.setGhost(ghost?.type,ghost?.rider);display?.reset()
   lastLap=1;lastGate=0
  },
  replay(){
   if(!film.count)return
   if(display)releaseSalute(display.cars[0])
   watch=film.start;slow=-1;done=false;armed=false
   display?.reset()
  },
  skip(){if(watch>=0||slow>=0)end()},
  watching(){return watch>=0},
  status:()=>done?'won':'playing',
  step(k,p){
   if(slow>=0&&reduce){end();return}
   if(watch>=0||slow>=0){
    if(!k.a&&!k.b)armed=true
    if(armed&&(k.a||k.b)){end();return}
    if(watch>=0){if(++watch>=film.end)end()}
    else if(++slow>140)end()
    return
   }
   prev=race.field.map(pose)
   race.step(k,p)
   const d=race.me
   if(d.lap!==lastLap){
    lastLap=d.lap;race.say(lastLap===3?'Final lap':'Lap '+lastLap,1.39)
   }
   if(d.rings!==lastGate){
    lastGate=d.rings
    const bell=d.chimeLap===d.lap&&course.tower(d.s)
    race.say(bell?'Bell boost!':course.site(d.s)==='mills'?'Updraft!':'Ring +1',bell?.95:.59)
   }
   film.push(race)
   if(d.finish)finish()
  },
  render(alpha){
   if(!display)return
   if(slow>=0){
    const a=reduce?1:clamp((slow+alpha)/101)
    const tick=(result.time*60-44)+44*a
    display.finish(film.at(tick,true).frames,tick*DT,exposure)
   }else if(watch>=0){
    const tick=clamp(watch+alpha,film.start,film.end)
    const {frames,props}=film.at(tick)
    display.render(props,frames,tick*DT)
   }else{
    const time=race.tick-1+alpha
    const frames=race.field.map((d,j)=>blend(prev[j],d,alpha))
    display.render(race,frames,time*DT,ghost?sampleGhost(ghost,time):undefined)
   }
  },
  celebrationDuration:rollTime,
  celebrate(t){
   if(!flag)return
   const classified=flag.advance(t)
   const place=l.trial?(result.medal?4-result.medal:4):result.place!
   if(display)victory(display,flag.at(t),t,flag.origin,place)
   if(classified&&!l.trial&&!result.kingdom?.classified){
    result={...result,kingdom:{...result.kingdom!,order:flag.standings(),classified:true}}
    return result
   }
  },
  sound(){
   if(watch<0)return race.sound()
   return race.sound(film.at(watch).frames[0])
  },
  hud(){
   const d=race.me,t=race.tick
   const u=course.sky(d.s)
   const dots=race.field.map((o,i)=>compassDot(course,o,i?machines[race.vehicles[i]].owner:race.rider))
   const time=Math.max(0,t*DT)
   const line=ghost&&sampleGhost(ghost,t)
   if(line)dots.push(compassDot(course,line,ghost?.rider??race.rider))
   const photo=slow>=0
   const first=d.lap===1
   const station=mod(d.s,course.length)
   // With ~1.4 s of flight remaining the player can still trim the wing
   // to reach the boost strip. A clean landing retires this lesson.
   const dive=!d.highs&&d.wing&&u>=32&&u<88&&d.d>1.16&&
    (d.brake>.15||d.pitch>-.036||d.y>35.67-.179*(u-46))&&d.throttle<.42
   const mail=d.wing&&d.d>10.6&&u>32&&u<92
   const caption=d.plunge?'':d.facingBack?'wrong':d.snag?'steer':
    !d.speed&&d.brake>.03?'stopped':
    first&&d.s>canopy.start-52&&d.s<canopy.start?'canopy':
    first&&d.s>court.start-58&&d.s<court.start?'court':
    mail?(d.throttle<.42?'mail':''):dive?'dive':
    first&&u>=-66&&u<0?'fly':first&&d.wing&&u>=0&&u<75&&d.d<2.35?'right':
    first&&course.site(d.s)==='mills'&&d.wing&&d.s-course.windmill<27?'updraft':
    first&&!d.boosts&&d.side&&d.stage?'release':
    first&&!d.boosts&&d.s>12&&d.s<125&&!d.side?'drift':
    first&&!d.boosts&&station>1301&&station<1368&&!d.side?'drift':''
   const section=d.offRoad>.38?'Grass':d.via?.name??(course.tower(d.s)?'Carillon Rise':locations[course.site(Math.max(0,d.s))])
   const letter=!photo&&watch<0&&race.shots.some(q=>nearMail(q,d))
   const danger=!photo&&watch<0&&race.shots.find(q=>q.kind===11&&q.target===0&&q.warning!=null)
   const gale=danger?{time:danger.warning!/galeWarning,clear:Math.abs(danger.d-d.d)>galeRadius+d.car.width}:undefined
   const count=t<0?Math.min(3,Math.ceil(-t/43)):t<36?0:-1
   return {time:watch>=0?watch*DT:d.finish||time,score:d.rings,progress:clamp(d.s/d.goal),
    place:d.place||race.field.length,lap:d.lap,speed:d.speed,
    item:ready(t,d.pickedAt)?prizes[d.token]:'',boost:d.boost,sliding:!!d.side,shield:d.shield>0,
    tension:d.charge,fold:d.draft,charge:!!d.stage,photo,caption,
    radar:photo?undefined:{...map,dots},
    split:d.splits.at(-1),message:photo?'Photo finish':race.message,
    kingdom:{letter,gale,royal:d.crown>0,primary:reel(d.token,d.pickedAt,t,d.promotedAt,d.left),reserve:reel(d.reserve,d.reserveAt,t),location:section,air:d.wing,stage:d.stage,rings:d.rings,snag:d.snag,
     count,wrong:d.facingBack,ghost:line?d.s-line.s:undefined,gap:photo?photoGap:undefined,
     lead:photo?result.kingdom?.lead:undefined}}
  },
  result:()=>result,
  async saveReplay(){if(watch<0&&l.trial)saveGhost(l,result.time,film)},
  debug(){
   const {me,tick}=race
   return {elapsed:watch>=0?watch*DT:me.finish||Math.max(0,tick*DT),tick,driver:me,field:race.field,vehicles:race.vehicles,rider:race.rider,
    position:mod(me.s,course.length),ghost:!!ghost,photo:slow>=0,stats:display?.renderer.info.render}
  },
  destroy(){
   display?.destroy();display=undefined;flag=undefined
   world.dispose();film=new Film();ghost=undefined
  }
 }
}
