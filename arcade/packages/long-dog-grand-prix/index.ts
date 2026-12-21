import {type Create,type Result} from '../platform/types'
import {DT,clamp} from '../platform/math'
import {mod,Course} from './track'
import {Race,rank,cupTable,pose,blend,items,perfect,type Pose} from './race'
import {Display} from './render'
import {keep,loadLine,checkpoint} from './replay'
import {neutral} from '../input/controls'
import {defaultPrefs} from '../platform/settings'
export {score} from './score'

export const create:Create=(l,cue)=>{
 const c=new Course(l.level)
 let display:Display|undefined
 const outline=c.points.filter((_,i)=>i%16===0)
 const xs=outline.map(p=>p.x),zs=outline.map(p=>p.z)
 const left=Math.min(...xs)-32,top=Math.min(...zs)-32
 const box=[left,top,Math.max(...xs)-left+32,Math.max(...zs)-top+32].join(' ')
 const path='M'+outline.map(p=>Math.round(p.x)+','+Math.round(p.z)).join('L')+'Z'
 const fresh=()=>new Race(c,l.vehicle,l.trial,cue)
 let race=fresh(),prev=race.field.map(pose)
 let film:Pose[][]=[],photo:Pose[][]=[],watch=-1,slow=-1,done=false,cut=0
 let finishTick=0
 let result:Result={time:0,score:0,medal:0}
 let ghost=l.trial&&l.ghost?loadLine(l):undefined
 let inputLock=false,skipArmed=false
 const complete=()=>{done=true;cue('win')}
 const finish=()=>{
  const me=race.me,field=race.field,finish=me.finish
  finishTick=race.tick
  result=race.result()
  // Run the same AI forwards once to resolve elapsed-time ties in the cup.
  // Save the actual photo strip before advancing. Results never depend on playback.
  const p=defaultPrefs(true)
  for(let i=0;i<3600&&field.some(d=>!d.finish);i++){
   race.step(neutral(),p)
   if(i<33)photo.push(field.map(pose))
  }
  if(l.trial){result.trialTime=finish;result.trialMedal=result.medal}
  if(l.cup&&!l.trial)result.table=cupTable(l.table||[],[...field].sort(rank).map(d=>d.id),field.map(d=>d.finish))
  const close=field.some(d=>d.id&&d.finish&&Math.abs(d.finish-finish)<.5)
  if(close){skipArmed=false;slow=0;cue('light')}else complete()
 }
 function show(list:Pose[][],f:number){
  const i=Math.min(list.length-1,Math.max(0,Math.floor(f)))
  return list[i].map((d,j)=>blend(d,list[Math.min(i+1,list.length-1)][j],clamp(f-i)))
 }
 return {
  async mount(host,signal,load){
   if(signal.aborted)return
   load(.33);display=new Display(host,race);load(1)
  },
  resize(v){display?.resize(v)},
  cancel(){race.cancel();inputLock=true},
  skip(){if(slow>=0||watch>=0)complete()},
  restart(){
   race=fresh();prev=race.field.map(pose);done=false;slow=watch=-1;film=[];photo=[]
   if(display)display.last=-100
   ghost=l.trial&&l.ghost?loadLine(l):undefined
  },
  replay(){watch=0;slow=-1;done=false;if(display)display.last=-100},
  watching:()=>watch>=0,
  status:()=>done?'won':'playing',
  step(k,p){
   if(inputLock){if(!k.a&&!k.b&&!k.down)inputLock=false;else k={...k,a:0,b:0,down:0}}
   if(watch>=0){if(++watch>=film.length*4-1||k.b)complete();return}
   if(slow>=0){if(!k.a&&!k.b)skipArmed=true;if(++slow>154||skipArmed&&(k.a||k.b))complete();return}
   prev=race.field.map(pose)
   race.step(k,p)
   if(race.tick<=0)return
   if((race.tick-1)%4===0&&film.length<5400)film.push(race.field.map(pose))
   photo.push(race.field.map(pose))
   if(photo.length>47)photo.shift()
   if(race.me.finish){cut=photo.length-1;film.push(race.field.map(pose));finish()}
  },
  render(alpha){
   if(!display)return
   if(slow>=0){
    const t=clamp((slow+alpha)/115)
    display.render(race,show(photo,cut-37+(37+result.time*60-finishTick)*t),result.time+(t-1)*37/60,'photo')
   }else if(watch>=0||done)display.render(race,show(film,done?film.length-1:(watch+alpha)/4),done?result.time:watch*DT)
   else{
    const t=race.tick-1+alpha,frames=race.field.map((d,i)=>blend(prev[i],d,alpha))
    const f=(t-1)/4,i=Math.floor(f)
    const g=ghost&&t>=1&&t<ghost.time*60&&ghost.frames[i]?blend(ghost.frames[i],ghost.frames[i+1]||ghost.frames[i],f-i):undefined
    if(ghost)display.ghostBreed=ghost.breed
    display.render(race,frames,t*DT,'play',l.vehicle,g)
   }
  },
  hud(){
   const d=race.me,t=race.tick
   const pos=mod(d.s,c.length)
   const fork=c.islands.some(i=>i-pos>12&&i-pos<83)
   const jump=c.ramps.some(([i])=>i-pos>12&&i-pos<52)
   const sign=fork?'Choose a side':jump?'Ramp ahead':''
   const dots=race.field.map(o=>c.at(o.s))
   return {radar:watch<0&&slow<0?{box,path,dots}:undefined,time:watch>=0?watch*DT:d.finish||Math.max(0,t*DT),progress:clamp(d.s/c.length/3),score:0,
    place:race.place,lap:race.lap,item:items[d.item],boost:d.boost,shield:d.shield,photo:slow>=0,
    charge:perfect(d.banked),tension:d.banked,ready:!d.cool,
    message:slow>=0?'Photo finish':t<0?String(Math.ceil(-t/48)):d.carving?(perfect(d.banked)?'Release!':'Drifting'):race.text||sign,
    caption:!d.launches&&t>=0&&t<660?'drift':'',speed:d.v}
  },
  sound(){return {area:l.level>>2,energy:race.me.boost?1:race.me.banked,skid:race.me.carving?Math.abs(race.me.lean):0,speed:race.me.v/1.8}},
  result:()=>result,
  celebrate(seconds){
   if(!film.length)return
   const d=film[film.length-1][0]
   const s=race.course.length*3+6
   const still={...d,s,x:0,heading:0,lean:0,slipAngle:0,steer:0,carving:false,banked:0,y:0,v:0,shield:false,stun:0,duck:0,pass:0,boost:0,chase:0,draft:0}
   display?.render(race,[still],seconds,'menu')
  },
  async saveReplay(){
   if(l.cup&&!l.trial&&watch<0&&result.table)checkpoint(l,result.table)
   if(l.trial&&watch<0)keep(l,{time:result.time,breed:l.vehicle,frames:film.map(f=>f[0])})
  },
  debug(){return {elapsed:watch>=0?watch*DT:race.me.finish||Math.max(0,race.tick*DT),stats:display?.canvas.info.render,tick:race.tick,driver:race.me,field:race.field,ghost:!!ghost,render:display?.canvas.info.render}},
  destroy(){display?.dispose();display=undefined;film=[];photo=[]}
 }
}
