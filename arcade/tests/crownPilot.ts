import {axis,neutral} from '../packages/input/controls'
import {defaultPrefs} from '../packages/platform/settings'
import {smooth,clamp} from '../packages/platform/math'
import {wrap} from '../packages/long-dog-grand-prix/crown/drive'
import {Kingdom,mod,offset} from '../packages/long-dog-grand-prix/crown/course'
import {pilot,Race} from '../packages/long-dog-grand-prix/crown/race'

type Line='race'|'post'|'meadow'
// Entry, turn-in, steering fraction and full-lock duration. The bike
// rotates earlier. The ATV needs to commit sooner and takes less drag.
const meadow=[[424,454,.3,28],[424,454,.25,24],[416,448,.38,22]]

// Generate a trace outside the browser, including the standard controller's
// deadzone. The UI runner replays the input and has no access to race state.
export function controller(race:Race,spacing:number,drift=true,phase=0,line:Line='race'){
 const d=race.me,prefs=defaultPrefs()
 let plan=pilot(d,race.field,race.tick)
 const [begin,end,steer,hold]=meadow[d.type]
 let press=Infinity
 return ()=>{
  if((race.tick+phase)%spacing===0){
   plan=pilot(d,race.field,race.tick+1)
   // In the optional route test choose the postal lane on lap three.
   // Aim through the opening using stick and throttle only.
   const u=race.course.sky(d.s)
   if(line==='meadow'&&d.s>begin&&d.s<513){
    if(d.s<=end)plan={...plan,turn:steer,drift:false}
    else{
     press=Math.min(press,race.tick)
     if(race.tick-press<hold)plan={...plan,drift:true,turn:1}
    }
   }
   if(line==='post'&&d.lap===3&&u>-51&&u<148){
    const lane=(5.8+8.3*smooth(-10,59,u))*(1-smooth(129,167,u))
    const goal=offset(race.course.at(d.s+15),lane)
    const delta=wrap(Math.atan2(goal.x-d.x,d.z-goal.z)-d.heading)
    plan={...plan,turn:clamp(delta*(d.wing?3.5:2.45),-1,1),drift:false,gas:1,brake:0}
   }
  }
  const keys=neutral()
  // Supply the same full trigger the touch assist gives on the ground.
  // The two profiles still share one trace, including analog pitch in flight.
  keys.up=d.wing?plan.gas:1
  keys.down=plan.brake;keys.a=+!!(plan.drift&&drift);keys.b=+plan.item
  const turn=Math.round(plan.turn*1000)/1000
  const x=axis(.86*turn+Math.sign(turn)*.14,.14)
  keys.right=Math.max(0,x);keys.left=Math.max(0,-x)
  race.step(keys,prefs)
  return [turn,keys.up,keys.down,keys.a,keys.b,0,0]
 }
}
// Reproduce the photo finish with the expanded item pool using
// TURN_CADENCE=20 TURN_PHASE=4 and --atv in the real-time UI pilot.
export const photoLine={model:2,spacing:20,phase:4}
export const lastTurn=(race:Race)=>controller(race,photoLine.spacing,true,photoLine.phase)

export function trace(model=0,trial=false,expert=false,spacing=1,drift=true,phase=0,line:Line='race',rider?:number){
 const race=new Race(new Kingdom(),model,trial,undefined,expert,rider)
 const inputs:number[][]=[]
 const d=race.me,step=controller(race,spacing,drift,phase,line)
 const marks:Record<string,number>={}
 while(!d.finish&&inputs.length<60*206){
  inputs.push(step())
  const name=race.course.site(d.s)
  if(d.s>0&&!(name in marks))marks[name]=inputs.length
  if(d.s>0){
   const s=mod(d.s,race.course.length)
   const at=(key:string,station:number,valid=true)=>{
    if(valid&&s>station&&s<station+4&&!marks[key])marks[key]=inputs.length
   }
   at('choice',103);at('roof',172,d.route===1);at('street',165,!d.route)
   at('slalom',341);at('verge',416);at('fork',643)
   at('court',701,d.route===2);at('palace',757,!d.via)
   at('arch',1238);at('spiral',1421);at('crest',1661);at('descent',1708)
   at('bell',race.course.chime.s-13,d.airborne)
  }
  if(d.stage===2&&!marks.amber)marks.amber=inputs.length
  if(d.stage===3&&!marks.pink)marks.pink=inputs.length
  if(d.wing&&name==='mills'&&!marks.updraft&&d.airTime>.54)marks.updraft=inputs.length
  if(d.wing&&name==='falls'&&!marks.glide&&d.airTime>1.08)marks.glide=inputs.length
  if(race.message==='Flower power!'&&!marks.flowers)marks.flowers=inputs.length
  if(line==='post'){
   const u=race.course.sky(d.s)
   if(u>114&&u<152&&d.d<1.6&&!d.airborne&&!marks.quay)marks.quay=inputs.length
   if(d.lap===3&&d.wing&&u>64&&!marks.outside)marks.outside=inputs.length
   if(race.message==='Express mail!'&&!marks.mail)marks.mail=inputs.length
  }
  if(d.highs&&!marks.high)marks.high=inputs.length
 }
 if(!d.finish)throw Error('Crownpaw pilot did not complete')
 return {inputs,race,marks}
}
