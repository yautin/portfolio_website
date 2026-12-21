import {clamp,time} from '../../../packages/platform/math'
import {winningMargin} from '../../../packages/long-dog-grand-prix/crown/rules'
import {keyName} from '../../../packages/input/controls'
import {autoThrottle,binding} from '../../../packages/platform/settings'
import type {Action,ItemReel,ScoreDisplay} from '../../../packages/platform/types'
import {prizeIndex,prizeShapes,prizes,rollTicks,strip} from '../../../packages/long-dog-grand-prix/crown/reels'
import {cast} from '../../../packages/long-dog-grand-prix/crown/fleet'
import type {Hud} from '../../../packages/ui/Hud'

export function Emblem(){
 return <svg viewBox="0 0 64 56" aria-hidden="true" fill="currentColor">
  <path d="M6 15 20 26 32 7 44 26 58 15 52 43Q32 38 12 43Z"/>
  <path d="M13 46Q32 42 51 46L50 53Q32 49 14 53Z"/>
  <circle cx="6" cy="14" r="5"/><circle cx="32" cy="7" r="5"/><circle cx="58" cy="14" r="5"/>
 </svg>
}
const graphics='/arcade/long-dog-grand-prix/crown/'
// The image has one square per base model. Both reels crop the same
// decoded strip, even if a triple changes count during the handoff.
export function Prize({item}:{item:string}){
 const index=prizeIndex(prizes.findIndex(p=>p===item))
 return <img src={graphics+'prizes.webp'} width="64" height="64" alt="" draggable={false}
  style={{objectPosition:index*100/(prizeShapes.length-1)+'% 50%'}}/>
}

// Centre of the silver pocket relative to the primary insert. The frame
// stays put while its contents follow a short arc on the simulation clock.
function movingDrum(t?:number){
 if(t==null)return
 const remaining=1-t*t*(3-2*t),arc=Math.sin(t*Math.PI)
 const x=91.5*remaining,y=-13.75*remaining-13*arc
 return {transform:'translate('+x+'%,'+y+'%) scale('+(1-.34*remaining+.09*arc)+')'}
}

function Slot({reel,small=false,reduce}:{reel?:ItemReel;small?:boolean;reduce:boolean}){
 const ready=!!reel&&reel.age===rollTicks
 const spinning=!!reel&&!ready
 const roll=spinning&&!reduce&&strip(reel.item,reel.age)
 const multi=ready&&reel.item.startsWith('Triple ')
 const label=ready?reel.item+(multi?' · '+reel.left+' left':''):spinning?'Drawing item':'No item'
 return <div className={'cp-item'+(small?' cp-reserve':'')} role="img" data-ready={ready} data-spinning={spinning} data-shift={!reduce&&reel?.handoff!=null}
  aria-label={(small?'Reserve':'Primary')+' · '+label}>
  <div className="cp-drum" key={reel?.at} style={reduce?undefined:movingDrum(reel?.handoff)}>
   {roll?<div className="cp-strip" style={{transform:'translateY('+(-roll.fraction*100)+'%)'}}>
    <Prize item={roll.current}/><Prize item={roll.next}/>
   </div>:ready?<Prize item={reel.item}/>:<b>?</b>}
  </div>
  {multi&&<span key={reel.left} className="cp-uses" aria-hidden="true">×{reel.left}</span>}
 </div>
}

function CourseMap({map:m,trial}:{map:NonNullable<ScoreDisplay['radar']>;trial:boolean}){
 return <svg viewBox={m.box} className="cp-compass" aria-label="Course map" role="img">
  <g fill="none" strokeLinejoin="round" strokeLinecap="round">
   <path d={m.path} stroke="#152467" strokeWidth="28"/>
   <path d={m.path} stroke="#fff9e4" strokeWidth="14"/>
   {m.overpass&&<>
    <path d={m.overpass} stroke="#152467" strokeWidth="26"/>
    <path d={m.overpass} stroke="#fff9e4" strokeWidth="14"/>
   </>}
   {m.forks?.map((path,i)=><g key={i}>
    <path d={path} stroke="#152467" strokeWidth="19"/>
    <path d={path} stroke={i?'#52f7ec':'#ffbd32'} strokeWidth="11"/>
   </g>)}
  </g>
  <path d="M-20 -5H20M-20 5H20" strokeWidth="10" stroke="#f52d41"/>
  <path d="M-20 -5H-10M0 -5H10M-10 5H0M10 5H20" strokeWidth="10" stroke="white"/>
  {m.dots.map((_o,j,all)=>{
   const i=all.length-j-1,o=all[i]
   if(i&&trial)return <circle key={i} r="19" cx={o.x} cy={o.z} fill="#6efaff" strokeWidth="6" stroke="#163e80"/>
   return <g key={i} className={i?'cp-challenger':'cp-me'} transform={'translate('+o.x+' '+o.z+') scale('+(i?.59:1.13)+')'}>
    {!i&&<path d="M0 -72 24 -35H-24Z" transform={'rotate('+(o.yaw||0)*180/Math.PI+')'}
     fill="#ffdb2a" stroke="#17224c" strokeWidth="8" strokeLinejoin="round"/>}
    {!i&&<circle r="53" fill="#fff4b7"/>}
    <circle r="45" fill={i?'#f6fbff':'#ffdb00'} strokeWidth="8" stroke="#121f4b"/>
    <circle r={i?39:34} fill={i?'#4388ff':'#f32956'}/>
    <svg x="-36" y="-36" width="72" height="72" viewBox={(o.rider??0)+' 0 1 1'} overflow="hidden">
     <image href={graphics+'pilots.webp'} width={cast.length} height="1"/>
    </svg>
   </g>
  })}
 </svg>
}

export const Dash:typeof Hud=({game,launch,data:d,prefs})=>{
 const k=d.kingdom
 if(!k)return <></>
 if(d.photo)return <div className="cp-photo"><b>Photo finish</b>
   <strong>{time(d.time)} · {d.place}{['','st','nd','rd'][d.place||0]||'th'}
    {k.lead!=null&&<> · <span>{winningMargin(k.lead)}</span></>}
    {k.gap!=null&&<> · +{k.gap.toFixed(3)} s</>}
   </strong></div>
 const key=(a:Action,pad:string)=>d.pad?pad:prefs.touch?game.controls[a]![2]:keyName(binding(game,prefs,a))
 const place=d.place||6,m=d.radar
 const reverse=(d.speed??0)<-.1
 const instruction=(d.caption==='stopped'?'':
   reverse?(prefs.touch&&!d.pad?'Reverse':'Reverse · '+key('d','Y')+' to stop'):
   d.caption==='steer'?'Steer away from the rail':
   d.caption==='wrong'?(prefs.touch&&!d.pad?'Wrong way · Tap Recover':'Wrong way · '+key('c','B')+' to recover'):
   !autoThrottle(prefs)&&!d.speed&&k.count<0?'Hold '+key('up','RT')+(prefs.touch||d.pad?'':' or ↑')+' to accelerate':
   d.caption==='drift'?(prefs.touch&&!d.pad?'Hold Drift in a turn':'Turn + hold '+key('a','A')+' to drift'):
   d.caption==='canopy'?'Right for the roof boost':
   d.caption==='court'?'Right for the shortcut':
   d.caption==='release'?'Release for a boost':
   d.caption==='dive'||d.caption==='mail'?(prefs.touch&&!d.pad?'Dive':key('up','RT')+' · Dive')+
     (d.caption==='mail'?' for Express Mail':' to land'):
   d.caption==='updraft'?'Fly through the ring':d.caption==='fly'?'Wings ready':d.caption==='right'?'Aim right for the skyway':'')
 // Commit to a route before announcing a drift that paid out at the fork.
 const route=d.caption==='canopy'||d.caption==='court'||d.caption==='dive'||d.caption==='mail'
 const notice=k.count>=0?'':route?instruction:d.message||instruction
 return <div className="cp-dash" data-grid={k.count>0} data-stick={prefs.touch&&prefs.steering!=='buttons'} role="group" aria-label="Game status">
  {!prefs.touch&&k.count>=0&&!d.speed&&<div className="cp-pedals" role="note" aria-label="Driving controls">
   <span><kbd>{key('up','RT')}</kbd>{!d.pad&&<kbd>↑</kbd>} Drive</span>
   <span><kbd>{key('down','LT')}</kbd>{!d.pad&&<kbd>↓</kbd>} Reverse</span>
   <span><kbd>{key('d','Y')}</kbd> Brake</span>
  </div>}
  {!launch.trial&&<div className="cp-hold">
   <div className="cp-wheel" aria-live="polite" aria-atomic="true">
    <Slot reel={k.primary} reduce={prefs.reduce}/>
    <Slot reel={k.reserve} small reduce={prefs.reduce}/>
   </div>
   <div className="cp-legends">
    {d.item&&<span><kbd>{key('b','X')}</kbd> {d.item.replace('Triple ','')}</span>}
    {k.royal?<i className="cp-royal">Crown</i>:d.shield&&<i>Shield</i>}
   </div>
   {/* The first spin must not wait for a fetch. */}
   <div hidden><Prize item="Rocket"/></div>
  </div>}
  <div className="cp-right">
   {m&&<CourseMap map={m} trial={launch.trial}/>}
   {!launch.trial&&<div className="cp-place" aria-label={'Position '+place+' of '+(m?.dots.length||6)} role="img">
    <strong>{place}</strong><i>{['','st','nd','rd'][place]||'th'}</i>
   </div>}
  </div>
  <div className="cp-left">
   <div className="cp-pace">
    {reverse&&<em role="img" aria-label="Reverse">R</em>}<b>{Math.round(Math.abs(d.speed||0)*3.6)}</b><span>km/h</span>
    <div>{k.location}</div>
   </div>
   <div className="cp-lap">
    <b><svg viewBox="0 0 36 32" aria-hidden="true"><path d="M2 31 6 1" stroke="currentColor" strokeWidth="3"/>
     <path d="M7 3C16 -2 24 8 34 3L31 22C23 27 14 17 4 22Z" fill="#fffef1"/>
     <path d="M7 3Q10 1 16 3L15 9Q10 7 6 9ZM24 5Q30 7 34 3L33 9Q28 13 23 11ZM15 9 23 11 22 17 14 15ZM5 16Q9 14 14 15L13 21Q9 20 4 22ZM22 17Q27 19 32 15L31 22Q27 24 21 23Z" fill="#152452"/></svg>Lap {d.lap} / 3</b>
    <time>{time(d.time)}</time>
   </div>
   {launch.trial&&k.ghost!=null&&<div className="cp-lead">{k.ghost>=0?'+':'−'}{Math.abs(k.ghost).toFixed(1)} m</div>}
  </div>
  {d.sliding&&<div className="cp-drift" data-tier={k.stage} role="meter" aria-label="Drift boost" aria-valuemin={0} aria-valuemax={3} aria-valuenow={k.stage}>
   {[0,.46,1.06].map((a,i)=><i key={a}><b style={{width:clamp(((d.tension||0)-a)/([.46,1.06,1.76][i]-a))*100+'%'}}/></i>)}
   <span>{['Drift','Quick','Super','Royal'][k.stage]}</span>
  </div>}
  <div role="status" className="cp-notice" aria-live={k.gale||k.letter?'assertive':'polite'}>
   {k.gale?<span className="cp-gale" data-clear={k.gale.clear}>
    <Prize item="Gale"/>{k.gale.clear?'Lane clear':'Gale! Switch lanes'}
    <i aria-hidden="true" style={{transform:'scaleX('+k.gale.time+')'}}/>
   </span>:k.letter?<span className="cp-gale cp-letter"><Prize item="Swift"/>Swift incoming!</span>:k.count>=0?<b key={k.count}>{k.count||'Go!'}</b>:notice&&<span key={notice}>{notice}</span>}
  </div>
 </div>
}
