import { test, expect } from '@playwright/test'
import { crownSetup, expectStep } from './arcade-crown.js'

const button=(page,name)=>page.getByRole('button',{name,exact:true})
const voices=page=>page.evaluate(()=>window.feedback.voices)
const presses=page=>page.evaluate(()=>window.feedback.presses)

test.beforeEach(async({page,baseURL,isMobile})=>{
  await page.route('**/*',r=>r.request().url().startsWith(baseURL+'/')?r.continue():r.abort())
  await page.routeWebSocket('**/*',()=>{})
  await page.addInitScript(()=>{
    // Observe the real decoded buffers and sample offsets without stubbing
    // the game, its audio scheduler or the browser's input events.
    const labels=new WeakMap()
    const log=window.feedback={ready:[],voices:[],presses:[],ended:0}
    const bytes=Response.prototype.arrayBuffer
    Response.prototype.arrayBuffer=async function(){
      const data=await bytes.call(this)
      const name=this.url.match(/\/crown\/(button-box|roll-call)\.mp3/)?.[1]
      if(name)labels.set(data,name)
      return data
    }
    const decode=BaseAudioContext.prototype.decodeAudioData
    BaseAudioContext.prototype.decodeAudioData=function(data){
      const promise=decode.apply(this,arguments)
      const name=labels.get(data)
      if(name)promise.then(buffer=>{labels.set(buffer,name);log.ready.push(name)})
      return promise
    }
    const play=AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start=function(when,offset){
      const name=labels.get(this.buffer)
      if(name==='roll-call'){
        log.voices.push(Math.round(offset))
        this.addEventListener('ended',()=>log.ended++)
      }
      if(name==='button-box')log.presses.push(Math.round(offset*4))
      return play.apply(this,arguments)
    }
    const pad=window.pad={index:0,id:'Menu test pad',mapping:'standard',connected:true,axes:[0,0,0,0],
      buttons:Array.from({length:17},()=>({pressed:false,value:0}))}
    Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[pad]})
  })
  await page.goto('/fun/crownpaw-grand-prix')
  await crownSetup(page,{step:'driver',touch:isMobile})
  await expect.poll(()=>page.evaluate(()=>window.feedback.ready.slice().sort())).toEqual(['button-box','roll-call'])
})

test('browsing the grid and confirming on consecutive pad frames voices only the chosen driver',async({page})=>{
  const before=await presses(page)
  await page.keyboard.press('ArrowRight')
  const pip=button(page,'Pip the Tuxedo cat')
  await expect(pip).toBeFocused()
  await expect(pip).toHaveAttribute('aria-pressed','true')
  expect((await presses(page)).slice(before.length)).toEqual([7])
  expect(await voices(page)).toEqual([])
  await page.evaluate(async()=>{
    // D-pad right, then A before a neutral frame. The new driver's preview
    // can still be loading when the player confirms.
    for(const pick of [15,0,-1]){
      window.pad.buttons.forEach((b,i)=>{b.pressed=i===pick;b.value=Number(b.pressed)})
      await new Promise(requestAnimationFrame)
    }
  })
  await expectStep(page,'kart')
  await expect(page.locator('.cp-pair')).toHaveText('Mallow · Orbit')
  await expect.poll(()=>voices(page)).toEqual([2])
  expect((await presses(page)).at(-1)).toBe(9)
})

test('the default, a direct card press and the random die each speak once across confirmation',async({page,isMobile})=>{
  const choose=name=>isMobile?button(page,name).tap():button(page,name).click()
  await choose('Choose kart')
  await expect.poll(()=>voices(page)).toEqual([0])
  await choose('Back')
  await choose('Pip the Tuxedo cat')
  await expect.poll(()=>voices(page)).toEqual([0,1])
  // Wait past the audio cooldown to catch a second voice on "Choose kart".
  await expect.poll(()=>page.evaluate(()=>window.feedback.ended)).toBe(2)
  await choose('Controls')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await choose('Choose kart')
  await expectStep(page,'kart')
  expect(await voices(page)).toEqual([0,1])
  expect((await presses(page)).slice(-3)).toEqual([5,1,0])
  await choose('Back')
  await choose('Random driver')
  const rolled=Number(await page.locator('.cp-pilots [aria-pressed=true]').getAttribute('data-index'))
  expect(rolled).not.toBe(1)
  await expect.poll(()=>voices(page)).toEqual([0,1,rolled])
  await choose('Choose kart')
  await expectStep(page,'kart')
  expect(await voices(page)).toEqual([0,1,rolled])
  await choose('Back')
  await choose('Mute sound')
  await choose('Mochi the Corgi')
  await choose('Choose kart')
  await expectStep(page,'kart')
  expect(await voices(page)).toEqual([0,1,rolled])
})

test('each card uses its own voice, with a fresh reply after a completed line',async({page,isMobile})=>{
  const names=['Mochi','Pip','Mallow','Biscuit','Sprout','Maple','Bosun']
  for(const name of names){
    const card=page.getByRole('button',{name:new RegExp('^'+name+' the ')})
    if(isMobile)await card.tap()
    else await card.click()
    await expect(card).toHaveAttribute('aria-pressed','true')
  }
  expect(await voices(page)).toEqual([0,1,2,3,4,5,6])
  await expect.poll(()=>page.evaluate(()=>window.feedback.ended)).toBe(7)
  const bosun=button(page,'Bosun the Walrus')
  if(isMobile)await bosun.tap()
  else await bosun.dblclick()
  expect(await voices(page)).toEqual([0,1,2,3,4,5,6,6])
  if(!isMobile)expect((await presses(page)).slice(-2)).toEqual([9,9])
})
