import {useState,useEffect,useRef,useEffectEvent} from 'react'
import {useAudioGate} from './useAudioGate'
import {useMenuPad} from '../input/menus'
import {Engine,type Report} from '../platform/engine'
import {Settings,type Config} from './Settings'
import {Hud} from './Hud'
import {Icon} from './Icons'
import {time} from '../platform/math'
import type {Action,GameMeta,Launch,Result,ScoreDisplay} from '../platform/types'
import './player.css'

type Props=Config&{
  launch:Launch;game:GameMeta;audio:AudioContext|null;exit:()=>void
  next?:()=>void;ending?:()=>void;retry:()=>void;save:(result:Result)=>void
}
const first:ScoreDisplay={time:0,score:0,progress:0,message:''}
function Touch({game,engine,throttle}:{game:GameMeta;engine:React.RefObject<Engine|null>;throttle:boolean}){
  function control(a:Action){
    const [label,,short]=game.controls[a]!
    return <button type="button" key={a} className={'ar-pad pad-'+a} data-action={a} tabIndex={-1} aria-label={label}
      onPointerDown={e=>{
        e.preventDefault()
        e.currentTarget.setPointerCapture(e.pointerId)
        e.currentTarget.dataset.down='yes'
        engine.current?.press(e.pointerId,a)
      }}
      onContextMenu={e=>e.preventDefault()}
      onLostPointerCapture={e=>{
        delete e.currentTarget.dataset.down
        engine.current?.release(e.pointerId)
      }}>
      {a==='left'||a==='right'?<Icon name={a} size={29}/>:short}
    </button>
  }
  return <div className="ar-controls">
    <div className="ar-move">{control('left')}{control('right')}</div>
    <div className={'ar-act'+(throttle?' automatic':'')}>{game.id==='after-midnight'?
      <>{control('down')}{control('b')}{control('a')}{!throttle&&control('up')}</>:
      <>{control('d')}{control('c')}{control('b')}{control('a')}</>}
    </div>
  </div>
}
export function Player({game,launch,prefs,setPrefs,audio,exit,next,ending,save,retry}:Props){
  const ref=useRef<HTMLDivElement>(null),stage=useRef<HTMLDivElement>(null)
  const controller=useRef<Engine|null>(null)
  const focus=useRef<HTMLButtonElement>(null)
  const [progress,loaded]=useState(0)
  const [warning,warn]=useState('')
  const [snapshot,setHud]=useState(first)
  const [report,setReport]=useState<Report>({mode:'loading',replay:false})
  const [settings,showSettings]=useState(false)
  const [full,setFull]=useState(!!document.fullscreenElement)
  const {mode,replay,result,text}=report
  useMenuPad(mode!=='playing'&&mode!=='loading')
  const locked=useAudioGate(audio,mode==='playing')
  const racing=game.id==='after-midnight'
  const level=game.levels[launch.level]
  const currentPrefs=useEffectEvent(()=>prefs)
  const onSave=useEffectEvent(save)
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
      if(e.repeat||!['Escape','KeyP'].includes(e.code))return
      if(mode==='paused'){e.preventDefault();controller.current?.resume()}
      else if(mode!=='playing')exit()
    }
    window.addEventListener('keydown',onKey)
    return ()=>window.removeEventListener('keydown',onKey)
  },[mode,settings,exit])
  const toggleSound=()=>{
    if(locked&&prefs.audio.mute)void audio?.resume().catch(()=>warn('Audio is unavailable.'))
    setPrefs({...prefs,audio:{...prefs.audio,mute:!prefs.audio.mute}})
  }
  const end=mode==='won'||mode==='lost'
  const playNext=mode==='won'&&(next||ending)
  const resume=()=>controller.current?.resume()
  const restart=()=>controller.current?.restart()
  const watch=()=>controller.current?.restart(true)
  const expand=()=>{
    const job=document.fullscreenElement?document.exitFullscreen():ref.current?.requestFullscreen()
    job?.catch(()=>warn('Fullscreen is unavailable in this browser.'))
  }
  const medal=['','Bronze','Silver','Gold'][result?.medal||0]
  const done=mode==='won'&&!launch.trial&&launch.level===game.levels.length-1
  const title=mode==='paused'?'Paused':mode==='error'?'Scene unavailable':
    mode==='lost'?racing?'Off air':'Light lost':done?racing?'On air':'Daybreak':racing?'Finish':launch.trial?'Trial complete':'Bell restored'
  const resetLabel=racing?'Restart drive':'Restart stage'
  return <div className={'ar-player '+(racing?'ar-drive':'ar-light')+(prefs.touch?' has-touch':'')} ref={ref} role="region" aria-label={game.title}>
    <div ref={stage} className="ar-stage" tabIndex={-1} role="group" aria-label={level.name+'. '+level.goal.replace(/\.$/,'')+'. Press P or Escape to pause.'}/>
    {mode==='playing'&&<>
      {!replay?<Hud game={game} data={snapshot} launch={launch} prefs={prefs}/>:<div className="ar-film">Replay · {time(snapshot.time)}</div>}
      <div className="ar-transport">
        {audio&&(locked&&!prefs.audio.mute?
          <button className="ar-unlock" data-unlock onClick={()=>void audio.resume().catch(()=>warn('Audio is unavailable.'))}>
            <Icon name="muted" size={16}/>Enable sound
          </button>:
          <button type="button" className="ar-icon" aria-label={prefs.audio.mute?'Enable sound':'Mute sound'} onClick={toggleSound}><Icon name={prefs.audio.mute?'muted':'sound'} size={19}/></button>)}
        {document.fullscreenEnabled&&<button type="button" className="ar-icon ar-full" aria-label={full?'Exit fullscreen':'Fullscreen'} onClick={expand}><Icon name={full?'restore':'full'} size={20}/></button>}
        <button type="button" className="ar-icon" aria-label="Pause" aria-keyshortcuts="P Escape" onClick={()=>controller.current?.pause()}><Icon name="pause" size={19}/></button>
      </div>
      {prefs.touch&&!replay&&<Touch game={game} engine={controller} throttle={prefs.throttle}/>}
    </>}
    {mode==='loading'&&<div className="ar-loading">
      <img alt="" src={'/arcade/'+game.id+'/cover.webp'}/>
      <div><p className="ar-kicker">{game.title}</p><h2>{level.name}</h2><p>{level.goal}</p>
        <progress value={progress} max={1} aria-label="Preparing game"/>
        <button ref={focus} className="ar-text" onClick={exit}>Cancel</button></div>
    </div>}
    {mode!=='playing'&&mode!=='loading'&&<div className="ar-curtain">
      <div className="ar-curtain-inner">
        <div className="ar-kicker">{level.area} · {level.name}</div>
        <h2 aria-live="polite">{title}</h2>
        {mode==='paused'&&<p>{replay?'Watching your drive':level.goal}</p>}
        {end&&result&&<div className="ar-finish">
          {medal&&<b><Icon name="medal" size={23}/>{medal}</b>}
          <b>{time(result.time)}</b><b>{result.score.toLocaleString('en-US')} pts</b>
        </div>}
        {text&&<p>{text}</p>}
        {warning&&<p className="ar-help">{warning}</p>}
        <div className="ar-stack">
          <button ref={focus} data-resume={mode==='paused'?'':undefined} className="ar-primary" onClick={mode==='paused'?resume:mode==='error'?retry:playNext||restart}>
            <Icon name={mode==='paused'?'play':playNext?'next':'retry'} size={18}/>
            {mode==='paused'?'Resume':mode==='error'?'Reload scene':playNext?racing?'Next event':ending?'See the ending':'Continue':resetLabel}
          </button>
          {mode!=='error'&&<>
            {(mode==='paused'||playNext)&&<button onClick={restart}>{resetLabel}</button>}
            {mode==='won'&&racing&&<button onClick={watch}>Watch replay</button>}
            <button onClick={()=>showSettings(true)}>Settings</button>
          </>}
          <button onClick={exit}>{racing?'Back to garage':'Back to chapters'}</button>
        </div>
      </div>
    </div>}
    {settings&&<Settings game={game} prefs={prefs} setPrefs={setPrefs} close={()=>showSettings(false)}/>}
  </div>
}
