import {useEffect, useState, useSyncExternalStore} from 'react'
import type {GameProps} from '../../packages/ui/Game'
import {Player} from '../../packages/ui/Player'
import {unlockAudio} from '../../packages/platform/engine'
import type {Launch} from '../../packages/platform/types'

import {Desk,type CellLaunch} from '../../packages/cell-sentinels/desk'
import {Board} from './Board'
import {Results} from './Results'
import './board.css'
import './finish.css'

function Dashboard({launch}:{launch:Launch}){
  const {desk}=launch as CellLaunch
  useSyncExternalStore(desk.subscribe,desk.snapshot)
  return <Board desk={desk}/>
}

export default function Play({game,profile,book,prefs,setPrefs,back,save}:GameProps){
  const [attempt, retry]=useState(0)
  const [run, setRun]=useState<{launch:CellLaunch;audio:AudioContext|null;attempt:number}>()
  useEffect(()=>{
    let live=true
    queueMicrotask(()=>{
      if(live)setRun({attempt,audio:unlockAudio(),launch:{desk:new Desk(),id:game.id,profile,generation:book.reset,level:0,vehicle:0,paint:0,ghost:false,trial:false}})
    })
    return ()=>{live=false}
  },[game.id,profile,book.reset,attempt])
  if(!run)return <p className="ar-wait" role="status">Opening Capillary Crossing…</p>
  return <Player key={run.attempt} {...run} game={game} Dashboard={Dashboard} ResultPanel={Results}
    book={book} prefs={prefs} setPrefs={setPrefs} exit={()=>{
      if(document.fullscreenElement)void document.exitFullscreen().catch(()=>{})
      back()
    }} retry={()=>retry(n=>n+1)} save={result=>save(0,result)}/>
}
