// Exercise the production application served by preview.mjs. This runner
// only drives public controls, starting with an empty local browser profile.
import { chromium, webkit, firefox } from 'playwright'
import { mkdir, writeFile, readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { createRequire } from 'node:module'

const choice = process.argv[2] || 'chrome'
const mobile = process.argv.includes('--mobile')
const engine = ({chrome:chromium,webkit,firefox})[choice]
if (!engine) throw Error('Use chrome, firefox or webkit')
const base = 'http://127.0.0.1:' + (process.env.ARCADE_PORT || 4212)
const studio = resolve(process.env.ARCADE_STUDIO || '../Arcade-Studio')
const key = choice + (mobile ? '-mobile' : '') + (process.env.ARCADE_TAKE || '')
const viewport = mobile ? {width:390,height:844} : {width:1440,height:900}
const options = choice === 'chrome' ? {channel:'chrome', args:['--enable-webgl','--enable-unsafe-swiftshader']} : {}
const axe = process.argv.includes('--axe') ?
  await readFile(createRequire(resolve(studio,'Tools/package.json')).resolve('axe-core/axe.min.js'),'utf8') : null
const browser = await engine.launch(options)
const page = await browser.newPage({
  viewport,hasTouch:mobile,isMobile:mobile && choice!=='firefox',
  deviceScaleFactor:mobile?2:1,reducedMotion:'no-preference',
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
await page.route(/^https?:\/\/(?!127\.0\.0\.1:)/,r=>r.abort())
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
async function play(race) {
  const side=race?'race':'tale'
  await page.locator('.af-'+side+' .af-play').click()
  await wait('.ar-title-tools')
  if(race)await wait('.am-display.ready,.am-display.failed')
  await record(side+'-title')
  await press('How to play')
  await record(side+'-guide')
  await press('Close')
  await press('Settings')
  await record(side+'-settings')
  await press('Close')
  if(!race){
    await press('Begin journey')
    await wait('.ll-fable')
    await record('tale-prologue')
  }
  await press(race?'Start event':'Start stage')
  await wait('.ar-transport,.ar-curtain')
  if(await page.locator('.ar-transport').count()){
    await page.keyboard.down(race?'w':'d')
    await page.waitForTimeout(race?3780:720)
    await record(side+'-live')
    await page.keyboard.up(race?'w':'d')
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
  await press('Back to '+(race?'garage':'chapters'))
  await wait('.ar-title-tools')
  await press('Arcade')
  await wait('.af-bill')
}
try{
  const response=await page.goto(base+'/fun')
  if(!response.headers()['content-security-policy'])throw Error('Use the preview server with production headers')
  await wait('.af-bill')
  await record('foyer')
  results.initial=requests.slice()
  for(const name of ['Settings','Credits','Account']){
    await press(name)
    await record(name.toLowerCase())
    await press('Close')
  }
  for(const side of ['race','tale']){
    await page.locator('.af-'+side+' .af-watch').click()
    await wait('dialog video,dialog .af-missing')
    await page.waitForTimeout(650)
    await record(side+'-trailer')
    await press('Close trailer')
  }
  for(const race of [true,false]){
    try{await play(race)}
    catch(e){
      errors.push(String(e).slice(0,600))
      await record('failure-'+(race?'race':'tale'),false)
      await page.goto(base+'/fun')
      await wait('.af-bill')
    }
  }
  await record('return',false)
} finally {
  await mkdir(resolve(studio,'Logs'),{recursive:true})
  await writeFile(resolve(studio,'Logs',key+'-browser.json'),JSON.stringify(results,null,2)+'\n')
  console.log('issues', [...new Set(Object.values(violations).flat().map(v=>v.rule))],errors.slice(0,5))
  await browser.close()
}
if(errors.length||results.outside.length||Object.values(screens).some(s=>s.policyFailures.length))process.exitCode=1
