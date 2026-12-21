import {useState} from 'react'
import {keyName} from '../../../packages/input/controls'
import {autoThrottle,binding} from '../../../packages/platform/settings'
import type {Action,Preferences} from '../../../packages/platform/types'
import {Sheet} from '../../../packages/ui/Settings'
import {title} from '../../../packages/long-dog-grand-prix/crown/info'
import {targetLabels} from '../../../packages/long-dog-grand-prix/crown/rules'
import {Prize} from './Dash'
import './guide.css'

const topics=['Drive','Glide','Routes','Items','Medals']
const items=[
 ['Rocket','Ride a burst of speed. Save it for the exit of a bend.'],
 ['Bubble','Block one hit. The bubble lasts up to 10 seconds.'],
 ['Jam','Leave a slippery berry spill behind you.'],
 ['Bark','Blow the horn to shove nearby rivals sideways.'],
 ['Skip','Fire a green acorn straight ahead. Bank it off an edge to catch a rival.'],
 ['Swift','Send a red letter after the next rival on your route. A Bubble can block it.'],
 ['Crown','Race through attacks with 3½ seconds of protected speed.'],
 ['Gale','Very rare. This storm chases first place. Change lanes at the warning or block it with a Bubble or Crown.']
]
const medals=['Gold','Silver','Bronze']
const places=['1st','2nd or 3rd','4th to 6th']

// These are frames from the race camera. The text beside them also describes
// the ramp, ring and landing choices if images are unavailable.
const Frame=({shot}:{shot:number})=><span className="cp-frame" aria-hidden="true" style={{backgroundPosition:'center '+shot*100/6+'%'}}/>

function Drive({prefs}:{prefs:Preferences}){
 const key=(name:Action)=>keyName(binding(title,prefs,name))
 const stick=prefs.touch&&prefs.steering!=='buttons'
 const keys=[
  ['Steer',key('left')+' / '+key('right'),prefs.steering==='buttons'?'← / →':'Drag left side','Stick'],
  ['Drive / dive',key('up')+' / ↑',autoThrottle(prefs)?'Auto / Dive':'Gas / Dive','RT'],
  ['Reverse / lift',key('down')+' / ↓','Hold Brake / Lift','LT'],
  ['Brake',key('d'),'Brake','Y'],
  ['Drift',key('a'),'Drift','A'],
  ['Use item',key('b'),'Item','X'],
  ['Recover',key('c'),'Recover','B'],
  ['Pause','P / Esc','Ⅱ','Start']
 ]
 return <>
  <table className="cp-keys">
   <thead><tr><th scope="col">Move</th><th scope="col">{prefs.touch?'Touch':'Keys'}</th><th scope="col">Gamepad</th></tr></thead>
   <tbody>{keys.map(([move,code,tap,pad])=><tr key={move}>
    <th scope="row">{move}</th><td><kbd>{prefs.touch?tap:code}</kbd></td><td><kbd>{pad}</kbd></td>
   </tr>)}</tbody>
  </table>
  <section>
   <Frame shot={0}/>
   <h3>{stick?'Steer and drift':'Drift for a boost'}</h3>
   {stick&&<p>Drag sideways on the left half to turn. The base stays put until you lift. Touch again to move it.</p>}
   <p>Hold <b>Drift</b> as you turn. Steer the other way to go wider. Release on <b className="cp-cyan">blue</b>, <b>amber</b> or <b className="cp-rose">pink</b> sparks. Each stage gives a longer boost.</p>
  </section>
  <p className="cp-note">{prefs.touch?
   <>{autoThrottle(prefs)?'Auto-accelerate is on.':<>Hold <b>Gas</b> to drive.</>} Hold <b>Brake</b> past a stop to reverse. <b>Recover</b> appears when you get stuck.</>:
   <>Hold <b>{key('up')}</b> or <b>↑</b> to drive. Release to coast. Hold <b>{key('down')}</b> or <b>↓</b> to slow down and reverse. <b>{key('d')}</b> stops you in either direction. Change keys in Settings.</>}</p>
 </>
}

function Flight({prefs}:{prefs:Preferences}){
 return <>
  <section>
   <Frame shot={1}/>
   <h3>Windmill Heights</h3>
   <p>Use the blue ramp on the right to open your wings. Fly through the ring for extra lift. Stay left to keep your wheels down.</p>
  </section>
  <section>
   <Frame shot={2}/>
   <h3>The Sky Falls</h3>
   <p>Aim left for the wide quay or follow the rings right to boost along the gold skyway. For <b>Express Mail</b>, bank far right and dive early onto the red strip.</p>
  </section>
  <p className="cp-note">{prefs.touch?'Hold Dive to descend or Lift to stay aloft.':
   <>Hold the accelerator through takeoff to glide. Release and press <b>{keyName(binding(title,prefs,'up'))}</b> or <b>↑</b> again to dive. Use <b>{keyName(binding(title,prefs,'down'))}</b> or <b>↓</b> for lift.</>} Release both for a level glide.</p>
 </>
}

function Routes(){
 return <>
  <section>
   <Frame shot={5}/>
   <h3>Canopy Run</h3>
   <p>Take the orange ramp on the right for a rooftop boost. Slip off the open edge to land in the market. The street below has items.</p>
  </section>
  <section>
   <Frame shot={6}/>
   <h3>Sun Court</h3>
   <p>At the palace, follow the turquoise arrows right. The shorter path drops beside the fountain. Hug the left rail to stay out of the water.</p>
  </section>
  <p className="cp-note">Bramble and Ding Ding lose less speed in grass. Cut inside the daisies for a boost before the windmill ramp. At the top of the spiral, jump left through the bell ring.</p>
 </>
}

export function FieldGuide({prefs,close}:{prefs:Preferences;close:()=>void}){
 const [step,select]=useState(0)
 return <Sheet title="How to race" close={close}>
  <div className="cp-guide">
   <div role="group" aria-label="Racing tips">{topics.map((topic,i)=>
    <button key={topic} aria-pressed={step===i} onClick={()=>select(i)}>{topic}</button>)}</div>
   <div className="cp-page" key={step} aria-label={topics[step]} role="region" tabIndex={0} data-pad-scroll="">
    {step===0?<Drive prefs={prefs}/>:step===1?<Flight prefs={prefs}/>:step===2?<Routes/>:step===3?<>
     <section>
      <Frame shot={3}/>
      <h3>Break a crystal</h3>
      <p>Drive through a crystal to spin a slot. When the big wheel stops, press <b>{prefs.touch?'Item':keyName(binding(title,prefs,'b'))}</b> or <b>X</b> on a controller. The reserve moves up when the big slot is empty.</p>
      <p className="cp-triple"><b>Triple packs</b> Rockets, jam jars and acorns can orbit in threes. Each press spends one. Time trials have no items.</p>
     </section>
     <ul>{items.map(([name,tip])=><li key={name}><Prize item={name}/><span><b>{name}</b> {tip}</span></li>)}</ul>
     <p className="cp-note">Follow a rival closely, then pull out to pass with a slipstream boost.</p>
    </>:<>
     <section>
      <Frame shot={4}/>
      <h3>Three laps for gold</h3>
      <p>Race five rivals or take on a tougher field in Expert. In Time trial, race solo against the clock.</p>
     </section>
     <div>
      <table><thead><tr><th scope="col">Medal</th><th scope="col">Race / Expert</th><th scope="col">Trial</th></tr></thead>
       <tbody>{medals.map((label,i)=><tr key={label}><th scope="row">{label}</th><td>{places[i]}</td><td>{targetLabels[2-i]}</td></tr>)}</tbody>
      </table>
      <h3>Your ghost</h3>
      <p>Set a solo best of six minutes or less to race your own line next time.</p>
     </div>
     <p className="cp-note">Meet or beat a trial time to earn that medal. Each mode saves its best on this device.</p>
    </>}
   </div>
  </div>
 </Sheet>
}
