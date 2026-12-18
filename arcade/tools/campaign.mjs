// Run both production campaigns without game internals, guest-save fixtures
// or skip buttons. The optional --quick advances RAF by 100 ms per frame for
// regression runs. Do not use quick mode to assess timing, audio or UX.
import {chromium} from 'playwright'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
import {path} from './path.mjs'
import {courses} from '../packages/after-midnight/routes.ts'
import {chapters} from '../packages/last-lantern/chapters.ts'

const quick=process.argv.includes('--quick')
const base='http://127.0.0.1:'+(process.env.ARCADE_PORT||4212)
const dir=resolve(process.env.ARCADE_STUDIO||'../Arcade-Studio')
await mkdir(resolve(dir,'Captures'),{recursive:true})
await mkdir(resolve(dir,'Logs'),{recursive:true})
const b=await chromium.launch({channel:'chrome',args:['--enable-webgl','--enable-unsafe-swiftshader']})
const p=await b.newPage({viewport:{width:quick?960:1440,height:quick?540:900}})
const report={chrome:b.version(),quick,clears:[],errors:[]}
p.on('pageerror',err=>report.errors.push(String(err).slice(0,300)))
p.on('console',msg=>{if(msg.type()==='error')report.errors.push(msg.text().slice(0,300))})
p.setDefaultTimeout(10000)
const session=await p.context().newCDPSession(p)
await session.send('Network.enable')
await session.send('Network.setBlockedURLs',{urls:['https://*/*']})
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
const wait=selector=>p.locator(selector).first().waitFor()
const books=id=>p.evaluate(id=>JSON.parse(localStorage.getItem('arcade:book:1:guest:'+id)||'{}').results||{},id)
async function play(keeper){
  const id=keeper?'last-lantern':'after-midnight'
  const stages=keeper?chapters:courses
  const label=keeper?'chapters':'garage'
  const poster=p.locator(keeper?'.af-tale .af-play':'.af-race .af-play')
  await poster.click()
  await wait('.ar-title-tools')
  if(keeper)await click('Begin journey')
  else await wait('.am-display.ready')
  for(let level=0;level<stages.length;level++){
    const {race,inputs}=path(level,keeper)
    const expected=race.result()
    const name=stages[level].name
    await p.evaluate(inputs=>window.tape(inputs),inputs)
    await click(level?(keeper?'Continue':'Next event'):(keeper?'Start stage':'Start event'))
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
    if(keeper)assert.equal(actual.memory,true)
    if(level===0||level===stages.length-1)await capture(id+'-'+(level+1))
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
  await click('Arcade')
  await wait('.af-bill')
  await p.reload()
  await wait('.af-bill')
  assert.equal(Object.keys(await books(id)).length,stages.length)
  assert.equal(await poster.innerText().then(s=>s.trim()),'Play again')
  await poster.click()
  if(keeper){
    await click('Time trial')
    await wait('.ar-transport')
    await click('Pause')
    await click('Back to chapters')
    await click('Memories · 12/12')
    assert.equal(await p.locator('li[data-found="true"]').count(),12)
    await click('Close')
  }else{
    await wait('.am-display.ready')
    report.ghosts=await p.evaluate(()=>new Promise((resolve,reject)=>{
      const open=indexedDB.open('midnight-garage')
      open.onerror=()=>reject(open.error)
      open.onsuccess=()=>{
        const db=open.result
        const q=db.transaction('racing-lines').objectStore('racing-lines').count()
        q.onsuccess=()=>{db.close();resolve(q.result)}
        q.onerror=()=>reject(q.error)
      }
    }))
    assert.equal(report.ghosts,10)
  }
  await click('Arcade')
  await wait('.af-bill')
}
try{
  const response=await p.goto(base+'/fun')
  assert.ok(response.headers()['content-security-policy'])
  if(!process.argv.includes('--lantern-only'))await play(false)
  if(!process.argv.includes('--race-only'))await play(true)
  await capture('hub')
  assert.deepEqual(report.errors,[])
  console.log('Confirmed',report.clears.length,'wins and persistence after navigation and reload')
}catch(err){
  await capture('error').catch(()=>{})
  report.errors.push(String(err).slice(0,720))
  throw err
}finally{
  await b.close()
  await writeFile(resolve(dir,'Logs','campaign'+(quick?'-quick':'')+'.json'),JSON.stringify(report,null,2)+'\n')
}
