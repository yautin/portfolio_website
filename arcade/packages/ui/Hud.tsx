import type {Lesson} from '../last-lantern/plan'
import type {GameMeta,Launch,ScoreDisplay,Preferences} from '../platform/types'
import {code,time,clamp} from '../platform/math'
import {Icon} from './Icons'
import {courses,distance} from '../after-midnight/routes'
import {binding} from '../platform/settings'
import {keyName} from '../input/controls'

type Panel={game:GameMeta;data:ScoreDisplay;launch:Launch;prefs:Preferences}
const percent=(fraction:number)=>clamp(fraction)*100+'%'
function Dash({game,data:d,launch,prefs}:Panel){
  const c=courses[launch.level]
  const remaining=Math.max(0,c.cutoff-d.time)
  const turn=d.turn||0
  const shifter=!!d.charge
  const slide=d.sliding
  const signals=d.signals||0
  const last=d.signal
  const close=last&&last[0]<=160&&last[0]>0
  const shift=(a:'a'|'b'|'up')=>d.pad?{a:'A',b:'X',up:'RT'}[a]:prefs.touch?game.controls[a]![2]:keyName(binding(game,prefs,a))
  const tutorial=launch.level===0&&d.time>0&&d.time<25
  const hint=!prefs.throttle&&d.speed===0?'Hold '+shift('up')+' to accelerate':
    d.time<9?'Drive through the gold signals':d.time<16?'Hold '+shift('a')+' as you turn to drift':'Hold '+shift('b')+' on a straight to boost'
  const heading=game.levels[launch.level].area
  return <>
    <div className="am-clock">
      <small>{heading} / {code(launch.level)}</small>
      <strong className={remaining<15?'is-late':''}>{time(remaining)}</strong>
    </div>
    <div className="am-route">
      <div className="am-track" role="progressbar" aria-label="Event progress" aria-valuenow={Math.round(clamp(d.progress)*100)}>
        <span style={{width:percent(d.progress)}}/>
        {c.signals.map(([at])=><i key={at} aria-hidden="true" style={{left:percent(at/distance(c))}}/>)}
      </div>
      <div className="am-target">
        {c.target?<><Icon name="lightning" size={15}/> Drift <b>{d.score.toLocaleString('en-US')} / {c.target.toLocaleString('en-US')}</b></>:
        <><Icon name="wave" size={15}/> Signals <b>{signals} / {c.required}</b>{signals>=c.required&&<Icon name="check" size={18}/>}</>}
      </div>
    </div>
    <div className="am-speed">
      <div className="am-velocity"><strong>{d.speed}</strong><small>km/h</small><span>{d.gear}</span></div>
      <div className="am-meter" role="meter" aria-label="Engine speed" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(clamp(d.rpm||0)*100)}><span style={{width:percent(d.rpm||0)}}/></div>
      <div className={'am-charge'+(shifter?' is-on':'')}><Icon name="lightning" size={15}/><span>Boost</span><div><i style={{width:percent(d.boost||0)}}/></div></div>
    </div>
    <div className={'am-score'+(slide?' is-drifting':'')}>
      {(d.chain||0)>0&&<div className="am-link"><span style={{width:percent(d.chain||0)}}/></div>}
      <small>{slide?'Drifting':(d.combo||1)>1?'Linked':'Score'}</small>
      <strong>{d.score.toLocaleString('en-US')}</strong>
      {(slide||!!d.chain)&&<b>×{d.combo}</b>}
    </div>
    <div className="am-read">
      {d.message&&d.message!=='Accelerate'?<span role="status" className={d.time<.6?'am-count':'am-note'}>{d.message}</span>:
        close?<span className="am-guide">{last[1]<-3.15?'←':last[1]>3.15?'→':'◆'} {Math.ceil(last[0]/10)*10} m</span>:
        Math.abs(turn)>.35&&<span className="am-guide" role="img" aria-label={turn<0?'Bend to the left':'Bend to the right'}>{turn<0?'‹‹':'››'}</span>}
    </div>
    {tutorial&&<div className="am-hint">{hint}</div>}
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
  return <div className="ar-hud" role="group" aria-label="Game status">
    {props.launch.id==='after-midnight'?<Dash {...props}/>:<Light {...props}/>}
  </div>
}
