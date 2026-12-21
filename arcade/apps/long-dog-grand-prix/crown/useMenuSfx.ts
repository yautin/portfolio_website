import {useCallback,useEffect,useLayoutEffect,useRef,useState} from 'react'
import {MenuScore,type MenuStep,type Sound} from '../../../packages/long-dog-grand-prix/crown/menu-score'
import {unlockAudio} from '../../../packages/platform/engine'
import type {AudioSettings} from '../../../packages/platform/types'
import {useAudioGate} from '../../../packages/ui/useAudioGate'

const audioPath='/arcade/long-dog-grand-prix/crown/'
type Mix={settings:AudioSettings;step:MenuStep;guide:boolean}
const audible=(p:AudioSettings)=>!p.mute&&p.master>0&&(p.fx>0||p.music>0)

// Keep one musical clock across the film, course card and both 3D stages.
// Buttons and music have independent assets. A failed recording stays
// silent on that bus. Neither a slow download nor a denied context can
// hold up navigation, and neither can outlive this menu session.
function session(ctx:AudioContext,mix:Mix){
 const abort=new AbortController(),{signal}=abort
 const score=new MenuScore(ctx)
 let music=false,fx=false,paused=false
 async function read(file:string,deliver:(buffer:AudioBuffer)=>void){
  try{
   const res=await fetch(audioPath+file+'.mp3',{signal})
   if(!res.ok||signal.aborted)return
   const buffer=await ctx.decodeAudioData(await res.arrayBuffer())
   if(!signal.aborted)deliver(buffer)
  }catch{/* Allow the other bus and the menu to continue independently. */}
 }
 function start(){
  if(signal.aborted||document.hidden||!audible(mix.settings))return
  if(!fx&&mix.settings.fx){
   fx=true
   void read('button-box',take=>score.buttons(take))
   void read('roll-call',take=>score.voices(take))
  }
  if(ctx.state==='running'&&!music&&mix.settings.music){
   music=true
   void read('coast-road',take=>score.play(take))
  }
 }
 function update(m:Mix){
  if(signal.aborted)return
  mix=m
  score.settings(m.settings,m.step,m.guide)
  void start()
 }
 function visibility(e:Event){
  if(e.type==='pagehide'||document.hidden){
   score.clearResponse()
   paused=true
   if(ctx.state==='running')void ctx.suspend().catch(()=>{})
  }else if(paused){
   paused=false
   if(ctx.state!=='running')void ctx.resume().catch(()=>{})
   else void start()
  }
 }
 ctx.addEventListener('statechange',start,{signal})
 document.addEventListener('visibilitychange',visibility,{signal})
 window.addEventListener('pagehide',visibility,{signal})
 window.addEventListener('pageshow',visibility,{signal})
 update(mix)
 function cue(id:Sound,i=0){
  if(signal.aborted||document.hidden||!mix.settings.fx||!audible(mix.settings))return
  if(ctx.state==='suspended')void ctx.resume().catch(()=>{})
  if(ctx.state!=='closed')score.cue(id,i)
 }
 function close(racing=false){
  if(signal.aborted)return
  if(racing)cue('start')
  abort.abort()
  score.stop(racing)
  const finish=()=>{if(ctx.state!=='closed')void ctx.close().catch(()=>{})}
  if(ctx.state==='running')window.setTimeout(finish,racing?190:75)
  else finish()
 }
 const clock=()=>{
  const t=score.elapsed
  if(ctx.state==='running'&&t!==undefined)return Math.max(0,t-.03-(ctx.outputLatency||ctx.baseLatency||0))
 }
 const speech=(rider:number)=>{
  const age=score.response(rider)
  if(ctx.state==='running'&&age!=null)return age-.008-(ctx.outputLatency||ctx.baseLatency||0)
 }
 return {update,cue,clock,speech,close}
}

export function useMenuSfx(settings:AudioSettings,step:MenuStep,guide:boolean){
 const current=useRef<ReturnType<typeof session>|undefined>(undefined)
 const [device,setDevice]=useState<AudioContext|null>(null)
 const mix=useRef({settings,step,guide})
 const on=audible(settings)
 const locked=useAudioGate(device,on)
 useLayoutEffect(()=>{
  mix.current={settings,step,guide}
  current.current?.update(mix.current)
 },[settings,step,guide])
 useEffect(()=>{
  let gone=false
  // A discarded strict-mode mount never opens the device.
  queueMicrotask(()=>{
   if(gone)return
   const ctx=on?unlockAudio():null
   if(ctx)try{
    current.current=session(ctx,mix.current)
   }catch{void ctx.close().catch(()=>{});return}
   setDevice(ctx)
  })
  return ()=>{
   gone=true
   current.current?.close()
   current.current=undefined
  }
 },[on])
 const speech=useCallback((index:number)=>current.current?.speech(index),[])
 const clock=useCallback(()=>current.current?.clock(),[])
 return {
  clock,speech,
  unlock:locked&&device?()=>{void device.resume().catch(()=>{})}:undefined,
  cue:(id:Sound,index=0)=>current.current?.cue(id,index),
  launch:()=>current.current?.close(true)
 }
}
