import {useLayoutEffect,useRef,useState} from 'react'
import {Link} from 'react-router'
import type {GameMeta} from '../../packages/platform/types'
import {Icon} from '../../packages/ui/Icons'
import {entry} from '../../packages/platform/catalogue'
import {playable} from './programme'

export function Trailer({game,close,resume}:{game:GameMeta;close:()=>void;resume:boolean}){
  const box=useRef<HTMLDialogElement>(null)
  const film=useRef<HTMLVideoElement>(null)
  const [failed,unavailable]=useState(false)
  const base='/arcade/'+game.id+'/preview'
  useLayoutEffect(()=>{
    const dialog=box.current!
    const video=film.current
    dialog.showModal()
    // The user chose a preview. Native controls handle unmute, captions,
    // scrubbing and fullscreen even when autoplay is blocked.
    if(!video)return ()=>dialog.close()
    video.muted=true
    void video.play().catch(()=>{})
    const stop=()=>{if(document.hidden)video.pause()}
    document.addEventListener('visibilitychange',stop)
    return ()=>{
      document.removeEventListener('visibilitychange',stop)
      video.pause()
      dialog.close()
    }
  },[])
  return <dialog className="af-theatre" ref={box} aria-label={game.title+' trailer'}
    onCancel={e=>{e.preventDefault();close()}}
    onClick={e=>{if(e.target===e.currentTarget)close()}}>
    <div className="af-screen">
      <div className="af-theatre-head">
        <h2>{game.title}</h2><button className="ar-icon" aria-label="Close trailer" onClick={close}><Icon name="close"/></button>
      </div>
      {failed?<p role="alert" className="af-missing">The trailer couldn’t load.{playable(game.id)&&' You can still open the game.'}</p>:
        <video ref={film} muted controls playsInline src={base+'.mp4'} aria-label={game.title+' gameplay'}
          aria-describedby="af-about" onError={()=>unavailable(true)}>
          <track kind="captions" src={base+'.vtt'} srcLang="en" label="English"/>
        </video>}
      <div className="af-theatre-tail">
        <p id="af-about">{game.description}</p>
        {playable(game.id)?<Link state={{foyer:true}} to={entry(game.id).path} className="ar-primary"><Icon name="play" size={15}/>{resume?'Continue':'Play game'}</Link>:<span className="af-progress">In progress</span>}
      </div>
    </div>
  </dialog>
}
