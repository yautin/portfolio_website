import {Journey} from '../../packages/last-lantern/journey'
import {carillon} from '../../packages/last-lantern/carillon'
import {Walker,visit} from '../../tests/walker'
import {Rack} from '../../packages/audio/rack'
import {raceTake} from './take'
import {neutral} from '../../packages/input/controls'
import {Kingdom} from '../../packages/long-dog-grand-prix/crown/course'
import {Race as Royal,pilot} from '../../packages/long-dog-grand-prix/crown/race'
import {score as crown,prepareBand} from '../../packages/long-dog-grand-prix/crown/score'
import {Course} from '../../packages/long-dog-grand-prix/track'
import {score as broadcast} from '../../packages/long-dog-grand-prix/score'
import {Race} from '../../packages/long-dog-grand-prix/race'
import {drive,defaults} from '../../tests/drive'
import type {DriverCue} from '../../packages/platform/types'
type Shot=readonly [number,number,number,number?,boolean?,boolean?,number?]
type Scope=Window & {sample?:(chunk:string)=>Promise<void>}

export async function monitor(seconds:number,mode:'mix'|'music'|'fx'|'mute',level=0,vehicle=0,cuts:Shot[]=[]){
  const rate=44100
  const ctx=new OfflineAudioContext(2,Math.round(seconds*rate),rate)
  const ll=new URLSearchParams(location.search).has('ll')
  const royal=new URLSearchParams(location.search).has('royal')
  if(royal&&!ll&&mode!=='fx'&&mode!=='mute')await prepareBand(ctx)
  const deck=new Rack(ctx,ll?carillon:royal?crown:broadcast)
  deck.settings({master:.86,music:mode==='fx'?0:.89,fx:mode==='music'?0:.84,ambience:mode==='music'?0:.76,mute:mode==='mute',soft:false},0)
  let t=0
  const cues:[number,DriverCue][]=[]
  const play=(event:DriverCue,pan=0)=>{
    cues.push([t,event])
    deck.cue(event,pan,t)
  }
  // The trailer has a single live score. Jump only the simulated race at
  // each cut, then render the same cues and telemetry as the picture.
  let remaining=0,nextShot=0,media:Royal|undefined,rolling=false
  let driveTake:(()=>void)|undefined
  const mix=()=>{
    if(remaining===0&&cuts[nextShot]){
      const [model,from,count,rider,portrait,duel,cadence]=cuts[nextShot++]
      remaining=count*2
      rolling=false
      media=new Royal(new Kingdom(),model,false,(...args)=>{
       // The staged opening shows a drift, not the nearby pickup row.
       if(rolling&&(!portrait||args[0]==='gate'||args[0]==='link'))play(...args)
      },false,rider)
      const point=Math.round((portrait?5.1:from)*60)-132
      driveTake=raceTake(media,duel,cadence)
      // A held photo can start past the crossing. Never seek into a
      // frozen race after the finishing tick.
      while(media.tick<point-1&&!media.me.finish)driveTake()
      rolling=true
    }
    if(media){
      const running=!media.me.finish
      if(running)driveTake?.()
      if(running&&media.me.finish)play('light')
      if(remaining>0)remaining--
      if(next%3===0)deck.update(media.sound(),t)
    }
  }
  const bot=new Walker()
  const r=ll?new Journey(visit(level),play):royal?new Royal(new Kingdom(),level,false,play):new Race(new Course(level),vehicle,false,play)
  // Release expired voices during long bounces. Keep two seconds ahead.
  let next=0
  const fill=(end:number)=>{
  for(;next<end*60;next++){
    const i=next
    t=i/60
    if(royal&&cuts.length){mix();continue}
    if(r instanceof Journey)r.step(bot.choose(r),defaults)
    else if(r instanceof Royal)r.step(neutral(),defaults,pilot(r.me,r.field,r.tick))
    else r.step(drive(r),defaults)
    if(i%3===0)deck.update(r instanceof Journey||r instanceof Royal?r.sound():{area:level>>2,energy:r.me.boost?1:r.me.banked,skid:r.me.carving?Math.abs(r.me.lean):0,speed:r.me.v/1.8},t)
  }
  }
  fill(Math.min(2,seconds))
  const suspensions:Promise<void>[]=[]
  for(let at=1;at<seconds-1;at++){
    suspensions.push(ctx.suspend(at).then(()=>{
      fill(Math.min(at+2,seconds))
      return ctx.resume()
    }))
  }
  const result=await ctx.startRendering()
  await Promise.all(suspensions)
  const left=result.getChannelData(0),right=result.getChannelData(1)
  const data=new Int16Array(left.length*2)
  let peak=0,squares=0,mono=0,maxJump=0
  for(let i=0;i<left.length;i++){
    data[i*2]=Math.round(left[i]*32767)
    data[i*2+1]=Math.round(right[i]*32767)
    peak=Math.max(peak,Math.abs(left[i]),Math.abs(right[i]))
    if(i>0)maxJump=Math.max(maxJump,Math.abs(left[i]-left[i-1]),Math.abs(right[i]-right[i-1]))
    squares+=(left[i]**2+right[i]**2)*.5
    mono+=((left[i]+right[i])*.5)**2
  }
  const bytes=new Uint8Array(data.buffer)
  for(let i=0;i<bytes.length;i+=49152){
    const chunk=btoa(String.fromCharCode(...bytes.subarray(i,i+49152)))
    await (window as Scope).sample?.(chunk)
  }
  deck.destroy()
  return {seconds,mode,peak,maxJump,rms:Math.sqrt(squares/left.length),mono:Math.sqrt(mono/left.length),cues}
}
Object.assign(window,{monitor})
