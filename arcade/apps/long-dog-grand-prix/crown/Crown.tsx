import {useEffect,useState,useLayoutEffect,useRef,useCallback,useMemo} from 'react'
import {Icon} from '../../../packages/ui/Icons'
import {TitleTools,type TitleProps} from '../../../packages/ui/TitleTools'
import {FieldGuide} from './FieldGuide'
import type {GameProps} from '../../../packages/ui/Game'
import {Player} from '../../../packages/ui/Player'
import {useMenuPad} from '../../../packages/input/menus'
import {unlockAudio} from '../../../packages/platform/engine'
import {time} from '../../../packages/platform/math'
import type {Launch,RecordBook} from '../../../packages/platform/types'
import {startingPair} from '../../../packages/long-dog-grand-prix/crown/fleet'
import {cast,machines,signature,crownBook,title,rememberBest,recordKey} from '../../../packages/long-dog-grand-prix/crown/info'
import {matchingLine} from '../../../packages/long-dog-grand-prix/crown/recording'
import {Dash} from './Dash'
import {DriveKey} from './DriveKey'
import {Timing} from './Timing'
import {Tiles} from './Tiles'
import {cards,theme,stages,modes,type Step} from './board'
import {GuideButton,LaunchButton,Marquee} from './Marquee'
import {Destination,Handling,Preview,Team,Wings} from './Podium'
import {useMenuSfx} from './useMenuSfx'
import './crown.css'
import './marquee.css'
import './selection.css'

type State={audio:AudioContext|null;launch:Launch;at:number}
type Variant={model:number;mode:number;rider:number}
type Selection=TitleProps&{
 config:Variant;change:(c:Variant)=>void;ghost:boolean;toggle:()=>void;start:Launch;warning:boolean
 step:Step;move:(s:Step)=>void
}

function entry():Step{
 // Existing studio/share links still open the requested pairing. Invalid
 // names cannot fetch an arbitrary file or bypass the title screen.
 const params=new URLSearchParams(location.search)
 const rider=params.get('driver')?.toLowerCase(),model=params.get('ride')?.toLowerCase()
 return cast.some(c=>c.toLowerCase()===rider)||machines.some(m=>m.key===model)?'kart':'title'
}

const labels={course:'Choose driver',driver:'Choose kart',kart:'Race now'}
function SelectionScreen(props:Selection){
 const {config:{model,mode,rider},prefs,book,enter,change,start,warning,step,move}=props
 const ref=useRef<HTMLDivElement>(null)
 const [preview,look]=useState(0)
 const [guide,show]=useState(false)
 const [wings,unfold]=useState(()=>step==='kart'&&new URLSearchParams(location.search).get('glider')==='1')
 const [take,perform]=useState(0)
 const picked=useRef<number|null>(null)
 const sounds=useMenuSfx(prefs.audio,step,guide)
 const previous=book.results[0]
 const hasLine=useMemo(()=>mode===2&&!!previous&&!!matchingLine(start,previous.time),[mode,start,previous])
 const active=step==='course'?preview:step==='driver'?rider:model
 const count=step==='course'?cards.length:step==='driver'?cast.length:machines.length
 const locked=step==='course'&&preview!==0
 const featured=step==='course'?preview:(step==='kart'?machines[model].owner:rider)+1

 function stepTo(to:Step){
  // Enter, A and the main button can confirm a default or a preview
  // directly. A driver who already spoke on a card press sits this out.
  if(step==='driver'&&to==='kart'&&picked.current!==rider)sounds.cue('driver',rider)
  else sounds.cue(stages.indexOf(to)>stages.indexOf(step)?'advance':'back')
  picked.current=null
  if(to==='title')look(0)
  unfold(false)
  move(to)
 }
 function back(){
  if(step==='title'){sounds.cue('back');props.back()}
  else stepTo(stages[stages.indexOf(step)-1])
 }
 function select(index:number,action:'move'|'choose'|'roll'='choose'){
  if(action==='move'){
   sounds.cue('move',index)
   // The final tile is a die. Focusing it must never roll a choice.
   if(index===count||index===active)return
  }else{
   sounds.cue(step==='driver'?'driver':step==='course'&&index?'look':action,index)
   if(step!=='course')perform(v=>v+1)
  }
  if(step==='course')look(index)
  else if(step==='driver'){
   picked.current=action==='move'?null:index
   change({rider:index,mode,model:signature[index]})
  }else change({rider,mode,model:index})
 }
 function slide(delta:number){
  select((active+delta+count)%count,'move')
 }
 function modePick(i:number,action:'move'|'choose'='choose'){
  sounds.cue(action,i+2)
  change({rider,mode:i,model})
 }
 function glide(){
  sounds.cue(wings?'back':'glide')
  unfold(!wings)
 }
 function next(){
  if(locked){sounds.cue('back');look(0);return}
  if(step==='kart'){sounds.launch();enter(start)}
  else stepTo(stages[stages.indexOf(step)+1])
 }
 function open(){sounds.cue('switch');show(true)}

 useLayoutEffect(()=>{
  const current=ref.current!
  // Do not make a pointer entry into the title look like a keyboard focus.
  // Once the player goes through the gate, each screen is ready for Enter.
  if(step!=='title'||current.closest('[data-pad=true]')){
   current.querySelector<HTMLButtonElement>('.cp-tile[aria-pressed=true],.cp-go')?.focus({preventScroll:true})
  }
 },[step])
 useEffect(()=>{
  function key(e:KeyboardEvent){
   if(e.defaultPrevented||document.querySelector('dialog[open]')||e.altKey||e.metaKey||e.ctrlKey)return
   if(e.repeat&&!e.code.startsWith('Arrow')){if(e.key==='Enter')e.preventDefault();return}
   if(e.code==='Escape'){e.preventDefault();back();return}
   const target=e.target instanceof HTMLElement?e.target:undefined
   if((e.code==='Enter'||e.code==='Space')&&!target?.closest('button,a,input,select')){
    e.preventDefault();next();return
   }
   if(step==='title')return
   if(e.code==='KeyG'&&step==='kart'){e.preventDefault();glide();return}
   const delta=e.code==='ArrowLeft'?-1:e.code==='ArrowRight'?1:e.code==='ArrowUp'?-4:e.code==='ArrowDown'?4:0
   if(!delta)return
   const root=ref.current!
   if(target?.closest('.cp-mode')&&Math.abs(delta)===1){
    e.preventDefault()
    const options=Array.from(root.querySelectorAll<HTMLButtonElement>('.cp-mode button'))
    const from=options.findIndex(b=>b.contains(target))
    const i=(from+delta+options.length)%options.length
    modePick(i,'move')
    options[i].focus()
    return
   }
   if(!target?.closest('.cp-tiles')&&Math.abs(delta)===1){e.preventDefault();slide(delta);return}
   e.preventDefault()
   const tile=target?.closest<HTMLButtonElement>('.cp-tile')
   const tiles=root.querySelectorAll<HTMLButtonElement>('.cp-tile')
   const index=tile?(Number(tile.dataset.index)+delta+tiles.length)%tiles.length:active
   if(tile)select(index,'move')
   tiles[index].focus({preventScroll:true})
  }
  window.addEventListener('keydown',key)
  return ()=>window.removeEventListener('keydown',key)
 })
 return <div className="cp-start" ref={ref} data-step={step} data-locked={locked} style={theme(featured)}>
  {step==='title'?<Marquee {...props} back={back} unlock={sounds.unlock} guide={guide} open={open} begin={next}/>:<>
   <TitleTools {...props} unlock={sounds.unlock} back={back} backLabel="Back"/>
   <ol className="cp-way" aria-label="Race setup">
    {stages.slice(1).map((name,i)=>{
     const done=i+1<stages.indexOf(step)
     return <li key={name} aria-current={step===name?'step':undefined}>
      {done?<button type="button" onClick={()=>stepTo(name)}><Icon name="check" size={17}/>{name}</button>:
       <span><b>{i+1}</b>{name}</span>}
     </li>
    })}
   </ol>
   <section className="cp-setup" aria-label="Race setup">
    <div className="cp-choices" key={step}>
     <h1 className="cp-heading">Select {step}<i aria-hidden="true"/></h1>
     <Tiles step={step} active={active} select={select} confirm={next}/>
     {step==='course'?<div className="cp-mode" role="group" aria-label="Race mode">
      {modes.map((text,i)=><button type="button" key={text} aria-pressed={mode===i} onClick={()=>modePick(i)}>{text}</button>)}
     </div>:step==='driver'?<Team rider={rider}/>:<Handling model={model}/>}
    </div>
    {step==='course'?<Destination preview={preview} mode={mode}/>:
     <Preview take={take} clock={sounds.clock} speech={sounds.speech} kind={step} rider={rider} model={model} wings={wings} prefs={prefs} slide={slide}/>}
   </section>
   <footer className="cp-actions">
    <div className="cp-more">
     <GuideButton open={open}/>
     {step==='kart'&&<Wings wings={wings} model={model} toggle={glide}/>}
    </div>
    {locked?<div className="cp-progress"><Icon name="lock" size={16}/> In progress</div>:
     previous&&step!=='driver'&&<div className="cp-best"><span role="status"><Icon name="medal" size={17}/> Best {time(previous.time)}{warning?' · Unsaved':''}</span>
      {!warning&&hasLine&&<label><input type="checkbox" checked={props.ghost} onChange={()=>{sounds.cue('switch');props.toggle()}}/> Ghost</label>}
     </div>}
    <LaunchButton go={next} text={locked?'Back to Kingdom':labels[step]}/>
   </footer>
  </>}
  {guide&&<FieldGuide prefs={prefs} close={()=>{sounds.cue('back');show(false)}}/>}
 </div>
}

export default function Crown(props:GameProps){
 const {profile,book,prefs,setPrefs}=props
 const [step,move]=useState<Step>(entry)
 const [config,change]=useState<Variant>(()=>({...startingPair(location.search),mode:0}))
 const [ghost,toggle]=useState(true)
 const [play,setPlay]=useState<State>()
 const [local,save]=useState<Record<string,{book:RecordBook;stored:boolean}>>({})
 const generation=book.reset||0
 const start=useMemo<Launch>(()=>({kingdom:true,id:title.id,level:0,vehicle:config.model,rider:config.rider,paint:config.mode===1?1:0,
  trial:config.mode===2,ghost,profile,generation}),[profile,generation,ghost,config])
 const last=play?.launch??start
 const key=recordKey(last)
 const best=useMemo(()=>local[key]?.book||crownBook(last),[key,last,local])
 const warning=local[key]?.stored===false
 useMenuPad(!play)
 const exit=useCallback(()=>{
  if(document.fullscreenElement)void document.exitFullscreen().catch(()=>{})
  setPlay(undefined)
 },[])
 const enter=(launch:Launch)=>setPlay({launch:warning?{...launch,ghost:false}:launch,audio:unlockAudio(),at:performance.now()})
 if(play)return <Player key={play.at} {...play} game={title} prefs={prefs} setPrefs={setPrefs}
   book={best} Dashboard={Dash} PadFace={DriveKey} ResultPanel={Timing} exit={exit} retry={()=>enter(start)} save={r=>{
    if(play.launch.generation!==generation)return
    const {stored,book}=rememberBest(play.launch,r,best)
    save(values=>({...values,[key]:{book,stored}}))
   }}/>
 return <SelectionScreen {...props} enter={enter} game={title} last={null} book={best} start={start} ghost={ghost}
   step={step} move={move} toggle={()=>toggle(v=>!v)} config={config} change={change} warning={warning}/>
}
