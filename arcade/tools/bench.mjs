// Browser timing and lifecycle probe. Production bundle and normal browser
// cache, no in-game hooks. Serve with preview.mjs before running this file.
import {gate,raceSetup,exitGrid} from './crown-setup.mjs'
import {chromium} from 'playwright'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {cpus,platform,release} from 'node:os'
import {tsImport} from 'tsx/esm/api'

const dir=resolve(process.env.ARCADE_STUDIO || '../Arcade-Studio','Logs')
const base='http://127.0.0.1:'+Number(process.env.ARCADE_PORT || 4212)
// Exercise the full Crownpaw exit path repeatedly without a frame benchmark.
const soak=process.argv.includes('--soak')
const cycles=soak?30:6
const mobile=process.argv.includes('--mobile')
const viewport=mobile?{width:390,height:844}:{width:1440,height:900}
// Use the full-race pilot's opening sector on both profiles. The desktop and
// phone get exactly the same input ticks, with no simulated browser clock.
const {trace}=await tsImport('../tests/crownPilot.ts',import.meta.url)
const {entry}=await tsImport('../packages/platform/catalogue.ts',import.meta.url)
// With the current item pool, sampling steering every other tick takes
// the turbine updraft on lap two and covers both branches of each split.
// Keep the short run's opening input unchanged for comparisons.
const tour=process.argv.includes('--tour')
const {inputs,marks}=trace(0,false,false,tour?2:1)
const sectors=['roof','slalom','palace','glide','arch','spiral','descent','street','updraft','court','high']
const until=tour?Math.max(marks.home,...sectors.map(key=>marks[key]))+155:marks.castle
if(!Number.isFinite(until)||until+6>inputs.length)throw Error('Benchmark input no longer covers the requested routes')
const b=await chromium.launch({channel:'chrome',args:['--enable-webgl','--enable-unsafe-swiftshader','--disable-renderer-backgrounding']})
const report={chrome:b.version(),viewport,quality:mobile?'low':'auto',emulatedMobile:mobile,
  os:platform()+' '+release(),cpu:cpus()[0]?.model,errors:[],runs:{}}

async function setup(path,kingdom=false){
  const p=await b.newPage({viewport,hasTouch:mobile,isMobile:mobile,deviceScaleFactor:mobile?2:1,serviceWorkers:'block'})
  p.setDefaultTimeout(8500)
  p.on('pageerror',e=>report.errors.push(String(e).slice(0,300)))
  p.on('console',m=>{if(m.type()==='error')report.errors.push(m.text().slice(0,300))})
  // Playwright's request routing disables the HTTP cache.
  const work=await p.context().newCDPSession(p)
  await work.send('Network.enable')
  await work.send('Network.setBlockedURLs',{
    urlPatterns:[{urlPattern:base+'/*',block:false}],
    urls:['http://*/*','https://*/*','ws://*/*','wss://*/*']
  })
  p.on('request',r=>{
    if(/^https?:/.test(r.url())&&new URL(r.url()).origin!==base)report.errors.push('Off-site request blocked')
  })
  await p.addInitScript(({phone,commands})=>{
    performance.setResourceTimingBufferSize(2000)
    if(phone)localStorage.setItem('arcade:settings:1',JSON.stringify({quality:'low'}))
    if(commands){
      const buttons=Array.from({length:16},()=>({value:0,pressed:false}))
      const pad={mapping:'standard',connected:true,index:0,axes:[0,0],buttons}
      const indices=[7,6,0,2,1,3]
      window.tick=0
      window.stopPilot=()=>{commands=null}
      Object.defineProperty(navigator,'getGamepads',{value:()=>{
        if(!commands||window.tick===commands.length||(!window.tick&&!document.querySelector('.ar-transport')))return []
        const keys=commands[window.tick++]
        pad.axes[0]=keys[0]*.86+Math.sign(keys[0])*.14
        indices.forEach((k,j)=>{
          buttons[k].value=keys[j+1]
          buttons[k].pressed=keys[j+1]>.5
        })
        return [pad]
      }})
    }
    // A low-tier frame can span two RAFs. Count a frame only when the game
    // submits geometry, whether it uses an indexed, array or instanced draw.
    let stamp
    window.renderTimes=[]
    const gl=WebGL2RenderingContext.prototype
    const contexts=new Set(),seen=new WeakSet()
    for(const name of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced']){
      const draw=gl[name]
      gl[name]=function(...args){
        if(!seen.has(this)){
          seen.add(this)
          contexts.add(new WeakRef(this))
        }
        if(stamp!==undefined){
          let frame=window.renderTimes.at(-1)
          if(frame?.stamp!==stamp&&this.canvas.closest?.('.ar-stage')){
            frame={stamp,submitted:performance.now(),tick:window.tick,calls:0}
            window.renderTimes.push(frame)
          }
          if(frame?.stamp===stamp)frame.calls++
        }
        return draw.apply(this,args)
      }
    }
    const refs=new Set()
    const intervals=new Set()
    const frames=new Set()
    const raf=window.requestAnimationFrame.bind(window)
    const cancel=window.cancelAnimationFrame.bind(window)
    const start=window.setInterval.bind(window)
    const stop=window.clearInterval.bind(window)
    window.requestAnimationFrame=fn=>{
      const id=raf(t=>{
        frames.delete(id)
        stamp=t
        try{fn(t)}finally{stamp=undefined}
      })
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
    window.releaseSamples=()=>{
      // Probe-owned frame histories otherwise grow on every trip back to the
      // foyer and distort the post-GC heap trend. Keep all live references.
      window.renderTimes=[]
      for(const ref of contexts)if(!ref.deref())contexts.delete(ref)
    }
    window.audit=()=>({
      audio:refs.size,canvas:document.querySelectorAll('.arcade canvas').length,
      frames:frames.size,intervals:intervals.size,
      activeWebGL:[...contexts].filter(ref=>ref.deref()?.isContextLost()===false).length
    })
    window.toControl=[]
    let mark
    document.addEventListener('click',e=>{
      const action=e.target.closest('button')?.textContent.trim()
      if(/^(Race now|Start stage|Restart race|Restart stage)$/.test(action)){
        mark={action,from:performance.now(),draws:window.renderTimes.length}
      }
    },true)
    new MutationObserver(()=>{
      if(!mark||!document.querySelector('.ar-transport'))return
      const {action,from,draws}=mark
      mark=0
      // Require a fresh game draw and a paint opportunity after the controls
      // mount. Retain absolute times to split the network trace at that frame.
      function paint(now){
        const first=window.renderTimes[draws]
        if(document.querySelector('.ar-drive')&&(!first||first.stamp>=now)){
          requestAnimationFrame(paint)
          return
        }
        const at=performance.now()
        window.toControl.push({action,from,at,ms:+(at-from).toFixed(2)})
      }
      requestAnimationFrame(()=>requestAnimationFrame(paint))
    }).observe(document,{childList:true,subtree:true})
  },{phone:mobile,commands:kingdom?inputs.slice(0,until+6):null})
  const res=await p.goto(base+path)
  if(!res.headers()['content-security-policy'])throw Error('Start the local preview with production headers first')
  return {p,work}
}

async function network(p,from=0,until=Infinity){
  return p.evaluate(({from,until})=>{
    const entries=['navigation','resource'].flatMap(k=>performance.getEntriesByType(k))
      .filter(e=>new URL(e.name).origin===location.origin&&e.responseEnd>from&&e.responseEnd<=until)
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
  },{from,until})
}

async function profile(p,work){
  await p.waitForTimeout(390)
  await p.evaluate(()=>window.releaseSamples())
  await work.send('HeapProfiler.collectGarbage')
  const heap=await work.send('Runtime.getHeapUsage')
  const dom=await work.send('Memory.getDOMCounters')
  const counts=await p.evaluate(()=>window.audit())
  return {...counts,...dom,heap:heap.usedSize,buffers:heap.backingStorageSize}
}

function intervals(ts,minimum=100){
  const samples=ts.slice(1).map((v,j)=>v-ts[j]).sort((a,b)=>a-b)
  if(samples.length<minimum)throw Error('Insufficient rendered frames')
  const percentile=q=>+samples[Math.floor(samples.length*q)].toFixed(2)
  const duration=ts.at(-1)-ts[0]
  return {samples:samples.length,p50:percentile(.5),p95:percentile(.95),p99:percentile(.99),
    worst:+samples.at(-1).toFixed(2),duration:+duration.toFixed(2),fps:+(1000*samples.length/duration).toFixed(2)}
}

async function sampleRace(p,kingdom){
  let frames
  if(kingdom){
    await p.waitForFunction(end=>window.tick>=end,until,{timeout:tour?160000:60000})
    frames=await p.evaluate(({start,end})=>
      window.renderTimes.filter(f=>f.tick>=start&&f.tick<=end),{start:marks.gardens,end:until})
  }else{
    // Keep the original Sunset Bay keyboard drift as a separate comparison.
    await p.waitForTimeout(3200)
    await p.evaluate(()=>{window.renderTimes=[]})
    await p.waitForTimeout(2300)
    await p.keyboard.down('Space')
    await p.waitForTimeout(540)
    await p.keyboard.down('d')
    await p.waitForTimeout(386)
    await p.keyboard.up('Space')
    await p.keyboard.up('d')
    await p.waitForTimeout(6000)
    frames=await p.evaluate(()=>window.renderTimes)
  }
  const stamps=frames.map(f=>f.stamp)
  const calls=frames.map(f=>f.calls)
  const summary=intervals(stamps)
  // RAF times describe the browser's animation clock. Report the separate
  // real CPU time between first draw submissions too, without a GPU fence.
  summary.submission=intervals(frames.map(f=>f.submitted))
  summary.maxCalls=Math.max(...calls)
  summary.meanCalls=+(calls.reduce((a,v)=>a+v,0)/calls.length).toFixed(1)
  if(kingdom)summary.ticks=[frames[0].tick,frames.at(-1).tick]
  if(kingdom&&tour){
    summary.sectors={}
    for(const mark of sectors){
      const tick=marks[mark]
      const sample=frames.filter(f=>Math.abs(f.tick-tick)<=150)
      if(!Number.isFinite(tick)||sample.length<2)throw Error('Missing tour sample at '+mark)
      summary.sectors[mark]=intervals(sample.map(f=>f.stamp),60)
    }
  }
  return summary
}

async function game(id,classic=false){
  const race=id==='long-dog-grand-prix'
  const kingdom=race&&!classic
  const route=entry(id).path
  const {p,work}=await setup(route,kingdom)
  const key=classic?id+'-classic':id
  const run=report.runs[key]={returns:[]}
  const click=name=>p.getByRole('button',{name,exact:true}).click()
  const wait=selector=>p.locator(selector).first().waitFor()
  const title=()=>wait(kingdom?'.cp-paddock[data-ready=true] canvas':'.dg-scene canvas')
  async function control(n){
    await wait('.ar-transport')
    if(race)await wait(kingdom?'.cp-dash .cp-lap':'.dog-place')
    await p.waitForFunction(n=>window.toControl.length>=n,n)
    return p.evaluate(()=>window.toControl.at(-1))
  }
  for(let i=0;i<cycles;i++){
    if(i){
      if(race)await p.locator('.af-race .af-play').click()
      else await p.evaluate(()=>history.back())
      await p.waitForURL(base+route)
    }
    if(classic){
      await gate(p)
      await click('Classic cups')
    }
    if(kingdom)await raceSetup(p,{touch:mobile})
    else if(race)await title()
    else await click('Begin journey')
    await click(race?'Race now':'Start stage')
    const start=await control(i*2+1)
    await p.waitForTimeout(490)
    if(!i){
      run.title=await network(p,0,start.from)
      run.cold=await network(p,0,start.at)
      run.cold.toControlMs=+start.at.toFixed(2)
    }
    if(race&&!i){
      run.graphics=await p.locator('.ar-stage canvas').evaluate(canvas=>{
        const gl=canvas.getContext('webgl2')
        const debug=gl.getExtension('WEBGL_debug_renderer_info')
        return {width:canvas.width,height:canvas.height,
          renderer:gl.getParameter(debug?.UNMASKED_RENDERER_WEBGL??gl.RENDERER)}
      })
      if(!soak)run.frames=await sampleRace(p,kingdom)
      // The menu also polls the gamepad. Disarm even when a shorter sample
      // leaves a steering or item command in the recorded race input.
      if(kingdom)await p.evaluate(()=>window.stopPilot())
      if(!soak)console.log(key,'Rendered frames',run.frames)
    }
    await click('Pause')
    await click(race?'Restart race':'Restart stage')
    const retry=await control(i*2+2)
    if(!i){
      run.afterControl=await network(p,start.at,retry.from)
      run.retry=await network(p,retry.from,retry.at)
    }
    await p.waitForTimeout(350)
    await click('Pause')
    await click(race?'Back to grid':'Back to chapters')
    if(race)await title()
    if(kingdom)await exitGrid(p)
    // A direct preview replaces its history entry on exit. Retain a copy
    // for Back so warm launches share the same heap and timing counters.
    if(!race&&i+1<cycles)await p.evaluate(()=>history.pushState(history.state,'',location.href))
    await click('Arcade')
    await wait('.af-bill')
    const focus=race?'.af-race .af-play':'article.af-tale'
    if(!await p.locator(focus).evaluate(el=>el===document.activeElement))report.errors.push(key+' lost poster focus')
    let state=await profile(p,work)
    // A resize or focus restoration can schedule a one-shot RAF during GC.
    // Report both samples and fail if it is still pending after settling.
    if(state.frames>report.idle.frames||state.intervals>report.idle.intervals){
      console.log('Checking transient callbacks',key,i+1,state.frames,state.intervals)
      const later=await profile(p,work)
      state={...later,initialFrames:state.frames,initialIntervals:state.intervals}
    }
    run.returns.push(state)
    if(state.audio||state.canvas||state.activeWebGL)report.errors.push(key+' leaked a surface or audio context')
    if(state.frames>report.idle.frames||state.intervals>report.idle.intervals)report.errors.push(key+' increase in callback count')
    console.log(key,i+1,JSON.stringify(state))
  }
  // A stable number of live DOM surfaces is insufficient if GPU objects
  // retain detached canvas nodes through a shared texture after every exit.
  if(race&&run.returns.every((s,i,a)=>!i||s.nodes>a[i-1].nodes)&&
    run.returns.at(-1).nodes-run.returns[0].nodes>20)report.errors.push(key+' sustained node growth after garbage collection')
  if(run.returns.every((s,i,a)=>!i||s.jsEventListeners>a[i-1].jsEventListeners))report.errors.push(key+' sustained listener growth')
  const times=await p.evaluate(()=>window.toControl)
  run.starts=times.filter(t=>!t.action.startsWith('Restart')).map(t=>t.ms)
  run.restarts=times.filter(t=>t.action.startsWith('Restart')).map(t=>t.ms)
  if(run.starts.length!==cycles||run.restarts.length!==cycles||Math.max(...run.restarts)>1000)report.errors.push(key+' restart outside budget or missing samples')
  if(run.cold.sizes.transfer>(race?10:5)*1000000)report.errors.push(key+' transfer outside budget')
  console.log(key,run.cold.sizes,run.starts,run.restarts)
  await p.close()
}

try{
  const {p,work}=await setup('/fun')
  await p.locator('.af-bill').waitFor()
  await p.evaluate(()=>document.fonts.ready)
  await p.waitForTimeout(500)
  report.hub=await network(p)
  // A one-shot callback during initialization must not mask a leaked game loop.
  const firstIdle=await profile(p,work)
  const settled=await profile(p,work)
  report.idle={...settled,frames:Math.min(firstIdle.frames,settled.frames),
    intervals:Math.min(firstIdle.intervals,settled.intervals)}
  console.log('foyer',report.hub.sizes)
  const gameAsset=/three\.module|\/cell-sentinels\/(?:heroes|invaders)\.webp|\/(?:[Cc]rown|Grid|display|Play|WalletMount|long-dog-grand-prix|crownpaw-grand-prix|last-lantern|cell-sentinels)-.*\.js|\.mp4$|\.glbz?$|\.pack$/
  if(report.hub.paths.some(e=>gameAsset.test(e.name)))report.errors.push('unrequested game code or trailer')
  await p.close()
  await game('long-dog-grand-prix')
  if(!soak){
    await game('long-dog-grand-prix',true)
    if(!process.argv.includes('--race-only'))await game('last-lantern')
  }
}catch(e){
  report.errors.push(String(e).slice(0,600))
  throw e
}finally{
  await b.close()
  await mkdir(dir,{recursive:true})
  const name=(soak?'soak':'bench')+(mobile?'-mobile':'')+'.json'
  await writeFile(resolve(dir,name),JSON.stringify(report,null,2)+'\n')
  if(report.errors.length){console.error(report.errors);process.exitCode=1}
}
