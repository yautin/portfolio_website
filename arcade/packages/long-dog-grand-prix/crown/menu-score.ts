import {durations as syllables} from './lines'
import {line,smoothTo} from '../../audio/rack'
import type {AudioSettings} from '../../platform/types'
import {leadIn,loopDuration,loopStart,quarter,validBank} from './menu-track'

export type MenuStep='title'|'course'|'driver'|'kart'
export type Sound='advance'|'back'|'choose'|'roll'|'glide'|'look'|'switch'|'start'|'move'|'driver'

// One uninterrupted take. Tuck it under the map and the guide without
// losing the downbeat when changing screens.
const mixes:Record<MenuStep,number>={title:1,course:.84,driver:.94,kart:.9}
// Fixed-width cells in two separately decoded recordings. A press or card
// shuffle can play immediately while the cast is still loading.
const buttons:Record<Sound,number>={advance:0,back:1,choose:2,look:3,roll:4,switch:5,glide:6,move:7,start:8,driver:9}
const replyDelay=.215
type Reel={audio:AudioBuffer;trim:number}
function bank(audio:AudioBuffer,duration:number):Reel|undefined{
 if(audio.numberOfChannels!==1||audio.duration<duration-.003||audio.duration>duration+.09)return
 return {audio,trim:audio.duration<duration+.003?0:leadIn(audio,32000)}
}
type Ticket={id:Sound;index:number;time:number}
type Reply={speaker:number;start:number;source:AudioBufferSourceNode;gain:GainNode}
const level=(volume:number)=>volume**1.43

export function nextSubdivision(t:number,origin:number){
 const step=quarter/4
 return origin+Math.ceil(Math.max(0,t-origin)/step-1e-8)*step
}

export class MenuScore{
 private master:GainNode
 private music:GainNode
 private fx:GainNode
 private voice?:AudioBufferSourceNode
 private arrangement:GainNode
 private room:GainNode
 private keys?:Reel
 private cast?:Reel
 private pendingKey?:Ticket
 private pendingVoice?:Ticket
 private reply?:Reply
 private lastMove=-Infinity
 private stage:MenuStep='title'
 private guide=false
 private origin?:number
 private ending=false
 constructor(readonly ctx:BaseAudioContext,destination:AudioNode=ctx.destination){
  const limit=ctx.createDynamicsCompressor()
  limit.threshold.value=-5.6
  limit.ratio.value=10
  limit.knee.value=4
  limit.attack.value=.003
  limit.release.value=.13
  limit.connect(destination)
  this.master=line(ctx,0,limit)
  this.music=line(ctx,0,this.master)
  this.fx=line(ctx,0,this.master)
  this.room=line(ctx,1,this.music)
  this.arrangement=line(ctx,1,this.room)
 }
 get elapsed(){
  return this.origin==null?undefined:Math.max(0,this.ctx.currentTime-this.origin)
 }
 response(index:number){
  if(this.reply?.speaker===index)return this.ctx.currentTime-this.reply.start
 }
 get playing(){return this.origin!=null}
 settings(p:AudioSettings,step:MenuStep,guide:boolean){
  if(this.ending)return
  const t=this.ctx.currentTime
  smoothTo(this.master.gain,p.mute?0:level(p.master)*(p.soft?.57:1),t,.012)
  smoothTo(this.fx.gain,level(p.fx)*.86,t,.01)
  smoothTo(this.music.gain,level(p.music)*(guide?.36:.693),t,this.guide!==guide?.08:.018)
  if(p.mute||!p.fx||!p.master||guide&&!this.guide)this.clearResponse()
  this.guide=guide
  if(this.stage===step)return
  this.stage=step
  const when=this.origin==null?t:nextSubdivision(t,this.origin)
  const gain=this.arrangement.gain
  gain.cancelScheduledValues(t)
  smoothTo(gain,mixes[step],when,this.playing?.058:.002)
 }
 play(recording?:AudioBuffer,when=0){
  if(this.ending||this.playing||!recording||!validBank(recording))return
  const source=this.voice=this.ctx.createBufferSource()
  source.loopStart=loopStart(recording)
  source.loopEnd=source.loopStart+loopDuration
  source.buffer=recording
  source.loop=true
  source.connect(this.arrangement)
  const origin=this.origin=Math.max(this.ctx.currentTime+.022,when)
  source.start(origin,source.loopStart)
 }
 buttons(recording:AudioBuffer){
  if(this.ending)return
  this.keys=bank(recording,2.5)
  const last=this.pendingKey
  this.pendingKey=undefined
  if(last&&this.ctx.currentTime-last.time<.11&&this.keys)this.click(last)
 }
 voices(recording:AudioBuffer){
  if(this.ending)return
  this.cast=bank(recording,syllables.length)
  const last=this.pendingVoice
  this.pendingVoice=undefined
  if(last&&this.ctx.currentTime-last.time<.32&&this.cast)this.speak(last)
 }
 private click({id,index}:Ticket){
  if(!this.keys)return
  const tap=this.ctx.createBufferSource()
  tap.buffer=this.keys.audio
  // Subtle changes in weight keep repeated navigation from buzzing.
  if(id==='move'||id==='choose')tap.playbackRate.value=[.98,1.044,1,.942][index&3]
  tap.connect(line(this.ctx,.83,this.fx))
  tap.start(this.ctx.currentTime,this.keys.trim+buttons[id]*.25,.24)
 }
 private speak(ticket:Ticket){
  const {index,time}=ticket
  if(!this.cast||!syllables[index])return
  const start=Math.max(this.ctx.currentTime,time+replyDelay)
  const source=this.ctx.createBufferSource()
  const gain=line(this.ctx,.758,this.fx)
  source.buffer=this.cast.audio
  source.connect(gain)
  source.start(start,this.cast.trim+index,.97)
  this.reply={speaker:index,start,source,gain}
  source.onended=()=>{
   if(this.reply?.source===source)this.reply=undefined
   source.disconnect()
   gain.disconnect()
  }
  // Duck the band by 1.7 dB with a short lead, without changing phase.
  const room=this.room.gain
  room.cancelScheduledValues(this.ctx.currentTime)
  smoothTo(room,.82,Math.max(this.ctx.currentTime,start-.042),.026)
  smoothTo(room,1,start+syllables[index]-.035,.093)
 }
 clearResponse(){
  this.pendingVoice=this.pendingKey=undefined
  const reply=this.reply
  if(!reply)return
  const now=this.ctx.currentTime
  this.reply=undefined
  smoothTo(reply.gain.gain,0,now,.006)
  reply.source.stop(now+.032)
  this.room.gain.cancelScheduledValues(now)
  smoothTo(this.room.gain,1,now,.043)
 }
 cue(id:Sound,index=0){
  if(this.ending)return
  const time=this.ctx.currentTime
  const ticket={id,index,time}
  // A new driver supersedes the last. A second press on the same racer
  // still sounds a button but cannot stutter or layer their spoken line.
  const same=(this.reply?.speaker===index&&time<this.reply.start+.89)||
   (this.pendingVoice?.index===index&&time-this.pendingVoice.time<.32)
  if(id==='back'||id==='start'||(id==='move'&&this.stage==='driver')||id==='driver'&&!same)this.clearResponse()
  if(id!=='move'||time-this.lastMove>=.045){
   if(id==='move')this.lastMove=time
   if(this.keys)this.click(ticket)
   else this.pendingKey=ticket
  }
  if(id==='driver'&&!same){
   if(this.cast)this.speak(ticket)
   else this.pendingVoice=ticket
  }
 }
 stop(launch=false){
  if(this.ending)return
  this.ending=true
  const t=this.ctx.currentTime
  smoothTo(this.music.gain,0,t,launch?.029:.009)
  smoothTo(this.master.gain,0,t+(launch?.115:0),.01)
  this.voice?.stop(t+(launch?.15:.05))
  this.voice=undefined
  this.clearResponse()
  this.keys=this.cast=undefined
 }
}
