import {useState,useEffect,useCallback,useLayoutEffect,useRef,useEffectEvent} from 'react'
import {useAudioGate} from './useAudioGate'
import {useMenuPad} from '../input/menus'
import {Engine,type Report} from '../platform/engine'
import {Settings,type Config} from './Settings'
import {Steering} from './Steering'
import {Hud} from './Hud'
import {Keepsake,Results} from './Results'
import {Icon} from './Icons'
import {time} from '../platform/math'
import type {Action,GameMeta,Launch,Result,RecordBook,ScoreDisplay} from '../platform/types'
import './player.css'

type PadFace=React.ComponentType<{action:Action;flight:boolean;label:string}>
type Props=Config&{
  PadFace?:PadFace
  Dashboard?:typeof Hud;ResultPanel?:typeof Results;launch:Launch;game:GameMeta;audio:AudioContext|null;exit:()=>void
  book?:RecordBook
  next?:()=>void;ending?:()=>void;retry:()=>void;save:(result:Result)=>void
}
const first:ScoreDisplay={time:0,score:0,progress:0,message:''}
function Touch({game,engine,throttle,stick,deadzone,flight=false,returnable=false,solo=false,PadFace}:{
  PadFace?:PadFace
  game:GameMeta;engine:React.RefObject<Engine|null>;throttle:boolean
  stick:boolean;deadzone:number;flight?:boolean;returnable?:boolean;solo?:boolean
}){
  // Capture on the controls layer. Buttons can change underneath a held
  // finger when landing or recovering. Two fingers can hold the same key.
  const field=useRef<HTMLDivElement>(null)
  const held=useRef(new Map<number,HTMLButtonElement>())
  function press(id:number,key:HTMLButtonElement){
    if(held.current.get(id)===key)return
    const action=key.dataset.action as Action
    if(!game.controls[action])return
    release(id)
    held.current.set(id,key)
    key.dataset.down='yes'
    engine.current?.press(id,action)
  }
  const release=useCallback((id:number,cancel=false)=>{
    const key=held.current.get(id)
    if(!key)return
    held.current.delete(id)
    if(!Array.from(held.current.values()).includes(key))delete key.dataset.down
    if(cancel)engine.current?.cancelFinger(id)
    else engine.current?.release(id)
  },[engine])
  // On iOS a finger can stay captured through a rotation, then lift over
  // the new layout. Discard the old hold before it can spend a drift.
  useLayoutEffect(()=>{
    const zone=field.current
    if(!zone||game.id!=='long-dog-grand-prix')return
    let width=zone.clientWidth,height=zone.clientHeight
    const observer=new ResizeObserver(()=>{
      if(width===zone.clientWidth&&height===zone.clientHeight)return
      width=zone.clientWidth
      height=zone.clientHeight
      for(const id of held.current.keys()){
        release(id,true)
        if(zone.hasPointerCapture(id))zone.releasePointerCapture(id)
      }
    })
    observer.observe(zone)
    return ()=>observer.disconnect()
  },[game.id,release])
  // A temporary Dive or Recover button can disappear before pointerup.
  // Keep the steering finger and all keys still on screen independent.
  useLayoutEffect(()=>{
    for(const [id,key] of held.current)if(!key.isConnected)release(id,true)
  },[flight,returnable,throttle,solo,stick,release])
  function control(a:Action){
    const [label,,short]=game.controls[a]!
    const glide=flight&&a==='up'?'Dive':flight&&a==='down'?'Lift':''
    return <button type="button" key={a} className={'ar-pad pad-'+a} data-action={a} tabIndex={-1} aria-label={glide||(game.id==='long-dog-grand-prix'&&a==='down'?'Brake / hold to reverse':label)}
      onContextMenu={e=>e.preventDefault()}>
      {a==='left'||a==='right'?<Icon name={a} size={29}/>:PadFace?<PadFace action={a} label={glide||short} flight={flight}/>:glide||short}
    </button>
  }
  return <div className="ar-controls" ref={field}
    onPointerDown={e=>{
      if(!(e.target instanceof Element))return
      const key=e.target.closest<HTMLButtonElement>('button.ar-pad')
      if(!key)return
      e.preventDefault()
      e.currentTarget.setPointerCapture(e.pointerId)
      press(e.pointerId,key)
    }}
    onPointerMove={e=>{
      const current=held.current.get(e.pointerId)
      if(!current)return
      const key=document.elementFromPoint(e.clientX,e.clientY)?.closest<HTMLButtonElement>('button.ar-pad')
      if(key&&key.parentElement===current.parentElement)press(e.pointerId,key)
    }}
    onPointerUp={e=>release(e.pointerId)}
    onPointerCancel={e=>release(e.pointerId,true)}
    onLostPointerCapture={e=>release(e.pointerId,true)}>
    {returnable&&<div className="ar-recover">{control('c')}</div>}
    {stick?<Steering engine={engine} deadzone={deadzone}/>:<div className="ar-move">{control('left')}{control('right')}</div>}
    <div className={'ar-act'+(game.id==='long-dog-grand-prix'&&throttle&&!flight?' automatic':'')}>{game.id==='long-dog-grand-prix'?
      <>{control('down')}{!solo&&control('b')}{control('a')}{(!throttle||flight)&&control('up')}</>:
      <>{control('d')}{control('c')}{control('b')}{control('a')}</>}
    </div>
  </div>
}
export function Player({Dashboard=Hud,ResultPanel=Results,PadFace,game,launch,prefs,setPrefs,audio,exit,next,ending,save,retry,book}:Props){
  const ref=useRef<HTMLDivElement>(null),stage=useRef<HTMLDivElement>(null)
  const controller=useRef<Engine|null>(null)
  const focus=useRef<HTMLButtonElement>(null)
  const [progress,loaded]=useState(0)
  const [warning,warn]=useState('')
  const [snapshot,setHud]=useState(first)
  const [report,setReport]=useState<Report>({mode:'loading',replay:false})
  const [settings,showSettings]=useState(false)
  const [full,setFull]=useState(!!document.fullscreenElement)
  const {mode,replay,result,text,waveRetry}=report
  const cells=game.id==='cell-sentinels'
  useMenuPad(mode!=='playing'&&(mode!=='loading'||!!launch.kingdom||cells))
  const locked=useAudioGate(audio,mode==='playing')
  const racing=game.id==='long-dog-grand-prix'
  // iOS may start a selection from the HUD or open a callout on a canvas
  // even with user-select on the parent. Suppress it only in a live race.
  // Leave transport clicks, dialogs and the page outside this player alone.
  useEffect(()=>{
    const host=ref.current
    if(!host||!racing||mode!=='playing')return
    const prevent=(e:Event)=>{if(e.cancelable)e.preventDefault()}
    const contact=(e:TouchEvent)=>{
      if(e.target instanceof Element&&e.target.closest('.ar-stage,.ar-controls'))prevent(e)
    }
    const guard=new AbortController()
    const opts={capture:true,passive:false,signal:guard.signal}
    for(const name of ['selectstart','contextmenu','dragstart'])host.addEventListener(name,prevent,opts)
    host.addEventListener('touchstart',contact,opts)
    return ()=>guard.abort()
  },[racing,mode])
  const level=game.levels[launch.level]
  const currentPrefs=useEffectEvent(()=>prefs)
  // Save rerenders the parent with merged records. Keep the earlier
  // snapshot for unlocks and personal-best comparisons on this finish.
  const [before,remember]=useState<RecordBook>()
  const onSave=useEffectEvent((result:Result)=>{remember(book);save(result)})
  useEffect(()=>{
    let live=true
    // React StrictMode replays effect setup in development. Defer acquisition so
    // a discarded mount never takes ownership of the unlocked audio context.
    queueMicrotask(()=>{
      if(!live)return
      const engine=new Engine(game,launch,stage.current!,currentPrefs(),audio,{
      progress:loaded,hud:setHud,state:setReport,record:r=>onSave(r),warning:warn
    })
    controller.current=engine
    void engine.load()
    if(import.meta.env.DEV)Object.assign(window,{arcadeMonitor:()=>engine.debug()})
    })
    return ()=>{
      live=false
      controller.current?.destroy()
      controller.current=null
      if(import.meta.env.DEV)Reflect.deleteProperty(window,'arcadeMonitor')
    }
  },[audio,game,launch])
  useEffect(()=>{controller.current?.configure(prefs)},[prefs])
  useEffect(()=>{
    function update(){setFull(!!document.fullscreenElement)}
    document.addEventListener('fullscreenchange',update)
    return ()=>document.removeEventListener('fullscreenchange',update)
  },[])
  useEffect(()=>{
    if(settings)return
    if(mode==='playing')stage.current?.focus({preventScroll:true})
    else focus.current?.focus({preventScroll:true})
    function onKey(e:KeyboardEvent){
      if(e.metaKey||e.ctrlKey||e.altKey)return
      // Neither the key that started loading nor a drift held over the
      // line should press the newly focused Cancel or Restart button.
      const finished=(launch.kingdom||cells)&&(mode==='won'||mode==='lost')
      if(e.repeat&&(mode==='loading'||finished)&&(e.key==='Enter'||e.code==='Space')){
        e.preventDefault()
        return
      }
      if(e.repeat||!['Escape','KeyP'].includes(e.code))return
      if(mode==='paused'){e.preventDefault();controller.current?.resume()}
      else if(mode!=='playing')exit()
    }
    window.addEventListener('keydown',onKey)
    return ()=>window.removeEventListener('keydown',onKey)
  },[mode,settings,exit,launch.kingdom,cells])
  const toggleSound=()=>{
    if(locked&&prefs.audio.mute)void audio?.resume().catch(()=>warn('Audio is unavailable.'))
    setPrefs({...prefs,audio:{...prefs.audio,mute:!prefs.audio.mute}})
  }
  const end=mode==='won'||mode==='lost'
  const playNext=mode==='won'&&(next||ending)
  const resume=()=>controller.current?.resume()
  const restart=()=>controller.current?.restart()
  const retryWave=()=>controller.current?.retryWave()
  const watch=()=>controller.current?.restart(true)
  const expand=()=>{
    const job=document.fullscreenElement?document.exitFullscreen():ref.current?.requestFullscreen()
    job?.catch(()=>warn('Fullscreen is unavailable in this browser.'))
  }
  const done=mode==='won'&&!launch.trial&&launch.level===game.levels.length-1
  const title=mode==='paused'?'Paused':mode==='error'?'Scene unavailable':
    cells?mode==='lost'?'Heart lost':'Heart protected':
    racing?launch.trial?'Trial complete':result?.place===1?'Victory!':
      launch.kingdom&&result?.place?result.place+(['','st','nd','rd'][result.place]||'th')+' place':'Finish':mode==='lost'?'Light lost':done?'Daybreak':launch.trial?'Trial complete':'Bell restored'
  const resetLabel=cells?'Restart run':racing?'Restart race':'Restart stage'
  const primary=mode==='paused'?resume:mode==='error'?retry:waveRetry?retryWave:playNext||restart
  const primaryLabel=mode==='paused'?'Resume':mode==='error'?'Reload scene':waveRetry?'Retry wave':
    playNext?ending?'See the ending':'Continue':resetLabel
  return <div className={'ar-player '+(cells?'ar-cell':racing?'ar-drive cp-player':'ar-light')+(prefs.touch?' has-touch':'')} ref={ref} role="region" aria-label={game.title}>
    <div ref={stage} className="ar-stage" inert={cells&&mode!=='playing'} tabIndex={-1} role="group" aria-label={level.name+'. '+level.goal.replace(/\.$/,'')+(cells?'. Press P to pause.':'. Press P or Escape to pause.')}/>
    {mode==='playing'&&<>
      {!replay?<Dashboard game={game} data={snapshot} launch={launch} prefs={prefs}/>:<div className="ar-film">Replay · {time(snapshot.time)}</div>}
      {!cells&&(snapshot.photo||replay)&&<button className="dog-skip" onClick={()=>controller.current?.skip()}>Skip</button>}
      <div className="ar-transport" onClickCapture={event=>{
        // After a pointer click, Space should drift instead of pressing the
        // sound or fullscreen button again. Keyboard users keep button focus.
        if((launch.kingdom||cells)&&event.detail>0)stage.current?.focus({preventScroll:true})
      }}>
        {audio&&(locked&&!prefs.audio.mute?
          <button type="button" className={racing&&prefs.touch?'ar-icon':'ar-unlock'} data-unlock aria-label="Enable sound"
            onClick={()=>void audio.resume().catch(()=>warn('Audio is unavailable.'))}>
            <Icon name="muted" size={16}/>{!(racing&&prefs.touch)&&'Enable sound'}
          </button>:
          <button type="button" className="ar-icon" aria-label={prefs.audio.mute?'Enable sound':'Mute sound'} onClick={toggleSound}><Icon name={prefs.audio.mute?'muted':'sound'} size={19}/></button>)}
        {document.fullscreenEnabled&&<button type="button" className="ar-icon ar-full" aria-label={full?'Exit fullscreen':'Fullscreen'} onClick={expand}><Icon name={full?'restore':'full'} size={20}/></button>}
        <button type="button" className="ar-icon" aria-label="Pause" aria-keyshortcuts="P Escape"
          onPointerDown={e=>{
            if(e.pointerType!=='touch')return
            // A second finger doesn't generate a compatibility click during a drift.
            if((launch.kingdom||cells)&&!e.isPrimary){e.preventDefault();controller.current?.pause()}
            else if(launch.kingdom)e.currentTarget.setPointerCapture(e.pointerId)
          }}
          onPointerUp={e=>{
            // WebKit can omit the primary click just after a long hold.
            // Still let the player drag off the button to cancel.
            if(!launch.kingdom||e.pointerType!=='touch'||!e.isPrimary||!e.currentTarget.hasPointerCapture(e.pointerId))return
            const {left,right,top,bottom}=e.currentTarget.getBoundingClientRect()
            if(e.clientX>=left&&e.clientX<=right&&e.clientY>=top&&e.clientY<=bottom)controller.current?.pause()
          }}
          onClick={()=>controller.current?.pause()}><Icon name="pause" size={19}/></button>
      </div>
      {!cells&&prefs.touch&&!replay&&!snapshot.photo&&<Touch PadFace={PadFace} game={game} engine={controller} throttle={prefs.throttle}
        stick={racing&&prefs.steering!=='buttons'} deadzone={prefs.deadzone}
        solo={launch.kingdom&&launch.trial} flight={snapshot.kingdom?.air} returnable={snapshot.kingdom?.wrong||!!snapshot.kingdom?.snag}/>}
    </>}
    {mode==='loading'&&<div className="ar-loading">
      <img alt="" src={'/arcade/'+game.id+(launch.kingdom?'/crown/postcard.webp':'/cover.webp')}/>
      <div><p className="ar-kicker">{game.title}</p><h2>{level.name}</h2><p>{level.goal}</p>
        <progress value={progress} max={1} aria-label="Preparing game"/>
        <button ref={focus} className="ar-text" onClick={exit}>Cancel</button></div>
    </div>}
    {mode!=='playing'&&mode!=='loading'&&<div className="ar-curtain" data-mode={mode}>
      <div className="ar-curtain-inner">
        <div className="ar-kicker">{launch.kingdom?(replay?'Replay':launch.trial?'Solo':launch.paint?'Expert':'Race'):level.area} · {level.name}</div>
        <h2 aria-live="polite">{title}</h2>
        {mode==='paused'&&<p>{replay?'Watching your race':level.goal}</p>}
        {end&&result&&<ResultPanel launch={launch} before={before} result={result} replay={replay}/>}
        {text&&<p role={cells&&mode==='error'?'alert':undefined}>{text}</p>}
        {warning&&<p className="ar-help">{warning}</p>}
        <div className="ar-stack">
          <button ref={focus} data-resume={mode==='paused'?'':undefined} className="ar-primary" onClick={primary}>
            <Icon name={mode==='paused'?'play':playNext?'next':'retry'} size={18}/>
            {primaryLabel}
          </button>
          {mode!=='error'&&<>
            {waveRetry&&mode==='paused'&&<button onClick={retryWave}>Retry wave</button>}
            {(mode==='paused'||waveRetry||playNext)&&<button onClick={restart}>{resetLabel}</button>}
            {mode==='won'&&racing&&<button onClick={watch}>Watch replay</button>}
            <button onClick={()=>showSettings(true)}>Settings</button>
          </>}
          <button onClick={exit}>{cells?'Back to arcade':racing?'Back to grid':'Back to chapters'}</button>
        </div>
        {!cells&&end&&result&&<Keepsake launch={launch} before={before} result={result} replay={replay}/>}
      </div>
    </div>}
    {settings&&<Settings game={game} prefs={prefs} setPrefs={setPrefs} close={()=>showSettings(false)}/>}
  </div>
}
