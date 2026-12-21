import {useState} from 'react'
import {areaOf,chapters,provinces} from '../../packages/last-lantern/chapters'
import {unlocked,firstOpen} from '../../packages/platform/book'
import {time,code} from '../../packages/platform/math'
import type {Launch,RecordBook} from '../../packages/platform/types'
import {TitleTools,KeyGuide,Medals,type TitleProps} from '../../packages/ui/TitleTools'
import {Icon} from '../../packages/ui/Icons'
import {Sheet} from '../../packages/ui/Settings'
import {LanternMark} from '../../packages/ui/Marks'
import './chapters.css'

type Read=(ending:boolean,begin?:Launch,bookmark?:Launch)=>void
function Strand({book,current,select}:{book:RecordBook;current:number;select:(stage:number)=>void}){
  return <nav className="ll-strand" aria-label="Chapters">
    {provinces.map((name,area)=><div className="ll-chapter" key={name}>
      <h3><span>{['I','II','III'][area]}</span>{name}</h3>
      <div className="ll-seals">
        {Array.from({length:4},(_,j)=>{
          const i=area*4+j
          const best=book.results[i]
          const open=unlocked(book,i)
          const label=code(i)+' · '+chapters[i].name
          return <button disabled={!open} key={i} title={label} aria-label={label+(open?'':' · locked')}
            aria-pressed={i===current} data-sealed={!!best} onClick={()=>select(i)}>
            <span>{code(i)}</span>
            {!open&&(!j||unlocked(book,i-1))&&<i className="ll-locked"><Icon name="lock" size={13}/></i>}
            {best?.memory&&<i><Icon name="crane" size={15}/></i>}
          </button>
        })}
      </div>
    </div>)}
  </nav>
}
function Memories({book,read}:{book:RecordBook;read:Read}){
  const finished=!!book.results[chapters.length-1]
  return <>
    <p className="ar-help">Each paper crane carries a voice from the city. Reach the bell with a crane to keep its memory.</p>
    <div className="ll-revisit">
      <button className="ar-text" onClick={()=>read(false)}><Icon name="play" size={13}/> Prologue</button>
      {finished&&<button className="ar-text" onClick={()=>read(true)}><Icon name="play" size={13}/> Epilogue</button>}
    </div>
    <ol className="ll-memories">
      {chapters.map((c,i)=><li key={c.name} data-found={!!book.results[i]?.memory}>
        <span>{code(i)}</span>
        <div><b>{c.name}</b>{book.results[i]?.memory?<p>{c.memory}</p>:<small>Unfound</small>}</div>
        <Icon name="crane" size={25}/>
      </li>)}
    </ol>
  </>
}

export default function Chapters(props:TitleProps&{read:Read}){
  const {game,prefs,profile,book,read,last,enter}=props
  const [picked,select]=useState(last?.level)
  const level=picked??firstOpen(game.id,book)
  const [open,show]=useState<'guide'|'memories'|null>(null)
  const n=Object.values(book.results).filter(r=>r.memory).length
  const best=book.results[level]
  const stage=chapters[level]
  const first=level===0&&!last&&!best
  const available=unlocked(book,level)
  const chosen:Launch={id:game.id,level,profile,vehicle:0,paint:0,ghost:false,trial:false}
  function play(trial:boolean){
    if(!available)return select(firstOpen(game.id,book))
    if(first)read(false,chosen)
    else enter({...chosen,trial})
  }
  return <div className="ll-chapters">
    <TitleTools {...props}/>
    <div className="ll-plate">
      <img alt="" src="/arcade/last-lantern/title.webp" fetchPriority="high"/>
      {!prefs.reduce&&<div className="ll-embers" aria-hidden="true">
        {Array.from({length:15},(_,i)=><i key={i} style={{left:(54+i*19%47)+'%',bottom:(9+i*13%47)+'%',animationDelay:-i*.54+'s'}}/>)}
      </div>}
    </div>
    <div className="ll-front">
      <h1><LanternMark/></h1>
      <div className="ll-info" aria-live="polite">
        <div className="ar-kicker"><Icon name="lantern" size={19}/>{provinces[areaOf(level)]} · {code(level)}</div>
        <h2>{stage.name}</h2>
        <p>{stage.goal}</p>
        {best&&<div className="ll-record"><Medals n={best.medal}/>Best {time(best.time)}
          {best.trialTime&&<span>Trial {time(best.trialTime)}</span>}</div>}
      </div>
      <div className="ll-choices">
        <button className="ar-primary" onClick={()=>play(false)}><Icon name="play" size={16}/>
          {!available?'Find next stage':best?'Replay stage':level===0?'Begin journey':'Continue'}</button>
        {best&&<button className="ar-secondary" onClick={()=>play(true)}>Time trial</button>}
      </div>
      <div className="ll-utilities">
        <button className="ar-text" onClick={()=>show('guide')}><Icon name="pad" size={20}/> How to play</button>
        <button className="ar-text" onClick={()=>show('memories')}><Icon name="crane" size={22}/> Memories · {n}/12</button>
      </div>
    </div>
    <Strand book={book} current={level} select={select}/>
    {open==='memories'&&<Sheet title="Memories" close={()=>show(null)}>
      <Memories book={book} read={after=>read(after,undefined,chosen)}/>
    </Sheet>}
    {open==='guide'&&<Sheet title="How to play" close={()=>show(null)}>
      <p>Ring each bell to restore the light. The small bells save your place until you leave the stage.</p>
      <KeyGuide game={game} prefs={prefs}/>
      <div className="ll-rules">
        <p><b>The thread.</b> Place the lantern. Move past a violet knot, then recall the light through it. A gold ring marks a lined-up knot. For high knots, set the light during a jump.</p>
        <p><b>Crossings.</b> Hold jump for height. Dash in the air for distance. Leave the light on a gold cradle to form a bridge. Recall it from solid ground.</p>
        <p><b>Air step.</b> Place the light, leap forward, then dash as you recall. Jump again when the light reaches you.</p>
        <p><b>Defence.</b> Hold strike to attack. A fresh tap just before impact parries a blow or sends an arrow back. A recall through a guard breaks its defence.</p>
        <p><b>Gold.</b> Bring the paper crane to the last bell and beat the stage time in one run. Aim for <b>{time(stage.par)}</b> in {stage.name}.</p>
        <p><b>Time trials.</b> Clear a stage to unlock its trial. Reviving at a checkpoint adds three seconds.</p>
        <p>Pause with Esc, P or the pause button. Assist adds health, slows enemy attacks and forgives falls.</p>
      </div>
    </Sheet>}
  </div>
}
