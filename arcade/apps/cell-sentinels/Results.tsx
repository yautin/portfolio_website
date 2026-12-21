import type {Launch,RecordBook,Result} from '../../packages/platform/types'
import {counters,type Counter} from '../../packages/cell-sentinels/content'
import type {CellLaunch} from '../../packages/cell-sentinels/desk'
import {Icon,Portrait} from './Art'

const response:Record<Counter,string>={
  Peel:'Put Rocco near the bend or give Gulp two Devourer upgrades.',
  Reveal:'Aim Atlas across the lane or place Vesper beside the fork.',
  Extract:'Send Raze or give Pip two Rescue upgrades.'
}

function Medal({rank}:{rank:number}){
  return <svg className="cs-medal" viewBox="0 0 82 96" role="presentation" aria-hidden="true" data-rank={rank}>
    <g stroke="#082230" strokeWidth="3" strokeLinejoin="round">
      <path fill="#41dcb6" d="M21 46 9 90l18-7 9 10 8-39m17-8 12 44-18-7-9 10-8-39"/>
      <path fill="currentColor" d="m41 3 10 4 11 1 6 9 8 7v11l3 10-6 9-4 10-11 4-8 6-10-2-11 2-8-6-10-4-4-10-5-9 3-10V24l8-7 6-9 11-1Z"/>
      <circle cx="41" cy="38" r="27" fill="#10394b" stroke="#fffaf0" strokeWidth="2.5"/>
      <path fill="#fb627b" d="M41 55C33 49 21 42 23 32q2-12 12-8 4 1 6 5 3-6 10-6 10 1 8 13-1 7-18 19Z"/>
    </g>
    <path d="M28 33q1-5 6-5" stroke="#fff" strokeLinecap="round" strokeWidth="3" fill="none"/>
  </svg>
}

/** The roster belongs to this run. Only time, points and the medal go to the book. */
export function Results({result,launch,before}:{result:Result;launch:Launch;before?:RecordBook}){
  const {w}=(launch as CellLaunch).desk
  const failure=w.failure
  if(failure){
    const tip=failure.protection?response[failure.protection]:failure.kind==='Prince'?
      'Focus heavy hitters on the upper route. Recall can handle the escorts.':
      'Cover the final bend with a second attacker. Set it to First to catch stragglers.'
    return <div className="cs-lesson">
      <Portrait kind={failure.kind}/>
      <div><b>On the {failure.lane} route</b><p>{tip}</p></div>
    </div>
  }
  const rank=result.medal
  const best=before?.results[0]
  const target=rank===1?'5 hearts for silver':rank===2?'10 hearts for gold':''
  return <>
    <div className="cs-outcome">
      <Medal rank={rank}/>
      <div>
        <b>{['','Bronze','Silver','Gold'][rank]} · {result.score.toLocaleString()} points</b>
        <p>{Math.floor(result.time/60)}m {Math.floor(result.time%60)}s in battle</p>
        {best&&result.score>best.score?<small>New best score</small>:target&&<small>{target}</small>}
      </div>
    </div>
    <div className="cs-roll" role="group" aria-label="Learned counters">
      {counters.map(counter=>{
        const hero=w.learned[counter]
        return hero&&<div key={counter}>
          <Portrait hero={hero}/>
          <div><b>{hero}</b><span><Icon name={counter} size={16}/>{counter}</span></div>
        </div>
      })}
    </div>
  </>
}
