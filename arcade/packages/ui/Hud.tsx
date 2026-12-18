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
  const shift=(a:'a'|'b'|'up')=>prefs.touch?game.controls[a]![2]:keyName(binding(game,prefs,a))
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
      <div className="am-track">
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
      <div className="am-meter" aria-label="RPM"><span style={{width:percent(d.rpm||0)}}/></div>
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
        Math.abs(turn)>.35&&<span className="am-guide" aria-label={turn<0?'Bend to the left':'Bend to the right'}>{turn<0?'‹‹':'››'}</span>}
    </div>
    {tutorial&&<div className="am-hint">{hint}</div>}
  </>
}
function Light({data:d}:Panel){
  return <>
    <div className="ll-vitals">
      <div className="ll-hearts" aria-label={d.hearts+' health'}>
        {Array.from({length:Math.max(5,d.hearts||0)},(_,i)=><i className={i<(d.hearts??0)?'lit':''} key={i}/>)}
      </div>
      <div className="ll-status"><Icon name="lantern" size={17}/>{d.light}</div>
    </div>
    {d.message&&<div className="ll-note" role="status">{d.message}</div>}
    {d.caption&&<div className="ll-caption">{d.caption}</div>}
  </>
}
export function Hud(props:Panel){
  return <div className="ar-hud" aria-label="Game status">
    {props.launch.id==='after-midnight'?<Dash {...props}/>:<Light {...props}/>}
  </div>
}
