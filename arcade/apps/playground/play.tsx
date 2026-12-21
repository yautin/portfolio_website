import {useState,StrictMode} from 'react'
import {Game} from '../../packages/ui/Game'
import {readBook,record,storeBook} from '../../packages/platform/book'
import {createRoot} from 'react-dom/client'
import {Player} from '../../packages/ui/Player'
import {readSettings,storeSettings} from '../../packages/platform/settings'
import {unlockAudio} from '../../packages/platform/engine'
import {lantern} from '../../packages/last-lantern/meta'
import {derby} from '../../packages/long-dog-grand-prix/meta'
import {testDrive} from '../../tests/drive'
import type {Launch} from '../../packages/platform/types'
import '../../packages/ui/common.css'
const q=new URLSearchParams(location.search)
export function Studio(){
  const [prefs,configure]=useState(readSettings)
  const [active,setGame]=useState<{launch:Launch;ctx:AudioContext|null;key:number}>()
  const game=q.has('ll')?lantern:derby
  const [book,setBook]=useState(()=>readBook(game.id,'studio'))
  if(q.has('menu'))return <main className="arcade"><Game game={game} profile="studio" prefs={prefs}
    setPrefs={p=>{configure(p);storeSettings(p)}} book={book} save={(level,r)=>{
      const next=record(book,level,r)
      storeBook(game.id,'studio',next)
      setBook(next)
    }} back={()=>{location.search='?play'}}/></main>
  function start(){
    const launch=testDrive(Number(q.get('level')),Number(q.get('dog')??1))
    launch.id=game.id;launch.paint=Number(q.get('paint'));launch.ghost=true
    setGame({launch,ctx:unlockAudio(),key:performance.now()})
  }
  return <main className="arcade">
    {!active?<div style={{padding:'10vw'}}>
      <h1>{game.title}</h1><p>{game.levels[Number(q.get('level'))].goal}</p>
      <p>{q.has('ll')?'A / D to move · Space to jump · K to place or recall · Shift to dash · J to strike or parry':'A / D to steer · Space to drift · S to brake · E for item'} · P to pause</p>
      <button className="ar-primary" onClick={start}>Start</button>
    </div>:<Player key={active.key} launch={active.launch} game={game} audio={active.ctx} prefs={prefs}
      setPrefs={p=>{configure(p);storeSettings(p)}} exit={()=>setGame(undefined)} retry={start} save={()=>{}}/>}
  </main>
}
createRoot(document.getElementById('stage')!).render(<StrictMode><Studio/></StrictMode>)
