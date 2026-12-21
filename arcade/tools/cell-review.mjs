// Browser probes for the static Vite build. The campaign is played entirely
// through the public controls, with no access to the game module or its state.
import {readFile,writeFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {resolve} from 'node:path'
import {cpus,platform,release} from 'node:os'
import assert from 'node:assert/strict'
import {ground} from '../../tests/e2e/cell-drill.js'
import {entry} from '../packages/platform/catalogue.ts'

export function timing(){
  const gl=WebGL2RenderingContext.prototype,clear=gl.clear
  const times=[],frames=[],costs=[]
  let stamp
  const waiting=new Set(),cancel=window.cancelAnimationFrame.bind(window)
  const loop=window.requestAnimationFrame.bind(window)
  window.requestAnimationFrame=cb=>{
    const id=loop(t=>{
      waiting.delete(id)
      stamp=t
      if(frames.at(-1)!==t)frames.push(t)
      const before=times.length,from=performance.now()
      try{cb(t)}finally{
        stamp=undefined
        if(before<times.length)costs.push(performance.now()-from)
      }
    })
    waiting.add(id)
    return id
  }
  window.cancelAnimationFrame=id=>{waiting.delete(id);cancel(id)}
  window.cellPendingFrames=()=>waiting.size
  gl.clear=function(...args){
    if(stamp!==undefined&&this.canvas.classList.contains('cs-actors')&&stamp!==times.at(-1)){
      times.push(stamp)
    }
    return clear.apply(this,args)
  }
  window.readCellTiming=()=>{
    const gaps=times.slice(1).map((t,i)=>t-times[i]).sort((a,b)=>a-b)
    const last=times.at(-1),first=times[0]
    const duration=(last-first)/1000
    const stalls=gaps.filter(x=>x>50.5).length
    costs.sort((a,b)=>a-b)
    const at=(level,data=gaps)=>Number(data[Math.floor((data.length-1)*level)]?.toFixed(2))
    const out={count:gaps.length,fps:Number((gaps.length/duration).toFixed(2)),p50:at(.5),p95:at(.95),p99:at(.99),worst:at(1),stalls,
      callbacks:frames.length,work50:at(.5,costs),work95:at(.95,costs),workMax:at(1,costs)}
    times.length=frames.length=costs.length=0
    return out
  }
}

export async function review({browser,site,folder,args,mobile=false}){
  const cells=entry('cell-sentinels')
  const direct=site.origin+cells.path
  const name=(args.has('webkit')?'webkit-':'chrome-')+(mobile?'phone':'desktop')+(args.has('full')?'-campaign':'')
  const viewport=mobile?{width:390,height:844}:{width:1512,height:982}
  const page=await browser.newPage({viewport,hasTouch:mobile,isMobile:mobile,deviceScaleFactor:mobile?2:1,serviceWorkers:'block'})
  const result={viewport,version:browser.version(),cpu:cpus()[0]?.model,os:platform()+' '+release(),
    errors:[],outside:[],policy:[],times:[],restarts:[],returns:[],waves:[],violations:[]}
  const log=()=>writeFile(folder+'/'+name+'.json',JSON.stringify(result,null,2))
  const button=(label,scope=page)=>scope.getByRole('button',{name:label,exact:true})
  const tap=locator=>mobile?locator.tap():locator.click()
  const press=label=>tap(button(label))
  const capture=label=>page.screenshot({path:folder+'/'+name+'-'+label+'.png',scale:'css'})
  const find=selector=>page.locator(selector).first().waitFor({state:'visible'})
  const pause=()=>press('Pause')
  const errors=result.errors
  page.setDefaultTimeout(9500)
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  page.on('request',r=>{if(/^https?:/.test(r.url())&&new URL(r.url()).origin!==site.origin)result.outside.push(new URL(r.url()).origin)})
  let cdp
  if(args.has('webkit')){
    await page.route('**/*',r=>new URL(r.request().url()).origin===site.origin?r.continue():r.abort())
    await page.routeWebSocket(url=>url.origin!==site.origin.replace(/^http/,'ws'),ws=>{
      result.outside.push(new URL(ws.url()).origin)
      return ws.close()
    })
  }else{
    cdp=await page.context().newCDPSession(page)
    await cdp.send('Network.enable')
    await cdp.send('Network.setBlockedURLs',{urlPatterns:[{urlPattern:site.origin+'/*',block:false}],urls:['http://*/*','https://*/*','ws://*/*','wss://*/*']})
  }
  await page.addInitScript(timing)
  const quality=args.has('high')?'high':mobile?'low':'auto'
  result.quality=quality
  await page.addInitScript(quality=>{
    if(quality!=='auto')localStorage.setItem('arcade:settings:1',JSON.stringify({quality}))
    window.policy=[]
    document.addEventListener('securitypolicyviolation',e=>window.policy.push([e.effectiveDirective,e.blockedURI]))
    const mounted=new Set()
    window.AudioContext=class extends AudioContext {
      constructor(...args){
        super(...args)
        mounted.add(this)
        this.addEventListener('statechange',()=>{if(this.state==='closed')mounted.delete(this)})
      }
    }
    window.liveAudio=()=>mounted.size
    window.saved=0
    const write=Storage.prototype.setItem
    Storage.prototype.setItem=function(k,v){
      if(k==='arcade:book:1:guest:cell-sentinels')window.saved++
      return write.call(this,k,v)
    }
  },quality)
  const audit=async label=>{
    if(!args.has('axe'))return
    const axe=await readFile(createRequire(import.meta.url).resolve('axe-core/axe.min.js',{paths:[resolve('../Arcade-Studio/Tools')]}),'utf8')
    if(!await page.evaluate(()=>!!window.axe))await page.evaluate(axe)
    const issues=await page.evaluate(async()=>{
      const res=await window.axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa','wcag22aa']},
        resultTypes:['violations']})
      return res.violations.map(v=>({id:v.id,nodes:v.nodes.slice(0,4).map(n=>[n.target,n.failureSummary])}))
    })
    if(issues.length)result.violations.push({label,issues})
  }
  const complete=async()=>{
    const steps=JSON.parse(await readFile(new URL('../tests/sentinels/vault.json',import.meta.url),'utf8'))
    const positions=new Map()
    const clickPoint=async(p,offset=false)=>{
      const point=await ground(page,p.x,p.y,mobile&&offset)
      if(mobile)await page.touchscreen.tap(...point)
      else await page.mouse.click(...point)
    }
    const roster=async()=>{
      if(!await page.locator('.cs-roster').isVisible())await press('Back')
      await find('.cs-roster')
    }
    const inspect=async id=>{
      if((await page.locator('.cs-unit h3 small').allTextContents()).includes('#'+id))return
      await clickPoint(positions.get(id))
      await page.locator('.cs-unit h3 small').filter({hasText:new RegExp('^#'+id+'$')}).waitFor()
    }
    if(args.has('fast'))await press('Speed 1×')
    const start=Date.now()
    for(const {w,cmd} of steps){
      switch(cmd.type){
        case 'place':{
          await roster()
          await tap(page.locator('[data-cs-hero="'+cmd.hero+'"]'))
          await clickPoint(cmd.p,true)
          if(mobile)await press('Place')
          const id=Number((await page.locator('.cs-unit h3 small').textContent()).slice(1))
          positions.set(id,cmd.p)
          break
        }
        case 'captain':
          await press('Choose captain')
          await tap(page.locator('.cs-squad button').filter({has:page.locator('b',{hasText:new RegExp('#'+cmd.id+'$')})}))
          break
        case 'aim':
          await inspect(cmd.id)
          await press('Aim sector')
          await clickPoint(cmd.p,true)
          if(mobile)await press('Confirm')
          await page.locator('.cs-adjust').waitFor({state:'hidden'})
          break
        case 'upgrade':
          await inspect(cmd.id)
          await tap(page.locator('[data-path="'+cmd.path+'"]'))
          await tap(page.locator('.cs-buy .cs-go'))
          await page.locator('.cs-buy').waitFor({state:'hidden'})
          assert.equal(await page.locator('[data-path="'+cmd.path+'"] [data-filled=true]').count(),cmd.tier)
          break
        case 'recall':{
          await press('Recall')
          const gate=page.locator('.cs-memory').filter({hasText:cmd.counter}).getByRole('button',{name:cmd.lane==='upper'?/Upper/:/Lower/})
          if(await gate.getAttribute('aria-pressed')!=='true')await tap(gate)
          await gate.locator('[aria-hidden=true]').first().waitFor()
          break
        }
        case 'launch':{
          const summary=await page.locator('.cs-vitals').innerText()
          if([3,8,13,15].includes(w))await audit('planning '+w)
          const from=Date.now()
          await press('Start wave '+w)
          await find('.cs-live')
          await page.waitForTimeout(420)
          await page.evaluate(()=>window.readCellTiming())
          if([1,4,11,14,15].includes(w)){
            await page.waitForTimeout(args.has('fast')?2700:5400)
            await capture('wave-'+w)
          }
          if(w<15)await button('Start wave '+(w+1)).waitFor({timeout:65000})
          else await page.getByRole('heading',{name:'Heart protected'}).waitFor({timeout:65000})
          const perf=await page.evaluate(()=>window.readCellTiming())
          result.waves.push({w,summary,ms:Date.now()-from,perf})
          console.log(name,'cleared',w,'ms',Date.now()-from,'fps',perf.fps,'p95',perf.p95)
          await log()
          break
        }
        default:throw Error('Unexpected command '+cmd.type)
      }
    }
    result.duration=Date.now()-start
    result.finish=await page.locator('.ar-curtain-inner').innerText()
    result.book=await page.evaluate(()=>JSON.parse(localStorage.getItem('arcade:book:1:guest:cell-sentinels')))
    assert.equal(await page.evaluate(()=>window.saved),1)
    assert.deepEqual(Object.keys(result.book.results),['0'])
    await page.locator('.ar-curtain-inner').evaluate(el=>
      Promise.all(el.getAnimations().map(animation=>animation.finished)))
    await audit('victory')
    await capture('victory')
    console.log(result.finish,result.book)
  }
  try{
    const response=await page.goto(direct)
    assert.ok(await response.headerValue('content-security-policy'))
    await find('.cs-hud')
    result.toControl=await page.evaluate(()=>performance.now())
    assert.equal(await page.evaluate(()=>typeof window.arcadeMonitor),'undefined')
    assert.equal(await page.locator('link[rel=canonical]').getAttribute('href'),cells.url)
    await page.evaluate(()=>document.fonts.ready)
    await page.waitForTimeout(600)
    result.graphics=await page.evaluate(()=>{
      const el=document.querySelector('.cs-actors'),gl=el.getContext('webgl2')
      const info=gl.getExtension('WEBGL_debug_renderer_info')
      return {gpu:info?gl.getParameter(info.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER),
        pixels:[el.width,el.height],dpr:devicePixelRatio}
    })
    result.cold=await page.evaluate(()=>{
      const entries=[...performance.getEntriesByType('navigation'),...performance.getEntriesByType('resource')]
      const total=key=>entries.reduce((sum,item)=>sum+item[key],0)
      return {requests:entries.length,decoded:total('decodedBodySize'),encoded:total('encodedBodySize'),wire:total('transferSize'),
       files:entries.map(e=>[new URL(e.name).pathname,e.decodedBodySize,e.encodedBodySize])}
    })
    console.log(name,result.toControl+'ms',result.cold.requests,'requests',result.cold.encoded,'encoded bytes')
    await capture('board')
    await page.evaluate(()=>window.readCellTiming())
    await audit('opening')
    if(args.has('full')){
      await complete()
    }else{
      await tap(page.locator('[data-cs-hero="Pip"]'))
      const p=await ground(page,606,410,mobile)
      if(mobile){await page.touchscreen.tap(...p);await press('Place')}
      else await page.mouse.click(...p)
      await tap(page.locator('[data-path="1"]'))
      await audit('preview')
      await tap(page.locator('.cs-buy .cs-go'))
      await press('Wave forecast')
      await audit('forecast')
      await press('Field guide')
      await audit('guide')
      await press('Choose captain')
      await tap(page.locator('.cs-squad button').first())
      await audit('captain')
      await press('Start wave 1')
      await page.waitForTimeout(args.has('profile')?9500:1800)
      result.opening=await page.evaluate(()=>window.readCellTiming())
      console.log('Renderer',result.graphics,'opening',result.opening)
      await pause()
      await audit('pause')
      await press('Retry wave')
      await find('.cs-roster')
      assert.match(await page.locator('.cs-vitals').innerText(),/250/)
      await pause()
      await press('Restart run')
      await find('.cs-roster')
      await pause()
    }
    result.policy=await page.evaluate(()=>window.policy)
    const origin=await page.evaluate(()=>performance.timeOrigin)
    const leave=async(again)=>{
      // Arcade replaces the direct route. Keep a copy for Back so cache,
      // listener and GPU checks span all five visits in this document.
      if(again)await page.evaluate(()=>history.pushState(history.state,'',location.href))
      await press('Back to arcade')
      await find('article.af-cell .af-progress')
      const poster=page.locator('article.af-cell')
      assert.equal(await poster.locator('.af-play').count(),0)
      assert.equal((await poster.locator('.af-progress').textContent()).trim(),'In progress')
      assert.ok(await poster.evaluate(e=>document.activeElement===e),'Cell Sentinels poster lost focus')
    }
    await leave(true)
    await capture('foyer')
    for(let i=0;i<5;i++){
      const start=Date.now()
      await page.evaluate(()=>history.back())
      await page.waitForURL(direct)
      await find('.cs-hud')
      result.times.push(Date.now()-start)
      assert.equal(await page.evaluate(()=>performance.timeOrigin),origin,'Preview reloaded during a warm launch')
      await pause()
      const restart=Date.now()
      await press('Restart run')
      await find('.cs-hud')
      result.restarts.push(Date.now()-restart)
      await pause()
      await leave(i<4)
      await page.waitForFunction(()=>window.liveAudio()===0)
      assert.equal(await page.locator('.cs-layer').count(),0)
      if(cdp)await cdp.send('HeapProfiler.collectGarbage')
      await page.waitForTimeout(220)
      const resources=await page.evaluate(()=>({
        audio:window.liveAudio(),canvas:document.querySelectorAll('canvas').length,frames:window.cellPendingFrames(),
        surfaces:Array.from(document.querySelectorAll('canvas'),el=>el.className||el.id||el.parentElement?.className||'unlabelled')
      }))
      if(cdp)Object.assign(resources,await cdp.send('Memory.getDOMCounters'),{heap:(await cdp.send('Runtime.getHeapUsage')).usedSize})
      result.returns.push(resources)
    }
    assert.ok(Math.max(...result.restarts)<1000,'Restart over one second')
    for(const key of ['jsEventListeners','nodes','frames']){
      const series=result.returns.map(r=>r[key])
      assert.ok(!series.every((n,i)=>!i||n>series[i-1])||series.at(-1)-series[0]<5,key+' grew after every exit')
    }
    for(const [path,selector] of [[entry('last-lantern').path,'.ar-title-tools'],[entry('long-dog-grand-prix').path,'.ar-title-tools'],['/fun','.af-bill']]){
      await page.goto(site.origin+path)
      await find(selector)
      result.policy.push(...await page.evaluate(()=>window.policy))
    }
    const other=await page.evaluate(()=>performance.getEntriesByType('resource').map(e=>new URL(e.name).pathname)
      .filter(p=>/three|phaser|cell-sentinels\/(heroes|invaders)/i.test(p)))
    assert.deepEqual(other,[])
    assert.deepEqual(result.policy,[])
    assert.deepEqual(result.outside,[])
    assert.deepEqual(errors,[])
    console.log('Cached ms',result.times,'errors',errors,'a11y',JSON.stringify(result.violations))
    assert.deepEqual(result.violations,[])
  }catch(e){
    console.log((await page.locator('body').innerText()).slice(-700))
    await capture('failed')
    throw e
  }finally{await log();await page.close()}
}
