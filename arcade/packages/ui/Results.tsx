import {chapters} from '../last-lantern/chapters'
import {dogs,target as goal} from '../long-dog-grand-prix/grid'
import {time,code} from '../platform/math'
import type {Launch,RecordBook,Result} from '../platform/types'
import {Medals} from './TitleTools'

import './results.css'

type Props={
  launch:Launch;result:Result;replay:boolean;before?:RecordBook

}

function target(launch:Launch,result:Result){
  if(launch.id!=='last-lantern'||result.medal===0||result.medal===3)return
  const cutoff=chapters[launch.level].par
  if(!result.memory&&result.time>cutoff)return 'Find the crane and finish by '+time(cutoff)+' for Gold'
  return result.memory?'Finish by '+time(cutoff)+' for Gold':'Find the crane for Gold'
}
function comparison(launch:Launch,result:Result,prior?:Result){
  if(!prior||!result.medal)return
  const previous=launch.trial?prior.trialTime:prior.time
  if(previous&&previous>result.time+.005)return 'Personal best · '+(previous-result.time).toFixed(2)+' s faster'
  if(launch.trial&&!previous)return 'First trial complete'
  if(launch.id==='last-lantern'&&result.memory&&!prior.memory)return 'New memory'
}
export function Results({result,launch,replay,before}:Props){
  const medal=['','Bronze','Silver','Gold'][result.medal]
  if(launch.id==='long-dog-grand-prix'){
    const r=before?.results[launch.level]
    const best=launch.trial?r?.trialTime:r?.trialOnly?undefined:r?.time
    const delta=best?result.time-best:undefined
    return <>
     <div className="ar-finish" data-rank={result.medal}><b>{medal}</b><b>{time(result.time)}</b>
     <b>{launch.trial?'Gold '+time(goal(launch.level)):'#'+result.place+' / 6'}</b></div>
     {!replay&&<p>{delta==null?'First finish':(delta<0?'Personal best · −':'+')+Math.abs(delta).toFixed(3)+' s vs best'}</p>}
     {result.table&&<div className="dog-table"><b>{launch.level%4===3?'Final standings':'Cup · Race '+(launch.level%4+1)+' / 4'}</b>
      {result.table.map((s,i)=><div data-you={s.id===0} key={s.id}><span>{i+1}. {dogs[(launch.vehicle+[0,1,2,4,7,9][s.id])%dogs.length][0]} {s.id===0?'(you)':''}</span><span>{s.points} {s.points===1?"pt":"pts"}</span></div>)}</div>}
    </>
  }
  const record=!replay&&comparison(launch,result,before?.results[launch.level])
  const next=target(launch,result)
  return <>
    <div className="ar-finish" data-rank={result.medal}>
      {medal&&<b><Medals n={result.medal}/>{medal}</b>}
      <b>{time(result.time)}</b>
      <b>{result.score.toLocaleString('en-US')} pts</b>
    </div>
    {(record||next)&&<div className="ar-personal">{record&&<strong>{record}</strong>}{next&&<span>{next}</span>}</div>}
  </>
}

// A folded counterpart to the collectible on the roof. Facets follow the
// central spine through both wings, with a separate crease along the neck.
function Crane(){
  return <svg className="ll-fold" viewBox="0 0 320 186" fill="none" aria-hidden="true">
    <defs>
      <linearGradient id="wing" x1="0" y1="0" x2=".46" y2="1">
        <stop stopColor="#fffdda"/><stop offset=".51" stopColor="#ffdd8e"/><stop offset="1" stopColor="#dc743e"/>
      </linearGradient>
      <linearGradient id="paper" x1="0" y1="0" x2=".89" y2=".68">
        <stop stopColor="#c0834c"/><stop offset=".49" stopColor="#ffe091"/><stop offset="1" stopColor="#fff7c9"/>
      </linearGradient>
    </defs>
    <g opacity=".85" stroke="#ffcf82" strokeWidth=".75">
      <circle cx="157" cy="96" r="78" strokeDasharray="151 18 37 22 194 14"/>
      <circle cx="157" cy="96" r="72" opacity=".45"/>
      <path d="m234 53 3 7 7 3-7 3-3 7-3-7-7-3 7-3Z M89 147l2 5 5 2-5 2-2 5-2-5-5-2 5-2Z"/>
    </g>
    <path d="M174 132 111 7l39 27 39 81Z" fill="url(#wing)"/>
    <path d="m111 7 42 107 21 18Z" fill="#ac5738"/>
    <path d="M184 125 266 63l35 23-37-11-49 66-52 8Z" fill="url(#paper)"/>
    <path d="m264 75 2-12 35 23Z" fill="#e69255"/>
    <path d="m266 63-85 66 17 4Z" fill="#e8a254"/>
    <path d="M177 143 20 118l109 1 16-33Z" fill="url(#wing)"/>
    <path d="m20 118 125-32-17 35Z" fill="url(#paper)"/>
    <path d="m104 131 79-38 35 36-37 31Z" fill="url(#paper)"/>
    <path d="m185 106-4 54-43-22Z" fill="#c47238"/>
    <path d="m185 106-4 54 37-31Z" fill="#ffdf81"/>
    <path d="M183 132 41 34l98 16 48 57Z" fill="url(#wing)"/>
    <path d="M41 34 145 99l38 33Z" fill="#ffe6a3"/>
    <path d="m41 34 98 16 48 57Z" fill="url(#paper)"/>
    <path d="M41 34l98 16 48 57-4 25Z" stroke="#fff2bd" strokeLinejoin="round"/>
    <path d="m146 103 37 29m0 0-2 28m5-45 78-48" stroke="#fcce75" strokeWidth=".85"/>
  </svg>
}

export function Keepsake({launch,result,replay}:Props){
  if(!result.medal||replay)return null
  const level=launch.level
  if(launch.id==='last-lantern'){
    if(!result.memory)return null
    return <aside className="ar-extra ll-memory">
      <Crane/>
      <div>
        <div className="ar-kicker">Memory {code(level)} / 12</div>
        <p>{chapters[level].memory}</p>
      </div>
    </aside>
  }
}
