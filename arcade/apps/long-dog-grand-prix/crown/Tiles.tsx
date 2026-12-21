import {Icon} from '../../../packages/ui/Icons'
import {cast,animals,machines} from '../../../packages/long-dog-grand-prix/crown/info'

import {cards,theme,graphics,type SelectionStep} from './board'

export function Portrait({index,vehicle=false}:{index:number;vehicle?:boolean}){
 const count=vehicle?machines.length:cast.length
 return <span className={vehicle?'cp-ride':'cp-face'} aria-hidden="true"
  style={{backgroundSize:count*100+'% 100%',backgroundPosition:(100*index/(count-1))+'% 50%'}}/>
}

type Props={step:SelectionStep;active:number;select:(n:number,action?:'move'|'roll')=>void;confirm:()=>void}
export function Tiles({step,active,select,confirm}:Props){
 const course=step==='course',driver=step==='driver',kart=step==='kart'
 const labels=course?cards.map(c=>c.name):driver?cast:machines.map(m=>m.name)
 const group=course?'Course':driver?'Driver':'Kart'
 return <div className={'cp-tiles '+(course?'cp-course-grid':driver?'cp-pilots':'cp-karts')} role="group" aria-label={group}
  onFocus={e=>{
   if(e.target.dataset.index===undefined||!e.currentTarget.closest('[data-pad=true]'))return
   const i=Number(e.target.dataset.index)
   // Keep the automatic focus on step entry silent.
   if(i!==active||e.currentTarget.contains(e.relatedTarget))select(i,'move')
  }}>
  {labels.map((name,i)=>{
   const tile=course?i:(driver?i:machines[i].owner)+1
   const chosen=active===i
   const locked=course&&i!==0
   const label=course?name+(locked?' · In progress':''):driver?name+' the '+animals[i]:name
   return <button type="button" className="cp-tile" key={name} style={theme(tile)}
    data-index={i} data-preview={locked} aria-label={label} aria-pressed={chosen}
    onClick={e=>{
     if(!e.detail&&chosen&&!locked)confirm()
     else select(i)
    }}>
    <span className="cp-tile-art">
     {course?<img src={graphics+'crests/'+cards[i].key+'.svg'} alt="" draggable={false}/>:<Portrait index={i} vehicle={kart}/>}
    </span>
    <span className="cp-tile-label">{name}</span>
    {course&&<span className="cp-seal">{locked?<><Icon name="lock" size={12}/>In progress</>:<><Icon name="check" size={13}/>Ready</>}</span>}
    {chosen&&<i className="cp-check" aria-hidden="true"><Icon name={locked?'lock':'check'}/></i>}
   </button>
  })}
  {!course&&<button type="button" className="cp-tile cp-random" style={theme(0)}
    aria-label={'Random '+(driver?'driver':'kart')} data-index={labels.length}
    onClick={()=>{
     // Pick a different entry. This draw never touches the race seed.
     const index=(active+1+Math.floor(Math.random()*(labels.length-1)))%labels.length
     select(index,'roll')
    }}>
    <span className="cp-tile-art"><img src={graphics+'crests/shuffle.svg'} alt="" draggable={false}/></span>
    <span className="cp-tile-label">Random</span>
  </button>}
 </div>
}

