/* Real-time UI pilot. No clock replacement, state writes, public services or debug hooks.
   ARCADE_PORT=4212 npx tsx arcade/tools/crown-drive.mjs [--bike|--atv] [--trial|--expert] [--post|--meadow] [--return|--full-replay]
   RIDER=0..6 VEHICLE=0..6 [--mobile|--narrow] [--shots] [--photo] [--compact]
   --portfolio starts at the footer and checks the complete round trip. */
import {chromium} from 'playwright'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {strict as assert} from 'node:assert'
import {raceSetup} from './crown-setup.mjs'
import {trace} from '../tests/crownPilot.ts'
import {AfterFlag,rollTime} from '../packages/long-dog-grand-prix/crown/after-flag.ts'
import {time} from '../packages/platform/math.ts'
import {entry} from '../packages/platform/catalogue.ts'
import {stopwatch} from '../packages/long-dog-grand-prix/crown/rules.ts'
import {animals,cast,machines,signature} from '../packages/long-dog-grand-prix/crown/info.ts'
const has=key=>process.argv.includes('--'+key)
const base='http://127.0.0.1:'+(process.env.ARCADE_PORT||4212)
const dir=resolve(process.env.ARCADE_STUDIO||'../Arcade-Studio/Long-Dog-Grand-Prix/riviera')
const trial=has('trial'),expert=has('expert')
const narrow=has('narrow'),mobile=narrow||has('mobile'),shots=has('shots')||has('photo')
const spacing=Number(process.env.TURN_CADENCE||(has('post')?5:1))
const phase=Number(process.env.TURN_PHASE||0)
const preset=has('bike')?1:has('atv')?2:undefined
const pick=process.env.VEHICLE!==undefined?Number(process.env.VEHICLE):preset
const rider=Number(process.env.RIDER??machines[pick??0]?.owner)
const model=pick??signature[rider]
assert.ok(cast[rider]&&machines[model],'RIDER and VEHICLE are zero-based roster indices')
const post=has('post'),meadow=has('meadow')
const {inputs,race,marks}=trace(model,trial,expert,spacing,!has('grip'),phase,post?'post':meadow?'meadow':'race',rider)
if(meadow)assert.ok(marks.flowers&&marks.flowers<marks.updraft,'Missed grass line or wing ramp')
if(post)assert.ok(marks.quay<marks.high&&marks.high<marks.outside&&marks.outside<marks.mail,'Expected all three routes in order')
const driver=race.me
const prefix=process.env.CAPTURE_NAME||'Crownpaw-'+(mobile?'phone-':'desktop-')+model+(trial?'-solo':expert?'-pro':'')
const logs=resolve(dir,'Logs'),captures=resolve(dir,'Captures')
await Promise.all([mkdir(logs,{recursive:true}),mkdir(captures,{recursive:true})])
const browser=await chromium.launch({channel:'chrome',args:['--enable-webgl','--disable-renderer-backgrounding']})
const expected={time:driver.finish,place:driver.place,boosts:driver.boosts,rings:driver.rings,highs:driver.highs,lead:race.result().kingdom.lead}
const report={name:prefix,route:{metres:race.course.length,roof:driver.sails,court:driver.courts,falls:driver.falls,recoveries:driver.mistakes,contacts:driver.contacts},model,rider,trial,expert,spacing,phase,browser:browser.version(),mobile,shots,post,meadow,expected,errors:[]}
console.log('Expect',expected,'markers',marks)
try{
 const width=narrow?320:mobile?390:1440,height=narrow?568:mobile?844:900
 report.viewport=[width,height]
 const p=await browser.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile,deviceScaleFactor:mobile?2:1,serviceWorkers:'block'})
 p.setDefaultTimeout(10000)
 const cdp=await p.context().newCDPSession(p)
 await cdp.send('Network.enable')
 await cdp.send('Network.setBlockedURLs',{
  urlPatterns:[{urlPattern:base+'/*',block:false},{urlPattern:base.replace('http:','ws:')+'/*',block:false}],
  urls:['http://*/*','https://*/*','ws://*/*','wss://*/*']
 })
 p.on('pageerror',err=>report.errors.push(err.message))
 p.on('console',msg=>{if(msg.type()==='error')report.errors.push(msg.text().slice(0,230))})
 await p.addInitScript(({inputs,low})=>{
  if(low)localStorage.setItem('arcade:settings:1',JSON.stringify({quality:'low'}))
  let cursor=0,stamp=0,armed=false
  const buttons=Array.from({length:16},()=>({pressed:false,value:0}))
  const pad={id:'Local automated pilot',connected:true,index:0,mapping:'standard',axes:[0,0],buttons}
  const controls=[7,6,0,2,1,3]
  const frames=[]
  const zero=[0,0,0,0,0,0,0]
  Object.defineProperty(navigator,'getGamepads',{value(){
   // Arm on the first gameplay poll. Waiting for a Playwright selector
   // would discard physics ticks between the first paint and the test callback.
   if(!armed&&document.querySelector('.ar-transport'))armed=true
   const cmd=armed&&inputs[cursor++]||zero
   pad.axes[0]=.86*cmd[0]+Math.sign(cmd[0])*.14
   controls.forEach((k,j)=>{buttons[k].value=cmd[j+1];buttons[k].pressed=cmd[j+1]>.5})
   return [pad]
  }})
  window.poll=()=>cursor
  window.timings=()=>frames
  const now=t=>{stamp=t;requestAnimationFrame(now)}
  requestAnimationFrame(now)
  const gl=WebGL2RenderingContext.prototype
  const draw=gl.drawElements
  gl.drawElements=function(...args){
   if(armed&&stamp&&frames.at(-1)!==stamp&&this.canvas.closest('.ar-stage'))frames.push(stamp)
   return draw.apply(this,args)
  }
 },{inputs,low:mobile||has('low')})
 const route=base+entry('long-dog-grand-prix').path
 if(has('portfolio')){
  await p.goto(base+'/')
  await p.locator('a[href="/fun"]').click()
  await p.locator('.af-bill').waitFor()
  assert.deepEqual(await p.locator('.af-bill .af-progress').allTextContents(),['In progress','In progress'])
  const ticket=p.locator('.af-play')
  assert.equal(await ticket.count(),1)
  await ticket.click()
  await p.waitForURL(route)
 }else await p.goto(route)
 const click=name=>p.getByRole('button',{name,exact:true}).click()
 const grab=name=>has('compact')?
  p.screenshot({path:resolve(captures,prefix+'-'+name+'.jpg'),type:'jpeg',quality:92,animations:'allow'}):
  p.screenshot({path:resolve(captures,prefix+'-'+name+'.png'),animations:'allow'})
 const pilot=await raceSetup(p,{mode:trial?'Time trial':expert?'Expert':'Race',rider,model,touch:mobile})
 assert.equal(pilot,cast[rider]+' the '+animals[rider])
 const selected=async()=>{
  assert.equal(await p.locator('.cp-cars strong').textContent(),machines[model].name)
  assert.equal(await p.locator('.cp-pair').textContent(),cast[rider]+' · '+machines[model].name)
  assert.equal(await p.locator('.cp-karts button').nth(model).getAttribute('aria-pressed'),'true')
 }
 await p.waitForTimeout(840)
 await selected()
 if(shots)await grab('grid')
 const epoch=Date.now()
 await click('Race now')
 await p.waitForSelector('.ar-transport')
 const start=Date.now()
 report.start=start-epoch
 if(trial&&mobile){
  await p.waitForSelector('.pad-a')
  assert.equal(await p.locator('.cp-item,.cp-place,.pad-b').count(),0)
 }
 if(post||meadow||mobile)await p.waitForSelector('.cp-notice',{state:'attached'})
 if(post||meadow||mobile)await p.evaluate(()=>{
  const cue=document.querySelector('.cp-notice')
  window.routeCues=[]
  window.signs=[]
  new MutationObserver(()=>{
   const line=cue?.textContent||''
   if(!line||window.routeCues.at(-1)===line)return
   window.routeCues.push(line)
   if(line.startsWith('Right for the '))setTimeout(()=>{
    const tag=cue.querySelector('span')
    if(tag?.textContent!==line)return
    const box=tag.getBoundingClientRect()
    const overlap=[...document.querySelectorAll('.cp-wheel,.cp-legends>*,.cp-left,.cp-compass,.cp-place,.ar-transport')].some(node=>{
     const b=node.getBoundingClientRect()
     return b.right>box.left&&b.left<box.right&&b.bottom>box.top&&b.top<box.bottom
    })
    window.signs.push({line,overlap,top:box.top,bottom:box.bottom,ratio:box.bottom/innerHeight})
   },230)
  }).observe(cue,{childList:true,characterData:true,subtree:true})
 })
 if(shots){
  const choose={count:61,first:257,choice:marks.choice,market:marks.market+51,roof:marks.roof,street:marks.street,
   slalom:marks.slalom,verge:marks.verge,meadow:marks.flowers-20,flowers:marks.flowers+8,fork:marks.fork,court:marks.court,palace:marks.palace,
   arch:marks.arch,spiral:marks.spiral,crest:marks.crest,bell:marks.bell,descent:marks.descent,forest:marks.woods+71,mills:marks.mills+77,updraft:marks.updraft,
   carpet:marks.castle+103,ramp:marks.falls+93,glide:marks.falls+159,bay:marks.harbour+86,
   amber:marks.amber+3,pink:marks.pink+5,upper:marks.high+12,
   quay:marks.quay+4,outside:marks.outside,mail:marks.mail+8,finish:inputs.length-38}
  for(const [label,n] of Object.entries(choose).filter(e=>Number.isFinite(e[1])).sort((a,b)=>a[1]-b[1])){
   await p.waitForFunction(n=>window.poll()>=n,n,{timeout:130000})
   await grab(label);console.log('Saved',label,n,await p.locator('.cp-lap').innerText().catch(()=>''))
  }
  await p.waitForFunction(n=>window.poll()>=n,inputs.length-12,{timeout:150000})
  // Wait for the game to decide. Under GPU load a fixed delay could fire
  // before the crossing, leaving a previous race's photograph on disk.
  const photo=p.locator('.cp-photo')
  await p.locator('.cp-photo,.ar-finish').first().waitFor({state:'visible',timeout:13000})
  if(await photo.isVisible()){
   report.photo=await photo.innerText()
   // The side camera holds the line from steps 101 to 140. The gamepad
   // keeps polling throughout playback. No game clock or position writes.
   await p.waitForFunction(n=>window.poll()>=n||!document.querySelector('.cp-photo'),inputs.length+108)
   assert.ok(await photo.isVisible(),'Missed the hold at the line')
   await grab('photo')
  }
  if(has('photo'))assert.ok(report.photo,'The requested drive had no photo finish')
 }
 await p.waitForSelector('.ar-finish',{timeout:shots?13000:204000})
 report.elapsed=(Date.now()-start)/1000
 const frames=await p.evaluate(()=>window.timings())
 const warm=frames.filter(v=>v-frames[0]>3300&&v<frames.at(-1)-2600)
 const intervals=warm.slice(1).map((v,i)=>v-warm[i]).sort((a,b)=>a-b)
 const quantile=t=>+intervals[Math.floor(intervals.length*t)].toFixed(2)
 report.frames={count:intervals.length,fps:+(1000*intervals.length/(warm.at(-1)-warm[0])).toFixed(2),
   p50:quantile(.5),p95:quantile(.95),p99:quantile(.99)}
 const crossed=Date.now()
 const standings=async()=>{
  if(trial){
   assert.equal(await p.locator('.cp-order').count(),0)
   return []
  }
  const board=p.locator('.cp-order[aria-busy=false]')
  await board.waitFor({timeout:3500})
  return board.locator('li').evaluateAll(rows=>rows.map(li=>({
   place:li.querySelector('b').textContent,
   driver:li.querySelector('strong').firstChild.textContent,
   machine:li.querySelector('.cp-machine').textContent,
   time:li.querySelector('.cp-clock').textContent,
   me:li.dataset.player==='true'
  })))
 }
 report.order=await standings()
 report.orderMs=Date.now()-crossed
 await p.waitForTimeout(Math.max(0,480-report.orderMs))
 report.actual=await p.locator('.ar-curtain').innerText()
 report.samples=await p.evaluate(()=>window.poll())
 console.log(report.elapsed,report.frames,report.actual)
 if(shots)await grab('coast')
 assert.equal(await p.locator('.ar-finish time').textContent(),(trial?time:stopwatch)(driver.finish),'Controller did not reproduce the off-page time')
 if(!trial)assert.ok(report.actual.includes('#'+driver.place+' / 6'),'Unexpected placing')
 if(expected.lead!=null&&expected.lead<20){
  const {winningMargin}=await import('../packages/long-dog-grand-prix/crown/rules.ts')
  assert.ok(report.actual.includes(winningMargin(expected.lead)),'Unexpected margin')
  if(report.photo)assert.ok(report.photo.includes(winningMargin(expected.lead)),'Photo and results disagree')
 }
 if(shots){
  await p.waitForTimeout(Math.max(0,1970-(Date.now()-crossed)))
  await grab('result')
 }
 if(!trial){
  const resolvePack=new AfterFlag(race)
  resolvePack.advance(rollTime)
  assert.deepEqual(report.order,resolvePack.standings().map(({id,rider,model,time},i)=>({
   place:time?String(i+1):'–',driver:cast[rider],machine:machines[model].name,time:time?stopwatch(time):'DNF',me:id===0
  })))
  assert.equal(await p.locator('.cp-splits').isVisible(),false)
  await click('Race stats')
 }
 await p.locator('.cp-splits').waitFor()
 report.tallies=(await p.locator('.cp-tally b').allTextContents()).map(Number)
 assert.deepEqual(report.tallies,[expected.boosts,expected.rings,expected.highs])
 if(!trial){
  if(shots)await grab('stats')
  await click('Standings')
  assert.deepEqual(await standings(),report.order)
 }
 if(shots){
  await p.waitForTimeout(Math.max(0,5390-(Date.now()-crossed)))
  await grab('roll')
 }
 if(post||meadow||mobile){
  report.routeCues=await p.evaluate(()=>window.routeCues)
  for(const cue of ['Right for the roof boost','Right for the shortcut'])assert.ok(report.routeCues.includes(cue),'Missing '+cue)
  report.signs=await p.evaluate(()=>window.signs)
  assert.equal(report.signs.length,2,'Each entrance needs a readable approach')
  for(const {line,overlap,ratio} of report.signs)assert.ok(!overlap&&ratio<.205,'Route cue over the sign or another display · '+line)
  if(meadow)assert.ok(report.routeCues.includes('Flower power!'),'Missing grass boost')
  if(post)assert.ok(report.routeCues.includes('Skyway boost')&&report.routeCues.includes('Express mail!'),'Missing landing cue')
 }
 if(has('return')||has('full-replay')||has('portfolio')){
  // Read only the visible score and previously isolated local fixture. Replays
  // must not mutate the best, medal or recording.
  const result=()=>p.locator('.ar-finish,.cp-splits,.cp-tally').allTextContents()
  const vault=()=>p.evaluate(()=>Object.entries(localStorage).filter(([k])=>k.startsWith('long-dog-grand-prix:crownpaw-kingdom:')))
  const first=await result(),before=await vault()
  assert.equal(before.length,trial?2:1)
  await click('Watch replay')
  await p.waitForSelector('.ar-film')
  if(has('full-replay')){
   const begin=Date.now()
   const stamp=async()=>p.locator('.ar-film').innerText()
   const current=await stamp()
   await p.waitForTimeout(950)
   assert.notEqual(await stamp(),current)
   await click('Pause')
   await p.waitForSelector('.ar-curtain[data-mode=paused]')
   await p.waitForTimeout(390)
   await click('Resume')
   await p.waitForSelector('.ar-film')
   // Read visible time, never advance it. Check the actual middle of
   // the last lap as well as the end of the run.
   const readings=[]
   for(const n of [12,28,57,98]){
    await p.waitForFunction((n)=>{
     const label=document.querySelector('.ar-film')?.textContent
     const m=label?.match(/(\d+):(\d+\.\d+)/)
     return m&&Number(m[1])*60+Number(m[2])>=n
    },n,{timeout:68000})
    readings.push(await stamp())
    if(shots)await grab('replay-'+n)
   }
   await p.waitForSelector('.ar-finish',{timeout:90000})
   const elapsed=(Date.now()-begin)/1000
   assert.ok(elapsed>driver.finish-.25,'Replay ended early')
   report.replay={elapsed,readings}
   if(shots)await grab('replayed')
  }else{
   await p.waitForTimeout(770)
   // Keep drift held across the handoff to the focused Restart button.
   await p.keyboard.down('Space')
   await p.waitForSelector('.ar-finish')
   await p.keyboard.down('Space')
   await p.keyboard.up('Space')
   await p.waitForTimeout(130)
   assert.ok(await p.locator('.ar-finish').isVisible(),'Held drift restarted the replay result')
  }
  assert.deepEqual(await standings(),report.order)
  assert.deepEqual(await result(),first)
  assert.deepEqual(await vault(),before)
  await click('Back to grid')
  await p.waitForSelector('.cp-paddock[data-ready=true] canvas')
  assert.ok((await p.locator('.cp-best').innerText()).includes(time(driver.finish)))
  if(trial)assert.equal(await p.getByRole('checkbox',{name:'Ghost'}).isChecked(),true)
  await selected()
  if(shots)await grab('returned')
  report.replayAndReturn=true
  if(has('portfolio')){
   for(const step of ['driver','course','title']){
    await click('Back')
    await p.locator('.cp-start[data-step="'+step+'"]').waitFor()
   }
   await click('Arcade')
   await p.waitForURL(base+'/fun')
   await p.locator('.af-race .af-play:focus').waitFor()
   assert.deepEqual(await vault(),before)
   await p.getByRole('link',{name:'Back to Marco Ng'}).click()
   await p.waitForSelector('main#main')
   assert.equal(await p.title(),'Marco Ng — Medical Writer')
   assert.equal(await p.locator('link[rel=canonical]').getAttribute('href'),'https://marco-ng.com/')
   report.portfolioReturn=true
  }
 }
 assert.deepEqual(report.errors,[])
}finally{
 await browser.close()
 await writeFile(resolve(logs,prefix+'.json'),JSON.stringify(report,null,2)+'\n')
}
