import {useEffect,useMemo,useRef,useState} from 'react'
import {TitleTools,KeyGuide,type TitleProps} from '../../packages/ui/TitleTools'
import {Sheet} from '../../packages/ui/Settings'
import {DerbyMark} from '../../packages/ui/Marks'
import {Icon} from '../../packages/ui/Icons'
import {cups,dogs,target,tracks} from '../../packages/long-dog-grand-prix/grid'
import {Course} from '../../packages/long-dog-grand-prix/track'
import {resumeCup} from '../../packages/long-dog-grand-prix/replay'
import {time} from '../../packages/platform/math'
import './grid.css'
const modes=['Quick Race','Grand Prix','Time Trial']
function TrackMap({id}:{id:number}){
 const shape=useMemo(()=>{
  const samples=new Course(id).points.filter((_,i)=>i%12===0)
  const xs=samples.map(p=>p.x),ys=samples.map(p=>p.z)
  const left=Math.min(...xs)-14,top=Math.min(...ys)-14
  return {x:samples[0].x,z:samples[0].z,box:[left,top,Math.max(...xs)-left+14,Math.max(...ys)-top+14].join(' '),
   path:'M'+samples.map(p=>Math.round(p.x)+','+Math.round(p.z)).join('L')+'Z'}
 },[id])
 return <svg className="dg-map" aria-hidden="true" viewBox={shape.box}>
  <path fill="none" stroke="currentColor" strokeWidth="10" strokeLinejoin="round" d={shape.path}/>
  <circle cx={shape.x} cy={shape.z} r="12" fill="#ec2f42" stroke="white" strokeWidth="4"/>
 </svg>
}
export default function Grid(props:TitleProps&{featured?:()=>void}){
 const {last,book,game,prefs,enter,profile}=props
 const [dog,pick]=useState(last?.vehicle??1)
 const [track,visit]=useState(last?.level??0)
 const [mode,setMode]=useState(last?.cup?1:last?.trial?2:0)
 const [opened,open]=useState('')
 const [error,fail]=useState(false)
 const [attempt,again]=useState(0)
 const ref=useRef<HTMLDivElement>(null)
 const current=useRef(dog)
 const level=mode===1?track-track%4:track
 const trial=mode===2
 const saved=mode===1?resumeCup(profile,book.reset||0,level):undefined
 const best=book.results[level]
 const pb=trial?best?.trialTime:best?.trialOnly?undefined:best?.time
 const [ghost,toggle]=useState(true)
 const [name,breed]=dogs[dog]
 useEffect(()=>{current.current=dog},[dog])
 useEffect(()=>{
  const host=ref.current!
  let live=true,frame=0,dispose:(()=>void)|undefined
  const lost=(e:Event)=>{e.preventDefault();fail(true);cancelAnimationFrame(frame)}
  host.addEventListener('webglcontextlost',lost,true)
  Promise.all([import('../../packages/long-dog-grand-prix/render'),import('../../packages/long-dog-grand-prix/race')]).then(([{Display},{Race}])=>{
   if(!live)return
   const race=new Race(new Course(level),current.current,true)
   const display=new Display(host,race)
   const resize=()=>display.resize({width:host.clientWidth,height:host.clientHeight,low:prefs.quality==='low',reduce:prefs.reduce,ratio:devicePixelRatio})
   const watcher=new ResizeObserver(resize)
   watcher.observe(host);resize()
   const start=performance.now()
   let last=-100
   function paint(now:number){
    if(!live)return
    frame=requestAnimationFrame(paint)
    if(document.hidden||now-last<32)return
    last=now
    const t=prefs.reduce?3:(now-start)/1000
    const d=race.me
    d.v=2;d.s=-6-4*Math.exp(-4*t)
    display.render(race,race.field,t,'menu',current.current)
   }
   dispose=()=>{watcher.disconnect();display.dispose()}
   paint(start)
  }).catch(()=>{if(live)fail(true)})
  return ()=>{live=false;cancelAnimationFrame(frame);host.removeEventListener('webglcontextlost',lost,true);dispose?.()}
 },[attempt,prefs.reduce,prefs.quality,level])
 function launch(){enter({id:game.id,profile,generation:book.reset||0,level,vehicle:dog,paint:0,trial,cup:mode===1,ghost})}
 const choices=['Racer','Circuit','Mode']
 return <div className="dg-grid">
  <div className="dg-scene" ref={ref} aria-hidden="true"/>
  <TitleTools {...props}/>
  {props.featured&&<button className="dg-feature" onClick={props.featured}>Crownpaw Kingdom <Icon name="next" size={19}/></button>}
  <section className="dg-menu" aria-label="Race setup">
   <h1><DerbyMark/></h1>
   <div className="dg-rows">
    {choices.map((k,i)=><button key={k} onClick={()=>open(k)} className="dg-row">
      <span>{i===1&&mode===1?'Cup':k}</span><b>{[name,mode===1?cups[track>>2]:tracks[track][1],modes[mode]][i]}</b>
      <Icon name="next" size={20}/>
    </button>)}
    {error?<><p role="alert">This race needs WebGL 2. Check graphics acceleration.</p><button className="dg-go" onClick={()=>{fail(false);again(a=>a+1)}}>Retry 3D</button></>:
    <button className="dg-go" onClick={launch}>Race now <Icon name="play" size={24}/></button>}
    {saved&&<button className="dg-resume" onClick={()=>enter({...saved,id:game.id,profile,generation:book.reset||0,paint:0,trial:false,cup:true,ghost:false})}>Continue as {dogs[saved.vehicle][0]} · Race {saved.level%4+1} / 4</button>}
    <div className="dg-meta">{trial?'Gold '+time(target(level)):mode===1?'4 circuits':'3 laps · 6 racers'} {pb?' · Best '+time(pb):''}
     {trial&&pb&&<label><input type="checkbox" checked={ghost} onChange={()=>toggle(!ghost)}/> Ghost</label>}
    </div>
   </div>
  </section>
  <button className="dg-name" aria-label={'Choose racer, '+name+' the '+breed} onClick={()=>open('Racer')}><b>{name}</b> {breed}</button>
  <button className="dg-how" onClick={()=>open('Controls')}><Icon name="pad"/> Controls</button>
  {opened&&<Sheet title={opened} close={()=>open('')}>
   {opened==='Racer'&&<div className="dg-list dg-dogs">{dogs.map(([label,desc],i)=>
    <button key={label} aria-pressed={dog===i} onClick={()=>{pick(i);open('')}}><i aria-hidden="true" style={{backgroundPosition:(i%4*100/3)+'% '+((i>>2)*50)+'%'}}/>{label}<small>{desc}</small></button>)}</div>}
   {opened==='Circuit'&&cups.map((label,i)=>tracks[i*4]&&<div className="dg-list dg-circuits" key={label}>
    <h3>{label} Cup</h3>
    {tracks.slice(i*4,i*4+(mode===1?1:4)).map(([id,title,desc],j)=>{
     const n=i*4+j,rec=book.results[n]
     return <button aria-pressed={level===n} key={id} onClick={()=>{visit(n);open('')}}>
     <i className="dg-scenery" aria-hidden="true" style={{backgroundPosition:(n%4*100/3)+'% '+((n>>2)*100/3)+'%'}}/>
     {mode!==1&&<TrackMap id={n}/>}{mode===1?label+' Cup':title}
     <small>{mode===1?tracks.slice(n,n+4).map(a=>a[1]).join(' · '):desc}</small>
     {trial?<small>Gold {time(target(n))}{rec?.trialTime?' · Best '+time(rec.trialTime):''}</small>:
      rec&&!mode&&<small>{rec.trialOnly?'Trial only':['','Bronze','Silver','Gold'][rec.medal]+' · '+time(rec.time)}</small>}</button>
    })}
   </div>)}
   {opened==='Mode'&&<div className="dg-list">{modes.map((label,i)=><button key={label} aria-pressed={i===mode} onClick={()=>{setMode(i);open('')}}>{label}
    <small>{['Three laps against five rivals. First wins gold, second and third silver, the rest bronze.','Four races. Earn 10, 7, 5, 3, 2 or 1 points. Ties use wins, then time and final place.','Solo against your best ghost. No items. Beat the gold time or get within 12% for silver.'][i]}</small></button>)}</div>}
   {opened==='Controls'&&<><KeyGuide game={game} prefs={prefs}/><p>Hold Drift and steer through a bend. Countersteer to stay on your line. Release on gold for a turbo exit. Brake to tighten a turn. Aim for the gold hoops off ramps for an air turbo.</p><p>Follow a rival, then pull out to draft. Take a striped jump ramp to cut inside. Pick up a gift and use your item once.</p><p>Controller · Stick to steer, A to drift, X for items, LT to brake, RT for throttle. Start, P or Esc pauses.</p></>}
  </Sheet>}
 </div>
}
