import {useState,type ReactNode} from 'react'
import {useMenuPad} from '../../packages/input/menus'
import {Link} from 'react-router'
import {Icon} from '../../packages/ui/Icons'
import {LanternMark,DerbyMark} from '../../packages/ui/Marks'
import {Settings,type Config} from '../../packages/ui/Settings'
import type {GameMeta} from '../../packages/platform/types'
import {completed} from '../../packages/platform/book'
import {entry} from '../../packages/platform/catalogue'
import {Treasure} from './Treasure'
import {playable,titles,type Collection} from './programme'
import {Trailer} from './Trailer'
import './foyer.css'

type Props=Config&{
  books:Collection;signedIn:boolean;support?:string;account:()=>void;rewards?:()=>void;mascot?:ReactNode
}
function Marquee(){
  return <h1 className="af-marquee" aria-label="For fun">
    <svg width="41" height="31" viewBox="0 0 41 31" aria-hidden="true" fill="currentColor">
      <path d="M14 2h13v3h7v3h3v6h2v6h2v8h-3v2h-6v-2h-3v-3h-4v-2H16v2h-4v3H9v2H3v-2H0v-8h2v-6h2V8h3V5h7z"/>
      <path fill="#141218" d="M10 10h4v4h4v3h-4v4h-4v-4H6v-3h4zm17 0h4v4h-4zm-5 6h4v4h-4z"/>
    </svg>
    <span>For fun</span>
  </h1>
}
function Poster({game,clears,watch}:{game:GameMeta;clears:number;watch:()=>void}){
  const race=game.id==='long-dog-grand-prix'
  const cells=game.id==='cell-sentinels'
  const open=playable(game.id)
  const n=game.levels.length
  const resume=clears>0&&clears<n
  const label=resume?'Continue':clears===n?'Play again':'Play now'
  return <article className={'af-poster '+(race?'af-race':cells?'af-cell':'af-tale')} aria-labelledby={game.id}
    tabIndex={open?undefined:-1} aria-describedby={open?undefined:game.id+'-status'}>
    <div className="af-art">
      <img src={'/arcade/'+game.id+'/cover.webp'} alt="" draggable="false" fetchPriority="high"/>
    </div>
    <div className="af-print">
      <h2 id={game.id} aria-label={game.title}>{race?<DerbyMark royal/>:cells?
        <img className="af-cell-mark" src="/arcade/cell-sentinels/mark.svg" alt={game.title} width="780" height="302"/>:
        <LanternMark/>}</h2>
      {cells?<p><span>{game.genre}</span><i/><span>15 waves</span></p>:<p>
        <span>{race?'3D racing':<><span className="af-detail">2D </span>{game.genre}</>}</span><i/>
        <span>{race&&!clears?<span className="af-detail">Crownpaw + </span>:clears>0?clears+' / ':''}{n} {race?'classics':'stages'}</span>
      </p>}
    </div>
    <div className="af-ticket">
      {open?<Link state={{foyer:true}} to={entry(game.id).path} className="af-play" aria-label={label+' · '+game.title}>
        <Icon name="play" size={17}/>{label}</Link>:
        <span className="af-progress" id={game.id+'-status'}>
          <svg width="18" height="18" viewBox="0 0 20 20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M4 2h12M4 18h12M5.5 2v3.8L10 10l4.5-4.2V2M5.5 18v-3.8L10 10l4.5 4.2V18"/>
            <path d="M8.5 15.5h3"/>
          </svg>
          In progress
        </span>}
      {open&&<button className="af-watch" onClick={watch} aria-label={'Watch '+game.title+' trailer'}>
        <Icon name="film" size={20}/>Trailer
      </button>}
    </div>
  </article>
}
export default function Foyer({books,signedIn,account,prefs,setPrefs,support,rewards,mascot}:Props){
  useMenuPad()
  const [open,show]=useState<'settings'|GameMeta>()
  return <div className="af-lobby">
    <header className="af-top">
      <Link className="af-home" to="/" aria-label="Back to Marco Ng"><Icon name="back" size={21}/><span>Marco Ng</span></Link>
      <Marquee/>
      <div className="af-tools">
        <button className="ar-icon" aria-label="Settings" onClick={()=>show('settings')}><Icon name="settings" size={21}/></button>
        {rewards&&<Treasure open={rewards}/>}
        <button className="af-account" aria-haspopup="dialog" aria-label={signedIn?'My account':'Account'} onClick={account}>
          <Icon name="profile" size={18}/><span>{signedIn?'My account':'Account'}</span>
        </button>
      </div>
    </header>
    <div className="af-bill">
      {titles.map(game=><Poster key={game.id} game={game} clears={completed(books[game.id])} watch={()=>show(game)}/>)}
    </div>
    <footer className="af-credits">
      <span className="af-inputs">
        <span><Icon name="keyboard" size={19}/> Keyboard</span>
        <span><Icon name="pad" size={19}/> Controller</span>
        <span><Icon name="mobile" size={17}/> Touch</span>
      </span>
      <span className="af-pad-tips"><b>A</b> Select <b>B</b> Back <b>LB / RB</b> Cycle</span>
      {mascot}
      {support&&<a href={support} target="_blank" rel="noopener noreferrer" className="ar-text">
        <Icon name="coffee" size={17}/>Buy me a coffee<Icon name="external" size={14}/></a>}
    </footer>
    {open==='settings'&&<Settings prefs={prefs} setPrefs={setPrefs} close={()=>show(undefined)}/>}
    {typeof open==='object'&&<Trailer game={open} resume={completed(books[open.id])>0} close={()=>show(undefined)}/>}
  </div>
}
