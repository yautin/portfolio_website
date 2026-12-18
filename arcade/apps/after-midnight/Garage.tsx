import {useEffect,useState,useRef,useEffectEvent} from 'react'
import {time,code} from '../../packages/platform/math'
import {completed,unlocked,firstOpen} from '../../packages/platform/book'
import {courses,models,finishes,distance} from '../../packages/after-midnight/routes'
import {Sheet} from '../../packages/ui/Settings'
import {Icon} from '../../packages/ui/Icons'
import {TitleTools,KeyGuide,Medals,type TitleProps} from '../../packages/ui/TitleTools'
import {MidnightMark} from '../../packages/ui/Marks'
import './garage.css'

const carLocks=[0,3,6]
const paintLocks=[0,1,2,4,7,10]
const routeNames={run:'Signal run',drift:'Drift',sprint:'Sprint',finale:'Finale'}
type Preview='starting'|'ready'|'unsupported'|'failed'
function Display({vehicle,paint,reduce,status,setStatus}:{
  vehicle:number;paint:number;reduce:boolean;status:Preview;setStatus:(value:Preview)=>void
}){
  const view=useRef<HTMLDivElement>(null)
  const adapter=useRef<{changePaint:(n:number)=>void}|null>(null)
  const current=useEffectEvent(()=>paint)
  useEffect(()=>{
    const controller=new AbortController()
    const host=view.current!
    const {signal}=controller
    host.addEventListener('webglcontextlost',e=>{
      e.preventDefault()
      setStatus('failed')
      controller.abort()
      adapter.current=null
    },{signal,capture:true})
    import('../../packages/after-midnight/turntable')
      .then(async module=>{
        if(signal.aborted)return
        const api=await module.turntable(host,vehicle,current(),reduce,signal)
        if(signal.aborted)return
        adapter.current=api
        api.changePaint(current())
        setStatus('ready')
      })
      .catch(err=>{
        if(!signal.aborted)setStatus(err?.name==='NotSupportedError'?'unsupported':'failed')
      })
    return ()=>{controller.abort();adapter.current=null}
  },[vehicle,reduce,setStatus])
  useEffect(()=>{adapter.current?.changePaint(paint)},[paint])
  return <div className={'am-display '+status} tabIndex={status==='ready'?0:-1} ref={view}
    aria-label={status==='ready'?models[vehicle].name+' in '+finishes[paint].name+'. Drag or use left and right arrows to rotate the car.':'A car above the harbour'} role="img"/>
}
export default function Garage(props:TitleProps){
  const {game,last,profile,prefs,enter,book}=props
  const [selected,select]=useState(last?.level)
  const level=selected!==undefined&&unlocked(book,selected)?selected:firstOpen(game.id,book)
  const [preview,status]=useState<Preview>('starting')
  const [attempt,remount]=useState(0)
  const failed=preview==='unsupported'||preview==='failed'
  const retry=()=>{status('starting');remount(n=>n+1)}
  const [vehicle,choose]=useState(last?.vehicle??0)
  const [paint,color]=useState(last?.paint??0)
  const [ghost,giveGhost]=useState(last?.ghost??true)
  const [sheet,show]=useState<'route'|'guide'|null>(null)
  const route=courses[level]
  const best=book.results[level]
  const won=completed(book)
  const lock=Math.max(carLocks[vehicle],paintLocks[paint])
  const locked=lock>won
  const go=()=>enter({id:game.id,level,vehicle,paint,trial:false,ghost,profile,generation:book.reset})
  const objective=game.levels[level]
  const pick=(i:number)=>{select(i);show(null)}
  const score=(value:number)=>route.target?value.toLocaleString('en-US')+' pts':time(value)
  const reset=()=>{choose(0);color(0)}
  return <div className="am-garage">
    <TitleTools {...props}/>
    <Display key={attempt} vehicle={vehicle} paint={paint} reduce={prefs.reduce} status={preview} setStatus={status}/>
    <div className="am-fade"/>
    <div className="am-program">
      <h1><MidnightMark/></h1>
      <div className="am-event">
        <div className="ar-kicker"><Icon name="wave" size={17}/> {objective.area} · {routeNames[route.kind]} · {(distance(route)/1000).toFixed(1)} km</div>
        <h2>{route.name}</h2>
        <p>{objective.goal}</p>
        {best&&<div className="am-best"><Medals n={best.medal}/> Best {score(route.target?best.score:best.time)}</div>}
      </div>
      <div className="am-decide">
        <button className="ar-primary" onClick={failed?retry:locked?reset:go}>
          <Icon name={failed||locked?'retry':'play'} size={17}/>{failed?'Retry 3D':locked?'Use starter car':'Start event'}
        </button>
        <button className="ar-secondary" onClick={()=>show('route')}>Events <span>{code(level)} / 10</span></button>
      </div>
      <div className="am-sub">
        <button className="ar-text" onClick={()=>show('guide')}><Icon name="pad" size={20}/> How to play</button>
        {!failed&&<label><input type="checkbox" checked={ghost} onChange={e=>giveGhost(e.target.checked)}/> Personal ghost</label>}
      </div>
    </div>
    {failed?<div className="am-chassis am-unsupported" role="status">
      {preview==='unsupported'?<>
        <strong>Driving requires WebGL 2</strong>
        <span>Enable graphics acceleration or return to the arcade to play The Last Lantern.</span>
      </>:<>
        <strong>The garage couldn’t load</strong>
        <span>Check your connection and try again.</span>
      </>}
    </div>:<div className="am-chassis">
      <div className="am-swap">
        <button className="ar-icon" aria-label="Previous car" onClick={()=>{status('starting');choose((vehicle+2)%3)}}><Icon name="left"/></button>
        <div aria-live="polite">
          <small>{models[vehicle].type}</small>
          <b>{models[vehicle].name}</b>
        </div>
        <button className="ar-icon" aria-label="Next car" onClick={()=>{status('starting');choose((vehicle+1)%3)}}><Icon name="right"/></button>
      </div>
      <div className="am-swatches" role="group" aria-label="Body colour">
        {finishes.map(({hex,name},i)=>
          <button key={name} aria-label={name+(paintLocks[i]>won?' · locked':'')} title={name}
            aria-pressed={i===paint} onClick={()=>color(i)}>
            <i style={{backgroundColor:hex}}>{paintLocks[i]>won&&<Icon name="lock" size={13}/>}</i>
          </button>)}
      </div>
      <p aria-live="polite">{preview==='starting'?'Preparing the garage…':locked?'Win '+lock+' event'+(lock===1?'':'s')+' to unlock':finishes[paint].name+' · Drag car to rotate'}</p>
    </div>}
    {sheet==='route'&&<Sheet close={()=>show(null)} title="Events">
      <p className="ar-help">Win an event to open the next one. The Kite S unlocks after three wins and the Tempest after six.</p>
      <div className="am-list">{courses.map((r,i)=>{
        const available=unlocked(book,i)
        return <button key={r.name} disabled={!available} aria-pressed={i===level} onClick={()=>pick(i)}>
          <span>{code(i)}</span><span><b>{r.name}</b><small>{game.levels[i].area} · {routeNames[r.kind]}</small></span>
          {!available?<Icon name="lock" size={17}/>:book.results[i]?<Medals n={book.results[i].medal}/>:<Icon name="next" size={18}/>}
        </button>
      })}</div>
    </Sheet>}
    {sheet==='guide'&&<Sheet close={()=>show(null)} title="How to play">
      <p>{route.narrative}</p>
      <KeyGuide game={game} prefs={prefs}/>
      <div className="am-instructions">
        <p>{prefs.throttle?'Auto-accelerate is on. Brake before sharp bends.':'Accelerate down the straights. Ease off before sharp bends.'} Aim between the gold posts to catch signals and charge boost.</p>
        <p>Hold the handbrake while turning. Release and steer back to catch the tail. Switch sides before the link bar drains to raise your multiplier and bring in the lead synth.</p>
        <p>Near misses add charge. Spend it on straight sections. A hit breaks the chain. Your fastest completed run becomes a local ghost.</p>
        <p>Pause with Esc, P or the pause button. Change bindings and assists in Settings.</p>
      </div>
      <h3>{route.name}</h3>
      <div className="am-medal-row"><span>Bronze <b>{score(route.target||route.cutoff)}</b></span><span>Silver <b>{score(route.silver)}</b></span><span>Gold <b>{score(route.gold)}</b></span></div>
    </Sheet>}
  </div>
}
