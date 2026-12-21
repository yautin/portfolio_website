import type {Preferences} from '../../../packages/platform/types'
import {Icon} from '../../../packages/ui/Icons'
import {animals,cast,machines,signature} from '../../../packages/long-dog-grand-prix/crown/info'
import {cars} from '../../../packages/long-dog-grand-prix/crown/drive'
import {targetLabels} from '../../../packages/long-dog-grand-prix/crown/rules'
import {cards,graphics} from './board'
import {Portrait} from './Tiles'
import {Paddock} from './Paddock'

export function Destination({preview,mode}:{preview:number;mode:number}){
 const c=cards[preview]
 return <div className="cp-show cp-destination" key={c.key}>
  {preview===0?<div className="cp-picture">
   <img src={graphics+'postcard.webp'} alt="Gliding between the two waterfalls in Crownpaw Kingdom" draggable={false}/>
   <img src={graphics+'route.svg'} className="cp-chart" alt="Crownpaw Kingdom circuit with two alternate paths" draggable={false}/>
  </div>:<div className="cp-badge">
   <img alt="" src={graphics+'crests/'+c.key+'.svg'} draggable={false}/>
   <span className="cp-member"><Portrait index={c.owner}/></span>
  </div>}
  <div className="cp-plaque" aria-live="polite" aria-atomic="true">
   <h2>{c.name}</h2>
   {c.owner===-1?<div className="cp-road">3 laps <i/> 1.83 km <i/>{mode===2?'Gold '+targetLabels[2]:'6 racers'}</div>:
    <div className="cp-road">{cast[c.owner]} <i/> {machines[signature[c.owner]].role}</div>}
  </div>
 </div>
}

type PreviewProps={
 take:number;speech:(index:number)=>number|undefined;clock:()=>number|undefined
 kind:'driver'|'kart';rider:number;model:number;wings:boolean;prefs:Preferences;slide:(d:number)=>void
}
export function Preview({kind,rider,model,wings,prefs,slide,take,clock,speech}:PreviewProps){
 const kart=kind==='kart',word=kart?'vehicle':'driver'
 const selected=machines[model]
 return <div className="cp-show">
  <div className="cp-display">
   <Paddock {...{kind,rider,model,wings,prefs,take,clock,speech}}/>
  </div>
  <div className={'cp-plaque '+(kart?'cp-cars':'cp-name')}>
   <button type="button" onClick={()=>slide(-1)} aria-label={'Previous '+word}><Icon name="left" size={28}/></button>
   <div aria-live="polite" aria-atomic="true">
    {kart?<><h2 className="cp-pair"><em>{cast[rider]} · </em><strong>{selected.name}</strong></h2>
     {wings?<div className="cp-flight-name">{selected.glider} · Glider</div>:
      <div className="cp-road">{selected.kind} <i/>{['Balanced','Quick turns','All-terrain'][selected.family]}</div>}</>:
     <><h2>{cast[rider]}</h2><div className="cp-road">{animals[rider]} <i/>{machines[signature[rider]].role}</div></>}
   </div>
   <button type="button" onClick={()=>slide(1)} aria-label={'Next '+word}><Icon name="right" size={28}/></button>
  </div>
 </div>
}

export function Team({rider}:{rider:number}){
 const index=signature[rider],m=machines[index]
 return <div className="cp-team">
  <Portrait index={index} vehicle/>
  <div><span>Signature kart</span><strong>{m.name}</strong></div>
  <div><span>Glider</span><strong>{m.glider}</strong></div>
 </div>
}

const specs=[['accel','Acceleration'],['rate','Turning'],['dirt','Off-road']] as const
const maximum=specs.map(([property])=>Math.max(...cars.map(c=>c[property])))

export function Handling({model}:{model:number}){
 const family=cars[machines[model].family]
 return <div className="cp-stats" role="group" aria-label="Compared with the strongest kart for each attribute">
  {specs.map(([property,label],i)=>{
   const percent=Math.round(family[property]*100/maximum[i])
   return <div key={property}>
    <span>{label}</span>
    <div className="cp-gauge" role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent}>
     <i style={{width:percent+'%'}}/>
    </div>
   </div>
  })}
 </div>
}

export function Wings({wings,model,toggle}:{wings:boolean;model:number;toggle:()=>void}){
 return <button type="button" className="cp-wings" aria-pressed={wings} aria-keyshortcuts="G"
   title={'Preview '+machines[model].glider+' (G)'} onClick={toggle}>
   <svg width="25" height="21" viewBox="0 0 30 22" fill="currentColor" aria-hidden="true">
    <path d="M1 3q8 0 14 4 6-4 14-4l-2 4-8 2.8-6 9.2-1-8L3 7Z"/>
    <path d="M4 10l6 2v3l-4-1zm22 0-6 2-2 3 6-1Z"/>
   </svg>Glider
  </button>
}
