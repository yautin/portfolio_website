import {line,type Rack} from '../../audio/rack'
import type {SoundFrame} from '../../platform/types'

// Special Delivery is one unlayered performance. The pickup is a small
// separate download so the full recording can wait for the starting lights.
export const tempo=156
const bar=240/tempo, intro=3*bar, song=40*bar
const files={intro:'special-delivery-intro',song:'special-delivery-loop'}
const duration={intro,song}
type Part=keyof typeof files

class Takes{
 readonly decoded:Partial<Record<Part,AudioBuffer>>={}
 private pending:Partial<Record<Part,Promise<void>>>={}
 constructor(readonly ctx:BaseAudioContext,readonly signal?:AbortSignal){}
 get(part:Part){
  const {signal,ctx}=this
  return this.pending[part]??=fetch('/arcade/long-dog-grand-prix/crown/'+files[part]+'.mp3',{signal})
   .then(r=>{
    if(!r.ok||signal?.aborted)throw Error('Recording unavailable')
    return r.arrayBuffer()
   })
   .then(bytes=>ctx.decodeAudioData(bytes))
   .then(take=>{
    if(!signal?.aborted&&take.duration+.001>=duration[part])this.decoded[part]=take
   })
   .catch(()=>{/* Leave music silent. The race and its cues still work. */})
   .finally(()=>{if(!this.decoded[part])delete this.pending[part]})
 }
}
const cached=new WeakMap<BaseAudioContext,Takes>()
function library(ctx:BaseAudioContext,signal?:AbortSignal){
 let set=cached.get(ctx)
 if(!set){set=new Takes(ctx,signal);cached.set(ctx,set)}
 return set
}
export function prepareOpening(ctx:BaseAudioContext,signal:AbortSignal,enabled:boolean){
 const set=library(ctx,signal)
 if(enabled)void set.get('intro')
}
export async function prepareBand(ctx:BaseAudioContext){
 const set=library(ctx)
 await Promise.all([set.get('intro'),set.get('song')])
 if(!set.decoded.intro||!set.decoded.song)throw Error('Incomplete Crownpaw recordings for offline mix')
}

export function band(r:Rack){
 const {ctx}=r
 const takes=library(ctx)
 const mix=line(ctx,.626,r.buses.music)
 let warming=false,requested=false,playing=false,finished=false
 let pickupEnd=0
 let sting:AudioBufferSourceNode|undefined

 function arrange(frame:SoundFrame,t:number){
  if(finished||playing||!r.musicEnabled)return
  if(!warming&&!takes.decoded.song){warming=true;void takes.get('intro')}
  if(frame.area<0)return
  if(!requested){requested=true;void takes.get('song')}
  const set=takes.decoded
  const at=t+.023
  // A slow network may deliver either part first. Never interrupt a loop
  // for a late pickup or fill a missing recording with synthetic notes.
  if(!pickupEnd&&set.intro){
   const count=ctx.createBufferSource()
   count.buffer=set.intro
   count.connect(mix)
   r.track(count).start(at,0,intro)
   pickupEnd=at+intro
  }
  if(!set.song)return
  const main=ctx.createBufferSource()
  main.buffer=set.song
  main.loop=true
  main.loopEnd=Math.min(song,set.song.duration)
  main.connect(mix)
  r.track(main).start(Math.max(pickupEnd,at))
  playing=true
 }
 function finish(t:number,gold:boolean){
  if(finished)return false
  finished=true
  // Two recorded one-shots follow the loop region, isolated from it by
  // silence. Neither plays under the driving music.
  const take=takes.decoded.song
  const offset=song+(gold?.25:5),length=gold?4.5:3.24
  if(!take||take.duration+.001<offset+length||!r.musicEnabled)return false
  mix.gain.setValueAtTime(mix.gain.value,t)
  mix.gain.linearRampToValueAtTime(0,t+.04)
  sting=ctx.createBufferSource()
  sting.buffer=take
  sting.connect(line(ctx,gold?.74:.79,r.buses.fx))
  sting.start(t+.045,offset,length)
  return true
 }
 return {
  arrange,finish,
  dispose(){
   finished=true
   sting?.stop()
   sting?.disconnect()
   mix.disconnect()
  }
 }
}
