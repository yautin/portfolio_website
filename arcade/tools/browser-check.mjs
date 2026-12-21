// Exercise the production application served by preview.mjs. This runner
// only drives public controls, starting with an empty local browser profile.
import { chromium, webkit, firefox } from 'playwright'
import { mkdir, writeFile, readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { createRequire } from 'node:module'
import assert from 'node:assert/strict'
import {gate as kingdom,ready,raceSetup,exitGrid} from './crown-setup.mjs'
import { catalogue, entry } from '../packages/platform/catalogue.ts'

const choice = process.argv.slice(2).find(arg=>!arg.startsWith('--')) || 'chrome'
const raceOnly=process.argv.includes('--race-only')
const mobile = process.argv.includes('--mobile')
const engine = ({chrome:chromium,webkit,firefox})[choice]
if (!engine) throw Error('Use chrome, firefox or webkit')
const base = 'http://127.0.0.1:' + Number(process.env.ARCADE_PORT || 4212)
const studio = resolve(process.env.ARCADE_STUDIO || '../Arcade-Studio')
const key = choice + (mobile ? '-mobile' : '') + (process.env.ARCADE_TAKE || '')
const viewport = mobile ? {width:390,height:844} : {width:1440,height:900}
const options = choice === 'chrome' ? {channel:'chrome', args:['--enable-webgl','--enable-unsafe-swiftshader']} : {}
// A game-specific output folder can still use the sibling studio's shared lab.
const axe = process.argv.includes('--axe') ?
  await readFile(createRequire(import.meta.url).resolve('axe-core/axe.min.js',{
    paths:[resolve(studio,'Tools'),resolve('../Arcade-Studio/Tools')]
  }),'utf8') : null
const browser = await engine.launch(options)
const page = await browser.newPage({
  viewport,hasTouch:mobile,isMobile:mobile && choice!=='firefox',
  deviceScaleFactor:mobile?2:1,reducedMotion:'no-preference',serviceWorkers:'block',
})
const results = { choice, viewport, browser:browser.version(), screens:{}, violations:{}, errors:[], requests:[], outside:[] }
const {errors,requests,screens,violations} = results
page.setDefaultTimeout(8500)
page.on('pageerror', e=>errors.push(e.toString().slice(0,490)))
page.on('console',m=>{if(m.type()==='error') errors.push(m.text().slice(0,490))})
page.on('request',r=>{
  const {origin,pathname}=new URL(r.url())
  if (origin===base) requests.push(pathname)
  else if(/^https?:/.test(r.url())) results.outside.push(origin)
})
// No external form, authentication or wallet requests are needed.
await page.context().route(url=>/^https?:$/.test(url.protocol)&&url.origin!==base,r=>r.abort())
await page.context().routeWebSocket('**/*',ws=>{results.outside.push(new URL(ws.url()).origin);return ws.close()})
await page.addInitScript(()=>{
  window.policyFailures=[]
  document.addEventListener('securitypolicyviolation',e=>window.policyFailures.push([e.effectiveDirective,e.blockedURI]))
})
const press = async (name,scope=page) => {
  const target=scope.getByRole('button',{name,exact:true})
  if(mobile) await target.tap()
  else await target.click()
}
const wait = selector=>page.locator(selector).first().waitFor({state:'visible'})
async function dragStick(side){
  const stick=page.locator('.ar-stick')
  await stick.waitFor({state:'visible'})
  const box=await stick.boundingBox()
  const x=Math.round(box.x+box.width*.5),y=Math.round(box.y+box.height*.69)
  // Chrome supports trusted touch drags through CDP. Playwright's touch
  // API on the other engines only taps, so drag the same pointer surface.
  const touch=choice==='chrome'?await page.context().newCDPSession(page):null
  const send=(type,dx=0)=>touch.send('Input.dispatchTouchEvent',{
    type,touchPoints:type==='touchEnd'?[]:[{x:x+dx,y,id:1}]
  })
  try{
    if(touch)await send('touchStart')
    else{
      await page.mouse.move(x,y)
      await page.mouse.down()
    }
    await wait('.ar-stick[data-down=yes][data-direction=neutral] .ar-stick-base')
    const reach=await stick.evaluate(e=>parseFloat(e.style.getPropertyValue('--reach')))
    for(const [direction,dx] of [['right',19],['right',115],['left',-22]]){
      if(touch)await send('touchMove',dx)
      else await page.mouse.move(x+dx,y,{steps:4})
      await wait('.ar-stick[data-direction='+direction+']')
      const knob=await stick.locator('.ar-stick-knob').boundingBox()
      const ring=await stick.locator('.ar-stick-base').boundingBox()
      assert.ok(Math.hypot(ring.x+ring.width/2-x,ring.y+ring.height/2-y)<1,side+' steering base remains anchored')
      assert.ok(Math.abs(knob.x+knob.width/2-x-Math.min(reach,dx))<2,side+' steering knob tracks within the ring')
    }
  }finally{
    if(touch){
      await send('touchEnd')
      await touch.detach()
    }else await page.mouse.up()
  }
  await wait('.ar-stick:not([data-down])')
}
async function record(name, check=true){
  await page.evaluate(()=>document.fonts.ready)
  await page.waitForTimeout(260)
  const state=await page.evaluate(()=>{
    const doc=document.documentElement
    const dialogs=[...document.querySelectorAll('dialog[open]')]
    const rect=e=>[e.clientWidth,e.clientHeight,e.scrollWidth,e.scrollHeight]
    const video=document.querySelector('video')
    return {
      path:location.pathname,
      title:document.title,
      canvas:[...document.querySelectorAll('.arcade canvas')].map(c=>[c.width,c.height]),
      sizes:[rect(doc),...dialogs.map(rect)],
      video:video&&[video.readyState,video.videoWidth,video.paused,video.currentTime],
      policyFailures:window.policyFailures.slice(),
      focus:document.activeElement?.getAttribute('aria-label')||document.activeElement?.tagName
    }
  })
  screens[name]=state
  if(state.sizes.some(([w,,sw])=>sw>w+2)) errors.push(name+' overflow')
  console.log(name,JSON.stringify(state.canvas),state.video||'')
  if(process.argv.includes('--capture'))await page.screenshot({path:resolve(studio,'Captures',key+'-'+name+'.jpg'),quality:89,timeout:7000})
  if(axe && check) {
    if(!await page.evaluate(()=>!!window.axe))await page.evaluate(axe)
    violations[name]=await page.evaluate(async()=>{
      const run=await window.axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa','wcag22aa','best-practice']},resultTypes:['violations']})
      return run.violations.map(rule=>({rule:rule.id,impact:rule.impact,n:rule.nodes.length,nodes:rule.nodes.slice(0,3).map(n=>[n.target.join(' '),n.failureSummary])}))
    })
  }
}
async function head(){
  return page.evaluate(()=>({
    title:document.title,
    url:document.querySelector('link[rel="canonical"]').href,
    theme:document.querySelector('meta[name="theme-color"]').content,
    tags:Object.fromEntries([...document.head.querySelectorAll('meta')].map(el=>[el.name||el.getAttribute('property'),el.content])
      .filter(([name])=>name==='description'||/^(og|twitter):/.test(name)))
  }))
}

const racePath=entry('long-dog-grand-prix').path
async function posterFocus(id){
  const selector=id==='long-dog-grand-prix'?'.af-race .af-play':id==='last-lantern'?'article.af-tale':'article.af-cell'
  assert.ok(await page.locator(selector).evaluate(el=>document.activeElement===el),id+' lost poster focus')
}

async function foyer(){
  assert.equal(racePath,'/fun/crownpaw-grand-prix')
  assert.equal(await page.locator('.af-bill .af-poster').count(),3)
  assert.equal(await page.locator('.af-bill .af-play').count(),1)
  assert.equal(await page.locator('.af-race .af-play').getAttribute('href'),racePath)
  assert.equal(await page.locator('.af-race .af-watch').count(),1)
  assert.equal(await page.locator('.af-bill .af-watch').count(),1)
  for(const side of ['tale','cell']){
    const poster=page.locator('article.af-'+side)
    assert.equal(await poster.getAttribute('tabindex'),'-1')
    assert.equal(await poster.locator('.af-play,.af-watch,a[href^="/fun/"]').count(),0)
    const status=poster.locator('.af-ticket .af-progress')
    await status.waitFor()
    assert.equal((await status.textContent()).trim(),'In progress')
  }
  assert.equal(await page.getByRole('button',{name:'Credits',exact:true}).count(),0)
  for(const name of ['Settings','Account']){
    await press(name)
    await record(name.toLowerCase())
    await press('Close')
  }
  const wallet=()=>requests.filter(path=>/\/WalletMount[-.]/.test(path))
  assert.deepEqual(wallet(),[],'Wallet loaded before Rewards')
  results.rewards=!!await page.locator('.af-rewards').count()
  if(results.rewards){
    await press('Rewards')
    const dialog=page.getByRole('dialog',{name:'Rewards',exact:true})
    await dialog.locator('.reward-wallet').waitFor()
    assert.ok(wallet().length,'Opening Rewards did not load the wallet')
    await record('rewards')
    await press('Close',dialog)
  }
}

async function links(){
  const count=requests.length
  await page.goto(base+'/')
  await wait('main#main')
  await wait('a[href="/fun"]')
  const home=await head()
  assert.equal(home.title,'Marco Ng — Medical Writer')
  results.homeArcadeRequests=requests.slice(count).filter(n=>/\/arcade\/|\/FunPage-|\/WalletMount-|\/last-lantern-|\/long-dog-grand-prix-|\/crownpaw-grand-prix-|\/cell-sentinels-/.test(n))
  assert.deepEqual(results.homeArcadeRequests,[])
  await page.locator('a[href="/fun"]').click()
  await wait('.af-bill')
  const poster=page.locator('.af-race .af-play')
  await poster.click()
  await kingdom(page)
  await page.goBack()
  await wait('.af-bill')
  assert.ok(await poster.evaluate(el=>document.activeElement===el),'Back lost poster focus')
  await page.goForward()
  await kingdom(page)
  await page.reload()
  await kingdom(page)
  assert.equal(new URL(page.url()).pathname,racePath)
  results.history=true
  const preset='?driver=sprout&ride=kage&glider=1'
  const landing=await page.goto(base+'/fun/long-dog-grand-prix'+preset)
  const redirect=await landing.request().redirectedFrom()?.response()
  assert.equal(redirect?.status(),308,'Old racing bookmarks need a permanent redirect')
  assert.equal(page.url(),base+racePath+preset)
  await ready(page)
  assert.equal((await page.locator('.cp-pair').textContent()).trim(),'Sprout · Kage')
  assert.equal(await page.getByRole('button',{name:'Glider',exact:true}).getAttribute('aria-pressed'),'true')
  assert.equal((await head()).url,entry('long-dog-grand-prix').url)
  results.legacyRedirect=redirect.status()
  results.links=[]
  for(const id of Object.keys(catalogue)){
    if(raceOnly&&id!=='arcade'&&id!=='long-dog-grand-prix')continue
    const {path,url,tags,title}=entry(id)
    const response=await page.goto(base+path)
    const source=await response.text()
    assert.ok(response.headers()['content-security-policy'])
    assert.ok(source.includes('>'+title+'</title>')&&source.includes(tags['og:image']),'metadata in response '+path)
    const cells=id==='cell-sentinels'
    await wait(id==='arcade'?'.af-bill':cells?'.ar-cell .ar-transport':'.ar-title-tools')
    if(id==='long-dog-grand-prix')await kingdom(page)
    const data=await head()
    assert.equal(data.title,title)
    assert.equal(data.url,url)
    for(const [name,text] of Object.entries(tags))assert.equal(data.tags[name],text)
    if(id!=='arcade'){
      if(cells){
        await record('cell-live')
        await press('Pause')
        await wait('.ar-curtain')
        await record('cell-pause')
        await press('Back to arcade')
      }else await press('Arcade')
      await wait('.af-bill')
      await posterFocus(id)
      assert.equal((await head()).title,entry().title)
    }
    await page.locator('.af-home').click()
    await wait('main#main')
    assert.deepEqual(await head(),home)
    results.links.push(path)
  }
  console.log('static and live head, direct links and return',results.links)
}

async function play(side) {
  const race=side==='race'
  if(race){
    const poster=page.locator('.af-race .af-play')
    if(mobile)await poster.tap()
    else await poster.click()
  }else await page.goto(base+entry('last-lantern').path)
  await wait('.ar-title-tools')
  if(race)await kingdom(page)
  await record(side+'-title')
  if(race){
    await raceSetup(page,{touch:mobile,record})
    const car=page.locator('.cp-cars strong')
    const first=await car.textContent()
    if(mobile)await press('Next vehicle')
    else await page.keyboard.press('ArrowRight')
    assert.notEqual(await car.textContent(),first)
    if(mobile)await press('Previous vehicle')
    else await page.keyboard.press('ArrowLeft')
    assert.equal(await car.textContent(),first)
  }
  await press(race?'Controls':'How to play')
  await record(side+'-guide')
  if(race){
    for(const topic of ['Glide','Routes','Items','Medals']){
      await press(topic)
      await wait('.cp-page[aria-label="'+topic+'"]')
      await record('race-guide-'+topic.toLowerCase())
    }
  }
  await press('Close')
  await press('Settings')
  await record(side+'-settings')
  await press('Close')
  if(!race){
    await press('Begin journey')
    await wait('.ll-fable')
    await record('tale-prologue')
  }
  if(race&&!mobile)await page.getByRole('button',{name:'Race now',exact:true}).press('Enter')
  else await press(race?'Race now':'Start stage')
  await wait('.ar-transport,.ar-curtain')
  if(await page.locator('.ar-transport').count()){
    assert.equal(await page.evaluate(()=>typeof window.arcadeMonitor),'undefined','Debug monitor in static build')
    if(race)await wait('.cp-dash .cp-lap')
    // Check the two startup defaults independently. Sending W on a touch
    // profile would let a broken auto-accelerate setting pass unnoticed.
    const driveKey=race?(mobile?null:'w'):'d'
    if(race&&!mobile){
      await wait('.cp-pedals')
      await page.locator('.cp-notice').getByText(/to accelerate/).waitFor()
      assert.equal(await page.locator('.cp-pace b').innerText(),'0','Desktop moved on its own')
    }
    if(driveKey)await page.keyboard.down(driveKey)
    await page.waitForTimeout(race?3780:720)
    if(race&&mobile)await dragStick(side)
    if(race){
      await page.waitForFunction(()=>Number(document.querySelector('.cp-pace b')?.textContent)>0)
      assert.equal(await page.locator('.cp-hold .cp-item').count(),2)
      assert.equal(await page.locator('.cp-right .cp-place,.cp-right .cp-compass').count(),2)
    }
    await record(side+'-live')
    if(driveKey)await page.keyboard.up(driveKey)
    await press('Pause')
    await wait('.ar-curtain')
    await record(side+'-pause')
    await press('Resume')
    await wait('.ar-transport')
    await page.keyboard.press('p')
    await wait('.ar-curtain')
  } else {
    errors.push(await page.locator('.ar-curtain').innerText())
    await record(side+'-failed')
  }
  await press('Back to '+(race?'grid':'chapters'))
  await wait('.ar-title-tools')
  if(race){await ready(page);await exitGrid(page)}
  await press('Arcade')
  await wait('.af-bill')
  await posterFocus(race?'long-dog-grand-prix':'last-lantern')
}
try{
  const response=await page.goto(base+'/fun')
  if(!response.headers()['content-security-policy'])throw Error('Use the preview server with production headers')
  await wait('.af-bill')
  await record('foyer')
  results.initial=requests.slice()
  await foyer()
  {
    await page.locator('.af-race .af-watch').click()
    await wait('dialog video')
    const play=page.locator('dialog a[href^="/fun/"]')
    assert.equal(await play.getAttribute('href'),racePath)
    // A visible native control bar alone does not prove the trailer decodes.
    const film=page.locator('dialog video')
    await film.evaluate(video=>{video.textTracks[0].mode='hidden'})
    await page.waitForFunction(()=>{
      const video=document.querySelector('dialog video')
      return video?.readyState>=2&&video.videoWidth>0&&video.currentTime>.33&&video.textTracks[0].cues?.length
    })
    results.trailer=await film.evaluate(v=>({
      width:v.videoWidth,height:v.videoHeight,duration:v.duration,
      captions:[...v.textTracks[0].cues].map(cue=>[cue.startTime,cue.endTime])
    }))
    const {duration,captions}=results.trailer
    assert.ok(Math.abs(captions.at(-1)[1]-duration)<.1,'Last caption does not reach the finish')
    await record('race-trailer')
    await press('Close trailer')
  }
  for(const side of raceOnly?['race']:['race','tale']){
    try{await play(side)}
    catch(e){
      errors.push(String(e).slice(0,600))
      await record('failure-'+side,false)
      await page.goto(base+'/fun')
      await wait('.af-bill')
    }
  }
  await record('return',false)
  await links()
} catch(e) {
  errors.push(String(e).slice(0,600))
  throw e
} finally {
  await mkdir(resolve(studio,'Logs'),{recursive:true})
  await writeFile(resolve(studio,'Logs',key+'-browser.json'),JSON.stringify(results,null,2)+'\n')
  console.log('issues', [...new Set(Object.values(violations).flat().map(v=>v.rule))],errors.slice(0,5))
  await browser.close()
}
if(errors.length||results.outside.length||Object.values(violations).some(r=>r.length)||Object.values(screens).some(s=>s.policyFailures.length))process.exitCode=1
