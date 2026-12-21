import {catalogue,counters,heroes,type Hero} from '../../packages/cell-sentinels/content'
import {bankUnit,schedule} from '../../packages/cell-sentinels/bank'
import {castError,heatSink} from '../../packages/cell-sentinels/commands'
import {firstGap} from '../../packages/cell-sentinels/forecast'
import type {Desk,Panel} from '../../packages/cell-sentinels/desk'
import {waves} from '../../packages/cell-sentinels/waves'
import {ATP,Icon,Portrait,Model} from './Art'
import {Inspector,Tree} from './Inspector'
import {Placement} from './Placement'
import {Captain,Forecast,Guide,Recall} from './Tactics'

type Props={desk:Desk}
type WaveProps=Props&{gap:ReturnType<typeof firstGap>}
const titles:Record<Panel,string>={
  roster:'Sentinels',guide:'Field guide',unit:'Evolve',tree:'Evolution tree',
  forecast:'Wave forecast',recall:'Recall',captain:'Captain'
}
const intros:Record<number,string>={
  3:'Capsulo needs Peel. Try Rocco.',
  5:'Mimic needs Reveal. Aim Atlas at the lower lane.',
  7:'Hijack needs Extract. Try Raze.',
  9:'Boomi scrubs Sludge film before each hit.',
  11:'Wriggles has four segments. Each costs one heart.',
  13:'Prepare for the Prince. Bring all three counters up top.',
  15:'Peel the dome, Reveal the mask, then Extract the pilot.'
}
function castCost(d:Desk){
  if(!d.w.casts)return 'Free cast'
  if(heatSink(d.w))return 'Heat Sink'
  return d.w.heat===2&&d.w.wave<15?'+1 heat · locks next wave':'+1 heat'
}
function Top({desk:d,gap}:WaveProps){
  const w=d.w,n=w.wave
  const boss=w.enemies.find(e=>e.kind==='Prince')
  const hint=d.hint&&d.planning&&n===1
  const action=gap&&(gap.best.source?gap.best.hero+' #'+gap.best.source.id:gap.best.hero)+' · '+gap.best.cost+' ATP'
  const title=w.message&&w.messageUntil>w.anim?w.message:hint?'Drag a Sentinel to the mint ground beside a bend.':
    gap?gap.need+' needed '+(gap.lane==='upper'?'up top':'below')+' · '+action:
      d.planning&&intros[n]||waves[n-1].title
  return <header className="cs-top">
    <div className="cs-vitals">
      <span aria-label={w.hearts+' hearts'}><Icon name="heart" size={27}/>{w.hearts}{w.shield>0&&<small>+{w.shield}</small>}</span>
      <ATP value={w.wallet}/>
    </div>
    <div className="cs-meter" aria-label={'Wave '+n+' of 15'}>
      <span><span className="cs-word">Wave </span>{n}<small> / 15</small></span>
      <div aria-hidden="true">{waves.map((_,i)=><i key={i} data-progress={i<n-1?'done':i===n-1?'now':''}/>)}</div>
    </div>
    <div className="cs-status" role="status">
      {d.aiming?<span><strong>{castCost(d)}</strong> · {d.error||d.message}</span>:
       boss?<span><strong>Act {boss.act+1}</strong> · {['Dome','Mask','Pilot'][boss.act]} · {boss.protection??'Exposed'}</span>:
       <span>{title}</span>}
      {hint&&<button aria-label="Dismiss tip" onClick={()=>d.change({hint:false})}><Icon name="close" size={16}/></button>}
    </div>
    <button title="Undo planning action" aria-label="Undo" disabled={!d.battle.canUndo} onClick={()=>d.enqueue({type:'undo'})}><Icon name="undo"/></button>
    <button title="Field guide" aria-label="Field guide" aria-pressed={d.panel==='guide'} onClick={()=>d.show(d.panel==='guide'?'roster':'guide')}><Icon name="guide"/></button>
  </header>
}

function Roster({desk:d}:Props){
  const placing=d.intent?.kind==='place'?d.intent.hero:undefined
  const choice=placing&&catalogue[placing]
  const bank=placing==='Mito'?schedule(d.w):undefined
  const estimate=bank&&choice?bank.gross-choice.price:0
  return <div className="cs-roster">
    <div className="cs-cards">
      {heroes.map((hero:Hero)=>{
        const card=catalogue[hero]
        const held=card.unique&&bankUnit(d.w)
        const short=card.price>d.w.wallet
        return <button type="button" key={hero} className="cs-card" aria-pressed={placing===hero}
          data-poor={short||!!held} data-cs-hero={hero} title={hero+' · '+card.basic}
          aria-label={hero+', '+card.role+', '+(held?'already deployed':card.price+' ATP'+(short?', insufficient ATP':''))}
          onClick={e=>{if(!e.detail)d.choose(hero)}}>
          <Portrait hero={hero}/><b>{hero}</b>
          {held?<small>In play</small>:<ATP value={card.price}/>}
        </button>
      })}
    </div>
    <div className="cs-about">
      {placing&&choice?<><Model hero={placing} build={[0,0,0]}/><div><h3>{placing} · {choice.role}</h3><p>{choice.basic}</p></div></>:
        <><Portrait kind={waves[d.w.wave-1].spawns[0].kind}/><div><h3>{waves[d.w.wave-1].title}</h3>
          <p>{d.planning?'Pick a Sentinel or inspect the forecast to plan your defence.':'You can place and evolve Sentinels while the wave is running.'}</p></div></>}
    </div>
    <div className="cs-tray-foot">
      {choice?<><div><b>{d.error||choice.role+' · '+choice.price+' ATP'}</b>
        <span>{!d.error&&d.message.startsWith('No ')?d.message:bank?bank.cyclesLeft+' clears · '+(estimate>=0?'+':'')+estimate+' net':
          choice.reach?'Reach '+choice.reach+(d.error?'':' · '+d.message):'One per run'}</span></div>
        {!d.adjusting&&<button className="cs-btn" onClick={d.leave}>Cancel</button>}</>:
        <><strong>{d.w.units.length} deployed</strong><span>{d.planning?'Planning':'In battle'}</span></>}
    </div>
  </div>
}

function PanelBody({desk:d}:Props){
  if(d.touch&&d.adjusting&&d.intent?.kind==='place')return <Placement desk={d} hero={d.intent.hero}/>
  switch(d.panel){
    case 'tree':return <Tree desk={d}/>
    case 'unit':return d.selected?<Inspector desk={d} u={d.selected}/>:<Roster desk={d}/>
    case 'captain':return <Captain desk={d}/>
    case 'forecast':return <Forecast desk={d}/>
    case 'guide':return <Guide desk={d}/>
    case 'recall':return <Recall desk={d}/>
    default:return <Roster desk={d}/>
  }
}

function Adjust({desk:d}:Props){
  const cast=d.aiming
  const label=cast?castCost(d):d.message
  return <div className="cs-adjust">
    <button className="cs-btn" onClick={d.leave}>Cancel</button>
    <span className="cs-note" role="status">{cast&&d.captain?catalogue[d.captain.hero].captain+' · ':''}{d.error||label}</span>
    {d.touch&&(!cast||d.aimArea)&&<div className="cs-nudge">
      <button aria-label="Nudge left" onClick={()=>d.nudge(-2,0)}><Icon name="back"/></button>
      <button aria-label="Nudge up" onClick={()=>d.nudge(0,-2)}><Icon name="up"/></button>
      <button aria-label="Nudge down" onClick={()=>d.nudge(0,2)}><Icon name="down"/></button>
      <button aria-label="Nudge right" onClick={()=>d.nudge(2,0)}><Icon name="next"/></button>
    </div>}
    <button className="cs-btn cs-go" disabled={!!d.error} onClick={d.confirm}><Icon name="check"/>{cast?(d.w.casts&&!heatSink(d.w)?'Cast +1 heat':'Cast'):d.intent?.kind==='place'?'Place':'Confirm'}</button>
  </div>
}

function Controls({desk:d,gap}:WaveProps){
  const w=d.w,cap=d.captain,plan=d.planning
  const spell=cap&&catalogue[cap.hero].captain
  const cd=Math.ceil(4-w.time+w.castAt)
  const why=cap&&!plan?castError(w,cap,w.casts===1):''
  const title=plan?cap?.hero??'Choose':why==='Recovering'?cd+' s':why||spell||'None'
  const types=[...new Set(waves[w.wave-1].spawns.map(s=>s.kind))].sort((a,b)=>Number(['Capsulo','Mimic','Hijack','Prince'].includes(b))-Number(['Capsulo','Mimic','Hijack','Prince'].includes(a)))
  const charges=w.recall.reduce((a,g)=>a+g.charges,0)
  const learned=counters.filter(x=>w.available[x]).length
  const remaining=w.enemies.length+w.queue.length
  return <>
    <button className="cs-forecast" aria-label="Wave forecast" aria-pressed={d.panel==='forecast'} data-warning={!!gap} onClick={()=>d.show(d.panel==='forecast'?'roster':'forecast')}>
      <Icon name={gap?.need??'wave'} size={24}/><span><b>Forecast</b><small>{gap?'! '+gap.need:plan?'Wave '+w.wave:remaining+' left'}</small></span>
      <span className="cs-foes">{types.slice(0,3).map(k=><Portrait kind={k} key={k}/>)}</span><Icon name="next" size={16}/>
    </button>
    <button className="cs-cap" aria-label={plan?'Choose captain':spell||'Captain'} aria-pressed={d.panel==='captain'}
      onClick={()=>{
        if(plan||why||!cap)d.show(d.panel==='captain'?'roster':'captain')
        else{d.show('captain');d.startIntent('cast')}
      }}>
      {cap?<Portrait hero={cap.hero}/>:<Icon name="crown" size={25}/>}
      <span><b>{plan?'Captain':!why?'Cast':'Captain'}</b><small>{w.locked?'Cooling':title}</small></span>
      <span className="cs-heat" aria-label={w.heat+' heat'}>{[1,2,3].map(i=><i key={i} data-hot={i<=w.heat}/>)}</span>
    </button>
    <button className="cs-recall" aria-pressed={d.panel==='recall'} aria-label="Recall" onClick={()=>d.show(d.panel==='recall'?'roster':'recall')}>
      <Icon name="ghost" size={25}/><span><b>Recall</b><small>{w.recall.length?charges+' left':learned?'Set gate':'Unlearned'}</small></span>
      {plan&&!!learned&&!w.recall.length&&<i/>}
    </button>
    <div className="cs-spacer"/>
    <button className="cs-speed" aria-label={'Speed '+d.speed+'×'} onClick={()=>d.toggleSpeed()}><Icon name="speed"/><b>{d.speed}×</b></button>
    {plan?<button className="cs-go" aria-label={'Start wave '+w.wave} onClick={()=>d.enqueue({type:'launch'})}>
      <Icon name="launch"/><b>Start<span className="cs-word"> wave</span> {w.wave}</b>
    </button>:<span className="cs-live"><Icon name="wave"/><span><b>Wave {w.wave}</b><small>{remaining} left</small></span></span>}
  </>
}

export function Board({desk:d}:Props){
  const gap=firstGap(d.w)
  const roster=d.panel==='roster',browse=d.panel==='unit'||roster
  const precise=d.touch&&d.adjusting&&d.intent?.kind==='place'
  const close=()=>d.show(d.panel==='tree'&&d.selected?'unit':'roster')
  const context=!!d.intent&&(d.adjusting||d.aiming||d.intent.kind!=='place')
  return <div className="cs-hud">
    <Top desk={d} gap={gap}/>
    <aside className="cs-panel" aria-label={titles[d.panel]} data-tab={d.panel}>
      <div className="cs-section">
        {!roster&&<button data-close aria-label="Back" onClick={close}><Icon name="back"/></button>}
        <h2>{precise?'Placement':titles[d.panel]}</h2>
        {roster&&!d.adjusting&&d.intent?.kind==='place'&&<button className="cs-compact-cancel" onClick={d.leave}>Cancel</button>}
        {browse?<button className="cs-open-tree" aria-label="Evolution tree" onClick={()=>d.show('tree')}><Icon name="tree" size={19}/><span>Tree</span></button>:
        <button data-close aria-label="Close panel" onClick={()=>d.show('roster')}><Icon name="close"/></button>}
      </div>
      <PanelBody key={d.panel+'-'+d.selection} desk={d}/>
    </aside>
    <footer className="cs-bar">{context?<Adjust desk={d}/>:<Controls desk={d} gap={gap}/>}</footer>
    <span className="cs-reader" aria-live="polite">{d.previewText}</span>
  </div>
}
