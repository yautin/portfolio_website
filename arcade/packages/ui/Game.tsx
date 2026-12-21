import {lazy,Suspense,useState,useCallback,useEffect,useLayoutEffect} from 'react'
import {useMenuPad} from '../input/menus'
import {unlockAudio} from '../platform/engine'
import type {GameMeta,Launch,RecordBook,Result} from '../platform/types'
import {Player} from './Player'
import type {Config} from './Settings'

const Kingdom=lazy(()=>import('../../apps/long-dog-grand-prix/crown/Crown'))
const Grid=lazy(()=>import('../../apps/long-dog-grand-prix/Grid'))
const Chapters=lazy(()=>import('../../apps/last-lantern/Chapters'))
const Fable=lazy(()=>import('../../apps/last-lantern/Fable'))
const Sentinels=lazy(()=>import('../../apps/cell-sentinels/Play'))

export type GameProps=Config&{
  game:GameMeta;book:RecordBook;profile:string;back:()=>void
  save:(n:number,result:Result)=>void
}
export function Game(props:GameProps){
  const {game,save,prefs,setPrefs}=props
  const [play,setPlay]=useState<{launch:Launch;audio:AudioContext|null;at:number}>()
  const [classic,setClassic]=useState(()=>new URLSearchParams(location.search).has('classic'))
  const kingdom=game.id==='long-dog-grand-prix'&&!classic
  const cells=game.id==='cell-sentinels'
  useMenuPad(!play&&!kingdom&&!cells)
  const [last,setLast]=useState<Launch|null>(null)
  const [story,read]=useState<{after:boolean;audio:AudioContext|null;launch?:Launch}>()
  const openStory=(after:boolean,launch?:Launch,bookmark?:Launch)=>{
    if(document.fullscreenElement)void document.exitFullscreen().catch(()=>{})
    if(bookmark)setLast(bookmark)
    setPlay(undefined)
    read({after,audio:unlockAudio(),launch})
  }
  useEffect(()=>()=>{
    void story?.audio?.close().catch(()=>{})
  },[story])
  useLayoutEffect(()=>{window.scrollTo({top:0,behavior:'instant'})},[story])
  const enter=useCallback((launch:Launch)=>{
    setPlay({launch,audio:unlockAudio(),at:performance.now()})
    setLast(launch)
  },[])
  const exit=useCallback(()=>{
    if(document.fullscreenElement)void document.exitFullscreen().catch(()=>{})
    setPlay(undefined)
  },[])
  const racing=game.id==='long-dog-grand-prix'
  if(!play)return <Suspense fallback={<p role="status" className="ar-wait">Opening {game.title}…</p>}>
    {cells?<Sentinels {...props}/>:kingdom?<Kingdom {...props} classic={()=>setClassic(true)}/>:racing?<Grid {...props} last={last} enter={enter} featured={()=>setClassic(false)}/>:
      story?<Fable {...story} prefs={prefs} setPrefs={setPrefs} close={proceed=>{
        if(story.launch&&proceed)enter(story.launch)
        read(undefined)
      }}/>:
      <Chapters {...props} last={last} enter={enter} read={openStory}/>}
  </Suspense>
  const {launch,audio,at}=play
  const next=!racing&&launch.level<game.levels.length-1&&!launch.trial?()=>enter({...launch,level:launch.level+1}):undefined
  return <Player key={at} game={game} book={props.book}
    advance={racing&&launch.cup&&launch.level%4!==3?table=>enter({...launch,table,level:launch.level+1}):undefined} prefs={prefs} setPrefs={setPrefs} audio={audio} launch={launch}
    ending={!racing&&!launch.trial&&!next?()=>openStory(true):undefined}
    exit={exit} retry={()=>enter(launch)} next={next} save={result=>save(launch.level,result)}/>
}
