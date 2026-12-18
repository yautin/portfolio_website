/** Drive through the real controller path with a synthetic standard gamepad.
    Run with tsx from the repository while Vite is serving the studio.
    Example: npx tsx arcade/tools/drive-browser.mjs 0 1440 900 */
import {mkdir,writeFile} from 'node:fs/promises'
import {chromium} from 'playwright'
import {Journey} from '../packages/last-lantern/journey.ts'
import {Walker,visit} from '../tests/walker.ts'
import {chapters} from '../packages/last-lantern/chapters.ts'
import {Race} from '../packages/after-midnight/physics.ts'
import {drive,testDrive,defaults} from '../tests/drive.ts'
import {courses} from '../packages/after-midnight/routes.ts'

const [level=0,width=1440,height=900]=process.argv.slice(2).map(Number)
const keeper=process.argv.includes('ll')
const tag=(keeper?'crossing-':'drive-')+level+'-'+width
const root='../Arcade-Studio'
await mkdir(root+'/Logs',{recursive:true})
await mkdir(root+'/Captures',{recursive:true})
const race=keeper?new Journey(visit(level),()=>{}):new Race(testDrive(level),()=>{})
const bot=new Walker()
const inputs=[]
while(keeper?!race.won:race.state==='playing'){
  const keys=keeper?bot.choose(race):drive(race)
  inputs.push([keys.right-keys.left,keys.up,keys.down,keys.a,keys.b,keys.c,keys.d])
  race.step(keys,defaults)
  if(inputs.length>36000)throw Error('Path unavailable')
}
const b=await chromium.launch({channel:'chrome',args:['--enable-webgl','--disable-renderer-backgrounding']})
const errors=[]
try{
  const p=await b.newPage({viewport:{width,height}})
  p.on('pageerror',e=>errors.push(String(e)))
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,280))})
  await p.routeWebSocket('**/*',()=>{})
  await p.addInitScript(({inputs,low})=>{
    localStorage.setItem('arcade:settings:1',JSON.stringify({throttle:false,quality:low?'low':'auto'}))
    let i=0
    const pad={id:'Synthetic controller',connected:true,mapping:'standard',buttons:Array.from({length:16},()=>({pressed:false,value:0})),axes:[0,0]}
    Object.defineProperty(navigator,'getGamepads',{value:()=>{
      const keys=inputs[i++]||[0,0,0,0,0,0,0]
      pad.axes[0]=keys[0]===0?0:keys[0]*.86+Math.sign(keys[0])*.14
      const index=[7,6,0,2,1,3]
      for(let n=0;n<index.length;n++){
        pad.buttons[index[n]].value=keys[n+1]
        pad.buttons[index[n]].pressed=!!keys[n+1]
      }
      return [pad]
    }})
    const frames=[]
    window.readSamples=()=>({frames,inputs:i})
    let stamp
    const sample=t=>{
      const status=window.arcadeMonitor?.()
      if(status?.mode==='playing'&&status.session?.stats?.frame>3){
        const frame=status.session.stats.frame
        if(stamp?.frame!==frame){
          if(stamp)frames.push([t-stamp.t,status.session.stats.calls??status.session.stats.draws,status.session.stats.triangles??0,status.session.stats.geometries??0])
          stamp={t,frame}
        }
      }else stamp=undefined
      requestAnimationFrame(sample)
    }
    requestAnimationFrame(sample)
  },{inputs,low:width<600})
  const url=process.env.ARCADE_BASE||'http://127.0.0.1:4196'
  await p.goto(url+'/arcade/apps/playground/?play&level='+level+(keeper?'&ll':''))
  await p.getByText('Start',{exact:true}).click()
  await p.waitForFunction(()=>window.arcadeMonitor?.().mode==='playing')
  console.log('Running',(keeper?chapters:courses)[level].name,'on',b.version())
  const begin=Date.now()
  await p.locator('.ar-finish').waitFor({timeout:((keeper?race.elapsed:courses[level].cutoff)+15)*1000})
  const elapsed=(Date.now()-begin)/1000
  const sample=await p.evaluate(()=>({...window.readSamples(),stat:window.arcadeMonitor()}))
  const {frames,inputs:seen,stat}=sample
  const ms=frames.slice(50).map(f=>f[0]).sort((a,b)=>a-b)
  const quantile=p=>ms[Math.min(ms.length-1,Math.floor(p*ms.length))]
  const report={
    browser:b.version(),level,width,height,elapsed,inputs:seen,frames:frames.length,
    p50:quantile(.5),p95:quantile(.95),p99:quantile(.99),max:ms.at(-1),
    maxCalls:Math.max(...frames.map(f=>f[1])),maxTriangles:Math.max(...frames.map(f=>f[2])),
    maxGeometries:Math.max(...frames.map(f=>f[3])),errors,stat
  }
  await p.waitForTimeout(250)
  await p.screenshot({path:root+'/Captures/'+tag+'-finish.jpg',quality:92})
  if(stat.mode==='won'&&!keeper){
    await p.getByRole('button',{name:'Watch replay'}).click()
    for(let n=0;n<3;n++){
      await p.waitForFunction(sec=>window.arcadeMonitor().session.elapsed>sec,8+n*7)
      await p.screenshot({path:root+'/Captures/'+tag+'-replay'+n+'.jpg',quality:92})
    }
    await p.getByRole('button',{name:'Pause',exact:true}).click()
    await p.getByRole('button',{name:'Restart drive'}).click()
    await p.waitForFunction(()=>window.arcadeMonitor().session.hasGhost)
    report.ghost=true
  }
  console.log(JSON.stringify(report))
  await writeFile(root+'/Logs/'+tag+'.json',JSON.stringify(report,null,2))
  if(stat.mode!=='won'||errors.length||(keeper?race.ticks!==stat.session.ticks:Math.abs(race.elapsed-stat.session.elapsed)>.02))process.exitCode=1
}finally{await b.close()}
