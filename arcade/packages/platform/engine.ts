import {Clock,clamp} from './math'
import {Input} from '../input/controls'
import {Rack,type Score} from '../audio/rack'
import type {Action,GameMeta,Launch,Preferences,Result,ScoreDisplay,Session} from './types'

export type Mode='loading'|'playing'|'paused'|'won'|'lost'|'error'
export type Report={mode:Mode; replay:boolean; result?:Result; text?:string; waveRetry?:boolean}
type Listeners={
  progress:(fraction:number)=>void; state:(report:Report)=>void; hud:(snapshot:ScoreDisplay)=>void
  record:(result:Result)=>void; warning:(message:string)=>void
}
function resumeAudio(audio:AudioContext){
  if(audio.state!=='running'&&(!navigator.userActivation||navigator.userActivation.hasBeenActive)){
    return audio.resume().catch(()=>{})
  }
}
export function unlockAudio(){
  try{
    const audio=new AudioContext({latencyHint:'interactive'})
    resumeAudio(audio)
    return audio
  }catch{return null}
}

/** Owns one game session and all of its clocks, listeners and resources. */
export class Engine {
  private clock=new Clock()
  private controls:Input
  private abort=new AbortController()
  private raf=0
  private podium=0
  private lastPose=-1
  private away=false
  private heldAudio=false
  private session?:Session
  private deck?:Rack
  private compose?:Score
  private watcher:ResizeObserver
  private last=-1
  private lastHud=-1
  private samples:number[]=[]
  private low=false
  private status:Mode='loading'
  private pendingPause=false
  private audioResume?:Promise<void>
  private audioSuspend?:Promise<void>
  private disposed=false
  constructor(
    readonly game:GameMeta, readonly launch:Launch,private host:HTMLElement,
    private prefs:Preferences, private audio:AudioContext|null, private notify:Listeners
  ){
    this.controls=new Input(game,prefs,()=>this.pause())
    this.watcher=new ResizeObserver(()=>this.resize())
    this.watcher.observe(host)
    const options={signal:this.abort.signal}
    window.addEventListener('blur',()=>this.pause(),options)
    window.addEventListener('pagehide',()=>this.pause(),options)
    window.addEventListener('focus',this.returnToFinish,options)
    window.addEventListener('pageshow',this.returnToFinish,options)
    document.addEventListener('visibilitychange',()=>{
      if(document.hidden)this.pause()
      else this.returnToFinish()
    },options)
    host.addEventListener('webglcontextlost',e=>{
      e.preventDefault()
      this.fail('The graphics connection was lost. Reload the scene to retry.')
    },{...options,capture:true})
    audio?.addEventListener('statechange',()=>{
      if(this.status!=='playing'||this.disposed)return
      if(audio.state==='running')this.startScore()
      // A queued suspend notification can arrive during a quick resume,
      // while the audio device is still waking up.
      else if(!this.audioResume&&this.deck&&!this.prefs.audio.mute)this.pause()
    },options)
    if(!audio)notify.warning('Audio is unavailable on this device. You can still play.')
  }
  async load(){
    try{
      const {create,score}=await this.game.load()
      if(this.disposed)return
      this.compose=score
      const a=this.prefs.audio
      if(this.audio)score.prepare?.(this.audio,this.abort.signal,!a.mute&&a.master>0&&a.music>0)
      this.session=create(this.launch,(event,pan)=>{
        if(this.audio?.state==='running')this.deck?.cue(event,pan)
      })
      await this.session.mount(this.host,this.abort.signal,p=>{if(!this.disposed)this.notify.progress(p)})
      if(this.disposed||this.status==='error')return
      this.resize()
      if(this.game.id!=='cell-sentinels')this.notify.hud(this.session.hud())
      this.resumeOrPause()
    }catch(err){
      if(this.disposed)return
      if(this.game.id==='cell-sentinels'&&err instanceof Error&&err.message==='WebGL 2 required'){
        this.fail('Cell Sentinels needs WebGL 2. Enable graphics acceleration in your browser, then reload the scene.')
        return
      }
      console.error('Arcade start failed',err)
      this.fail(this.game.id==='long-dog-grand-prix'?
        'The race needs WebGL 2 and a connection to load the scene. Check graphics acceleration or try again.':
        this.game.id==='cell-sentinels'?'The board could not load. Check graphics acceleration and try again.':
        'The stage could not load. Check your connection and try again.')
    }
  }
  private resumeOrPause(){
    if(this.pendingPause||document.hidden){
      this.pendingPause=false
      this.change('paused')
    }else this.start()
  }
  private change(mode:Mode,text?:string){
    this.status=mode
    this.controls.active=mode==='playing'
    this.controls.reset()
    const result=mode==='won'||mode==='lost'?this.session?.result():undefined
    const replay=this.session?.watching?.()??false
    const waveRetry=(mode==='paused'||mode==='lost')&&this.session?.canRetryWave?.()
    this.notify.state({mode,text,replay,result,waveRetry})
    if(mode==='won'&&result&&!replay){
      this.notify.record(result)
      this.session?.saveReplay?.().catch(()=>{if(!this.disposed)this.notify.warning('Local race progress could not be stored on this device.')})
    }
  }
  private fail(text:string){
    if(this.disposed)return
    cancelAnimationFrame(this.raf)
    this.change('error',text)
    this.suspendSound()
  }
  private suspendSound(){
    if(!this.audio||this.audioSuspend)return
    this.audioSuspend=this.audio.suspend().catch(()=>{}).then(()=>{
      this.audioSuspend=undefined
    })
  }
  private startScore(){
    const {audio,compose}=this
    if(this.deck||!audio||!compose||audio.state!=='running')return
    try{
      this.deck=new Rack(audio,compose)
      this.deck.settings(this.prefs.audio)
    }catch{this.notify.warning('Sound could not start. You can still play.')}
  }
  private start(){
    if(this.disposed||!this.session)return
    this.clock.reset()
    this.last=-1
    this.podium=0
    this.lastPose=-1
    this.away=this.heldAudio=false
    this.lastHud=-1
    if(this.audio){
      // WebKit may still report "running" while a previous pause is
      // suspending the context. Queue the wake-up behind that exact request.
      const audio=this.audio
      const pending=this.audioResume=this.audioSuspend
        ? this.audioSuspend.then(()=>{
          if(!this.disposed&&this.status==='playing')return resumeAudio(audio)
        })
        : resumeAudio(audio)
      void pending?.then(()=>{
        if(this.disposed||this.audioResume!==pending)return
        this.audioResume=undefined
        if((this.status==='paused'||this.status==='error')&&audio.state==='running')this.suspendSound()
      })
    }
    this.change('playing')
    this.startScore()
    this.raf=requestAnimationFrame(this.update)
  }
  skip(){this.session?.skip?.()}
  cancelFinger(pointer:number){
    if(this.launch.kingdom){
      // Discard the charge instead of cashing it in on a lost contact.
      if(this.controls.cancelFinger(pointer)==='a')this.session?.cancel?.()
    }else{
      this.controls.reset()
      this.session?.cancel?.()
    }
  }
  pause(){
    if(this.status==='won'&&this.launch.kingdom&&!this.away){
      this.away=true
      cancelAnimationFrame(this.raf)
      this.heldAudio=this.audio?.state==='running'
      if(this.heldAudio)void this.audio?.suspend().catch(()=>{})
      return
    }
    if(this.status==='loading'){this.pendingPause=true;return}
    if(this.status!=='playing')return
    cancelAnimationFrame(this.raf)
    this.suspendSound()
    this.session?.cancel?.()
    this.change('paused')
  }
  resume(){
    if(this.status==='paused')this.start()
  }
  retryWave(){
    if(this.disposed||(this.status!=='paused'&&this.status!=='lost'))return
    if(!this.session?.retryWave||!this.session.canRetryWave?.())return
    this.deck?.destroy()
    this.deck=undefined
    this.session.retryWave()
    this.start()
  }
  restart(replay=false){
    if(!this.session||this.status==='loading'||this.status==='error')return
    cancelAnimationFrame(this.raf)
    this.deck?.destroy()
    this.deck=undefined
    if(replay)this.session.replay?.()
    else this.session.restart()
    this.start()
  }
  steer(pointer:number,value:number){this.controls.steer(pointer,value)}
  press(pointer:number,action:Action){this.controls.press(pointer,action)}
  release(pointer:number){this.controls.release({pointerId:pointer})}
  configure(prefs:Preferences){
    const visual=this.prefs.quality!==prefs.quality||this.prefs.reduce!==prefs.reduce
    if(this.prefs.quality!==prefs.quality){this.low=false;this.samples=[]}
    this.controls.prefs=this.prefs=prefs
    this.deck?.settings(prefs.audio)
    if(visual&&this.session&&this.status!=='loading')this.resize()
  }
  private resize(){
    if(!this.session||this.disposed||this.status==='error')return
    const w=this.host.clientWidth,h=this.host.clientHeight
    if(w<1||h<1)return
    const low=this.prefs.quality==='low'||this.low
    const cap=this.prefs.quality==='high'?2:low?1:1.6
    const pixelLimit=this.prefs.quality==='high'?4000000:low?815000:2100000
    const ratio=clamp(Math.min(devicePixelRatio||1,Math.sqrt(pixelLimit/(w*h))),.54,cap)
    this.session.resize({width:w,height:h,ratio,low,reduce:this.prefs.reduce})
    if(this.status==='won'&&this.session.celebrate)this.finishFrame(this.prefs.reduce?this.session.celebrationDuration??2.4:this.podium)
    else if(this.status!=='playing')this.session.render(1)
  }
  // Pause only the presentation clock on blur. The result and the
  // activated menu stay in place. Focus must never re-record a finish.
  private returnToFinish=()=>{
    if(!this.away||document.hidden||this.status!=='won'||this.disposed)return
    this.away=false
    if(this.heldAudio&&this.audio)resumeAudio(this.audio)
    if(this.podium<(this.session?.celebrationDuration??2.4)){
      this.lastPose=performance.now()
      this.raf=requestAnimationFrame(this.present)
    }
  }
  private present=(now:number)=>{
    if(this.disposed||this.away||this.status!=='won')return
    const duration=this.session?.celebrationDuration??2.4
    const delta=this.lastPose<0?0:Math.max(0,now-this.lastPose)
    const dt=this.prefs.reduce?duration:Math.min(duration,this.podium+delta/1000)
    try{
      if(this.lastPose<0||delta>=32||dt===duration){this.finishFrame(dt);this.lastPose=now}
      if(dt<duration)this.raf=requestAnimationFrame(this.present)
    }catch(error){
      console.error('Arcade presentation failed',error)
      this.fail('Playback stopped. Reload the scene to continue.')
    }
  }
  private finishFrame(elapsed:number){
    this.podium=elapsed
    const session=this.session
    const result=session?.celebrate?.(elapsed)
    // A late classification changes the visible order only. The original
    // win notification already recorded the result and any local ghost.
    if(result)this.notify.state({mode:'won',replay:session?.watching?.()??false,result})
  }
  private update=(ms:number)=>{
    const session=this.session
    if(this.disposed||!session||this.status!=='playing')return
    this.raf=requestAnimationFrame(this.update)
    const delta=ms-this.last
    if((this.low||this.prefs.quality==='low')&&this.last>=0&&delta<30.5)return
    try{
      const alpha=this.clock.advance(ms,()=>{
        if(this.status!=='playing'||session.status()!=='playing')return
        const input=this.controls.read()
        if(this.controls.active)session.step(input,this.prefs)
      })
      if(!this.controls.active)return
      if(this.audio?.state==='running')this.deck?.update(session.sound())
      const status=session.status()
      session.render(status==='playing'?alpha:1)
      // The tactical HUD publishes on decisions and changes in battle state.
      if(this.game.id!=='cell-sentinels'&&(this.lastHud<0||ms-this.lastHud>=32||status!=='playing')){
        this.notify.hud({...session.hud(),pad:this.controls.padActive})
        this.lastHud=ms
      }
      if(status!=='playing'){
        cancelAnimationFrame(this.raf)
        this.change(status,session.summary?.())
        if(status==='won'&&session.celebrate)this.present(ms)
        return
      }
      if(!this.low&&this.prefs.quality==='auto'&&this.last>=0){
        this.samples.push(delta)
        if(this.samples.length===125){
          if(this.samples.filter(d=>d>25).length>61){
            this.low=true
            this.resize()
          }
          this.samples=[]
        }
      }
      this.last=ms
    }catch(error){
      console.error('Arcade playback failed',error)
      this.fail('Playback stopped. Reload the scene to continue.')
    }
  }
  debug(){return {mode:this.status,low:this.low,session:this.session?.debug?.()}}
  destroy(){
    if(this.disposed)return
    this.disposed=true
    this.abort.abort()
    this.watcher.disconnect()
    cancelAnimationFrame(this.raf)
    this.controls.destroy()
    this.deck?.destroy()
    this.session?.destroy()
    this.host.replaceChildren()
    void this.audio?.close().catch(()=>{})
  }
}
