import {catalogue,counters,kinds,type Counter} from '../../packages/cell-sentinels/content'
import {castError,heatSink} from '../../packages/cell-sentinels/commands'
import type {Desk} from '../../packages/cell-sentinels/desk'
import {forecast,needs,response,condition} from '../../packages/cell-sentinels/forecast'
import {lanes,type Lane} from '../../packages/cell-sentinels/geometry'
import {families,foes,waves} from '../../packages/cell-sentinels/waves'
import {Icon,Portrait,ATP} from './Art'

type Props={desk:Desk}
const names={upper:'Upper',lower:'Lower'}
const rules={
  Peel:'Crack the dome.',
  Reveal:'Tear away the mask.',
  Extract:'Free the courier.'
}
function CounterPlan({desk:d,lane,need,n}:Props&{lane:Lane;need:Counter;n:number}){
  const {covers,best,gate,direct}=response(d.w,lane,need)
  function option({source,hero,path,tier,cost,condition:rule}:typeof best){
    const label=hero+(source?' #'+source.id:'')+(path!==undefined?' · '+catalogue[hero].paths[path].name+' '+tier:'')
    return <div>
      <button className="cs-btn" onClick={()=>{
        if(!source){d.choose(hero);return}
        d.select(source)
        if(path!==undefined)d.change({picked:path})
      }}>{label}<ATP value={cost}/></button>
      {rule&&<small>{rule}</small>}
      {cost>d.w.wallet&&<small>Need {cost-d.w.wallet} more ATP</small>}
    </div>
  }
  return <div className="cs-counter">
    <span><Icon name={need} size={17}/> <b>{need}</b> · {rules[need]}</span>
    {gate&&n===d.w.wave&&<p>Recall · {gate.charges} charges{n===15?' for escorts':''}</p>}
    {covers.length?<div className="cs-row">{covers.map(u=>{
      const extra=condition(u.hero,need,u.build)
      return <button key={u.id} className="cs-btn" onClick={()=>d.select(u)}>
        {u.hero} #{u.id}{extra?' · '+extra:''}<Icon name="aim" size={16}/></button>
    })}</div>:<>
      <p>No Sentinel covers this route.</p>
      {option(best)}
      {direct&&option(direct)}
    </>}
  </div>
}

export function Forecast({desk:d}:Props){
  const w=d.w
  return <div className="cs-scroll cs-plans">
    {w.leak&&<p className="cs-warning">Last leak · {w.leak}</p>}
    {waves.slice(w.wave-1,w.wave+2).map(({title},i)=>{
      const n=w.wave+i
      return <section key={n}>
        <h3>{n} · {title}</h3>
        {n===15&&<p>The Prince takes the upper route. Remove one defence each act. Recall works on escorts only.</p>}
        {lanes.map(lane=>{
          const list=forecast(n,lane)
          return <div className="cs-route" key={lane}>
            <b><Icon name={lane==='upper'?'up':'down'} size={16}/> {names[lane]}</b>
            <div className="cs-counts">{!list.length?'Clear':list.map(({kind,count,need})=>
              <span key={kind} title={foes[kind].hint}>
                <Portrait kind={kind}/>{kind} ×{count}{need&&<Icon name={need} size={14}/>}
              </span>)}
            </div>
            {needs(n,lane).map(need=><CounterPlan key={need} desk={d} need={need} n={n} lane={lane}/>)}
          </div>
        })}
      </section>
    })}
    <button className="cs-btn" onClick={()=>d.show('guide')}><Icon name="guide"/>Invader guide</button>
  </div>
}

export function Recall({desk:d}:Props){
  const w=d.w,extra=w.units.some(u=>u.stats.secondGate)
  return <div className="cs-scroll">
    <p>Use a counter once to remember it. Next wave, set a ghost at one gate. It opens matching invaders without dealing damage.</p>
    {counters.map(counter=>{
      const hero=w.available[counter]
      const kind=families[counter]
      return <section className="cs-memory" key={counter}>
        <div className="cs-identity">
          {hero?<Portrait hero={hero}/>:<Portrait kind={kind}/>}
          <div><h3><Icon name={counter}/> {counter}</h3><p>{hero?hero+' opens '+kind:w.learned[counter]?'Ready next wave':'Use on '+kind+' to learn'}</p></div>
        </div>
        {hero&&<div className="cs-row">
          {lanes.map(lane=>{
            const gate=w.recall.find(g=>g.lane===lane&&g.counter===counter)
            const second=!!(extra&&w.recall[0]&&w.recall[0].counter!==counter&&w.recall[0].lane!==lane)
            const count=forecast(w.wave,lane).find(t=>t.kind===kind)?.count??0
            return <button key={lane} className="cs-btn" aria-pressed={!!gate} disabled={!d.planning}
              onClick={()=>d.enqueue({type:'recall',lane,second,counter:gate?undefined:counter})}>
              {gate?<Icon name="check" size={16}/>:<Icon name={lane==='upper'?'up':'down'} size={16}/>}
              {names[lane]} · {gate?gate.charges+' left':count+' in'}
            </button>
          })}
        </div>}
      </section>
    })}
    <p>Gates refill at launch. Each opening costs one charge. The Prince ignores ghosts.</p>
    <p>{extra?'The Archivist can set a different memory on the other route.':'Choose a new route or memory to replace the old one.'}</p>
    <small>{w.intercepts} openings this run</small>
  </div>
}

export function Captain({desk:d}:Props){
  const w=d.w,cap=d.captain
  const candidates=w.units.filter(u=>u.hero!=='Mito')
  const blocked=cap?castError(w,cap,w.casts===1):''
  return <div className="cs-scroll">
    {cap&&<div className="cs-identity">
      <Portrait hero={cap.hero}/>
      <div><h3>{catalogue[cap.hero].captain}</h3><p>{cap.hero} #{cap.id} · {w.heat}/3 heat</p></div>
    </div>}
    {cap&&<p>{catalogue[cap.hero].action}</p>}
    {d.planning?<div className="cs-squad">
      {!candidates.length?<p>Place a fighter to choose a captain.</p>:candidates.map(u=>
        <button key={u.id} className="cs-btn" aria-pressed={w.captain===u.id} onClick={()=>d.enqueue({type:'captain',id:u.id})}>
          <Portrait hero={u.hero}/><span><b>{u.hero} #{u.id}</b><small>{catalogue[u.hero].captain}</small></span>
          {w.captain===u.id&&<Icon name="crown"/>}
        </button>)}
    </div>:d.aiming?<p className="cs-warning">Time held. {d.aimArea?'Aim on the vessel. ':''}{d.error||'Confirm below to cast.'}</p>:
      cap?<button className="cs-btn cs-go" disabled={!!blocked} onClick={()=>d.startIntent('cast')}>{blocked||'Aim '+catalogue[cap.hero].captain}</button>:
      <p>Choose a captain between waves.</p>}
    {w.locked&&<p className="cs-warning">Cooling this wave. Heat resets at the end.</p>}
    <h3>Heat</h3>
    <p>The first cast is free. After 4 seconds, a second adds one heat. At three, your captain sits out the next wave.</p>
    <p>{heatSink(w)?'Heat Sink will absorb the next heat. ':''}Skip a second cast to cool down. Cancel an aim for free.</p>
  </div>
}

export function Guide({desk:d}:Props){
  return <div className="cs-scroll cs-guide">
    <h3>Protect the heart</h3>
    <p>Choose a Sentinel, then drag or tap on mint ground. Keep the small base off the vessel. The larger ring shows reach. Bright strips show where attacks land.</p>
    <p>On touch, lift and drag the close-up to adjust, then press Place. Tap a Sentinel to change its orders or compare upgrades. Dashes show new range. Gold marks new coverage.</p>
    <h3>Spend ATP</h3>
    <p>Clear a wave for 120 ATP, up to wave 14. Buy and evolve during battle. In planning, undo changes or sell fighters for 80% of their cost. Only Mito can move.</p>
    <button className="cs-btn" onClick={()=>d.show('tree')}><Icon name="tree"/>Browse evolutions</button>
    <h3>Special actions</h3>
    <p>Pick a captain between waves and tap their portrait during battle to aim. Open a defence to learn Recall. Set a memory between waves for three automatic openings.</p>
    <h3>Invaders</h3>
    <p>Small leaks cost one heart. Large ones cost two. If the Prince reaches the pump, the run ends.</p>
    {kinds.map(kind=><div key={kind} className="cs-identity"><Portrait kind={kind}/><div><b>{kind}</b><p>{foes[kind].hint}</p></div></div>)}
    <h3>Keyboard &amp; controller</h3>
    <p>Move with arrows, WASD, stick or D-pad. Hold Shift or Y for fine adjustments. Press X to switch between the board and controls.</p>
    <p>Space or A selects. C or B cancels. P or Start pauses. Escape backs out, then pauses. Open Settings while paused to remap keys or slow invaders with Assist.</p>
  </div>
}
