import {useEffect,useEffectEvent,useRef} from 'react'
import {useAudioGate} from '../../packages/ui/useAudioGate'
import {Rack} from '../../packages/audio/rack'
import {Icon} from '../../packages/ui/Icons'
import type {Config} from '../../packages/ui/Settings'
import type {Launch} from '../../packages/platform/types'
import './chapters.css'

type Props=Config&{audio:AudioContext|null;after:boolean;launch?:Launch;close:(proceed:boolean)=>void}

// Two unmetered takes of the descending three-note lantern theme. No
// background scheduler. A final decay gives way to silence while reading.
function phrase(ctx:AudioContext,after:boolean){
  const rack=new Rack(ctx,()=>({bpm:76,play(){},beat(){},automate(){}}))
  const start=ctx.currentTime+.09
  const melody=after?[64,69,72,76,74,69,67,64,62,57,62]:[76,74,69,62,64,67,62,57,55,52,50]
  const root=after?38:33
  for(let i=0;i<3;i++){
    const t=start+i*4.17
    rack.note(root+(i===1?7:0),t,6.63,.126,{tone:'bow',cut:701,attack:.35,decay:.52,send:.52})
    rack.note(root+19,t+.027,6.46,.058,{tone:'pad',vibrato:6,pan:.31,attack:.48,send:1})
    rack.hiss(after?545:1598,t,7.1,.046,.52,{bus:'ambience',attack:1.26,decay:.55,pan:i%2?.4:-.3})
  }
  melody.forEach((note,i)=>{
    const t=start+[.15,1.44,2.1,4.17,4.47,5.78,7.42,8.26,8.84,10.38,11.31][i]
    const pan=Math.cos(i*4)*.46
    rack.note(note,t,3.3,i%3?.146:.225,{tone:'pluck',cut:2421,pan,send:1.02,decay:.113})
    rack.note(note+12,t+.024,1.615,.043,{tone:'glass',pan:-pan,send:.85,vibrato:5})
    rack.note(note-12,t+.014,1.919,.054,{tone:'breath',pan:pan*.36,vibrato:12,attack:.18,decay:.56})
  })
  return rack
}

export default function Fable({after,audio,launch,prefs,setPrefs,close}:Props){
  const btn=useRef<HTMLButtonElement>(null)
  const deck=useRef<Rack|null>(null)
  const locked=useAudioGate(audio)
  const levels=useEffectEvent(()=>prefs.audio)
  useEffect(()=>{
    btn.current?.focus({preventScroll:true})
    if(!audio)return
    function begin(){
      if(!audio||audio.state!=='running'||deck.current)return
      try{
        deck.current=phrase(audio,after)
        deck.current.settings(levels())
      }catch{return}
    }
    begin()
    audio.addEventListener('statechange',begin)
    function visibility(){
      if(document.hidden)void audio?.suspend().catch(()=>{})
      else void audio?.resume().catch(()=>{})
    }
    document.addEventListener('visibilitychange',visibility)
    return ()=>{
      audio?.removeEventListener('statechange',begin)
      document.removeEventListener('visibilitychange',visibility)
      deck.current?.destroy()
      deck.current=null
    }
  },[after,audio])
  useEffect(()=>{deck.current?.settings(prefs.audio)},[prefs.audio])
  useEffect(()=>{
    function skip(e:KeyboardEvent){
      if(e.code==='Escape'&&!e.repeat){e.preventDefault();close(true)}
    }
    window.addEventListener('keydown',skip)
    return ()=>window.removeEventListener('keydown',skip)
  },[close])
  const mute=prefs.audio.mute
  return <div className="ll-fable" data-after={after}>
    <div className="ll-plate">
      <img alt="" fetchPriority="high" src={'/arcade/last-lantern/'+(after?'after':'before')+'.webp'}/>
    </div>
    <header className="ar-title-tools">
      <button className="ar-text" onClick={()=>close(false)}><Icon name="back"/> Chapters</button>
      {launch&&<button className="ar-text ll-skip" onClick={()=>close(true)}>Skip <Icon name="skip" size={19}/></button>}
      {audio&&(locked&&!mute?<button className="ar-unlock" data-unlock onClick={()=>void audio.resume().catch(()=>{})}>
        <Icon name="muted" size={16}/>Enable sound</button>:
      <button className="ar-icon" aria-label={mute?'Enable sound':'Mute sound'}
        onClick={()=>setPrefs({...prefs,audio:{...prefs.audio,mute:!mute}})}>
        <Icon name={mute?'muted':'sound'}/>
      </button>)}
    </header>
    <div className="ll-page">
      <div className="ar-kicker"><Icon name={after?'crane':'lantern'} size={21}/>{after?'Epilogue':'Prologue'}</div>
      <h1>{after?'The first ferry':'The night the bells fell silent'}</h1>
      {after?<div className="ll-verse">
        <p>By morning the city had found its voice. Shutters rattled open. Someone called for the ferry.</p>
        <p>I took my old place at the oar. From the bank, my mother waved a strip of red silk.</p>
        <p>I left the lantern burning so she could follow me across.</p>
      </div>:<div className="ll-verse">
        <p>Every night, twelve bells kept our city hanging by a thread above the river.</p>
        <p>Then the rain came. A knot of shadow caught in each rope. One by one, the bells went quiet.</p>
        <p>At the last ferry stop, a single flame was still burning.</p>
      </div>}
      <button ref={btn} className="ar-primary" onClick={()=>close(true)}>
        <Icon name={launch?'play':'back'} size={17}/>{launch?'Start stage':'Back to chapters'}</button>
    </div>
  </div>
}
