// Run both production campaigns without game internals, guest-save fixtures
// or skip buttons. The optional --quick advances RAF by 100 ms per frame for
// regression runs. Do not use quick mode to assess timing, audio or UX.
import {gate} from './crown-setup.mjs'
import {chromium} from 'playwright'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
import {path} from './path.mjs'
import {entry} from '../packages/platform/catalogue.ts'
import {tracks} from '../packages/long-dog-grand-prix/grid.ts'
const courses=tracks.map(([,name])=>({name}))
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
      const extra=el.querySelector('.ar-extra')?.getBoundingClientRect()
      const actions=el.querySelector('.ar-stack').getBoundingClientRect()
      const overlap=extra&&extra.x<actions.right-1&&extra.right>actions.x+1&&extra.bottom>actions.y+1&&extra.y<actions.bottom-1
      return el.scrollWidth>el.clientWidth+2||overlap||actions.top<0
    })
    if(cut)report.errors.push('Result layout '+key+' '+width)
  }
  await p.setViewportSize(before)
}
const wait=selector=>p.locator(selector).first().waitFor()
const books=id=>p.evaluate(id=>JSON.parse(localStorage.getItem('arcade:book:1:guest:'+id)||'{}').results||{},id)
async function kingdom(){
  await gate(p)
  await click('Start race')
  await p.getByRole('heading',{name:'Crownpaw Kingdom',exact:true}).waitFor()
  // The Classic medals and the first circuit's time belong to another board.
  assert.equal(await p.locator('.cp-best').count(),0,'Unexpected Kingdom best in a Classic-only profile')
  await click('Back')
  await gate(p)
}
async function classic(){
  await kingdom()
  await click('Classic cups')
  await wait('.dg-menu')
  await wait('.dg-scene canvas')
  assert.equal(await p.locator('.dg-row b').nth(1).innerText(),courses[0].name)
}
async function play(keeper){
  const id=keeper?'last-lantern':'long-dog-grand-prix'
  const stages=keeper?chapters:courses
  const label=keeper?'chapters':'grid'
  const poster=p.locator(keeper?'article.af-tale':'.af-race .af-play')
  const open=async()=>{
    if(keeper){
      assert.equal(await poster.locator('.af-play').count(),0)
      assert.equal((await poster.locator('.af-ticket .af-progress').textContent()).trim(),'In progress')
      await p.goto(base+entry(id).path)
    }else{
      assert.equal(await poster.getAttribute('href'),entry(id).path)
      await poster.click()
    }
    await wait('.ar-title-tools')
  }
  const leave=async()=>{
    await click('Arcade')
    await wait('.af-bill')
    assert.ok(await poster.evaluate(el=>document.activeElement===el),id+' lost poster focus')
  }
  await open()
  if(keeper)await click('Begin journey')
  else await classic()
  for(let level=0;level<stages.length;level++){
    const {race,inputs}=path(level,keeper)
    const expected=race.result()
    const name=stages[level].name
    await p.evaluate(inputs=>window.tape(inputs),inputs)
    if(!keeper&&level){
      await click('Back to grid')
      await p.locator('.dg-row').nth(1).click()
      await p.locator('.dg-list button').nth(level).click()
    }
    await click(keeper?level?'Continue':'Start stage':'Race now')
    await wait('.ar-transport')
    await p.locator('.ar-curtain').waitFor({timeout:(quick?Math.max(55,expected.time*.5):1.5*expected.time+20)*1000})
    const result=await p.locator('.ar-curtain-inner').innerText()
    const samples=await p.evaluate(()=>window.samples())
    const actual=(await books(id))[level]
    console.log(id,level+1,name,samples+'/'+inputs.length,JSON.stringify(actual))
    report.clears.push({id,name,expected,actual,samples,result})
    assert.ok(actual?.medal,'No clear recorded for '+name+' · '+result)
    assert.ok(Math.abs(actual.time-expected.time)<.1,'time differs from input path')
    assert.equal(actual.score,expected.score)
    assert.equal(actual.medal,expected.medal)
    if(keeper){
      assert.equal(actual.memory,true)
      await wait('.ll-memory')
    }else assert.match(result,new RegExp('#'+expected.place+' / 6'))
    if([0,stages.length-1].includes(level)||review)await capture(id+'-'+(level+1))
    if(review&&level===0)await inspectResult(id+'-result')
  }
  if(keeper){
    await click('See the ending')
    await wait('.ll-fable')
    await capture('epilogue')
  }else{
    await click('Watch replay')
    await wait('.ar-film')
    await p.waitForTimeout(500)
    await click('Pause')
  }
  await click('Back to '+label)
  await leave()
  await p.reload()
  await wait('.af-bill')
  assert.equal(Object.keys(await books(id)).length,stages.length)
  if(!keeper)assert.equal(await poster.innerText().then(s=>s.trim()),'Play again')
  await open()
  if(keeper){
    await click('Time trial')
    await wait('.ar-transport')
    await click('Pause')
    await click('Back to chapters')
    await click('Memories · 12/12')
    assert.equal(await p.locator('li[data-found="true"]').count(),12)
    await click('Close')
  }else{
    await classic()
    await p.locator('.dg-row').nth(2).click()
    await p.locator('.dg-list button').nth(2).click()
    await p.evaluate(inputs=>window.tape(inputs),path(0,false,true).inputs)
    await click('Race now')
    await p.locator('.ar-finish').waitFor({timeout:150000})
    assert.ok((await books(id))[0].trialTime)
    report.ghosts=await p.evaluate(()=>Object.keys(localStorage).filter(k=>k.startsWith('long-dog-grand-prix:ghost:')).length)
    assert.equal(report.ghosts,1)
    await click('Restart race')
    await wait('.ar-transport')
    await click('Pause')
    await click('Back to grid')
    await wait('.dg-scene canvas')
    await click('Crownpaw Kingdom')
    await kingdom()
    report.classicReturn=true
  }
  await leave()
}
try{
  const response=await p.goto(base+'/fun')
  assert.ok(response.headers()['content-security-policy'])
  if(!process.argv.includes('--lantern-only'))await play(false)
  if(!process.argv.includes('--race-only'))await play(true)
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
