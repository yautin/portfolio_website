import {useState,useEffect,useLayoutEffect,useRef} from 'react'
import type {ReactNode} from 'react'
import {Icon} from './Icons'
import {actions,bind,binding,defaultPrefs,supported} from '../platform/settings'
import {keyName} from '../input/controls'
import type {Action,GameMeta,Preferences} from '../platform/types'

export type Config={prefs:Preferences;setPrefs:(p:Preferences)=>void}
type Close={close:()=>void}
export function Sheet({children,close,title}:{children:ReactNode;title:string}&Close){
  const ref=useRef<HTMLDialogElement>(null)
  useLayoutEffect(()=>{
    const dialog=ref.current!
    dialog.showModal()
    return ()=>{dialog.close()}
  },[])
  return <dialog ref={ref} className="ar-sheet" aria-label={title}
    onCancel={e=>{e.preventDefault();close()}} onClick={e=>{
      if(e.target===e.currentTarget){
        const rect=e.currentTarget.getBoundingClientRect()
        if(e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom)close()
      }
    }}>
    <div className="ar-sheet-top"><h2>{title}</h2><button className="ar-icon" onClick={close} aria-label="Close"><Icon name="close"/></button></div>
    {children}
  </dialog>
}
function Toggle({label,checked,set,hint}:{label:string;checked:boolean;set:(v:boolean)=>void;hint?:string}){
  return <label className="ar-setting"><span>{label}{hint&&<small>{hint}</small>}</span>
    <input type="checkbox" role="switch" checked={checked} onChange={e=>set(e.target.checked)}/>
  </label>
}
function Slider({label,value,on,min=0,max=1}:{label:string;value:number;on:(v:number)=>void;min?:number;max?:number}){
  return <label className="ar-setting ar-slider">
    <span>{label}</span><input type="range" min={min*100} max={max*100} value={Math.round(value*100)}
      onChange={e=>on(Number(e.target.value)/100)}/><output>{Math.round(value*100)}%</output>
  </label>
}
export function Settings({prefs,setPrefs,game,close}:Config&Close&{game?:GameMeta}){
  const [tab,change]=useState(0)
  const [listening,listen]=useState<Action>()
  const [notice,setNotice]=useState('')
  const audio=prefs.audio
  const cells=game?.id==='cell-sentinels'
  const assist=cells?'Slow the invaders on both routes.':game?.id==='long-dog-grand-prix'?'Steering support after your first turn.':
    game?'Extra health for the keeper.':'More steering support, extra health for the keeper and slower invaders.'
  useEffect(()=>{
    if(!listening||!game)return
    function remap(e:KeyboardEvent){
      if(!listening||!game||e.metaKey||e.ctrlKey||e.altKey)return
      e.preventDefault()
      e.stopPropagation()
      if(e.code==='Escape'){listen(undefined);setNotice('');return}
      if(!supported(e.code)){
        setNotice('Choose a letter other than P, a digit, Shift, space or punctuation.')
        return
      }
      setPrefs(bind(game,prefs,listening,e.code))
      listen(undefined)
      setNotice('')
    }
    window.addEventListener('keydown',remap,true)
    return ()=>window.removeEventListener('keydown',remap,true)
  },[listening,game,prefs,setPrefs])
  const tabs=['Play','Sound',...(game?['Controls']:[])]
  const reset=()=>{
    const touch=matchMedia('(any-pointer:coarse)').matches
    const base=defaultPrefs(touch,matchMedia('(prefers-reduced-motion: reduce)').matches)
    if(tab===2&&game)setPrefs({...prefs,bindings:{...prefs.bindings,[game.id]:{}}})
    else if(tab===1)setPrefs({...prefs,audio:base.audio})
    else setPrefs({...base,bindings:prefs.bindings,audio})
    listen(undefined)
    setNotice('')
  }
  return <Sheet title="Settings" close={close}>
    <div className="ar-tabs" role="group" aria-label="Settings sections">{tabs.map((t,i)=><button key={t} onClick={()=>{change(i);listen(undefined)}} aria-pressed={tab===i}>{t}</button>)}</div>
    {tab===0&&<>
      <label className="ar-setting">Graphics<select value={prefs.quality} onChange={e=>setPrefs({...prefs,quality:e.target.value as Preferences['quality']})}>
        <option value="auto">Automatic</option><option value="high">High</option><option value="low">Low · 30 fps</option>
      </select></label>
      <Toggle label="Reduced motion" checked={prefs.reduce} set={v=>setPrefs({...prefs,reduce:v})} hint="Limit shake, camera motion and particles."/>
      {!cells&&<Toggle label="Touch controls" checked={prefs.touch} set={v=>setPrefs({...prefs,touch:v})}/>}
      <Toggle label="Assist" checked={prefs.assist} set={v=>setPrefs({...prefs,assist:v})} hint={assist}/>
      {game?.id==='long-dog-grand-prix'&&<>
        {prefs.touch&&<label className="ar-setting">Touch steering<select value={prefs.steering??'stick'} onChange={e=>setPrefs({...prefs,steering:e.target.value==='stick'?'stick':'buttons'})}>
          <option value="stick">Floating stick</option><option value="buttons">Arrows</option>
        </select></label>}
        <Toggle label="Auto-accelerate" checked={prefs.throttle} set={v=>setPrefs({...prefs,throttle:v})} hint="Brake to slow down. Drift through corners to earn a boost."/>
        <Slider label="Steering" value={prefs.sensitivity} min={.55} max={1.45} on={v=>setPrefs({...prefs,sensitivity:v})}/>
      </>}
      <Slider label="Stick dead zone" value={prefs.deadzone} min={.04} max={.38} on={v=>setPrefs({...prefs,deadzone:v})}/>
    </>}
    {tab===1&&<>
      <Toggle label="Mute all" checked={audio.mute} set={mute=>setPrefs({...prefs,audio:{...audio,mute}})}/>
      {(['master','music','fx','ambience'] as const).map((k,i)=><Slider key={k} label={['Master','Music','Effects','Ambience'][i]} value={audio[k]} on={v=>setPrefs({...prefs,audio:{...audio,[k]:v}})}/>)}
      <Toggle label="Quiet listening" checked={audio.soft} set={soft=>setPrefs({...prefs,audio:{...audio,soft}})} hint="Soften the loudest sounds in the mix."/>
    </>}
    {tab===2&&game&&<>
      <p className="ar-help">Select a key, then press its replacement. Used keys swap places. Arrow keys also work. {cells?'Esc cancels a preview. P pauses.':'Press Esc or P to pause.'}</p>
      {actions.map(a=>game.controls[a]&&<div className="ar-setting" key={a}>
        {game.controls[a]![0]}
        <button className="ar-key" aria-label={game.controls[a]![0]+(listening===a?' · Press a key':' · '+keyName(binding(game,prefs,a)))} aria-pressed={listening===a} onClick={()=>listen(listening===a?undefined:a)}>{listening===a?'Press key…':keyName(binding(game,prefs,a))}</button>
      </div>)}
      <p role="status" className="ar-help">{notice}</p>
      <p className="ar-help"><Icon name="pad" size={18}/> {cells?'Use the stick or D-pad. A confirms, X focuses controls, B cancels and Y slows cursor movement.':
        game.id==='long-dog-grand-prix'?'Stick to steer. RT accelerates, LT brakes, A drifts and X uses an item.'+(game.controls.c?' B returns you to the road. In flight, RT dives and LT lifts.':''):'Stick to move. A jumps, X strikes, B dashes and Y places or recalls the light.'} Start pauses.</p>
      {cells&&<p className="ar-help"><Icon name="mobile" size={18}/> Tap a sentinel, then tap or drag on the board to adjust its position. Confirm to spend ATP.</p>}
    </>}
    <div className="ar-sheet-bottom"><button className="ar-text" onClick={reset}>Reset {tab===0?'play settings':tab===1?'sound':'keys'}</button>
      <button className="ar-primary" onClick={close}>Done</button></div>
  </Sheet>
}
