import {Clock,clamp} from './math'
import {Input} from '../input/controls'
import {Rack,type Score} from '../audio/rack'
import type {Action,GameMeta,Launch,Preferences,Result,ScoreDisplay,Session} from './types'

export type Mode='loading'|'playing'|'paused'|'won'|'lost'|'error'
export type Report={mode:Mode; replay:boolean; result?:Result; text?:string}
type Listeners={
  progress:(fraction:number)=>void; state:(report:Report)=>void; hud:(snapshot:ScoreDisplay)=>void
  record:(result:Result)=>void; warning:(message:string)=>void
}
function resumeAudio(audio:AudioContext){
  if(audio.state!=='running'&&(!navigator.userActivation||navigator.userActivation.hasBeenActive)){
    void audio.resume().catch(()=>{})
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
    document.addEventListener('visibilitychange',()=>{if(document.hidden)this.pause()},options)
    host.addEventListener('webglcontextlost',e=>{
      e.preventDefault()
      this.fail('The graphics connection was lost. Reload the scene to retry.')
    },{...options,capture:true})
    audio?.addEventListener('statechange',()=>{
      if(this.status!=='playing'||this.disposed)return
      if(audio.state==='running')this.startScore()
      else if(this.deck&&!this.prefs.audio.mute)this.pause()
    },options)
    if(!audio)notify.warning('Audio is unavailable on this device. You can still play.')
  }
  async load(){
    try{
      const {create,score}=await this.game.load()
      if(this.disposed)return
      this.compose=score
      this.session=create(this.launch,(event,pan)=>{
        if(this.audio?.state==='running')this.deck?.cue(event,pan)
      })
      await this.session.mount(this.host,this.abort.signal,p=>{if(!this.disposed)this.notify.progress(p)})
      if(this.disposed||this.status==='error')return
      this.resize()
      this.notify.hud(this.session.hud())
      this.resumeOrPause()
    }catch(err){
      if(this.disposed)return
      console.error('Arcade start failed',err)
      this.fail(this.game.id==='after-midnight'?
        'The drive needs WebGL 2 and a connection to load the scene. Check graphics acceleration or try again.':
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
    this.notify.state({mode,text,replay,result})
    if(mode==='won'&&result&&!replay){
      this.notify.record(result)
      this.session?.saveReplay?.().catch(()=>{if(!this.disposed)this.notify.warning('Personal ghost could not be stored on this device.')})
    }
  }
  private fail(text:string){
    if(this.disposed)return
    cancelAnimationFrame(this.raf)
    this.change('error',text)
    void this.audio?.suspend().catch(()=>{})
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
    this.lastHud=-1
    if(this.audio)resumeAudio(this.audio)
    this.change('playing')
    this.startScore()
    this.raf=requestAnimationFrame(this.update)
  }
  pause(){
    if(this.status==='loading'){this.pendingPause=true;return}
    if(this.status!=='playing')return
    cancelAnimationFrame(this.raf)
    void this.audio?.suspend().catch(()=>{})
    this.change('paused')
  }
  resume(){
    if(this.status==='paused')this.start()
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
    if(this.status!=='playing')this.session.render(1)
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
      if(this.lastHud<0||ms-this.lastHud>=32||status!=='playing'){
        this.notify.hud({...session.hud(),pad:this.controls.padActive})
        this.lastHud=ms
      }
      if(status!=='playing'){
        cancelAnimationFrame(this.raf)
        this.change(status,session.summary?.())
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
