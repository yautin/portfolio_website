import { test, expect } from '@playwright/test'
import { backToTitle, crownSetup, expectStep, paddock } from './arcade-crown.js'

const button = (page, name) => page.getByRole('button', { name, exact: true })
const live = page => page.locator('main .ar-transport')
const surface = page => page.locator('main .ar-stage canvas')
const readyGrid = page => page.locator('.dg-scene canvas')
const kartPath = '/fun/crownpaw-grand-prix'
const races = [
  { name:'Crownpaw Kingdom', classic:false, preview:paddock, speed:'speed', entry:/\/packages\/long-dog-grand-prix\/crown\/index\.ts(\?.*)?$/ },
  { name:'Classic cups', classic:true, preview:readyGrid, speed:'v', entry:/\/packages\/long-dog-grand-prix\/index\.ts(\?.*)?$/ },
]
const focusOn = (page,name) => expect(button(page,name)).toBeFocused()

async function tale(page) {
  await page.goto('/fun/last-lantern')
  await button(page, 'Begin journey').click()
  await button(page, 'Skip').click()
}

async function openKart(page, race) {
  await page.goto(kartPath)
  await expectStep(page, 'title')
  await expect(button(page, 'Start race')).toBeVisible()
  if (race.classic) {
    await button(page, 'Classic cups').click()
    await expect(page.locator('.dg-menu')).toBeVisible()
    await expect(readyGrid(page)).toBeVisible()
    await expect(paddock(page)).toHaveCount(0)
  } else {
    await crownSetup(page)
    await expect(page.locator('.cp-turn')).toBeVisible()
  }
}

async function drive(page, race) {
  await openKart(page, race)
  await button(page, 'Race now').click()
  await expect(live(page)).toBeVisible()
  await expect(surface(page)).toHaveCount(1)
  await expect(page.locator(race.classic ? '.dog-place' : '.cp-lap')).toBeVisible()
}

async function loseGL(canvas) {
  await canvas.evaluate(el => el.getContext('webgl2').getExtension('WEBGL_lose_context').loseContext())
}

async function spyAudio(page) {
  await page.addInitScript(() => {
    window.contexts = []
    const Native = window.AudioContext
    window.AudioContext = class extends Native {
      constructor(...args) {
        super(...args)
        window.contexts.push(this)
      }
    }
  })
}
const activeAudio = page => page.evaluate(() => window.contexts.filter(ctx => ctx.state !== 'closed').map(ctx => ctx.state))

// The menu owns a new musical clock. Check the departing engine itself
// so that a leak cannot masquerade as the menu's one running context.
async function returnToMenu(page,action,classic=false) {
  const count = await page.evaluate(()=>window.contexts.length)
  expect(count).toBeGreaterThan(0)
  await action()
  await expect.poll(()=>page.evaluate(n=>window.contexts.slice(0,n).every(ctx=>ctx.state==='closed'),count)).toBe(true)
  await expect.poll(()=>activeAudio(page)).toEqual(classic?[]:['running'])
}

test('the posters defer engines, the racing trailer and wallet, and the trailer returns keyboard focus', async ({ page }) => {
  const urls = []
  page.on('request', req => urls.push(new URL(req.url()).pathname))
  await page.goto('/fun')
  await expect(page.getByRole('article')).toHaveCount(3)
  await expect(page.locator('.af-watch')).toHaveCount(1)
  await expect(page.locator('.af-tale .af-ticket, .af-cell .af-ticket').locator('a, button')).toHaveCount(0)
  const play = page.getByRole('link', { name:'Play now · Crownpaw Grand Prix' })
  await expect(play).toHaveAttribute('href',kartPath)
  await expect(page.locator('.af-play')).toHaveCount(1)
  await expect(page.locator('.af-bill .af-progress')).toHaveText(['In progress','In progress'])
  await expect(button(page,'Credits')).toHaveCount(0)
  await expect(page.getByRole('heading', { name: 'For fun' })).toBeVisible()
  expect(urls.filter(p => p.includes('/cell-sentinels/') && !/\/(meta\.ts|cover\.webp|mark\.svg)$/.test(p))).toEqual([])
  expect(urls.filter(p => /phaser|three\.|WalletMount|wagmi|\.mp4|\.mp3|\.glb|\.vtt/.test(p))).toEqual([])
  const trigger = button(page, 'Watch Crownpaw Grand Prix trailer')
  await trigger.press('Enter')
  const film = page.locator('dialog video')
  await expect.poll(() => film.evaluate(v => v.readyState)).toBeGreaterThanOrEqual(2)
  expect(await film.evaluate(v => v.controls && v.muted && v.playsInline)).toBe(true)
  await expect(film.locator('track')).toHaveAttribute('kind','captions')
  await expect(page.getByRole('dialog').getByRole('link')).toHaveAttribute('href',kartPath)
  await page.keyboard.press('Escape')
  await expect(trigger).toBeFocused()
  await expect(page.locator('video')).toHaveCount(0)
  expect(urls.filter(p => p.includes('/last-lantern/preview.'))).toEqual([])
  await play.click()
  await expectStep(page,'title')
  await expect(page).toHaveTitle('Crownpaw Grand Prix — Marco Ng')
  await button(page, 'Arcade').click()
  await expect(page).toHaveTitle('For fun — Marco Ng')
  await expect(play).toBeFocused()
  expect(urls.filter(p => /phaser|three\.|WalletMount|wagmi|\.glb/.test(p))).toEqual([])
  await page.goto('/fun/no-longer-here')
  await expect(page).toHaveURL(/\/fun$/)
})

test('existing race links retain showroom settings, hash and browser history', async ({page})=>{
  const selection='?driver=sprout&ride=kage&glider=1#grid'
  await page.goto('/fun')
  await expect(page.locator('.af-bill')).toBeVisible()
  await page.goto('/fun/long-dog-grand-prix'+selection)
  await expectStep(page,'kart')
  await expect(page.locator('.cp-pair')).toHaveText('Sprout · Kage')
  await expect(button(page,'Glider')).toHaveAttribute('aria-pressed','true')
  await expect(page).toHaveURL(kartPath+selection)
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href','https://marco-ng.com'+kartPath)
  await page.goBack()
  await expect(page).toHaveURL('/fun')
  await expect(page.locator('.af-play')).toBeVisible()
})

test('all three posters keep their controls reachable after rotation', async ({page, isMobile}) => {
  await page.goto('/fun')
  await expect(page.locator('.af-play')).toHaveCount(1)
  await page.evaluate(()=>document.fonts.ready)
  const sizes = isMobile ? [[320,568],[568,320],[390,844],[844,390]] : [[768,1024],[1024,768],[1440,900],[1920,1080]]
  for (const [width,height] of sizes) {
    await page.setViewportSize({width,height})
    const issues = await page.evaluate(()=>{
      const problems = []
      if (document.documentElement.scrollWidth > innerWidth) problems.push('Horizontal page overflow')
      for (const element of document.querySelectorAll('.af-print h2, .af-print p, .af-play, .af-watch, .af-progress')) {
        const box = element.getBoundingClientRect()
        const card = element.closest('article').getBoundingClientRect()
        const name = element.closest('article').getAttribute('aria-labelledby')+' '+element.className
        if (element.scrollWidth > element.clientWidth+2 || box.left < card.left-1 || box.right > card.right+1) problems.push(name+' clipped')
        if (element.matches('.af-play, .af-watch') && Math.min(box.width,box.height)<44) problems.push(name+' too small')
      }
      return problems
    })
    expect(issues, width+' × '+height).toEqual([])
  }
})

test('Crownpaw plays a controllable title loop and loads models and course only when needed', async ({page}) => {
  const assets = []
  page.on('request', req => {
    const path = new URL(req.url()).pathname
    if (/\/crown\/.*\.(glbz|pack)$/.test(path)) assets.push(path)
  })
  await page.emulateMedia({ reducedMotion:'no-preference' })
  await page.goto(kartPath)
  await expectStep(page,'title')
  const film = page.locator('.cp-start video')
  await expect(film).toBeVisible()
  await expect(page.locator('.cp-film img')).toHaveAttribute('src',/\/crown\/title\.webp$/)
  await expect(page.getByRole('heading',{name:'Crownpaw Grand Prix'})).toBeVisible()
  await expect.poll(()=>film.evaluate(v=>v.currentTime)).toBeGreaterThan(0)
  expect(await film.evaluate(v=>v.muted && v.loop && v.playsInline && v.currentSrc.endsWith('/crown/title.mp4'))).toBe(true)
  await button(page,'Pause intro').click()
  await expect.poll(()=>film.evaluate(v=>v.paused)).toBe(true)
  const pausedAt = await film.evaluate(v=>v.currentTime)
  await button(page,'Play intro').click()
  await expect.poll(()=>film.evaluate(v=>v.currentTime)).toBeGreaterThan(pausedAt)
  await button(page,'Controls').click()
  await expect.poll(()=>film.evaluate(v=>v.paused)).toBe(true)
  await button(page.getByRole('dialog'),'Close').click()
  await expect.poll(()=>film.evaluate(v=>v.paused)).toBe(false)
  await crownSetup(page,{step:'course'})
  await expect(film).toHaveCount(0)
  const courses = page.locator('.cp-course-grid button')
  await expect(courses).toHaveCount(8)
  await expect(courses.first()).toHaveAccessibleName(/Crownpaw Kingdom/)
  await expect(page.getByRole('heading',{name:'Crownpaw Kingdom'})).toBeVisible()
  for (let i=1;i<8;i++) {
    const preview = courses.nth(i)
    await expect(preview).toHaveAccessibleName(/In progress$/)
    await preview.click()
    await expect(preview).toHaveAttribute('aria-pressed','true')
    await preview.press('Enter')
    await expectStep(page,'course')
    await expect(preview).toHaveAttribute('aria-pressed','true')
    await expect(page.locator('.cp-progress')).toHaveText('In progress')
    await expect(button(page,'Choose driver')).toHaveCount(0)
    await expect(button(page,'Race now')).toHaveCount(0)
  }
  await button(page,'Back to Kingdom').click()
  await expectStep(page,'course')
  await expect(courses.first()).toHaveAttribute('aria-pressed','true')
  await button(page,'Expert').click()
  await expect(button(page,'Expert')).toHaveAttribute('aria-pressed','true')
  await expect(page.locator('main canvas')).toHaveCount(0)
  expect(assets).toEqual([])
  await courses.first().press('Enter')
  await expectStep(page,'driver')
  await expect(paddock(page)).toBeVisible()
  await expect(page.locator('.cp-turn')).toBeVisible()
  await button(page,'Choose kart').click()
  await expectStep(page,'kart')
  await expect(paddock(page)).toBeVisible()
  await expect(page.locator('main canvas')).toHaveCount(1)
  expect(assets.some(path=>path.endsWith('.glbz'))).toBe(true)
  expect(assets.some(path=>path.endsWith('.pack'))).toBe(false)
  await button(page,'Race now').click()
  await expect(live(page)).toBeVisible()
  expect(assets.some(path=>path.endsWith('/kingdom.pack'))).toBe(true)
})

test('Crownpaw plays its compatible film without fetching two cuts',async({page})=>{
  const movies=[]
  await page.addInitScript(()=>{
    const query=HTMLVideoElement.prototype.canPlayType
    HTMLVideoElement.prototype.canPlayType=function(media){
      return media.includes('av01')?'':query.call(this,media)
    }
  })
  page.on('request',r=>{
    const path=new URL(r.url()).pathname
    if(path.includes('/crown/title')&&path.endsWith('.mp4'))movies.push(path.split('/').pop())
  })
  await page.emulateMedia({reducedMotion:'no-preference'})
  await page.goto(kartPath)
  const film=page.locator('.cp-film video')
  await expect.poll(()=>film.evaluate(v=>v.currentTime)).toBeGreaterThan(0)
  expect([...new Set(movies)]).toEqual(['title-h264.mp4'])
})

test('Crownpaw honors reduced motion and retries an interrupted intro from its poster',async({page})=>{
  const movie='**/crown/title.mp4'
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.route(movie,r=>r.abort(),{times:1})
  await page.goto(kartPath)
  await expectStep(page,'title')
  const film=page.locator('.cp-film video')
  const play=button(page,'Play intro')
  await expect(play).toBeVisible()
  await expect(film).not.toHaveAttribute('src')
  const failure=page.waitForEvent('requestfailed',req=>req.url().endsWith('/crown/title.mp4'))
  await play.click()
  await failure
  await expect(film).toBeHidden()
  await expect(page.locator('.cp-film img')).toBeVisible()
  await expect(button(page,'Start race')).toBeEnabled()
  await play.click()
  await expect(film).toBeVisible()
  await expect.poll(()=>film.evaluate(v=>v.currentTime)).toBeGreaterThan(0)
  await expect(button(page,'Pause intro')).toBeVisible()
})

test('both routes recover from reload, bad previews still have a play link, settings persist', async ({page}) => {
  await page.route('**/preview.mp4',r => r.abort())
  await page.goto('/fun')
  await button(page,'Watch Crownpaw Grand Prix trailer').click()
  await expect(page.getByRole('alert')).toContainText('still open')
  await page.getByRole('link',{name:'Play game'}).click()
  await expectStep(page,'title')
  await button(page,'Settings').click()
  const dialog = page.getByRole('dialog')
  await button(dialog, 'Sound').click()
  await dialog.getByRole('switch',{name:'Mute all'}).check()
  await dialog.getByRole('slider',{name:/Music/}).press('Home')
  await button(dialog, 'Controls').click()
  await dialog.getByRole('button',{name:/Drift/}).click()
  await page.keyboard.press('p')
  await expect(dialog.getByRole('status')).toContainText('other than P')
  await page.keyboard.press('j')
  await expect(dialog.getByRole('button',{name:/Drift · J/})).toBeVisible()
  await button(dialog,'Done').click()
  await page.reload()
  await expectStep(page,'title')
  await expect(button(page,'Enable sound')).toBeVisible()
  await button(page,'Classic cups').click()
  await expect(readyGrid(page)).toBeVisible()
  await expect(button(page,'Enable sound')).toBeVisible()
  await button(page,'Settings').click()
  await button(dialog,'Controls').click()
  await expect(button(dialog,'Drift · J')).toBeVisible()
  await button(dialog,'Done').click()
  await button(page,'Crownpaw Kingdom').click()
  await expectStep(page,'title')
  await crownSetup(page)
  await page.goto('/fun/last-lantern')
  await page.reload()
  await expect(button(page,'Enable sound')).toBeVisible()
  await button(page,'Settings').click()
  await button(dialog,'Sound').click()
  await expect(dialog.getByRole('slider',{name:/Music/})).toHaveValue('0')
  await page.keyboard.press('Escape')
  await button(page,'Arcade').click()
  await page.getByRole('link',{name:'Back to Marco Ng'}).click()
  await expect(page.locator('main#main')).toBeVisible()
  await expect(page.locator('main.arcade')).toHaveCount(0)
  await expect(page).toHaveTitle('Marco Ng — Medical Writer')
})

for (const race of races) {
  test(race.name + ' · a drive pauses its simulation and sound on blur, restarts and releases the session', async ({page}) => {
    await spyAudio(page)
    await drive(page,race)
    await expect.poll(()=>activeAudio(page)).toEqual(['running'])
    await page.keyboard.down('w')
    await expect.poll(()=>page.evaluate(k=>window.arcadeMonitor()?.session.driver[k],race.speed),{timeout:7000}).toBeGreaterThan(2)
    await page.keyboard.up('w')
    await page.evaluate(()=>window.dispatchEvent(new Event('blur')))
    await focusOn(page, 'Resume')
    await expect.poll(()=>activeAudio(page)).toEqual(['suspended'])
    const when = await page.evaluate(()=>window.arcadeMonitor().session.elapsed)
    await button(page,'Settings').click()
    await button(page,'Done').click()
    expect(await page.evaluate(()=>window.arcadeMonitor().session.elapsed)).toBe(when)
    await page.keyboard.press('p')
    await expect(live(page)).toBeVisible()
    await page.keyboard.press('Escape')
    await button(page,'Restart race').click()
    await expect(live(page)).toBeVisible()
    expect(await page.evaluate(()=>window.arcadeMonitor().session.elapsed)).toBe(0)
    await button(page,'Pause').click()
    await returnToMenu(page,()=>button(page,'Back to grid').click(),race.classic)
    await expect(race.preview(page)).toBeVisible()
    if (!race.classic) await backToTitle(page,'kart')
    await button(page,'Arcade').click()
    await expect.poll(()=>activeAudio(page)).toEqual([])
    await expect(page.locator('main canvas')).toHaveCount(0)
    expect(await page.evaluate(()=>typeof window.arcadeMonitor)).toBe('undefined')
  })

  test(race.name + ' · 3D context loss in preview and race offers an in-place retry',async({page})=>{
    await openKart(page,race)
    await loseGL(race.preview(page))
    await button(page,'Retry 3D').click()
    await expect(race.preview(page)).toBeVisible()
    await expect(page.locator('main canvas')).toHaveCount(1)
    await button(page,'Race now').click()
    await expect(live(page)).toBeVisible()
    await loseGL(surface(page))
    await expect(page.locator('.ar-curtain')).toContainText('graphics connection was lost')
    await button(page,'Reload scene').click()
    await expect(live(page)).toBeVisible()
    await expect(surface(page)).toHaveCount(1)
  })

  test(race.name + ' · kart loading can be cancelled and a silent retry is playable',async({page})=>{
    await page.addInitScript(()=>{window.AudioContext=undefined})
    let resume
    const blocked=new Promise(done=>{resume=done})
    const {entry}=race
    await page.route(entry,async r=>{await blocked;await r.continue()})
    await openKart(page,race)
    try{
      const pending=page.waitForRequest(entry)
      await button(page,'Race now').click()
      await pending
      await button(page,'Cancel').click()
      await expect(race.preview(page)).toBeVisible()
    }finally{resume()}
    await expect(surface(page)).toHaveCount(0)
    await button(page,'Race now').click()
    await expect(live(page)).toBeVisible()
    await expect(surface(page)).toHaveCount(1)
    await expect.poll(()=>page.evaluate(k=>window.arcadeMonitor()?.session.driver[k],race.speed),{timeout:7000}).toBeGreaterThan(5)
  })
}

test('Crownpaw kart recovers from interrupted artwork in the paddock and the race', async ({page})=>{
  const models='**/crown/crew.webp'
  const artwork='**/crown/kingdom.pack'
  await spyAudio(page)
  await page.route(models,route=>route.abort())
  await page.goto(kartPath)
  await crownSetup(page,{step:'driver'})
  await expect(page.getByRole('alert')).toContainText('connection')
  await expect(button(page,'Race now')).toHaveCount(0)
  await page.unroute(models)
  await button(page,'Retry 3D').click()
  await expect(paddock(page)).toBeVisible()
  await button(page,'Choose kart').click()
  await expectStep(page,'kart')
  await page.route(artwork,route=>route.abort())
  await button(page,'Race now').click()
  await expect(page.locator('.ar-curtain')).toContainText('connection to load the scene')
  await expect(surface(page)).toHaveCount(0)
  await page.unroute(artwork)
  await button(page,'Reload scene').click()
  await expect(live(page)).toBeVisible()
  await expect(surface(page)).toHaveCount(1)
  await expect.poll(()=>activeAudio(page)).toEqual(['running'])
  await button(page,'Pause').click()
  await returnToMenu(page,()=>button(page,'Back to grid').click())
  await expect(paddock(page)).toBeVisible()
})

test('Crownpaw kart cancellation while streaming releases audio and leaves one preview', async ({page})=>{
  await spyAudio(page)
  await page.goto(kartPath)
  await crownSetup(page)
  const artwork='**/crown/kingdom.pack'
  let release
  const blocked=new Promise(resolve=>{release=resolve})
  // The replacement paddock can recover even while the course request is blocked.
  await page.route(artwork,async route=>{await blocked;await route.continue()},{times:1})
  try {
    const pending=page.waitForRequest(artwork)
    await button(page,'Race now').click()
    await pending
    await expect.poll(()=>activeAudio(page)).toEqual(['running'])
    await returnToMenu(page,()=>button(page,'Cancel').click())
  } finally {
    release()
  }
  await expect(paddock(page)).toBeVisible()
  await expect(page.locator('main canvas')).toHaveCount(1)
  await expect(surface(page)).toHaveCount(0)
  expect(await page.evaluate(()=>typeof window.arcadeMonitor)).toBe('undefined')
})

test('a delayed audio suspension cannot pause Cell Sentinels again during resume',async({page})=>{
  await spyAudio(page)
  const poster=page.locator('article.af-cell')
  await page.goto('/fun/cell-sentinels')
  await expect(live(page)).toBeVisible()
  await expect.poll(()=>activeAudio(page)).toEqual(['running'])
  await page.keyboard.press('p')
  await focusOn(page,'Resume')
  await expect.poll(()=>activeAudio(page)).toEqual(['suspended'])
  // The suspend event can arrive after Resume, before the device is ready.
  await page.evaluate(()=>{
    const ctx=window.contexts.at(-1)
    const resume=ctx.resume.bind(ctx)
    const pending=new Promise(done=>{window.wakeAudio=done})
    ctx.resume=async()=>{await pending;await resume()}
  })
  await page.keyboard.press('Escape')
  await expect(live(page)).toBeVisible()
  await page.evaluate(()=>{
    window.contexts.at(-1).dispatchEvent(new Event('statechange'))
    window.wakeAudio()
  })
  await expect.poll(()=>activeAudio(page)).toEqual(['running'])
  await expect(live(page)).toBeVisible()
  await button(page,'Pause').click()
  await button(page,'Back to arcade').click()
  await expect(poster).toBeFocused()
  await expect.poll(()=>activeAudio(page)).toEqual([])
})

test('WebGL and audio can both be missing while Lantern remains playable',async({page})=>{
  await page.addInitScript(()=>{
    const get = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function(name, ...args) {
      return name.includes('webgl') ? null : get.call(this, name, ...args)
    }
    window.AudioContext = undefined
  })
  await page.goto('/fun/crownpaw-grand-prix')
  await crownSetup(page,{step:'driver'})
  await expect(page.getByRole('alert')).toContainText('WebGL 2')
  await expect(page.getByRole('button',{name:'Race now'})).toHaveCount(0)
  await backToTitle(page,'driver')
  await button(page,'Arcade').click()
  await page.goto('/fun/cell-sentinels')
  await expect(page.getByRole('alert')).toContainText('WebGL 2')
  await focusOn(page,'Reload scene')
  await button(page,'Reload scene').click()
  await expect(page.getByRole('alert')).toContainText('WebGL 2')
  await button(page,'Back to arcade').click()
  await expect(page.locator('article.af-cell')).toBeFocused()
  await expect(page.locator('main canvas')).toHaveCount(0)
  await page.goto('/fun/last-lantern')
  await button(page,'Begin journey').click()
  await button(page,'Skip').click()
  await expect(live(page)).toBeVisible()
  await page.keyboard.down('d')
  await expect.poll(()=>page.evaluate(()=>window.arcadeMonitor()?.session.vx)).toBeGreaterThan(10)
  await page.keyboard.up('d')
  await page.keyboard.press('Space')
  await expect.poll(()=>page.evaluate(()=>window.arcadeMonitor()?.session.vy)).toBeLessThan(-20)
  await page.keyboard.press('k')
  await expect.poll(()=>page.evaluate(()=>window.arcadeMonitor()?.session.light)).toBe('set')
  await button(page,'Pause').click()
  await expect(page.locator('.ar-curtain')).toContainText('Audio is unavailable')
})

test('an interrupted stage image loads on retry and Escape returns focus to the paused game', async ({page})=>{
  await page.route('**/eaves.webp',r=>r.abort())
  await tale(page)
  await expect(page.locator('.ar-curtain')).toContainText('could not load')
  await page.unroute('**/eaves.webp')
  await button(page,'Reload scene').click()
  await expect(live(page)).toBeVisible()
  await button(page,'Pause').click()
  await button(page,'Settings').click()
  await page.keyboard.press('Escape')
  await focusOn(page,'Resume')
  await button(page,'Back to chapters').click()
  await expect(page.locator('.ll-chapters')).toBeVisible()
  await expect(surface(page)).toHaveCount(0)
})

test('a cancelled launch cannot append late canvases or keep music playing',async({page})=>{
  await spyAudio(page)
  let release
  const block = new Promise(done=>{release=done})
  await page.route('**/eaves.webp',async r=>{await block;await r.continue()})
  try {
    const asset = page.waitForRequest('**/eaves.webp')
    await tale(page)
    await asset
    await button(page,'Cancel').click()
    await expect(page.locator('.ll-chapters')).toBeVisible()
    await expect.poll(()=>activeAudio(page)).toEqual([])
  }finally{release()}
  await expect(page.locator('main canvas')).toHaveCount(0)
})

test('an unavailable arcade chunk cannot strand the public navigation', async({page})=>{
  await page.route(/\/src\/fun\/FunPage\.jsx(\?.*)?$/,r=>r.abort())
  await page.goto('/fun')
  await expect(page.getByRole('alert')).toContainText('arcade couldn’t open')
  await page.getByRole('link',{name:'Back to Marco Ng'}).click()
  await expect(page.locator('main#main')).toBeVisible()
})

async function trackScore(page) {
  await spyAudio(page)
  await page.addInitScript(()=>{
    window.sources=[]
    window.taps=0
    window.replies=[]
    window.tones=0
    const on=OscillatorNode.prototype.start
    OscillatorNode.prototype.start=function(...args){window.tones++;return on.apply(this,args)}
    const play=AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start=function(...args){
      if(this.loop)window.sources.push({at:args[0],length:this.loopEnd-this.loopStart,channels:this.buffer.numberOfChannels})
      else if(this.buffer?.duration>=2.49&&this.buffer.duration<2.6&&args[2]===.24)window.taps++
      else if(this.buffer?.duration>=6.99&&this.buffer.duration<7.1&&args[2]===.97)window.replies.push(Math.round(args[1]))
      return play.apply(this,args)
    }
  })
}

test('Crownpaw has one musical clock across setup and closes it on mute and exit',async({page})=>{
  await trackScore(page)
  const bank=[]
  page.on('request',r=>{if(r.url().endsWith('/crown/coast-road.mp3'))bank.push(r.url())})
  await page.addInitScript(()=>localStorage.setItem('arcade:settings:1',JSON.stringify({audio:{mute:true}})))
  await page.goto(kartPath)
  await expectStep(page,'title')
  await expect(button(page,'Enable sound')).toBeVisible()
  expect(bank).toHaveLength(0)
  expect(await activeAudio(page)).toEqual([])
  await button(page,'Enable sound').click()
  await expect.poll(()=>page.evaluate(()=>window.sources.length)).toBe(1)
  const loops=await page.evaluate(()=>window.sources)
  expect(loops[0].length).toBeCloseTo(51.2,4)
  expect(loops[0].channels).toBe(2)
  await crownSetup(page)
  await backToTitle(page,'kart')
  await expect.poll(()=>activeAudio(page)).toEqual(['running'])
  expect(await page.evaluate(()=>window.sources)).toEqual(loops)
  expect(bank).toHaveLength(1)
  expect(await page.evaluate(()=>window.tones)).toBe(0)
  expect(await page.evaluate(()=>window.taps)).toBeGreaterThan(0)
  await page.evaluate(()=>window.dispatchEvent(new Event('pagehide')))
  await expect.poll(()=>activeAudio(page)).toEqual(['suspended'])
  await page.evaluate(()=>window.dispatchEvent(new Event('pageshow')))
  await expect.poll(()=>activeAudio(page)).toEqual(['running'])
  await button(page,'Mute sound').click()
  await expect.poll(()=>activeAudio(page)).toEqual([])
  await button(page,'Enable sound').click()
  await expect.poll(()=>page.evaluate(()=>window.sources.length)).toBe(2)
  await button(page,'Arcade').click()
  await expect.poll(()=>activeAudio(page)).toEqual([])
})

test('a missing instrumental leaves a playable menu with button sounds and no synth fallback',async({page})=>{
  await trackScore(page)
  await page.route('**/crown/coast-road.mp3',r=>r.abort())
  await page.goto(kartPath)
  await crownSetup(page)
  await expect.poll(()=>page.evaluate(()=>window.taps)).toBeGreaterThan(0)
  expect(await page.evaluate(()=>[window.tones,window.sources.length])).toEqual([0,0])
  await expect(button(page,'Race now')).toBeEnabled()
  await backToTitle(page,'kart')
  await button(page,'Classic cups').click()
  await expect.poll(()=>activeAudio(page)).toEqual([])
})

test('turning music off only loads the short button and driver recordings',async({page})=>{
  await trackScore(page)
  const requests=[]
  page.on('request',r=>{if(/\/crown\/[^/]+\.mp3$/.test(r.url()))requests.push(r.url().split('/').pop())})
  await page.addInitScript(()=>localStorage.setItem('arcade:settings:1',JSON.stringify({audio:{music:0}})))
  await page.goto(kartPath)
  await crownSetup(page)
  await expect.poll(()=>page.evaluate(()=>window.taps)).toBeGreaterThan(0)
  await expect.poll(()=>requests.slice().sort()).toEqual(['button-box.mp3','roll-call.mp3'])
  expect(await page.evaluate(()=>[window.tones,window.sources.length])).toEqual([0,0])
})

test('leaving the title cancels a late menu recording before it can start a second score',async({page})=>{
  await trackScore(page)
  const music='**/crown/coast-road.mp3'
  let unblock
  const wait=new Promise(resolve=>{unblock=resolve})
  await page.route(music,async route=>{await wait;await route.continue()})
  try{
    const pending=page.waitForRequest(music)
    await page.goto(kartPath)
    await crownSetup(page,{step:'course'})
    await pending
    await backToTitle(page,'course')
    await button(page,'Arcade').click()
    await expect.poll(()=>activeAudio(page)).toEqual([])
  }finally{unblock()}
  await expect(page.getByRole('heading',{name:'For fun'})).toBeVisible()
  expect(await page.evaluate(()=>window.sources)).toEqual([])
})

for(const missing of ['button-box','roll-call']){
  test('Crownpaw keeps the other menu sounds when '+missing+' fails',async({page})=>{
    await trackScore(page)
    await page.route('**/crown/'+missing+'.mp3',route=>route.abort())
    await page.goto(kartPath)
    await crownSetup(page,{step:'driver'})
    await expect.poll(()=>page.evaluate(()=>window.sources.length)).toBe(1)
    await button(page,'Pip the Tuxedo cat').click()
    await button(page,'Choose kart').click()
    await expectStep(page,'kart')
    if(missing==='button-box'){
      await expect.poll(()=>page.evaluate(()=>window.replies)).toEqual([1])
      expect(await page.evaluate(()=>window.taps)).toBe(0)
    }else{
      await expect.poll(()=>page.evaluate(()=>window.taps)).toBeGreaterThan(0)
      expect(await page.evaluate(()=>window.replies)).toEqual([])
    }
    expect(await page.evaluate(()=>window.tones)).toBe(0)
    await expect(button(page,'Race now')).toBeEnabled()
  })
}

test('silent effects skip both recordings and preserve the independent title track',async({page})=>{
  await trackScore(page)
  const tracks=[]
  page.on('request',r=>{if(/\/crown\/[^/]+\.mp3$/.test(r.url()))tracks.push(r.url().split('/').pop())})
  await page.addInitScript(()=>localStorage.setItem('arcade:settings:1',JSON.stringify({audio:{fx:0}})))
  await page.goto(kartPath)
  await crownSetup(page)
  await expect.poll(()=>page.evaluate(()=>window.sources.length)).toBe(1)
  expect(tracks).toEqual(['coast-road.mp3'])
  expect(await page.evaluate(()=>[window.replies,window.taps,window.tones])).toEqual([[],0,0])
})
