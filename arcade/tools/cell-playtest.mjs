// Run against a local Vite server. No account, cloud or production access.
// CELL_SERVER=http://127.0.0.1:4365 node arcade/tools/cell-playtest.mjs
import {chromium,webkit} from 'playwright'
import {mkdir,writeFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
import {review} from './cell-review.mjs'
import {soundCheck} from './cell-sound.mjs'
import {ground,seek,state} from '../../tests/e2e/cell-drill.js'

const folder=resolve(process.env.CELL_SHOTS||tmpdir()+'/cell-sentinels-qa')
const args=new Set(process.argv.slice(2))
const site=new URL(process.env.CELL_SERVER||'http://127.0.0.1:'+(args.has('built')?4369:4365))
if(!['localhost','127.0.0.1'].includes(site.hostname))throw Error('Local server required')
const browser=args.has('webkit')?await webkit.launch():await chromium.launch({channel:process.env.PLAYWRIGHT_CHANNEL||'chrome'})
const errors=[]
const results=[]
await mkdir(folder,{recursive:true})

async function play(width,height,mobile=false){
  const start=Date.now()
  const page=await browser.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile,deviceScaleFactor:mobile?2:1})
  await page.routeWebSocket(/.*/,()=>{})
  await page.route('**/*',r=>new URL(r.request().url()).origin===site.origin?r.continue():r.abort())
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  page.setDefaultTimeout(7000)
  await page.goto(site.origin+'/fun/cell-sentinels')
  await page.locator('.cs-hud').waitFor()
  await page.evaluate(()=>document.fonts.ready)
  await page.waitForFunction(()=>window.arcadeMonitor().session.stats.rigs>0)
  console.log('Opened',width,height,Date.now()-start+'ms')
  return page
}
const btn=(page,name)=>page.getByRole('button',{name,exact:true})
const hero=(page,name)=>page.locator('[data-cs-hero="'+name+'"]')
const frames=async(page,count=3)=>page.evaluate(async n=>{
  for(let i=0;i<n;i++)await new Promise(done=>requestAnimationFrame(done))
},count)

async function shot(page,name,frozen=false){
  if(frozen)await page.clock.runFor(50)
  else await frames(page,4)
  const view=await state(page)
  const stats=await page.evaluate(()=>window.arcadeMonitor().session.stats)
  const summary={name,wave:view.wave,tick:view.tick,hearts:view.hearts,atp:view.wallet,...stats}
  console.log(name,'wave',view.wave,'tick',view.tick,'ATP',view.wallet,'rigs',stats.rigs)
  results.push(summary)
  await page.screenshot({path:folder+'/'+name+'.png',scale:'css'})
}
async function compare(){
  const page=await play(1512,982)
  await shot(page,'01-bend')
  await page.mouse.move(...await ground(page,194,403))
  await shot(page,'02-blocked')
  const place=async(h,x,y)=>{
    await hero(page,h).click()
    await page.mouse.click(...await ground(page,x,y))
    await page.locator('.cs-unit').waitFor()
  }
  await place('Atlas',840,405)
  await btn(page,'Back').click()
  await place('Mito',608,149)
  await btn(page,'Back').click()
  await place('Pip',569-Math.sqrt(220**2-167**2),333)
  await shot(page,'03-pip')
  assert.equal((await state(page)).wallet,30)
  await page.locator('[data-path="0"]').click()
  await shot(page,'04-plasma')
  await page.locator('[data-path="1"]').click()
  await shot(page,'05-rescue')
  assert.equal((await state(page)).wallet,30)
  await page.locator('.cs-buy .cs-go').click()
  await page.waitForFunction(()=>window.arcadeMonitor().session.wallet===0)
  await shot(page,'06-new-stretch')
  await btn(page,'Back').click()
  await page.close()
}

async function campaign(){
  const page=await play(1512,982)
  await page.keyboard.press('Escape')
  await page.clock.install({time:new Date('2026-01-10T09:00:00Z')})
  await page.clock.pauseAt(new Date('2026-01-10T09:01:00Z'))
  for(const [name,run,wave,tick] of [
    ['07-recall','no-bank',4,195],['08-peel','no-bank',10,205],
    ['09-rescue','vault',12,197],['10-crowd','no-bank',14,738],
    ['11-prince','no-bank',15,212],['12-mask','no-bank',15,1069],
    ['13-reveal','no-bank',15,1111],['14-pilot','no-bank',15,1281],
    ['15-extract','no-bank',15,1325],['16-bank','vault',12,-1],
    ['17-planning','vault',14,-1]
  ]){
    await seek(page,run,wave,tick)
    await shot(page,name,true)
  }
  await page.close()
}

// Deliberately expensive end forms on exact tangencies. Only the local
// development monitor is used to stage the rigs. All footprints are legal.
async function edges(){
  const page=await play(1512,982)
  await page.keyboard.press('Escape')
  for(const path of [0,1,2]){
    await page.evaluate(async path=>{
      const base='/arcade/packages/cell-sentinels/'
      const {makeUnit}=await import(base+'world.ts')
      const {catalogue,heroes}=await import(base+'content.ts')
      const {placeError}=await import(base+'coverage.ts')
      const w=window.arcadeMonitor().session.world
      w.units=[]
      w.captain=1
      const place=(hero,x,y)=>{
        const build=[0,0,0]
        build[path]=5
        if(hero!=='Mito')build[(path+1)%3]=2
        const reason=placeError(w,hero,{x,y})
        if(reason)throw Error(hero+' '+reason+' at '+x+', '+y)
        w.units.push(makeUnit(hero,{x,y},w.units.length+1,build))
      }
      heroes.forEach((hero,i)=>{
        const r=catalogue[hero].footprint
        place(hero,i===0?r:i===9?1200-r:130*i,r)
        if(hero!=='Mito')place(hero,i===0?r:i===8?1200-r:144*i,810-r)
      })
      for(const [i,hero] of ['Pip','Vesper','Helio','Raze','Zip','Boomi'].entries()){
        const r=catalogue[hero].footprint
        const y=[130,223,310,500,595,680][i]
        place(hero,r,y);place(hero,1200-r,y)
      }
    },path)
    await shot(page,'edge-'+path)
  }
  await page.close()
}

async function rangeStudy(){
  const page=await play(1512,982)
  await hero(page,'Rocco').click()
  await page.mouse.click(...await ground(page,580,230))
  await page.locator('.cs-unit').waitFor()
  await page.locator('[data-path="0"]').hover()
  await shot(page,'rocco-siege')
  await page.locator('[data-path="1"]').hover()
  await shot(page,'rocco-barrel')
  await page.locator('[data-path="2"]').click()
  await shot(page,'rocco-arc')
  await btn(page,'Back').click()
  await seek(page,'vault',3)
  await page.mouse.click(...await ground(page,608,149))
  await page.locator('.cs-wells').waitFor()
  await shot(page,'bank-full')
  await page.getByRole('button',{name:/Side Pocket/}).click()
  await page.locator('.cs-wells [data-state="spent"]').waitFor()
  await shot(page,'bank-spent')
  await btn(page,'Back').click()
  await seek(page,'no-bank',14,660)
  await page.locator('.ar-cell').evaluate(e=>{e.style.filter='grayscale(1)'})
  await shot(page,'crowd-grey')
  await page.close()
}

async function touch(width,height){
  const page=await play(width,height,true)
  const label='touch-'+width+'x'+height+'-'
  await shot(page,label+'tray')
  await hero(page,'Pip').tap()
  await page.touchscreen.tap(...await ground(page,425.8,333,true))
  await shot(page,label+'adjust')
  assert.equal((await state(page)).wallet,360)
  await btn(page,'Place').tap()
  await page.locator('[data-path="1"]').tap()
  await shot(page,label+'offer')
  const row=await page.locator('[data-path="1"]').boundingBox()
  const panel=await page.locator('.cs-unit').boundingBox()
  assert.ok(row.y>=panel.y-1&&row.y+row.height<=panel.y+panel.height+1,'Rescue details clipped at '+width+'×'+height)
  await page.locator('.cs-buy .cs-go').tap()
  await frames(page,5)
  const {units,wallet}=await state(page)
  assert.equal(wallet,250)
  assert.equal(units[0].reach,240)
  assert.ok(Math.hypot(units[0].x-425.8,units[0].y-333)<.1)
  await btn(page,'Back').tap()
  await seek(page,'vault',14,550)
  await shot(page,label+'siege')
  await page.close()
}
async function outcomes(){
  const empty=[1,2].map(w=>({w,t:0,cmd:{type:'launch'}}))
  for(const [width,height] of [[1512,982],[390,844],[320,568],[568,320],[844,390]]){
    const page=await play(width,height,width<900)
    const label='finish-'+width+'x'+height+'-'
    for(const [name,plan,wave,tick] of [['gold','courier',15,1520],['lost',empty,2,1930]]){
      if(name==='lost'){
        await btn(page,'Restart run').click()
        await page.locator('.cs-roster').waitFor()
      }
      await page.keyboard.press('Escape')
      await seek(page,plan,wave,tick)
      const curtain=page.locator('.ar-curtain[data-mode="'+(name==='lost'?'lost':'won')+'"]')
      await curtain.waitFor()
      await curtain.locator('.ar-curtain-inner').evaluate(el=>Promise.all(el.getAnimations().map(a=>a.finished)))
      await shot(page,label+name)
      const clipped=await curtain.evaluate(el=>[el.scrollWidth-el.clientWidth,el.scrollHeight-el.clientHeight])
      assert.ok(clipped.every(n=>n<2),'Clipping on '+label+name+' by '+clipped)
    }
    await page.close()
  }
}
try{
  if(!args.size||args.has('details')){await edges();await rangeStudy()}
  if(args.has('audio')){
    const page=await play(960,720)
    await btn(page,'Pause').click()
    await soundCheck(page,folder)
    await page.close()
  }
  if(!args.size||args.has('compare'))await compare()
  if(!args.size||args.has('replay'))await campaign()
  if(!args.size||args.has('touch'))for(const [w,h] of [[390,844],[844,390],[320,568],[568,320]])await touch(w,h)
  if(!args.size||args.has('outcomes'))await outcomes()
  if(args.has('built')){
    await review({browser,site,folder,args,mobile:args.has('phone')})
    if(args.has('both'))await review({browser,site,folder,args,mobile:true})
  }
  if(results.length)await writeFile(folder+(args.size===1&&args.has('outcomes')?'/finishes.json':'/captures.json'),JSON.stringify(results,null,2))
  assert.deepEqual(errors,[])
}finally{
  if(errors.length)console.error(errors)
  await browser.close()
}
