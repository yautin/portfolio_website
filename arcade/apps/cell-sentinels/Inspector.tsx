import {useLayoutEffect,useRef,useState} from 'react'
import {catalogue,heroes,invested,paths,refund,type Build,type Path,type Stats} from '../../packages/cell-sentinels/content'
import {drawAmount,schedule,type Draw} from '../../packages/cell-sentinels/bank'
import {speedBonus} from '../../packages/cell-sentinels/combat'
import {findUnit,purchase} from '../../packages/cell-sentinels/commands'
import {linkable} from '../../packages/cell-sentinels/coverage'
import type {Desk} from '../../packages/cell-sentinels/desk'
import {policies,type Unit} from '../../packages/cell-sentinels/world'
import {ATP,Icon,Model} from './Art'

type Selection={desk:Desk;u:Unit}
function changes(a:Stats,b:Stats){
  const lines:string[]=[]
  if(b.reach!==a.reach)lines.push('+'+(b.reach-a.reach)+' reach')
  if(b.angle!==a.angle)lines.push(a.angle+'° → '+b.angle+'°')
  if(b.sight>a.sight)lines.push('Sight '+b.sight)
  if(b.targets>a.targets)lines.push(a.targets+' → '+b.targets+' targets')
  if(b.links>a.links)lines.push('Links '+a.links+' → '+b.links)
  if(b.pull>a.pull)lines.push('Pull '+b.pull)
  if(b.highGround>a.highGround)lines.push('Far arc '+b.highGround)
  if(b.cycle!==a.cycle)lines.push(a.cycle+' → '+b.cycle+' s')
  if(b.chain>a.chain)lines.push('Chain '+b.chain)
  if(b.sparks>a.sparks)lines.push(b.sparks+' sparks')
  if(b.pierce>a.pierce)lines.push('Pierce '+b.pierce)
  for(const kind of b.counters)if(!a.counters.includes(kind))lines.push('Adds '+kind)
  return lines.join(' · ')
}
function Vitals({desk:d,u}:Selection){
  const s=u.stats,tempo=speedBonus(d.w,u)
  const stats=[
    s.reach?'Reach '+s.reach:'',s.sight?'Sight '+s.sight:'',
    u.hero==='Atlas'?s.angle+'°':'',s.pull?'Pull '+s.pull:'',
    s.burst?'Burst '+s.burst:'',s.highGround?'Far arc '+s.highGround:'',
    s.cycle?Number((s.cycle/(1+tempo)).toFixed(2))+' s':'',
    s.targets>1?s.targets+' targets':'',s.pierce>1?'Pierce '+s.pierce:'',
    s.chain?'Chain '+s.chain:'',s.sparks?s.sparks+' sparks':'',
    s.tag?'Tag '+s.tag+' s':'',s.links?s.links+' links':'',...s.counters
  ].filter(Boolean)
  const support=u.hero==='Helio'||u.hero==='Pip'||u.hero==='Atlas'
  const i=d.hover
  const next=i!==undefined&&i!==d.picked?purchase(d.w,u,i):undefined
  if(next&&!next.lock)return <div className="cs-identity">
    <Model hero={u.hero} build={next.candidate}/>
    <div><b>{next.next.name}</b>
      <p>{changes(s,next.stats)||'Compare with '+u.hero+' #'+u.id}</p>
      <small>{next.balance<0?'Short by '+(-next.balance)+' ATP':next.balance+' ATP left'} · Select to evolve</small>
    </div>
  </div>
  return <div className="cs-identity">
    <Model hero={u.hero} build={u.build}/>
    <div>
      <h3>{u.hero} <small>#{u.id}</small>{d.w.captain===u.id&&<Icon name="crown" size={18}/>}</h3>
      {stats.length>0&&<p>{stats.join(' · ')}</p>}
      {u.hero==='Mito'?<small>{d.w.bank.paid} ATP paid · {d.w.bank.clears} clears</small>:
        <small>{support?u.assists+' assists':u.kills+' KOs'} · {u.opened} opened · {Math.floor(u.damage)} dmg</small>}
    </div>
  </div>
}

function Mito({desk:d,u}:Selection){
  const w=d.w,s=schedule(w,u)
  const methods:Draw[]=s.courier?s.courier>=3?['advance']:[]:s.vault>=3?['withdraw','side']:['withdraw']
  const names={withdraw:'Withdraw',advance:'Advance',side:'Side Pocket'}
  const remaining=s.courier?1:s.left
  return <div className="cs-bank">
    {!s.courier&&<div className="cs-wells" aria-label={w.bank.pearls+' wells filled'}>
      {[0,1,2,3].map(i=><i key={i} aria-label={!i&&w.bank.spent?'Spent':i<w.bank.pearls?'Filled':'Empty'}
        data-state={!i&&w.bank.spent?'spent':i<w.bank.pearls?'full':''}/>)}
      <b>{s.principal} ATP</b>{w.bank.spent&&<small>1 spent</small>}
    </div>}
    <p>{remaining<=s.cyclesLeft?s.courier?(w.bank.advanced?'Next paid clear skipped':s.next+' ATP per paid clear'):
      s.next+' ATP in '+remaining+(remaining===1?' clear':' clears'):s.principal?'Withdraw before the boss':'No further payouts'}</p>
    <small>{s.cyclesLeft} paid waves left{s.cyclesLeft>0?' · '+s.gross+' ATP projected':''}</small>
    {methods.length>0&&<div className="cs-row">{methods.map(method=>{
      const amount=drawAmount(w,method)
      return <button className="cs-btn" key={method} disabled={!amount} onClick={()=>d.enqueue({type:'draw',method})}>
        {names[method]}{!!amount&&<ATP value={amount}/>}
      </button>
    })}</div>}
  </div>
}

function Orders({desk:d,u}:Selection){
  const order=(kind:'aim'|'beacon'|'perch'|'patrol'|'link'|'move',label:string)=>
    <button className="cs-btn" aria-pressed={d.intent?.kind===kind} onClick={()=>d.startIntent(kind)}><Icon name="aim" size={16}/>{label}</button>
  const links=u.stats.links?linkable(d.w,u):[]
  return <>
    {u.hero==='Atlas'&&<p>Marks the strongest exposed foe.</p>}
    {u.stats.cycle>0&&u.hero!=='Atlas'&&<div className="cs-modes" role="group" aria-label="Target policy">
      {policies.map(policy=><button key={policy} aria-pressed={u.policy===policy}
        onClick={()=>d.enqueue({type:'policy',id:u.id,policy})}>{policy}</button>)}
    </div>}
    {u.hero==='Mito'&&<Mito desk={d} u={u}/>}
    <div className="cs-row">
      {u.hero==='Zip'&&order('patrol',u.patrol?'Patrol · '+u.patrol.lane:'Set patrol')}
      {u.hero==='Atlas'&&u.stats.angle<360&&order('aim','Aim sector')}
      {u.hero==='Atlas'&&u.build[0]>=4&&order('beacon','Beacon')}
      {u.hero==='Vesper'&&u.build[1]>=3&&order('perch','Set perch')}
      {u.hero==='Mito'&&d.planning&&order('move','Move Mito')}
      {u.stats.links>0&&u.hero!=='Mito'&&order('link',u.links.length?'Edit link':'Choose ally')}
    </div>
    {u.stats.links>0&&u.hero!=='Mito'&&<div className="cs-links">
      {u.links.length?'Linked to '+u.links.map(id=>findUnit(d.w,id)?.hero+' #'+id).join(', '):
        links.length?'Choose up to '+u.stats.links+' allies.':'No allies in reach'}
    </div>}
  </>
}

function PathButton({desk:d,u,index:i}:Selection&{index:Path}){
  const {branch,next,lock,balance}=purchase(d.w,u,i)
  const owned=u.build[i],selected=d.comparing===i
  const hover=()=>{if(!lock)d.change({hover:i})}
  const clear=()=>{if(d.hover===i)d.change({hover:undefined})}
  return <button className="cs-path" disabled={!!lock} aria-pressed={selected} data-path={i}
    onPointerEnter={e=>{if(e.pointerType==='mouse')hover()}} onPointerLeave={clear}
    onFocus={()=>{if(d.keyboard)hover()}} onBlur={clear} onClick={()=>d.change({picked:i,hover:undefined,selling:false})}>
    <span className="cs-path-line"><span>{branch.name}</span>
      <span className="cs-pips" aria-label={owned+' of 5 owned'}>{branch.tiers.map((_,t)=><i key={t} data-filled={t<owned}/>)}</span>
    </span>
    <span className="cs-path-line"><b>{next?.name??branch.tiers[4].name}</b>
      {next&&<ATP value={next.cost}/>}</span>
    {lock?<span className="cs-lock"><Icon name={next?'lock':'check'} size={14}/> {lock}</span>:
      <><span className="cs-effect">{next.effect}</span>{balance<0&&<small>Need {Math.abs(balance)} more ATP</small>}</>}
  </button>
}

function Purchase({desk:d,u}:Selection){
  const i=d.picked
  if(d.selling)return <div className="cs-buy cs-sell">
    <p>Sell {u.hero} #{u.id} for {refund(u.spent)} ATP?</p>
    <div className="cs-row">
      <button className="cs-btn" onClick={d.leave}>Keep</button>
      <button className="cs-btn cs-go" onClick={()=>d.enqueue({type:'sell',id:u.id})}>Confirm sale</button>
    </div>
  </div>
  if(i===undefined)return null
  const {candidate,stats,balance,next,lock,credit}=purchase(d.w,u,i)
  if(lock)return null
  const diff=changes(u.stats,stats)
  return <div className="cs-buy">
    <div className="cs-identity">
      <Model hero={u.hero} build={candidate}/>
      <div><b>{next.name}</b><p>{credit?'Releases '+credit+' ATP':diff||next.effect}</p>
        <small>{balance>=0?balance+' ATP left':'Short by '+(-balance)+' ATP'} · {u.spent+next.cost} invested</small></div>
    </div>
    <div className="cs-row">
      <button className="cs-btn" onClick={()=>d.change({picked:undefined,hover:undefined})}>Cancel</button>
      <button className="cs-btn cs-go" disabled={balance<0} onClick={()=>d.enqueue({type:'upgrade',id:u.id,path:i,tier:candidate[i]})}>
        Evolve <ATP value={next.cost}/></button>
    </div>
  </div>
}

export function Inspector({desk:d,u}:Selection){
  const list=useRef<HTMLDivElement>(null)
  const path=d.picked
  useLayoutEffect(()=>{
    // The confirmation shelf shortens the list. Keep the chosen effect above
    // the shelf without moving the field or scrolling the surrounding page.
    const panel=list.current
    if(!panel||path===undefined)return
    const button=panel.querySelector('[data-path="'+path+'"]')
    if(!button)return
    const viewport=panel.getBoundingClientRect(),row=button.getBoundingClientRect()
    const top=row.top-viewport.top-2,bottom=row.bottom-viewport.bottom+2
    if(top<0||bottom>0)panel.scrollTop+=Math.min(top,bottom>0?bottom:0)
  },[path])
  return <>
    <div className="cs-scroll cs-unit" ref={list}>
      <Vitals desk={d} u={u}/>
      <Orders desk={d} u={u}/>
      <div className="cs-branches">{paths.map(i=><PathButton key={i} desk={d} u={u} index={i}/>)}</div>
      <div className="cs-refund">
        <span>Spent <ATP value={u.spent}/></span>
        {u.hero!=='Mito'?<button className="cs-btn" disabled={!d.planning} onClick={()=>d.change({selling:true,picked:undefined,hover:undefined})}>
          Sell <ATP value={refund(u.spent)}/></button>:<span>Stays all run</span>}
      </div>
      <p>{u.build.some(Boolean)&&<b>Base ability · </b>}{catalogue[u.hero].basic}</p>
    </div>
    {!d.intent&&<Purchase desk={d} u={u}/>}
  </>
}

export function Tree({desk:d}:{desk:Desk}){
  const [path,setPath]=useState<Path>(paths.find(i=>(d.selected?.build[i]??0)>2)??0)
  const [tier,setTier]=useState(5)
  const hero=d.focusHero,card=catalogue[hero],branch=card.paths[path]
  const build:Build=[0,0,0]
  build[path]=tier
  function cycle(direction:number){
    d.change({focusHero:heroes[(heroes.indexOf(hero)+direction+heroes.length)%heroes.length]})
    setTier(5)
  }
  return <div className="cs-scroll cs-tree">
    <div className="cs-cycle">
      <button aria-label="Previous hero" onClick={()=>cycle(-1)}><Icon name="back"/></button>
      <div className="cs-identity"><Model hero={hero} build={build}/>
        <div><h3>{hero}</h3><p>{card.role} · {card.price} ATP</p><small>{invested(hero,build)} with tier {tier}</small></div>
      </div>
      <button aria-label="Next hero" onClick={()=>cycle(1)}><Icon name="next"/></button>
    </div>
    <p>{card.basic}</p>
    <div className="cs-modes" role="group" aria-label="Path">
      {paths.map(i=><button key={i} aria-pressed={path===i} onClick={()=>{setPath(i);setTier(5)}}>{card.paths[i].name}</button>)}
    </div>
    <p>{branch.goal}.</p>
    {branch.tiers.map((item,t)=><button key={item.name} className="cs-tier" aria-pressed={t+1===tier} onClick={()=>setTier(t+1)}>
      <span className="cs-path-line"><b>{t+1}. {item.name}</b><ATP value={item.cost}/></span>
      <span>{item.effect}</span>
    </button>)}
    <h3>{card.captain}</h3><p>{card.action}</p>
    <p>{hero==='Mito'?'Choose just one path.':'Choose two paths. Only one can go beyond tier 2.'} Tap a tier to preview. No purchases here.</p>
  </div>
}
