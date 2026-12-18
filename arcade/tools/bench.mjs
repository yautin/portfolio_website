// Browser timing and lifecycle probe. Production bundle and normal browser
// cache, no in-game hooks. Serve with preview.mjs before running this file.
import {chromium} from 'playwright'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'

const dir=resolve(process.env.ARCADE_STUDIO || '../Arcade-Studio','Logs')
const base='http://127.0.0.1:'+(process.env.ARCADE_PORT || 4212)
const cycles=6
const mobile=process.argv.includes('--mobile')
const viewport=mobile?{width:390,height:844}:{width:1440,height:900}
const b=await chromium.launch({channel:'chrome',args:['--enable-webgl','--enable-unsafe-swiftshader']})
const report={chrome:b.version(),viewport,errors:[],runs:{}}

async function setup(path){
  const p=await b.newPage({viewport,hasTouch:mobile,isMobile:mobile,deviceScaleFactor:mobile?2:1})
  p.setDefaultTimeout(8500)
  p.on('pageerror',e=>report.errors.push(String(e).slice(0,300)))
  p.on('console',m=>{if(m.type()==='error')report.errors.push(m.text().slice(0,300))})
  // Playwright's request routing disables the HTTP cache.
  const work=await p.context().newCDPSession(p)
  await work.send('Network.enable')
  await work.send('Network.setBlockedURLs',{urls:['https://*/*']})
  await p.addInitScript(()=>{
    const refs=new Set()
    const intervals=new Set()
    const frames=new Set()
    const raf=window.requestAnimationFrame.bind(window)
    const cancel=window.cancelAnimationFrame.bind(window)
    const start=window.setInterval.bind(window)
    const stop=window.clearInterval.bind(window)
    window.requestAnimationFrame=fn=>{
      const id=raf(t=>{frames.delete(id);fn(t)})
      frames.add(id)
      return id
    }
    window.cancelAnimationFrame=id=>{frames.delete(id);cancel(id)}
    window.setInterval=(...args)=>{
      const id=start(...args)
      intervals.add(id)
      return id
    }
    window.clearInterval=id=>{intervals.delete(id);stop(id)}
    window.AudioContext=class extends AudioContext {
      constructor(...args){
        super(...args)
        refs.add(this)
        this.addEventListener('statechange',()=>{if(this.state==='closed')refs.delete(this)})
      }
    }
    window.audit=()=>({
      audio:refs.size,canvas:document.querySelectorAll('.arcade canvas').length,
      frames:frames.size,intervals:intervals.size
    })
    window.toControl=[]
    let mark
    document.addEventListener('click',e=>{
      if(/^(Start event|Start stage|Restart drive|Restart stage)$/.test(e.target.closest('button')?.textContent.trim()))mark=performance.now()
    },true)
    new MutationObserver(()=>{
      if(!mark||!document.querySelector('.ar-transport'))return
      const from=mark
      mark=0
      // Allow a paint opportunity after the control surface is mounted.
      requestAnimationFrame(()=>requestAnimationFrame(()=>window.toControl.push(Math.round(performance.now()-from))))
    }).observe(document,{childList:true,subtree:true})
  })
  const res=await p.goto(base+path)
  if(!res.headers()['content-security-policy'])throw Error('Start the local preview with production headers first')
  return {p,work}
}

async function network(p){
  return p.evaluate(()=>{
    const entries=['navigation','resource'].flatMap(k=>performance.getEntriesByType(k))
      .filter(e=>e.name.startsWith(location.origin))
    const paths=entries.map(e=>({
      name:new URL(e.name).pathname,transfer:e.transferSize,body:e.encodedBodySize,decoded:e.decodedBodySize
    }))
    // Cached requests include the original response body in Resource
    // Timing, even on a 304. Count those bodies only once per path.
    const unique=[...new Map(paths.map(entry=>[entry.name,entry])).values()]
    const total=(items,key)=>items.reduce((sum,r)=>sum+r[key],0)
    const sizes={transfer:total(paths,'transfer'),body:total(unique,'body'),decoded:total(unique,'decoded')}
    const paints=Object.fromEntries(performance.getEntriesByType('paint').map(e=>[e.name,e.startTime]))
    return {sizes,paints,paths}
  })
}

async function profile(p,work){
  await p.waitForTimeout(390)
  await work.send('HeapProfiler.collectGarbage')
  const heap=await work.send('Runtime.getHeapUsage')
  const dom=await work.send('Memory.getDOMCounters')
  const counts=await p.evaluate(()=>window.audit())
  return {...counts,...dom,heap:heap.usedSize,buffers:heap.backingStorageSize}
}

async function game(id){
  const race=id==='after-midnight'
  const {p,work}=await setup('/fun/'+id)
  const run=report.runs[id]={returns:[]}
  const click=name=>p.getByRole('button',{name,exact:true}).click()
  const wait=selector=>p.locator(selector).first().waitFor()
  for(let i=0;i<cycles;i++){
    if(i)await p.locator((race?'.af-race':'.af-tale')+' .af-play').click()
    if(race)await wait('.am-display.ready')
    else await click('Begin journey')
    await click(race?'Start event':'Start stage')
    await wait('.ar-transport')
    await p.waitForTimeout(490)
    if(!i)run.cold=await network(p)
    await click('Pause')
    await click(race?'Restart drive':'Restart stage')
    await wait('.ar-transport')
    await p.waitForTimeout(350)
    await click('Pause')
    await click(race?'Back to garage':'Back to chapters')
    if(race)await wait('.am-display.ready')
    await click('Arcade')
    await wait('.af-bill')
    const state=await profile(p,work)
    run.returns.push(state)
    if(state.audio||state.canvas)report.errors.push(id+' leaked a surface or audio context')
    if(state.frames>report.idle.frames||state.intervals>report.idle.intervals)report.errors.push(id+' increase in callback count')
    console.log(id,i+1,JSON.stringify(state))
  }
  const times=await p.evaluate(()=>window.toControl)
  run.starts=times.filter((_,i)=>!(i%2))
  run.restarts=times.filter((_,i)=>i%2)
  if(times.length!==cycles*2||Math.max(...run.restarts)>1000)report.errors.push(id+' restart outside budget or missing samples')
  if(run.cold.sizes.transfer>(race?10:5)*1000000)report.errors.push(id+' transfer outside budget')
  console.log(id,run.cold.sizes,run.starts,run.restarts)
  await p.close()
}

try{
  const {p,work}=await setup('/fun')
  await p.locator('.af-bill').waitFor()
  await p.evaluate(()=>document.fonts.ready)
  await p.waitForTimeout(500)
  report.hub=await network(p)
  report.idle=await profile(p,work)
  console.log('foyer',report.hub.sizes)
  if(report.hub.paths.some(e=>/three\.module|last-lantern-.*\.js|\.mp4$|\.glb$/.test(e.name)))report.errors.push('unrequested game code or trailer')
  await p.close()
  await game('after-midnight')
  await game('last-lantern')
}finally{
  await b.close()
  await mkdir(dir,{recursive:true})
  await writeFile(resolve(dir,mobile?'bench-mobile.json':'bench.json'),JSON.stringify(report,null,2)+'\n')
  if(report.errors.length){console.error(report.errors);process.exitCode=1}
}
