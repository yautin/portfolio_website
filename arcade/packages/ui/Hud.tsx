import type {Lesson} from '../last-lantern/plan'
import type {GameMeta,Launch,ScoreDisplay,Preferences} from '../platform/types'
import {time,clamp} from '../platform/math'
import {Icon} from './Icons'

import {binding} from '../platform/settings'
import {keyName} from '../input/controls'

type Panel={game:GameMeta;data:ScoreDisplay;launch:Launch;prefs:Preferences}
const percent=(fraction:number)=>clamp(fraction)*100+'%'
function Dash({game,data:d,launch,prefs}:Panel){
 const key=(a:'a'|'b'|'up')=>d.pad?{a:'A',b:'X',up:'RT'}[a]:prefs.touch?game.controls[a]![2]:keyName(binding(game,prefs,a))
 const n=d.tension||0,m=d.radar
 const hint=!prefs.throttle&&!d.speed?'Hold '+key('up')+' to roll':'Hold '+key('a')+' while turning'
 return <>
  <div className="dog-place"><b>{launch.trial?'TT':d.place+(['','st','nd','rd'][d.place||0]||'th')}</b>
   <span>Lap {d.lap} / 3<i>{time(d.time)}</i></span></div>
  {m&&<svg className="dog-radar" viewBox={m.box} aria-hidden="true">
   <path d={m.path} fill="none" stroke="#21213b" strokeWidth="24" strokeLinejoin="round"/>
   <path d={m.path} fill="none" stroke="#fff1d4" strokeWidth="11" strokeLinejoin="round"/>
   {m.dots.map((o,i)=><circle key={i} cx={o.x} cy={o.z} r={i?13:21} fill={i?'#64dfff':'#ff3045'} stroke={i?'#21213b':'white'} strokeWidth="6"/>).reverse()}
  </svg>}
  {!launch.trial&&!d.photo&&<div className="dog-slot">{d.shield?'◯ Shield · ':''}{d.item?key('b')+' · '+d.item:'◇'}</div>}
  <div className="dog-feedback" role="status">{d.message||(d.caption?hint:'')}</div>
  {!d.photo&&<div className="dog-speed">{Math.round((d.speed||0)*3.6)} <small>km/h</small></div>}
  {n>0&&<div className="dog-tension" data-hot={!!d.charge}><i style={{width:percent(n)}}/></div>}
 </>
}
function Light({data:d,game,prefs,launch}:Panel){
  const key=(a:'a'|'b'|'c'|'d'|'right')=>d.pad?{a:'A',b:'X',c:'B',d:'Y',right:'the stick'}[a]:
    prefs.touch?game.controls[a]![2]:keyName(binding(game,prefs,a))
  const hints:Record<Lesson,string>={
    walk:d.pad?'Move right with the stick':'Hold '+key('right')+' to move right',
    jump:'Hold '+key('a')+' to jump across',
    place:'Place your lantern with '+key('d')+' before the knot',
    arc:'Move past the violet knot',
    draw:'Press '+key('d')+' to call the light through the knot',
    lost:'Place with '+key('d')+', then move left past the knot',
    back:'Move left beyond the knot, then recall',
    wait:'Line up the thread with the knot',
    bell:'Bells restore your health',
    strike:'Hold '+key('b')+' to strike',
    parry:'Tap '+key('b')+' as a strike lands to parry',
    crane:'Climb to the paper crane for a memory',
    echo:'Set the light with '+key('d')+' and pass the knots',
    dash:'Jump, then press '+key('c')+' to dash',
    shrine:'Place the light on the gold cradle with '+key('d'),
    feather:'Strike in mid-air or wait for the dive',
    brittle:'Red boards fall away. Keep moving',
    spring:'Hold '+key('a')+' on the wind to jump higher',
    wind:'High crane · Set light, jump, recall and dash',
    up:'Recall and dash together for another jump',
    again:'Press '+key('a')+' again in mid-air',
    bound:'Parry or recall through the knot to break the vow',
    opening:'Now strike with '+key('b'),
    ready:'Parry with '+key('b')+' or dash past',
    rivals:'Defeat the masked guards to open the way',
    thorns:'Jump the red spikes or dash through',
    veil:'Strike before an arrow hits to send it back',
    jumpLight:'Jump and press '+key('d')+' to set the light high',
    jumpBack:'Jump near the knot and press '+key('d')+' above it',
    ward:'Recall through a shield or strike from behind'
  }
  const hint=hints[d.caption as Lesson]
  const guardian=launch.level===3?'Heron of the ford':launch.level===7?'The last dancer':'The guardian  ·  Vow '+['I','II','III'][d.vow||0]
  return <>
    <div className="ll-vitals">
      <div className="ll-hearts" role="img" aria-label={(d.hearts??5)+' of '+(d.health??5)+' health'}>
        {Array.from({length:d.health||5},(_,i)=><i className={i<(d.hearts??0)?'lit':''} key={i}>
          <svg aria-hidden="true" viewBox="0 0 22 31"><path d="M11 1Q20 11 20 19A9 9 0 0 1 2 19Q2 11 11 1Z"/><path d="M11 13Q16 19 15 22A4.3 4.3 0 0 1 7 22Q6 19 11 13Z"/></svg>
        </i>)}
      </div>
      <div className="ll-status"><Icon name="lantern" size={18}/>{d.light==='Placed'&&d.signal?.[0]!=null&&d.signal[0]<-130?'← ':''}{d.light}
        <span className={d.charge?'is-lit':''}>Dash{d.charge?' ✓':' …'}</span>
      </div>
    </div>
    <div className="ll-line" role="progressbar" aria-label="Stage progress" aria-valuenow={Math.round(clamp(d.progress)*100)}><i style={{width:percent(d.progress)}}/></div>
    <div className="ll-collect"><b>{launch.trial?time(d.time):d.score.toLocaleString('en-US')}</b>
      {(d.combo||0)>1&&<span>×{d.combo}</span>}<span className={d.found?'is-lit':''} role="img" aria-label={d.found?'Memory found':'Find the crane'}><Icon name="crane" size={23}/></span>
    </div>
    {d.boss!=null&&<div className="ll-vow"><span>{guardian}</span><div role="meter" aria-label="Guardian strength" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(clamp(d.boss)*100)}><b style={{width:percent(d.boss)}}/></div></div>}
    <div className="ll-prompt" role="status">
      {d.message?<span className="ll-note">{d.message}</span>:hint&&<span className="ll-caption">{hint}</span>}
    </div>
  </>
}
export function Hud(props:Panel){
  // Cell Sentinels owns an interactive board with its own event-driven controls.
  if(props.launch.id==='cell-sentinels')return null
  return <div className="ar-hud" role="group" aria-label="Game status">
    {props.launch.id==='long-dog-grand-prix'?<Dash {...props}/>:<Light {...props}/>}
  </div>
}
