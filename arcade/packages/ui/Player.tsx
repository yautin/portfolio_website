import {useState,useEffect,useRef,useEffectEvent} from 'react'
import {useAudioGate} from './useAudioGate'
import {useMenuPad} from '../input/menus'
import {Engine,type Report} from '../platform/engine'
import {Settings,type Config} from './Settings'
import {Hud} from './Hud'
import {Keepsake,Results} from './Results'
import {Icon} from './Icons'
import {time} from '../platform/math'
import type {Standing,Action,GameMeta,Launch,Result,RecordBook,ScoreDisplay} from '../platform/types'
import './player.css'

type Props=Config&{
  Dashboard?:typeof Hud;ResultPanel?:typeof Results;launch:Launch;game:GameMeta;audio:AudioContext|null;exit:()=>void
  book?:RecordBook;advance?:(table:Standing[])=>void
  next?:()=>void;ending?:()=>void;retry:()=>void;save:(result:Result)=>void
}
const first:ScoreDisplay={time:0,score:0,progress:0,message:''}
function Touch({game,engine,throttle,flight=false,returnable=false,solo=false}:{
  game:GameMeta;engine:React.RefObject<Engine|null>;throttle:boolean
  flight?:boolean;returnable?:boolean;solo?:boolean
}){
  // Keep pointer capture on the original element, even as a thumb rolls
  // onto the next key. Two fingers can press the same key independently.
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
  function release(id:number){
    const key=held.current.get(id)
    if(!key)return
    held.current.delete(id)
    if(!Array.from(held.current.values()).includes(key))delete key.dataset.down
    engine.current?.release(id)
  }
  function control(a:Action){
    const [label,,short]=game.controls[a]!
    const glide=flight&&a==='up'?'Dive':flight&&a==='down'?'Lift':''
    return <button type="button" key={a} className={'ar-pad pad-'+a} data-action={a} tabIndex={-1} aria-label={glide||label}
      onContextMenu={e=>e.preventDefault()}>
      {a==='left'||a==='right'?<Icon name={a} size={29}/>:glide||short}
    </button>
  }
  return <div className="ar-controls"
    onPointerDown={e=>{
      if(!(e.target instanceof Element))return
      const key=e.target.closest<HTMLButtonElement>('button.ar-pad')
      if(!key)return
      e.preventDefault()
      key.setPointerCapture(e.pointerId)
      press(e.pointerId,key)
    }}
    onPointerMove={e=>{
      const current=held.current.get(e.pointerId)
      if(!current)return
      const key=document.elementFromPoint(e.clientX,e.clientY)?.closest<HTMLButtonElement>('button.ar-pad')
      if(key&&key.parentElement===current.parentElement)press(e.pointerId,key)
    }}
    onPointerUp={e=>release(e.pointerId)}
    onPointerCancel={e=>{engine.current?.cancel();release(e.pointerId)}}
    onLostPointerCapture={e=>{if(held.current.has(e.pointerId))engine.current?.cancel();release(e.pointerId)}}>
    {returnable&&<div className="ar-recover">{control('c')}</div>}
    <div className="ar-move">{control('left')}{control('right')}</div>
    <div className={'ar-act'+(game.id==='long-dog-grand-prix'&&throttle&&!flight?' automatic':'')}>{game.id==='long-dog-grand-prix'?
      <>{control('down')}{!solo&&control('b')}{control('a')}{(!throttle||flight)&&control('up')}</>:
      <>{control('d')}{control('c')}{control('b')}{control('a')}</>}
    </div>
  </div>
}
export function Player({Dashboard=Hud,ResultPanel=Results,game,launch,prefs,setPrefs,audio,exit,next,ending,save,retry,book,advance}:Props){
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
  const playNext=mode==='won'&&(advance&&result?.table?()=>advance(result.table!):next||ending)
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
    playNext?racing?'Next race':ending?'See the ending':'Continue':resetLabel
  return <div className={'ar-player '+(cells?'ar-cell':launch.kingdom?'ar-drive cp-player':racing?'ar-drive':'ar-light')+(prefs.touch?' has-touch':'')} ref={ref} role="region" aria-label={game.title}>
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
          <button className="ar-unlock" data-unlock onClick={()=>void audio.resume().catch(()=>warn('Audio is unavailable.'))}>
            <Icon name="muted" size={16}/>Enable sound
          </button>:
          <button type="button" className="ar-icon" aria-label={prefs.audio.mute?'Enable sound':'Mute sound'} onClick={toggleSound}><Icon name={prefs.audio.mute?'muted':'sound'} size={19}/></button>)}
        {document.fullscreenEnabled&&<button type="button" className="ar-icon ar-full" aria-label={full?'Exit fullscreen':'Fullscreen'} onClick={expand}><Icon name={full?'restore':'full'} size={20}/></button>}
        <button type="button" className="ar-icon" aria-label="Pause" aria-keyshortcuts="P Escape"
          onPointerDown={e=>{
            // A second finger doesn't generate a compatibility click during a drift.
            if((launch.kingdom||cells)&&e.pointerType==='touch'&&!e.isPrimary){e.preventDefault();controller.current?.pause()}
          }}
          onClick={()=>controller.current?.pause()}><Icon name="pause" size={19}/></button>
      </div>
      {!cells&&prefs.touch&&!replay&&!snapshot.photo&&<Touch game={game} engine={controller} throttle={prefs.throttle}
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
