import {Journey} from '../../packages/last-lantern/journey'
import {carillon} from '../../packages/last-lantern/carillon'
import {Walker,visit} from '../../tests/walker'
import {Rack} from '../../packages/audio/rack'
import {broadcast} from '../../packages/after-midnight/broadcast'
import {Race} from '../../packages/after-midnight/physics'
import {drive,defaults,testDrive} from '../../tests/drive'
import type {DriverCue} from '../../packages/platform/types'
type Scope=Window & {sample?:(chunk:string)=>Promise<void>}

export async function monitor(seconds:number,mode:'mix'|'music'|'fx'|'mute',level=0,vehicle=0){
  const rate=44100
  const ctx=new OfflineAudioContext(2,Math.round(seconds*rate),rate)
  const ll=new URLSearchParams(location.search).has('ll')
  const deck=new Rack(ctx,ll?carillon:broadcast)
  deck.settings({master:.86,music:mode==='fx'?0:.89,fx:mode==='music'?0:.84,ambience:mode==='music'?0:.76,mute:mode==='mute',soft:false},0)
  let t=0
  const cues:[number,DriverCue][]=[]
  const play=(event:DriverCue,pan=0)=>{
    cues.push([t,event])
    deck.cue(event,pan,t)
  }
  const bot=new Walker()
  const r=ll?new Journey(visit(level),play):new Race(testDrive(level,vehicle),play)
  // Release expired voices during long bounces. Keep two seconds ahead.
  let next=0
  const fill=(end:number)=>{
  for(;next<end*60;next++){
    const i=next
    t=i/60
    if(r instanceof Journey)r.step(bot.choose(r),defaults)
    else r.step(drive(r),defaults)
    if(i%3===0)deck.update(r.sound(),t)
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
