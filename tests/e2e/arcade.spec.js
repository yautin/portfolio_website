import { test, expect } from '@playwright/test'

const button = (page, name) => page.getByRole('button', { name, exact: true })
const live = page => page.locator('main .ar-transport')
const surface = page => page.locator('main .ar-stage canvas')
const readyCar = page => page.locator('.am-display.ready canvas')
const focusOn = (page,name) => expect(button(page,name)).toBeFocused()

async function tale(page) {
  await page.goto('/fun/last-lantern')
  await button(page, 'Begin journey').click()
  await button(page, 'Skip').click()
}

async function drive(page) {
  await page.goto('/fun/after-midnight')
  await expect(readyCar(page)).toBeVisible()
  await button(page, 'Start event').click()
  await expect(live(page)).toBeVisible()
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

test('the posters defer engines, trailers and wallet, and the trailers return keyboard focus', async ({ page }) => {
  const urls = []
  page.on('request', req => urls.push(new URL(req.url()).pathname))
  await page.goto('/fun')
  await expect(page.getByRole('article')).toHaveCount(2)
  await expect(page.getByRole('heading', { name: 'For fun' })).toBeVisible()
  expect(urls.filter(p => /phaser|three\.|WalletMount|wagmi|\.mp4|\.glb|\.vtt/.test(p))).toEqual([])
  for (const game of ['After Midnight', 'The Last Lantern']) {
    const trigger = button(page, 'Watch ' + game + ' trailer')
    await trigger.press('Enter')
    const film = page.locator('dialog video')
    await expect.poll(() => film.evaluate(v => v.readyState)).toBeGreaterThanOrEqual(2)
    expect(await film.evaluate(v => v.controls && v.muted && v.playsInline)).toBe(true)
    await expect(film.locator('track')).toHaveAttribute('kind','captions')
    await page.keyboard.press('Escape')
    await expect(trigger).toBeFocused()
    await expect(page.locator('video')).toHaveCount(0)
  }
  await page.getByRole('link', {name:/Play now · The Last Lantern/}).click()
  await expect(button(page, 'Begin journey')).toBeVisible()
  await expect(page).toHaveTitle('The Last Lantern — Marco Ng')
  await button(page, 'Arcade').click()
  await expect(page).toHaveTitle('For fun — Marco Ng')
  await expect(page.getByRole('link', {name:/Play now · The Last Lantern/})).toBeFocused()
  expect(urls.filter(p => /phaser|three\.|WalletMount|wagmi|\.glb/.test(p))).toEqual([])
  await page.goto('/fun/no-longer-here')
  await expect(page).toHaveURL(/\/fun$/)
})

test('both routes recover from reload, bad previews still have a play link, settings persist', async ({page}) => {
  await page.route('**/preview.mp4',r => r.abort())
  await page.goto('/fun')
  await button(page,'Watch After Midnight trailer').click()
  await expect(page.getByRole('alert')).toContainText('still open')
  await page.getByRole('link',{name:'Play game'}).click()
  await expect(readyCar(page)).toBeVisible()
  await button(page,'Settings').click()
  const dialog = page.getByRole('dialog')
  await button(dialog, 'Sound').click()
  await dialog.getByRole('switch',{name:'Mute all'}).check()
  await dialog.getByRole('slider',{name:/Music/}).press('Home')
  await button(dialog, 'Controls').click()
  await dialog.getByRole('button',{name:/Handbrake/}).click()
  await page.keyboard.press('p')
  await expect(dialog.getByRole('status')).toContainText('other than P')
  await page.keyboard.press('j')
  await expect(dialog.getByRole('button',{name:/Handbrake · J/})).toBeVisible()
  await button(dialog,'Done').click()
  await page.reload()
  await expect(readyCar(page)).toBeVisible()
  await expect(button(page,'Enable sound')).toBeVisible()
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

test('a drive pauses its simulation and sound on blur, restarts and releases the session', async ({page}) => {
  await spyAudio(page)
  await drive(page)
  await expect.poll(()=>activeAudio(page)).toEqual(['running'])
  await page.keyboard.down('w')
  await expect.poll(()=>page.evaluate(()=>window.arcadeMonitor()?.session.car.speed),{timeout:7000}).toBeGreaterThan(2)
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
  await button(page,'Restart drive').click()
  await expect(live(page)).toBeVisible()
  expect(await page.evaluate(()=>window.arcadeMonitor().session.elapsed)).toBe(0)
  await button(page,'Pause').click()
  await button(page,'Back to garage').click()
  await expect(readyCar(page)).toBeVisible()
  await expect.poll(()=>activeAudio(page)).toEqual([])
  await button(page,'Arcade').click()
  await expect(page.locator('main canvas')).toHaveCount(0)
  expect(await page.evaluate(()=>typeof window.arcadeMonitor)).toBe('undefined')
})

test('3D context loss in preview and race offers an in-place retry',async({page})=>{
  await page.goto('/fun/after-midnight')
  await expect(readyCar(page)).toBeVisible()
  await loseGL(readyCar(page))
  await button(page,'Retry 3D').click()
  await expect(readyCar(page)).toBeVisible()
  await button(page,'Start event').click()
  await expect(live(page)).toBeVisible()
  await loseGL(surface(page))
  await expect(page.locator('.ar-curtain')).toContainText('graphics connection was lost')
  await button(page,'Reload scene').click()
  await expect(live(page)).toBeVisible()
  await expect(surface(page)).toHaveCount(1)
})

test('WebGL and audio can both be missing while Lantern remains playable',async({page})=>{
  await page.addInitScript(()=>{
    const get = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function(name, ...args) {
      return name.includes('webgl') ? null : get.call(this, name, ...args)
    }
    window.AudioContext = undefined
  })
  await page.goto('/fun/after-midnight')
  await expect(page.getByRole('status')).toContainText('WebGL 2')
  await expect(page.getByText(/Drag car to rotate/)).toHaveCount(0)
  await button(page,'Arcade').click()
  await page.locator('.af-tale .af-play').click()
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
