import {useEffect,useLayoutEffect,useRef,useState} from 'react'
import {approach,clamp} from '../../../packages/platform/math'
import type {Preferences} from '../../../packages/platform/types'
import type {Showroom} from '../../../packages/long-dog-grand-prix/crown/showroom'
import {Icon} from '../../../packages/ui/Icons'
import {Portrait} from './Tiles'

type Setup={take:number;speech:(index:number)=>number|undefined;clock:()=>number|undefined;model:number;rider:number;kind:'driver'|'kart';wings:boolean;prefs:Preferences}

// Both menus share a single transparent stage. Keep control of its clock
// here so a motion preference, modal or hidden tab can stop it entirely.
export function Paddock(props:Setup){
 const host=useRef<HTMLDivElement>(null)
 const input=useRef(props)
 const turn=useRef({id:-1,x:0,angle:0,goal:0})
 const update=useRef<()=>void>(()=>{})
 const [failure,fail]=useState('')
 const [ready,prepare]=useState(false)
 const [attempt,retry]=useState(0)
 useLayoutEffect(()=>{
  const old=input.current
  if(old.kind!==props.kind||old.model!==props.model||old.rider!==props.rider||old.wings!==props.wings){
   turn.current={id:-1,x:0,angle:0,goal:0}
  }
  input.current=props
  update.current()
 },[props])
 useEffect(()=>{
  const target=host.current!,abort=new AbortController(),signal=abort.signal
  const drag=turn.current
  let scene:Showroom|undefined,raf=0,elapsed=0,last=-1,force=true,change=0
  let width=0,height=0,density=0,detail=false
  const suspended=()=>document.hidden||!!document.querySelector('dialog[open]')
  function stop(){
   abort.abort()
   resize.disconnect()
   modal.disconnect()
   cancelAnimationFrame(raf)
   raf=0
   scene?.destroy()
   scene=undefined
   update.current=()=>{}
  }
  function error(message:string){
   if(signal.aborted)return
   stop()
   prepare(false)
   fail(message)
  }
  function draw(now:number){
   raf=0
   if(signal.aborted||!scene||suspended())return
   const {rider,model,kind,wings,prefs,take,clock,speech}=input.current
   const {reduce}=prefs,hand=turn.current
   const w=target.clientWidth,h=target.clientHeight
   if(!w||!h)return
   const low=prefs.quality==='low'||(prefs.quality==='auto'&&w<404)
   const ratio=Math.min(window.devicePixelRatio||1,low?1.5:2,Math.sqrt(1500000/(w*h)))
   const fast=!low&&(kind==='driver'||elapsed-change<1.28||hand.id>=0||Math.abs(hand.angle-hand.goal)>.004)
   if(!force&&now-last<(fast?14:31)){raf=requestAnimationFrame(draw);return}
   force=false
   const dt=last<0?0:clamp((now-last)*.001,0,.067)
   last=now
   if(!reduce)elapsed+=dt
   hand.angle=reduce?hand.goal:approach(hand.angle,hand.goal,hand.id<0?7.6:28,dt)
   try{
    if(w!==width||h!==height||ratio!==density||low!==detail){
     width=w;height=h;density=ratio;detail=low
     scene.resize(w,h,ratio,low)
    }
    scene.draw(rider,model,kind,wings,elapsed,hand.angle,reduce,take,clock(),speech(rider))
    if(!signal.aborted&&!reduce)raf=requestAnimationFrame(draw)
   }catch{error('The 3D preview stopped.')}
  }
  function invalidate(){
   if(signal.aborted)return
   force=true
   change=elapsed
   if(suspended()){
    cancelAnimationFrame(raf);raf=0;last=-1
    turn.current.id=-1
   }else if(!raf&&scene)raf=requestAnimationFrame(draw)
  }
  const resize=new ResizeObserver(invalidate)
  const modal=new MutationObserver(invalidate)
  resize.observe(target)
  modal.observe(target.closest('.cp-start')!,{subtree:true,childList:true,attributes:true,attributeFilter:['open']})
  window.addEventListener('resize',invalidate,{signal})
  document.addEventListener('visibilitychange',invalidate,{signal})
  target.addEventListener('webglcontextlost',e=>{
   e.preventDefault()
   error('The graphics connection was lost.')
  },{capture:true,signal})
  update.current=invalidate
  drag.id=-1
  async function open(){
   const mod=await import('../../../packages/long-dog-grand-prix/crown/showroom')
   if(signal.aborted)return
   const studio=await mod.Showroom.open(target,signal)
   if(signal.aborted){studio.destroy();return}
   scene=studio
   draw(performance.now())
   if(!signal.aborted)prepare(true)
  }
  void open().catch(e=>error(/webgl|context/i.test(String(e))?'This preview needs WebGL 2. Check graphics acceleration.':'Couldn’t load the models. Check your connection.'))
  return stop
 },[attempt])

 const release=(id:number)=>{if(turn.current.id===id)turn.current.id=-1}
 return <>
  {!ready&&<div className="cp-standin"><Portrait index={props.kind==='driver'?props.rider:props.model} vehicle={props.kind==='kart'}/></div>}
  <div className="cp-paddock" data-ready={ready} ref={host} aria-hidden="true"/>
  {failure?<div className="cp-fault" role="alert"><p>{failure}</p>
   <button type="button" onClick={()=>{fail('');retry(v=>v+1)}}>Retry 3D <Icon name="retry" size={18}/></button>
  </div>:<div className="cp-turn" aria-hidden="true" title="Drag to rotate"
   onPointerDown={e=>{
    if(e.button!==0||!e.isPrimary)return
    const d=turn.current
    d.x=e.clientX;d.id=e.pointerId
    e.currentTarget.setPointerCapture(e.pointerId)
    update.current()
   }}
   onPointerMove={e=>{
    const d=turn.current
    if(d.id!==e.pointerId)return
    d.goal+=(e.clientX-d.x)*Math.PI*1.74/Math.min(530,Math.max(180,e.currentTarget.clientWidth))
    d.x=e.clientX
    update.current()
   }}
   onLostPointerCapture={e=>release(e.pointerId)}
   onPointerCancel={e=>release(e.pointerId)}
   onPointerUp={e=>release(e.pointerId)}/>}
 </>
}
