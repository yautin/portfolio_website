// Run both production campaigns without game internals, guest-save fixtures
// or skip buttons. The optional --quick advances RAF by 100 ms per frame for
// regression runs. Do not use quick mode to assess timing, audio or UX.
import {exitGrid,gate,raceSetup,ready} from './crown-setup.mjs'
import {chromium} from 'playwright'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
import {lanternPath} from './path.mjs'
import {entry} from '../packages/platform/catalogue.ts'
import {trace} from '../tests/crownPilot.ts'
import {machines,recordKey,storagePrefix,title} from '../packages/long-dog-grand-prix/crown/info.ts'
import {parseLine} from '../packages/long-dog-grand-prix/crown/recording.ts'
import {stopwatch} from '../packages/long-dog-grand-prix/crown/rules.ts'
import {time} from '../packages/platform/math.ts'
import {chapters} from '../packages/last-lantern/chapters.ts'

const quick=process.argv.includes('--quick')
const review=process.argv.includes('--review')
const base='http://127.0.0.1:'+Number(process.env.ARCADE_PORT||4212)
const dir=resolve(process.env.ARCADE_STUDIO||'../Arcade-Studio')
await mkdir(resolve(dir,'Captures'),{recursive:true})
await mkdir(resolve(dir,'Logs'),{recursive:true})
const b=await chromium.launch({channel:'chrome',args:['--enable-webgl','--enable-unsafe-swiftshader']})
const p=await b.newPage({viewport:{width:quick?960:1440,height:quick?540:900},serviceWorkers:'block'})
const report={chrome:b.version(),quick,clears:[],errors:[]}
p.on('pageerror',err=>report.errors.push(String(err).slice(0,300)))
p.on('console',msg=>{if(msg.type()==='error')report.errors.push(msg.text().slice(0,300))})
p.setDefaultTimeout(10000)
const session=await p.context().newCDPSession(p)
await session.send('Network.enable')
await session.send('Network.setBlockedURLs',{
  urlPatterns:[{urlPattern:base+'/*',block:false}],
  urls:['http://*/*','https://*/*','ws://*/*','wss://*/*']
})
p.on('request',r=>{
  if(/^https?:/.test(r.url())&&new URL(r.url()).origin!==base)report.errors.push('Off-site request blocked')
})
await p.addInitScript(quick=>{
  if(quick){
    // Share one timestamp across callbacks. Schedule batches independently
    // of the monitor refresh rate, including on battery-limited displays.
    const queue=new Map()
    let seq=0,simTime=0,timer
    function pump(){
      timer=undefined
      simTime+=100
      for(const id of [...queue.keys()]){
        const fn=queue.get(id)
        queue.delete(id)
        fn?.(simTime)
      }
    }
    window.requestAnimationFrame=fn=>{
      queue.set(++seq,fn)
      timer??=setTimeout(pump,4)
      return seq
    }
    window.cancelAnimationFrame=id=>queue.delete(id)
  }
  const pad={mapping:'standard',index:0,connected:true,axes:[0,0],
    buttons:Array.from({length:16},()=>({value:0,pressed:false}))}
  let trace=[],i=0
  window.tape=inputs=>{trace=inputs;i=0}
  window.samples=()=>i
  const buttons=[7,6,0,2,1,3]
  const none=[0,0,0,0,0,0,0]
  Object.defineProperty(navigator,'getGamepads',{value:()=>{
    const keys=(document.querySelector('.ar-transport')&&trace[i++])||none
    pad.axes[0]=keys[0]*.86+.14*Math.sign(keys[0])
    buttons.forEach((button,j)=>{
      pad.buttons[button].value=keys[j+1]
      pad.buttons[button].pressed=!!keys[j+1]
    })
    return [pad]
  }})
},quick)
const click=name=>p.getByRole('button',{name,exact:true}).click()
async function capture(key){
  await p.evaluate(()=>document.fonts.ready)
  await p.waitForTimeout(400)
  await p.screenshot({path:resolve(dir,'Captures','campaign-'+key+'.jpg'),quality:91,timeout:4000})
}
async function inspectResult(key){
  const before=p.viewportSize()
  const sizes=[[320,568],[390,844],[568,320],[667,375],[768,1024],[1440,900]]
  for(const [width,height] of sizes){
    await p.setViewportSize({width,height})
    await capture(key+'-'+width)
    const cut=await p.locator('.ar-curtain').evaluate(el=>{
      const extra=el.querySelector('.ar-extra,.cp-sheet')?.getBoundingClientRect()
      const actions=el.querySelector('.ar-stack').getBoundingClientRect()
      const overlap=extra&&extra.x<actions.right-1&&extra.right>actions.x+1&&extra.bottom>actions.y+1&&extra.y<actions.bottom-1
      return el.scrollWidth>el.clientWidth+2||overlap||actions.top<0
    })
    if(cut)report.errors.push('Result layout '+key+' '+width)
  }
  await p.setViewportSize(before)
}
const wait=selector=>p.locator(selector).first().waitFor()
async function finish(button,inputs,expected){
  await p.evaluate(inputs=>window.tape(inputs),inputs)
  await click(button)
  await wait('.ar-transport')
  await p.locator('.ar-curtain').waitFor({timeout:(quick?Math.max(55,expected.time*.5):1.5*expected.time+20)*1000})
  const result=await p.locator('.ar-curtain-inner').innerText()
  assert.equal(await p.locator('.ar-curtain').getAttribute('data-mode'),'won',result)
  return {result,samples:await p.evaluate(()=>window.samples())}
}
async function leave(poster){
  await click('Arcade')
  await wait('.af-bill')
  assert.ok(await poster.evaluate(el=>document.activeElement===el),'Lost poster focus')
}
async function kingdom(){
  const {id,levels}=title
  const poster=p.locator('.af-race .af-play')
  const open=async()=>{
    assert.equal(await poster.getAttribute('href'),entry(id).path)
    await poster.click()
    await gate(p)
  }
  const read=key=>p.evaluate(key=>localStorage.getItem(key),key)
  const runs=[]
  const ghostKey=recordKey({profile:'guest'},true)
  for(const [model,mode] of ['Race','Expert','Time trial'].entries()){
    const expert=mode==='Expert',trial=mode==='Time trial'
    const rider=machines[model].owner
    const key=recordKey({profile:'guest',trial,paint:+expert})
    const {race,inputs}=trace(model,trial,expert)
    const expected=race.result()
    const name=levels[0].name+' · '+mode
    await open()
    await raceSetup(p,{mode,model,rider})
    assert.equal(await p.locator('.cp-best').count(),0,'Unexpected best before '+name)
    const {result,samples}=await finish('Race now',inputs,expected)
    const actual=JSON.parse(await read(key))
    console.log(id,mode,samples+'/'+inputs.length,JSON.stringify(actual))
    report.clears.push({id,name,model,rider,expected,actual,samples,result})
    assert.equal(actual?.medal,expected.medal,name)
    assert.ok(Math.abs(actual.time-expected.time)<.001,'Unexpected time for '+name)
    assert.equal(await p.locator('.ar-finish time').textContent(),(trial?time:stopwatch)(expected.time))
    assert.equal(await p.locator('.ar-finish').getAttribute('data-rank'),String(expected.medal))
    if(trial){
      assert.equal(await p.locator('.cp-order').count(),0)
      const line=parseLine(await read(ghostKey))
      assert.ok(line&&line.time===actual.time&&line.type===model&&line.rider===rider,'Missing or mismatched trial ghost')
    }else{
      assert.equal(await read(ghostKey),null)
      assert.ok(result.includes('#'+expected.place+' / 6'),name)
      await wait('.cp-order[aria-busy=false]')
      assert.equal(await p.locator('.cp-order li').count(),6)
      assert.equal(await p.locator('.cp-order [data-player=true]').getAttribute('data-rank'),String(expected.place))
    }
    await capture(id+'-'+(model+1))
    if(review)await inspectResult(id+'-result-'+(model+1))
    if(!trial)await click('Race stats')
    const {laps,boosts,rings,highs}=expected.kingdom
    assert.deepEqual(await p.locator('.cp-splits strong').allTextContents(),laps.map(time))
    assert.deepEqual((await p.locator('.cp-tally b').allTextContents()).map(Number),[boosts,rings,highs])
    if(trial){
      await click('Restart race')
      await wait('.cp-lead')
    }else{
      await click('Watch replay')
      await wait('.ar-film')
      await p.waitForTimeout(500)
    }
    await click('Pause')
    await click('Back to grid')
    await ready(p)
    assert.ok((await p.locator('.cp-best').innerText()).includes(time(actual.time)))
    await exitGrid(p)
    await leave(poster)
    runs.push({mode,key,actual})
  }
  // Reopen the game to check mode isolation and the visible ghost option,
  // independently of any in-memory results on the original grid.
  await p.reload()
  await wait('.af-bill')
  const slots=await p.evaluate(prefix=>Object.keys(localStorage).filter(key=>key.startsWith(prefix)),storagePrefix('guest'))
  assert.deepEqual(slots.sort(),[ghostKey,...runs.map(run=>run.key)].sort())
  report.ghosts=slots.filter(key=>key.endsWith(':ghost')).length
  await open()
  await click('Start race')
  for(const {mode,key,actual} of runs){
    await click(mode)
    assert.deepEqual(JSON.parse(await read(key)),actual)
    assert.ok((await p.locator('.cp-best').innerText()).includes(time(actual.time)),mode)
    const ghost=p.getByRole('checkbox',{name:'Ghost'})
    if(mode==='Time trial')assert.ok(await ghost.isChecked())
    else assert.equal(await ghost.count(),0)
  }
  await click('Back')
  await gate(p)
  await leave(poster)
}
async function lantern(){
  const id='last-lantern'
  const poster=p.locator('article.af-tale')
  const books=()=>p.evaluate(id=>JSON.parse(localStorage.getItem('arcade:book:1:guest:'+id)||'{}').results||{},id)
  const open=async()=>{
    assert.equal(await poster.locator('.af-play').count(),0)
    assert.equal((await poster.locator('.af-ticket .af-progress').textContent()).trim(),'In progress')
    await p.goto(base+entry(id).path)
    await wait('.ar-title-tools')
  }
  await open()
  await click('Begin journey')
  for(const [level,{name}] of chapters.entries()){
    const {journey,inputs}=lanternPath(level)
    const expected=journey.result()
    const {result,samples}=await finish(level?'Continue':'Start stage',inputs,expected)
    const actual=(await books())[level]
    console.log(id,level+1,name,samples+'/'+inputs.length,JSON.stringify(actual))
    report.clears.push({id,name,expected,actual,samples,result})
    assert.ok(actual?.medal,'No clear recorded for '+name+' · '+result)
    assert.ok(Math.abs(actual.time-expected.time)<.1,'time differs from input path')
    assert.equal(actual.score,expected.score)
    assert.equal(actual.medal,expected.medal)
    assert.equal(actual.memory,true)
    await wait('.ll-memory')
    if(level===0||level===chapters.length-1||review)await capture(id+'-'+(level+1))
    if(review&&level===0)await inspectResult(id+'-result')
  }
  await click('See the ending')
  await wait('.ll-fable')
  await capture('epilogue')
  await click('Back to chapters')
  await leave(poster)
  await p.reload()
  await wait('.af-bill')
  assert.equal(Object.keys(await books()).length,chapters.length)
  await open()
  await click('Time trial')
  await wait('.ar-transport')
  await click('Pause')
  await click('Back to chapters')
  await click('Memories · 12/12')
  assert.equal(await p.locator('li[data-found="true"]').count(),12)
  await click('Close')
  await leave(poster)
}
try{
  const response=await p.goto(base+'/fun')
  assert.ok(response.headers()['content-security-policy'])
  if(!process.argv.includes('--lantern-only'))await kingdom()
  if(!process.argv.includes('--race-only'))await lantern()
  await capture('hub')
  assert.deepEqual(report.errors,[])
  console.log('Confirmed',report.clears.length,'finishes and persistence after navigation and reload')
}catch(err){
  await capture('error').catch(()=>{})
  report.errors.push(String(err).slice(0,720))
  throw err
}finally{
  await b.close()
  await writeFile(resolve(dir,'Logs','campaign'+(quick?'-quick':'')+'.json'),JSON.stringify(report,null,2)+'\n')
}
