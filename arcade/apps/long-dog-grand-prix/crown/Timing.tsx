import {useState} from 'react'
import {Portrait} from './Tiles'
import {theme} from './board'
import type {Finisher} from '../../../packages/platform/types'
import type {Results} from '../../../packages/ui/Results'
import './timing.css'
import {targets,targetLabels,winningMargin,stopwatch} from '../../../packages/long-dog-grand-prix/crown/rules'
import {cast,gridRider,machines} from '../../../packages/long-dog-grand-prix/crown/info'
import {time} from '../../../packages/platform/math'

function Rosette({rank}:{rank:number}){
 const colour=['#94bdd9','#ec8c55','#d9e5ff','#ffd847'][rank]
 const cut=['#577594','#9d4436','#5c79ad','#bf6821'][rank]
 return <svg width="66" height="72" viewBox="0 0 66 72" aria-hidden="true" fill="none">
  <path d="M17 28 4 64l13-4 7 10 8-25 10 25 7-10 13 4-14-36Z" stroke="#192351" strokeWidth="4" fill="#f12541" strokeLinejoin="round"/>
  <path d="M13 57 23 29m28 28L40 29" stroke="#ffdc64" strokeWidth="3"/>
  <circle cx="33" cy="31" r="28" fill={cut} stroke="#192351" strokeWidth="4"/>
  <circle cx="33" cy="29.5" r="25.5" fill={colour}/>
  <circle cx="33" cy="29.5" r="21" stroke={cut} strokeWidth="3"/>
  <path d="M12 19c6-10 14-13 23-13" stroke="#fff" strokeWidth="3.3" strokeLinecap="round"/>
  <g fill={cut}>
   <ellipse cx="20.6" cy="24.3" rx="3.7" ry="4.9" transform="rotate(-26 21 24)"/>
   <ellipse cx="32.5" cy="19.6" rx="4.25" ry="5.04"/>
   <ellipse cx="45.3" cy="24.4" rx="3.7" ry="4.9" transform="rotate(26 45 24)"/>
   <path d="M23.8 34c3.5-6.6 7.8-8.3 12.1-6.5 3.8 1.6 9.8 8.9 7.2 12.9-2.4 3.6-6.9-.4-10-.5-4.5 0-6.4 3.2-10 .9-2.2-1.4-.8-4.6.7-6.8Z"/>
  </g>
 </svg>
}

const quantity=(n:number,label:string)=><div><b>{n}</b>{label}{n===1?'':'s'}</div>
function Classification({drivers,complete}:{drivers:Finisher[];complete:boolean}){
 return <ol className="cp-order" aria-label="Finishing order" aria-live="polite" aria-busy={!complete}>
  {drivers.map(({id,rider,model,time:seconds},i)=>
   <li key={id} data-player={!id} data-rank={seconds?i+1:0} style={theme(rider+1)}>
    <b>{seconds?i+1:'–'}</b>
    <span className="cp-mug"><Portrait index={rider}/></span>
    <strong>{cast[rider]}{!id&&<i>You</i>}</strong>
    <span className="cp-machine">{machines[model].name}</span>
    <span className="cp-clock">{seconds?stopwatch(seconds):complete?'DNF':'Racing'}</span>
   </li>)}
 </ol>
}

export const Timing:typeof Results=({launch,result,replay,before})=>{
 const [details,setDetails]=useState(false)
 const k=result.kingdom!
 const order=!launch.trial?k.order:undefined
 const old=before?.results[launch.level]?.time
 const delta=old?result.time-old:undefined
 const rival=k.ahead&&cast[gridRider(launch.rider||0,k.ahead.id,launch.vehicle)]
 const fastest=k.laps.indexOf(Math.min(...k.laps))
 const awarded=['Finish','Bronze','Silver','Gold'][result.medal]
 const versus=k.ahead?.gap
 const medals=['Bronze','Silver','Gold']
 return <div className="cp-sheet" data-board={!!order}>
  {order&&<button type="button" className="cp-toggle" onClick={()=>setDetails(open=>!open)}>
   {details?'Standings':'Race stats'}
   <svg viewBox="0 0 16 16" aria-hidden="true"><path d={details?'M10 3 5 8l5 5':'M6 3l5 5-5 5'} fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
  </button>}
  <div className="ar-finish" data-rank={result.medal}>
   <Rosette rank={result.medal}/>
   <b>{awarded}</b>
   <time>{order?stopwatch(result.time):time(result.time)}</time>
   <strong>{launch.trial?'Gold '+targetLabels[2]:'#'+result.place+' / 6'}</strong>
  </div>
  <div className="cp-margin">
   {replay?<span>Replay</span>:delta==null?<span>First finish</span>:Math.abs(delta)<.0005?<span>Matched best</span>:
    <span>{delta<0?'New best · −':'+'}{Math.abs(delta).toFixed(3)} s{delta>0?' vs best':''}</span>}
   {k.lead!=null&&k.lead<20&&<span>{winningMargin(k.lead)}</span>}
   {versus!=null&&<span>{versus<.0005?'Under 0.001':versus.toFixed(3)} s behind {rival}</span>}
   {launch.trial&&result.medal<3&&<span>{medals[result.medal]} at {time(targets[result.medal])}</span>}
  </div>
  {order&&!details&&<Classification drivers={order} complete={!!k.classified}/>}
  <div className="cp-race-stats" hidden={!!order&&!details}>
  <div className="cp-splits">{k.laps.map((n,i)=><div key={i} data-best={i===fastest}>
    Lap {i+1} {i===fastest&&<i>Best</i>}<strong>{time(n)}</strong>
   </div>)}</div>
  <div className="cp-tally">
   {quantity(k.boosts,'Drift boost')}{quantity(k.rings,'Air ring')}{quantity(k.highs,'Sky landing')}
  </div>
  </div>
 </div>
}
