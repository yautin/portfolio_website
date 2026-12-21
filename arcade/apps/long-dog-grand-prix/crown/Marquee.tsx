import {useEffect,useRef,useState} from 'react'
import {Icon} from '../../../packages/ui/Icons'
import {TitleTools,type TitleProps} from '../../../packages/ui/TitleTools'
import {graphics} from './board'

export function LaunchButton({text,go}:{text:string;go:()=>void}){
 return <button type="button" className="cp-go" onClick={go}>
  <b>{text}</b><span aria-hidden="true"><i/><i/><i/></span>
 </button>
}

export function GuideButton({open}:{open:()=>void}){
 return <button type="button" className="cp-tips" onClick={open}><Icon name="pad" size={23}/>Controls</button>
}

function saveData(){
 const network=(navigator as Navigator&{connection?:{saveData?:boolean}}).connection
 return !!network?.saveData
}

type Props=TitleProps&{unlock?:()=>void;guide:boolean;open:()=>void;begin:()=>void;classic:()=>void}
export function Marquee(props:Props){
 const film=useRef<HTMLVideoElement>(null)
 const {reduce}=props.prefs
 const [preference,play]=useState<{on:boolean;reduce:boolean}>()
 const playing=preference?.reduce===reduce?preference.on:!reduce&&!saveData()
 const enabled=playing||!!preference
 const [error,fail]=useState(false)
 const [take,setTake]=useState(0)
 const [compat,setCompat]=useState(false)
 useEffect(()=>{
  const video=film.current!
  if(!enabled)return
  video.muted=true
  // Pick one file before fetching. Some browsers can demux AV1 but
  // cannot decode it on the current GPU. Retry those on the AVC cut.
  const av1=!compat&&!!video.canPlayType('video/mp4; codecs="av01.0.05M.08"')
  const problem=()=>{
   if(av1&&video.error?.code===MediaError.MEDIA_ERR_DECODE){setCompat(true);return}
   fail(true);play({on:false,reduce})
  }
  video.addEventListener('error',problem)
  video.src=graphics+(av1?'title.mp4':'title-h264.mp4')
  return ()=>{
   video.removeEventListener('error',problem)
   video.pause()
   video.removeAttribute('src')
   video.load()
  }
 },[enabled,take,reduce,compat])
 useEffect(()=>{
  const video=film.current!
  if(!enabled)return
  let request=0
  function sync(){
   const id=++request
   if(!playing||document.hidden||document.querySelector('dialog[open]'))video.pause()
   else void video.play().catch(()=>{if(request===id&&!video.error)play({on:false,reduce})})
  }
  const observer=new MutationObserver(sync)
  observer.observe(video.closest('.cp-start')!,{subtree:true,childList:true,attributes:true,attributeFilter:['open']})
  document.addEventListener('visibilitychange',sync)
  sync()
  return ()=>{
   request++
   document.removeEventListener('visibilitychange',sync)
   observer.disconnect()
   video.pause()
  }
 },[enabled,take,playing,reduce,compat])
 function toggle(){
  if(error){fail(false);setTake(n=>n+1)}
  play({on:!playing,reduce})
 }
 const motion=<button type="button" className="ar-icon cp-motion" aria-label={playing?'Pause intro':'Play intro'} onClick={toggle}>
  <Icon name={playing?'pause':'play'} size={18}/>
 </button>
 return <>
  <div className="cp-film" aria-hidden="true">
   <img src={graphics+'title.webp'} alt="" fetchPriority="high" draggable="false"/>
   <video ref={film} playsInline muted loop preload="none" disablePictureInPicture disableRemotePlayback hidden={error} tabIndex={-1}/>
  </div>
  <TitleTools {...props} extra={motion}/>
  <section className="cp-marquee" aria-label="Title screen">
   <h1><img alt={props.game.title} src={graphics+'royal-mark.svg'} width="770" height="268" draggable="false"/></h1>
   <LaunchButton text="Start race" go={props.begin}/>
  </section>
  <div className="cp-extras">
   <GuideButton open={props.open}/>
   <button type="button" onClick={props.classic}>Classic cups <Icon name="next" size={18}/></button>
  </div>
 </>
}
