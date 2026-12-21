import {useState} from 'react'
import type {Launch,GameMeta,RecordBook} from '../platform/types'
import type {Config} from './Settings'
import {Settings} from './Settings'
import {Icon} from './Icons'
import {stars} from '../platform/book'
import {keyName} from '../input/controls'
import {actions,binding} from '../platform/settings'

export type TitleProps=Config&{
  book:RecordBook;profile:string;last:Launch|null;enter:(l:Launch)=>void;back:()=>void;game:GameMeta;backLabel?:string
}
export function TitleTools({game,prefs,setPrefs,back,book,backLabel='Arcade',extra,unlock}:TitleProps&{unlock?:()=>void;extra?:React.ReactNode}){
  const [open,toggle]=useState(false)
  return <header className="ar-title-tools">
    {backLabel?<button className="ar-text" onClick={back}><Icon name="back" size={21}/> {backLabel}</button>:<span/>}
    <div className="ar-title-icons">
      {extra}
      <span><Icon name="medal" size={17}/> {stars(book)} / {game.levels.length*3}</span>
      {unlock&&!prefs.audio.mute?
       <button className="ar-icon" type="button" data-unlock aria-label="Enable sound" onClick={unlock}>
        <Icon name="wave" size={19}/><span>Play sound</span>
       </button>:
       <button className="ar-icon" aria-label={prefs.audio.mute?'Enable sound':'Mute sound'}
        onClick={()=>setPrefs({...prefs,audio:{...prefs.audio,mute:!prefs.audio.mute}})}>
        <Icon name={prefs.audio.mute?'muted':'sound'} size={20}/>
      </button>}
      <button className="ar-icon" aria-label="Settings" onClick={()=>toggle(true)}><Icon name="settings" size={21}/></button>
    </div>
    {open&&<Settings game={game} prefs={prefs} setPrefs={setPrefs} close={()=>toggle(false)}/>}
  </header>
}
export function KeyGuide({game,prefs}:Pick<TitleProps,'game'|'prefs'>){
  const stick=prefs.touch&&game.id==='long-dog-grand-prix'&&prefs.steering!=='buttons'
  return <div className="ar-keyguide">
    {stick&&<span><kbd>Drag</kbd> Steer on the left half</span>}
    {actions.map((a,i)=>game.controls[a]&&(!stick||i>1)&&<span key={a}>
      <kbd>{prefs.touch?game.controls[a]![2]:keyName(binding(game,prefs,a))}</kbd>
      {i<2?(i?'Right':'Left'):game.controls[a]![0]}
    </span>)}
  </div>
}
export function Medals({n}:{n:number}){
  return <span className="ar-medals" role="img" aria-label={n+' of 3 stars'}>{[1,2,3].map(i=>
    <i key={i} data-lit={n>=i}><Icon name="medal" size={14}/></i>)}</span>
}
