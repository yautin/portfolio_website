import {lazy,Suspense,useState,useCallback} from 'react'
import {unlockAudio} from '../platform/engine'
import type {GameMeta,Launch,RecordBook,Result} from '../platform/types'
import {Player} from './Player'
import type {Config} from './Settings'

const Garage=lazy(()=>import('../../apps/after-midnight/Garage'))

type GameProps=Config&{
  game:GameMeta;book:RecordBook;profile:string;back:()=>void
  save:(n:number,result:Result)=>void
}
export function Game(props:GameProps){
  const {game,save,prefs,setPrefs}=props
  const [play,setPlay]=useState<{launch:Launch;audio:AudioContext|null;at:number}>()
  const [last,setLast]=useState<Launch|null>(null)
  const enter=useCallback((launch:Launch)=>{
    setPlay({launch,audio:unlockAudio(),at:performance.now()})
    setLast(launch)
  },[])
  const exit=useCallback(()=>{
    if(document.fullscreenElement)void document.exitFullscreen().catch(()=>{})
    setPlay(undefined)
  },[])
  if(!play)return <Suspense fallback={<p role="status" className="ar-wait">Opening {game.title}…</p>}>
    <Garage {...props} last={last} enter={enter}/>
  </Suspense>
  const {launch,audio,at}=play
  const next=launch.level<game.levels.length-1&&!launch.trial?()=>enter({...launch,level:launch.level+1}):undefined
  return <Player key={at} game={game} prefs={prefs} setPrefs={setPrefs} audio={audio} launch={launch}
    exit={exit} retry={()=>enter(launch)} next={next} save={result=>save(launch.level,result)}/>
}
