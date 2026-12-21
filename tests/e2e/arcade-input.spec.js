import { test, expect } from '@playwright/test'
import { crownSetup, expectStep, paddock } from './arcade-crown.js'

const button = (page, name) => page.getByRole('button',{ name, exact:true })

async function installController(page) {
  await page.addInitScript(()=>{
    const pad = {
      index:0, id:'Local test pad', connected:true, mapping:'standard', axes:[0,0,0,0],
      buttons:Array.from({length:17},()=>({pressed:false,value:0}))
    }
    Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>pad.connected?[pad]:[]})
    window.testPad=pad
  })
  return index=>page.evaluate(async i=>{
    // A menu only accepts input after a neutral poll. On a busy GPU both
    // edges of a timer-based tap can fall between successive frame polls.
    const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve))
    await frame()
    await frame()
    window.testPad.buttons[i]={pressed:true,value:1}
    await frame()
    await frame()
    window.testPad.buttons[i]={pressed:false,value:0}
    await frame()
    await frame()
  },index)
}

test('a controller handles the hub, preview, chapters, pause, settings and handoff to the keyboard',async({page})=>{
  const press=await installController(page)
  await page.goto('/fun')
  await expect(page.locator('.af-bill')).toBeVisible()
  await page.waitForTimeout(180)
  await press(0)
  await expect(page.locator('.af-race .af-play')).toBeFocused()
  await press(15)
  const trailer=page.locator('.af-race .af-watch')
  await expect(trailer).toBeFocused()
  // The two status-only posters must not capture a horizontal press.
  await press(15)
  await expect(trailer).toBeFocused()
  await press(0)
  await expect(button(page,'Close trailer')).toBeFocused()
  await expect(page.getByRole('dialog')).toHaveAccessibleName('Crownpaw Grand Prix trailer')
  await press(1)
  await expect(trailer).toBeFocused()
  await press(14)
  await expect(page.locator('.af-race .af-play')).toBeFocused()
  await press(13)
  await expect(trailer).toBeFocused()
  await press(12)
  await expect(page.locator('.af-race .af-play')).toBeFocused()
  await page.goto('/fun/last-lantern')
  await expect(button(page,'Begin journey')).toBeVisible()
  await press(0)
  await expect(button(page,'Begin journey')).toBeFocused()
  await press(0)
  await expect(button(page,'Start stage')).toBeFocused()
  await press(0)
  await expect(button(page,'Pause')).toBeVisible()
  await page.keyboard.press('p')
  await expect(button(page,'Resume')).toBeFocused()
  await page.waitForTimeout(125)
  await press(9)
  await expect(button(page,'Pause')).toBeVisible()
  await press(9)
  await expect(button(page,'Resume')).toBeFocused()
  await press(13)
  await press(13)
  await expect(button(page,'Settings')).toBeFocused()
  await press(0)
  await expect(page.getByRole('dialog')).toBeVisible()
  await press(1)
  await expect(button(page,'Resume')).toBeFocused()
  await press(0)
  await expect(button(page,'Pause')).toBeVisible()
  await page.evaluate(()=>{window.testPad.axes[0]=.85})
  await expect.poll(()=>page.evaluate(()=>window.arcadeMonitor().session.vx)).toBeGreaterThan(40)
  await page.evaluate(()=>{
    window.testPad.connected=false
    window.dispatchEvent(new Event('gamepaddisconnected'))
  })
  await expect(button(page,'Resume')).toBeFocused()
})

test('two touch controls can be held, cancelled and used after rotating, including optional racing arrows', async ({page, isMobile})=>{
  test.skip(!isMobile, 'Requires the mobile pointer profile')
  const {client,point,gesture,stick}=await touchInput(page)
  await page.setViewportSize({width:320,height:568})
  await page.goto('/fun/last-lantern')
  await button(page,'Begin journey').tap()
  await button(page,'Skip').tap()
  await expect(page.locator('.pad-right')).toBeVisible()
  await expect(stick).toHaveCount(0)
  const right=await point('right',1)
  const jump=await point('a',2)
  const strike=await point('b',2)
  const dash=await point('c',2)
  expect(strike.y).toEqual(jump.y)
  expect(dash.x).toEqual(jump.x)
  await gesture('touchStart',right)
  await gesture('touchStart',right,jump)
  await expect(page.locator('[data-down=yes]')).toHaveCount(2)
  await expect.poll(()=>page.evaluate(()=>{
    const hero=window.arcadeMonitor().session
    return hero.vx>0&&hero.vy<0
  })).toBe(true)
  await gesture('touchMove',right,dash)
  await expect(page.locator('.pad-c')).toHaveAttribute('data-down','yes')
  await expect(page.locator('.pad-a')).not.toHaveAttribute('data-down','yes')
  await expect(page.locator('[data-down=yes]')).toHaveCount(2)
  await gesture('touchCancel')
  await expect(page.locator('[data-down=yes]')).toHaveCount(0)
  await expect.poll(()=>page.evaluate(()=>Math.abs(window.arcadeMonitor().session.vx))).toBeLessThan(1)
  await page.setViewportSize({width:844,height:390})
  await expect.poll(()=>page.locator('main canvas').evaluate(c=>c.width/c.height)).toBeGreaterThan(2)
  await gesture('touchStart',await point('d',1))
  await gesture('touchEnd')
  await expect.poll(()=>page.evaluate(()=>window.arcadeMonitor().session.light)).toBe('set')
  await button(page,'Pause').tap()
  await button(page,'Back to chapters').tap()
  await button(page,'Arcade').tap()
  await page.locator('.af-race .af-play').tap()
  await crownSetup(page,{touch:true})
  await button(page,'Race now').tap()
  await expect(stick).toBeVisible()
  await button(page,'Pause').tap()
  await button(page,'Settings').tap()
  const steering=page.getByRole('combobox',{name:'Touch steering'})
  await expect(steering).toHaveValue('stick')
  await steering.selectOption('buttons')
  await page.getByRole('switch',{name:/Auto-accelerate/}).uncheck()
  await button(page,'Done').tap()
  await button(page,'Resume').tap()
  await expect(page.locator('.pad-up')).toBeVisible()
  await expect(page.locator('.pad-left')).toBeVisible()
  await expect(stick).toHaveCount(0)
  await expectRacingKeys(page,['a','b','down','up'])
  const left=await point('left',1)
  const drift=await point('a',2)
  await gesture('touchStart',left)
  await gesture('touchStart',left,drift)
  await expect(page.locator('[data-down=yes]')).toHaveCount(2)
  await gesture('touchMove',await point('right',1),drift)
  await expect(page.locator('.pad-right')).toHaveAttribute('data-down','yes')
  await expect(page.locator('.pad-left')).not.toHaveAttribute('data-down','yes')
  await expect(page.locator('.pad-a')).toHaveAttribute('data-down','yes')
  await gesture('touchEnd')
  await expect(page.locator('[data-down=yes]')).toHaveCount(0)
  await client.detach()
})

test('keyboard can toggle fullscreen, mute, pause and remap without stuck controls',async({page,isMobile})=>{
  test.skip(isMobile,'Desktop fullscreen controls')
  await page.goto('/fun/last-lantern')
  await button(page,'Begin journey').click()
  await button(page,'Skip').click()
  await expect(button(page,'Pause')).toBeVisible()
  if(await page.evaluate(()=>document.fullscreenEnabled)){
    await button(page,'Fullscreen').click()
    await expect(button(page,'Exit fullscreen')).toBeVisible()
    await button(page,'Exit fullscreen').click()
  }
  await button(page,'Mute sound').focus()
  await page.keyboard.press('Space')
  await expect(button(page,'Enable sound')).toBeVisible()
  await page.keyboard.press('p')
  await button(page,'Settings').click()
  await button(page,'Controls').click()
  const bind=page.getByRole('button',{name:/Jump · /})
  await bind.click()
  await page.keyboard.press('Escape')
  await expect(bind).toHaveAttribute('aria-pressed','false')
  await bind.click()
  await page.keyboard.press('v')
  await expect(button(page,'Jump · V')).toBeVisible()
  await button(page,'Done').click()
  await page.keyboard.press('p')
  await page.keyboard.press('v')
  await expect.poll(()=>page.evaluate(()=>window.arcadeMonitor().session.vy)).toBeLessThan(-10)
  await page.keyboard.down('d')
  await expect.poll(()=>page.evaluate(()=>window.arcadeMonitor().session.vx)).toBeGreaterThan(5)
  await page.keyboard.press('p')
  await page.keyboard.up('d')
  await button(page,'Resume').click()
  await expect.poll(()=>page.evaluate(()=>Math.abs(window.arcadeMonitor().session.vx))).toBeLessThan(1)
})

test('the Crownpaw field guide explains each route and scrolls on a short gamepad screen',async({page,isMobile})=>{
  const press=await installController(page)
  await page.setViewportSize({width:568,height:320})
  await page.goto('/fun/crownpaw-grand-prix')
  await expectStep(page,'title')
  await button(page,'Controls').click()
  const guide=page.getByRole('dialog',{name:'How to race'})
  await expect(guide.getByRole('columnheader',{name:isMobile?'Touch':'Keys'})).toBeVisible()
  await expect(button(guide,'Close')).toBeFocused()
  await press(5)
  await expect(button(guide,'Drive')).toBeFocused()
  const pane=guide.locator('.cp-page')
  await press(13)
  await expect.poll(()=>pane.evaluate(el=>el.scrollTop)).toBeGreaterThan(0)
  await press(12)
  await expect.poll(()=>pane.evaluate(el=>el.scrollTop)).toBe(0)
  await press(15)
  await press(0)
  await expect(pane).toContainText('Express Mail')
  await expect(pane).toContainText('Windmill Heights')
  await page.setViewportSize({width:320,height:568})
  for(const topic of ['Glide','Routes','Items','Medals','Drive']){
    await button(guide,topic).click()
    await expect(pane).toHaveAttribute('aria-label',topic)
    if(topic==='Routes'){
      await expect(pane).toContainText('Canopy Run')
      await expect(pane).toContainText('Sun Court')
    }
    if(topic==='Items'){
      await expect(pane).toContainText('Break a crystal')
      await expect(pane).toContainText('reserve moves up')
      await expect(pane).toContainText('Each press spends one')
      for(const name of ['Rocket','Bubble','Jam','Bark','Skip','Swift','Crown','Gale']){
        await expect(pane.getByText(name,{exact:true})).toBeVisible()
      }
      await expect(pane).toContainText('Time trials have no items')
    }
    expect(await guide.locator('.cp-guide [role=group]').evaluate(el=>el.scrollWidth-el.clientWidth)).toBe(0)
    expect(await pane.evaluate(el=>el.scrollWidth-el.clientWidth)).toBe(0)
  }
  if(isMobile){
    await expect(pane).toContainText('The base stays put until you lift')
    await expect(pane).toContainText('Hold Brake past a stop to reverse')
    for(const [width,height] of [[360,740],[390,844]]){
      await page.setViewportSize({width,height})
      await expect.poll(()=>pane.evaluate(el=>el.scrollHeight-el.clientHeight)).toBe(0)
    }
  }
  await press(1)
  await expect(guide).toHaveCount(0)
  await crownSetup(page)
  await button(page,'Race now').focus()
  await page.keyboard.press('ArrowRight')
  await expect(page.locator('.cp-cars strong')).toContainText('Firefly')
})

const motion=page=>page.evaluate(()=>{
  const {tick,driver:{x,z,speed}}=window.arcadeMonitor().session
  return {tick,x,z,speed}
})

async function desktopGrid(page,drive,reverse,brake){
  await crownSetup(page,{mode:'Time trial'})
  await button(page,'Race now').click()
  await expect(page.locator('.cp-lap')).toBeVisible()
  await expect(page.locator('.ar-controls')).toHaveCount(0)
  const pedals=page.getByRole('note',{name:'Driving controls'})
  await expect(pedals.locator('kbd')).toHaveText([drive,'↑',reverse,'↓',brake])
}

async function holdPedal(page,key,sign){
  await page.keyboard.down(key)
  await expect.poll(async()=>sign*(await motion(page)).speed,{message:key,intervals:[40]}).toBeGreaterThan(3)
  const indicator=page.getByRole('img',{name:'Reverse'})
  if(sign<0)await expect(indicator).toBeVisible()
  else await expect(indicator).toHaveCount(0)
}

// Check the actual grid position after the lights go out. At a stop, wait
// longer than the hold that would select reverse on a combined brake pedal.
async function expectStationary(page){
  const before=await motion(page)
  expect(before.speed).toBe(0)
  await page.waitForFunction(t=>window.arcadeMonitor().session.tick>=t,
    Math.max(0,before.tick)+45,{timeout:10000})
  const after=await motion(page)
  expect(after.speed).toBe(0)
  expect(after.x).toBeCloseTo(before.x,4)
  expect(after.z).toBeCloseTo(before.z,4)
  await expect(page.locator('.cp-pace b')).toHaveText('0')
  await expect(page.getByRole('img',{name:'Reverse'})).toHaveCount(0)
}

test('Crownpaw waits on the desktop grid and H stops and holds both forward and reverse',async({page,isMobile})=>{
  test.skip(isMobile,'Desktop pedal defaults')
  await page.addInitScript(()=>localStorage.setItem('arcade:settings:1',
    JSON.stringify({derby:true,throttle:true,touch:false})))
  await page.goto('/fun/crownpaw-grand-prix')
  await desktopGrid(page,'W','S','H')
  expect((await motion(page)).tick).toBeLessThan(0)
  await expectStationary(page)
  for(const [key,sign] of [['w',1],['s',-1],['ArrowUp',1],['ArrowDown',-1]]){
    await holdPedal(page,key,sign)
    // Keep the direction pressed so coasting to rest cannot pass this test.
    await page.keyboard.down('h')
    await expect.poll(async()=>(await motion(page)).speed,{intervals:[40]}).toBe(0)
    await expectStationary(page)
    await page.keyboard.up(key)
    await page.keyboard.up('h')
  }
})

test('Crownpaw honours a pedal held through loading and forgets released controls',async({page,isMobile})=>{
  test.skip(isMobile,'Desktop pedals')
  await page.goto('/fun/crownpaw-grand-prix')
  await crownSetup(page,{mode:'Time trial'})
  const pack='**/crown/kingdom.pack'
  let release
  const blocked=new Promise(resolve=>{release=resolve})
  await page.route(pack,async route=>{await blocked;await route.continue()},{times:1})
  try{
    const loading=page.waitForRequest(pack)
    await button(page,'Race now').click()
    await loading
    await expect(button(page,'Cancel')).toBeFocused()
    await page.keyboard.press('s')
    await page.keyboard.down('w')
  }finally{release()}
  await expect(page.locator('.cp-pedals')).toBeVisible()
  expect((await motion(page)).speed).toBe(0)
  await page.waitForFunction(()=>window.arcadeMonitor().session.tick>=40)
  expect((await motion(page)).speed).toBeGreaterThan(3)
  // A straight run wedges the kart against the outer rail. At zero
  // speed more throttle alone won't free it, so the hint must switch.
  await page.waitForFunction(()=>{
    const {snag,speed}=window.arcadeMonitor().session.driver
    return snag&&speed===0
  })
  await expect(page.locator('.cp-notice')).toHaveText('Steer away from the rail')
  await page.keyboard.down('ArrowRight')
  await expect.poll(async()=>(await motion(page)).speed).toBeGreaterThan(1)
  await page.keyboard.up('ArrowRight')
  await page.keyboard.up('w')
})

test('a desktop with a secondary touchscreen still waits for the accelerator',async({page,isMobile})=>{
  test.skip(isMobile,'Desktop primary pointer')
  await page.addInitScript(()=>{
    const media=window.matchMedia.bind(window)
    window.matchMedia=query=>query.replaceAll(' ','')==='(any-pointer:coarse)'?media('all'):media(query)
  })
  await page.goto('/fun/crownpaw-grand-prix')
  await desktopGrid(page,'W','S','H')
  await expectStationary(page)
  await holdPedal(page,'ArrowUp',1)
  await page.keyboard.up('ArrowUp')
})

test('Crownpaw reserves auto-accelerate for touch and keeps arrow controls after pedal remaps',async({page,isMobile})=>{
  test.skip(isMobile,'Desktop pedal remapping')
  await page.goto('/fun/crownpaw-grand-prix')
  await button(page,'Settings').click()
  const settings=page.getByRole('dialog')
  const touch=settings.getByRole('switch',{name:'Touch controls'})
  const automatic=settings.getByRole('switch',{name:/Auto-accelerate/})
  await expect(touch).not.toBeChecked()
  await expect(automatic).toHaveCount(0)
  await touch.check()
  await expect(automatic).toBeChecked()
  await touch.uncheck()
  await expect(automatic).toHaveCount(0)
  await button(settings,'Controls').click()
  await button(settings,'Throttle / dive · W').click()
  await page.keyboard.press('i')
  await button(settings,'Brake · H').click()
  await page.keyboard.press('s')
  await expect(button(settings,'Reverse / flare · H')).toBeVisible()
  await button(settings,'Done').click()
  await page.reload()
  await desktopGrid(page,'I','H','S')
  await page.keyboard.down('w')
  await expectStationary(page)
  await page.keyboard.up('w')
  await holdPedal(page,'i',1)
  await page.keyboard.down('s')
  await expect.poll(async()=>(await motion(page)).speed).toBe(0)
  await page.keyboard.press('p')
  await button(page,'Resume').click()
  // Releasing just the brake after pausing must not revive the old throttle.
  await page.keyboard.up('s')
  await expectStationary(page)
  await page.keyboard.up('i')
  for(const [key,sign] of [['h',-1],['ArrowUp',1],['ArrowDown',-1]]){
    await holdPedal(page,key,sign)
    await page.keyboard.up(key)
  }
})

test('a saved drift remap keeps Crownpaw recovery available',async({page,isMobile})=>{
  await page.goto('/fun/crownpaw-grand-prix')
  await button(page,'Settings').click()
  const settings=page.getByRole('dialog')
  await button(settings,'Controls').click()
  await button(settings,'Drift · Space').click()
  await page.keyboard.press('r')
  await button(settings,'Done').click()
  await page.reload()
  await button(page,'Settings').click()
  await button(settings,'Controls').click()
  await expect(button(settings,'Drift · R')).toBeVisible()
  await expect(button(settings,'Recover · Space')).toBeVisible()
  await button(settings,'Done').click()
  await button(page,'Controls').click()
  if(await settings.getByRole('columnheader',{name:'Keys'}).count()){
    await expect(settings.getByRole('row',{name:'Drift R A'})).toBeVisible()
    await expect(settings.getByRole('row',{name:'Recover Space B'})).toBeVisible()
  }
  await button(settings,'Close').click()
  await crownSetup(page)
  await button(page,'Race now').click()
  await expect(page.locator('.cp-lap')).toBeVisible()
  if(!isMobile)await page.keyboard.down('w')
  await expect.poll(()=>page.evaluate(()=>window.arcadeMonitor().session.driver.speed),{timeout:10000}).toBeGreaterThan(5)
  if(!isMobile)await page.keyboard.up('w')
  await page.keyboard.press('Space')
  await expect.poll(()=>page.evaluate(()=>window.arcadeMonitor().session.driver.mistakes)).toBe(1)
})

test('clicking sound returns Space to Crownpaw drifting and Tab still operates the button',async({page,isMobile})=>{
  await page.goto('/fun/crownpaw-grand-prix')
  await crownSetup(page)
  await button(page,'Race now').click()
  await expect(page.locator('.cp-lap')).toBeVisible()
  const stage=page.locator('.ar-stage')
  await button(page,'Mute sound').click()
  await expect(stage).toBeFocused()
  if(!isMobile)await page.keyboard.down('w')
  await expect.poll(()=>page.evaluate(()=>window.arcadeMonitor().session.driver.speed),{timeout:10000}).toBeGreaterThan(16)
  await page.keyboard.down('d')
  await page.keyboard.down('Space')
  await expect(page.getByRole('meter',{name:'Drift boost'})).toBeVisible()
  await page.keyboard.up('Space')
  await page.keyboard.up('d')
  if(!isMobile)await page.keyboard.up('w')
  await expect(button(page,'Enable sound')).toBeVisible()
  await page.keyboard.press('Tab')
  await expect(button(page,'Enable sound')).toBeFocused()
  await page.keyboard.press('Space')
  await expect(button(page,'Mute sound')).toBeFocused()
})

test('Crownpaw moves through tiles with a controller, rolls new choices and backs out one step',async({page})=>{
  const press=await installController(page)
  await page.goto('/fun/crownpaw-grand-prix')
  await crownSetup(page,{step:'driver'})
  await expect(paddock(page)).toBeVisible()
  const mochi=button(page,'Mochi the Corgi')
  const pip=button(page,'Pip the Tuxedo cat')
  await mochi.focus()
  await press(15)
  await expect(pip).toBeFocused()
  await expect(pip).toHaveAttribute('aria-pressed','true')
  await press(0)
  await expectStep(page,'kart')
  await expect(page.locator('.cp-pair')).toHaveText('Pip · Firefly')
  await button(page,'Firefly').focus()
  await press(14)
  await expect(button(page,'Colomba')).toBeFocused()
  await expect(page.locator('.cp-pair')).toHaveText('Pip · Colomba')
  await button(page,'Random kart').click()
  await expect(button(page,'Colomba')).toHaveAttribute('aria-pressed','false')
  await expect(page.locator('.cp-karts [aria-pressed=true]')).toHaveCount(1)
  await press(1)
  await expectStep(page,'driver')
  await button(page,'Random driver').click()
  await expect(pip).toHaveAttribute('aria-pressed','false')
  await expect(page.locator('.cp-pilots [aria-pressed=true]')).toHaveCount(1)
  await press(1)
  await expectStep(page,'course')
  await press(1)
  await expectStep(page,'title')
  await expect(page.locator('main canvas')).toHaveCount(0)
})

test('Crownpaw spins both slots, promotes the reserve and spends a triple once per press',async({page,isMobile})=>{
  const press=await installController(page)
  await page.emulateMedia({reducedMotion:isMobile?'reduce':'no-preference'})
  await page.goto('/fun/crownpaw-grand-prix')
  await crownSetup(page)
  // A slight left input takes Colomba through both rows of crystals.
  // Hold RT on desktop and let the touch profile accelerate on its own.
  await page.evaluate(touch=>{
    window.testPad.axes[0]=-.195
    if(!touch)window.testPad.buttons[7]={pressed:true,value:1}
  },isMobile)
  await button(page,'Race now').click()
  const wheel=page.locator('.cp-hold > .cp-wheel')
  const primary=wheel.locator('.cp-item:not(.cp-reserve)')
  const reserve=wheel.locator('.cp-item.cp-reserve')
  await expect(primary).toHaveAccessibleName('Primary · No item')
  await expect(reserve).toHaveAccessibleName('Reserve · No item')
  await expect(page.locator('.cp-left .cp-lap')).toContainText('Lap 1 / 3')
  await expect(page.locator('.cp-right .cp-place')).toHaveAccessibleName(/Position [1-6] of 6/)
  const map=page.locator('.cp-right svg.cp-compass')
  await expect(map).toHaveAccessibleName('Course map')
  await expect(map.locator('image')).toHaveCount(6)
  for(const slot of [primary,reserve]){
    // The spin lasts only 0.6 seconds, shorter than Playwright's default backoff.
    await expect.poll(()=>slot.evaluate(el=>el.dataset.spinning==='true'&&el.querySelectorAll('.cp-strip img').length),
      {intervals:[60],timeout:12000}).toBe(isMobile?0:2)
    await expect(slot).toHaveAttribute('data-ready','true')
    await expect(slot.locator('.cp-drum img')).toBeVisible()
  }
  await expect(primary).toHaveAccessibleName('Primary · Bubble')
  await expect(reserve).toHaveAccessibleName('Reserve · Triple Rocket · 3 left')
  if(isMobile)await page.locator('.pad-b').tap()
  else await press(2)
  await expect(reserve).toHaveAccessibleName('Reserve · No item')
  await expect(primary).toHaveAccessibleName('Primary · Triple Rocket · 3 left')
  await expect(primary).toHaveAttribute('data-ready','true')
  expect(await page.evaluate(()=>window.arcadeMonitor().session.driver.uses)).toBe(1)
  await page.keyboard.down('e')
  await expect(primary.locator('.cp-uses')).toHaveText('×2')
  await page.keyboard.down('e') // OS key repeat
  await page.keyboard.up('e')
  await expect(primary).toHaveAccessibleName('Primary · Triple Rocket · 2 left')
  await page.keyboard.press('e')
  await expect(primary).toHaveAccessibleName('Primary · Triple Rocket · 1 left')
  if(isMobile)await page.locator('.pad-b').tap()
  else await press(2)
  await expect(primary).toHaveAccessibleName('Primary · No item')
  expect(await page.evaluate(()=>window.arcadeMonitor().session.driver.uses)).toBe(4)
})

test('a controller can cancel Crownpaw loading without carrying the launch press into Cancel',async({page})=>{
  const press=await installController(page)
  await page.goto('/fun/crownpaw-grand-prix')
  await crownSetup(page)
  const pack='**/crown/kingdom.pack'
  let release,initialTick
  const blocked=new Promise(resolve=>{release=resolve})
  await page.route(pack,async route=>{await blocked;await route.continue()},{times:1})
  try{
    await button(page,'Race now').focus()
    const request=page.waitForRequest(pack)
    await press(0)
    await request
    await expect(button(page,'Cancel')).toBeFocused()
    initialTick=await page.evaluate(()=>window.arcadeMonitor().session.tick)
    await press(1)
    await expectStep(page,'kart')
    await expect(paddock(page)).toBeVisible()
  }finally{release()}
  await expect(page.locator('main canvas')).toHaveCount(1)
  expect(await page.evaluate(()=>typeof window.arcadeMonitor)).toBe('undefined')
  // A queued menu poll must not consume the first gameplay input on retry.
  await page.evaluate(()=>{
    window.padReads=0
    Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>{
      if(document.querySelector('.ar-transport'))window.padReads++
      return [window.testPad]
    }})
  })
  await button(page,'Race now').focus()
  await press(0)
  await expect(page.locator('.cp-lap')).toBeVisible()
  await expect.poll(()=>page.evaluate(()=>window.padReads)).toBeGreaterThan(10)
  expect(await page.evaluate(()=>window.arcadeMonitor().session.tick-window.padReads)).toBe(initialTick)
})

test('the seventh Crownpaw driver is selectable after a failed model load and a retry',async({page,isMobile})=>{
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.route('**/crown/bosun.glbz',r=>r.abort(),{times:1})
  await page.goto('/fun/crownpaw-grand-prix')
  await expect(button(page,'Play intro')).toBeVisible()
  await crownSetup(page,{step:'driver'})
  await expect(page.locator('.cp-fault')).toBeVisible()
  await button(page,'Retry 3D').click()
  await expect(paddock(page)).toBeVisible()
  const buttons=page.locator('.cp-pilots button')
  await expect(buttons).toHaveCount(8)
  await expect(buttons.last()).toHaveAccessibleName('Random driver')
  await button(page,'Mochi the Corgi').focus()
  await page.keyboard.press('ArrowLeft')
  await expect(buttons.last()).toBeFocused()
  await page.keyboard.press('ArrowLeft')
  const bosun=button(page,'Bosun the Walrus')
  await expect(bosun).toBeFocused()
  await expect(bosun).toHaveAttribute('aria-pressed','true')
  await page.keyboard.press('ArrowRight')
  await expect(buttons.last()).toBeFocused()
  await page.keyboard.press('ArrowRight')
  await expect(button(page,'Mochi the Corgi')).toBeFocused()
  const signatures=['Colomba','Firefly','Orbit','Ding Ding','Kage','Shortcake','Bramble']
  for(let i=0;i<signatures.length;i++){
    const option=buttons.nth(i)
    if(isMobile)await option.tap()
    else await option.click()
    await expect(option).toHaveAttribute('aria-pressed','true')
    await expect(page.locator('.cp-pilots [aria-pressed=true]')).toHaveCount(1)
    await expect(page.locator('.cp-team strong').first()).toHaveText(signatures[i])
    await button(page,'Choose kart').click()
    await expectStep(page,'kart')
    await expect(page.locator('.cp-cars strong')).toHaveText(signatures[i])
    await expect(button(page,signatures[i])).toHaveAttribute('aria-pressed','true')
    if(i<signatures.length-1)await button(page,'Back').click()
  }
  await expect(page.locator('.cp-karts button')).toHaveCount(8)
  await button(page,'Previous vehicle').click()
  await expect(page.locator('.cp-pair')).toHaveText('Bosun · Firefly')
  await button(page,'Back').click()
  await bosun.click()
  await button(page,'Choose kart').click()
  await expect(page.locator('.cp-pair')).toHaveText('Bosun · Bramble')
  await button(page,'Race now').click()
  await expect(page.locator('.cp-lap')).toBeVisible()
  await button(page,'Pause').click()
  await button(page,'Back to grid').click()
  await expectStep(page,'kart')
  await expect(page.locator('.cp-pair')).toHaveText('Bosun · Bramble')
  await expect(paddock(page)).toBeVisible()
  await expect(page.locator('main canvas')).toHaveCount(1)
  await button(page,'Back').click()
  await expect(bosun).toHaveAttribute('aria-pressed','true')
})

test('a shared Crownpaw ride previews its own glider and follows vehicle swaps',async({page,isMobile})=>{
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.goto('/fun/crownpaw-grand-prix?driver=sprout&ride=kage&glider=1')
  await expectStep(page,'kart')
  await expect(paddock(page)).toBeVisible()
  const preview=button(page,'Glider')
  await expect(preview).toHaveAttribute('aria-pressed','true')
  await expect(page.locator('.cp-stats').getByRole('meter')).toHaveCount(3)
  const notice=page.locator('.cp-flight-name')
  for(const [name,wing] of [['Kage','Shadow Fan'],['Shortcake','Sugar Wings'],['Colomba','Express Post'],
    ['Firefly','Side B'],['Bramble','Trade Wind'],['Orbit','Moonbeam'],['Ding Ding','Top Deck']]){
    await expect(page.locator('.cp-pair')).toHaveText('Sprout · '+name)
    await expect(notice).toHaveText(wing+' · Glider')
    await button(page,'Next vehicle').click()
  }
  await page.keyboard.press('g')
  await expect(preview).toHaveAttribute('aria-pressed','false')
  await expect(notice).toHaveCount(0)
  await button(page,'Back').click()
  await button(page,'Mallow the Rabbit').click()
  await button(page,'Choose kart').click()
  if(isMobile)await preview.tap()
  else await preview.click()
  await expect(notice).toContainText('Moonbeam')
  await expect(page.locator('.cp-pair')).toHaveText('Mallow · Orbit')
  await button(page,'Race now').click()
  await expect(page.locator('.cp-lap')).toBeVisible()
  expect(await page.evaluate(()=>{
    const {rider,vehicles,driver}=window.arcadeMonitor().session
    return [rider,vehicles[0],driver.type]
  })).toEqual([2,3,0])
  await button(page,'Pause').click()
  await button(page,'Back to grid').click()
  await expectStep(page,'kart')
  await expect(page.locator('.cp-pair')).toHaveText('Mallow · Orbit')
  await expect(paddock(page)).toBeVisible()
  await expect(page.locator('main canvas')).toHaveCount(1)
})

test('Crownpaw kart selection survives a solo run and a controller disconnect',async({page})=>{
  const press=await installController(page)
  await page.goto('/fun/crownpaw-grand-prix')
  await crownSetup(page,{step:'driver',mode:'Time trial'})
  await expect(paddock(page)).toBeVisible()
  await button(page,'Mochi the Corgi').focus()
  await page.keyboard.press('ArrowRight')
  const driver=button(page,'Pip the Tuxedo cat')
  await expect(driver).toBeFocused()
  await expect(driver).toHaveAttribute('aria-pressed','true')
  await page.keyboard.press('Enter')
  await expectStep(page,'kart')
  await expect(page.locator('.cp-cars strong')).toHaveText('Firefly')
  for(const match of ['Colomba','Shortcake','Kage']){
    await button(page,'Previous vehicle').click()
    await expect(page.locator('.cp-cars strong')).toHaveText(match)
  }
  await button(page,'Race now').focus()
  await press(0)
  await expect(page.locator('.cp-lap')).toBeVisible()
  await expect(page.locator('.cp-place')).toHaveCount(0)
  expect(await page.evaluate(()=>{
    const {driver,field,rider,vehicles}=window.arcadeMonitor().session
    return [driver.type,field.length,rider,vehicles]
  })).toEqual([1,1,1,[5]])
  await page.evaluate(()=>{window.testPad.axes[0]=.85})
  await expect.poll(()=>page.evaluate(()=>window.arcadeMonitor().session.driver.wheel)).toBeGreaterThan(.5)
  await page.evaluate(()=>{
    window.testPad.connected=false
    window.dispatchEvent(new Event('gamepaddisconnected'))
  })
  await expect(button(page,'Resume')).toBeFocused()
  await button(page,'Back to grid').click()
  await expectStep(page,'kart')
  await expect(page.locator('.cp-cars strong')).toHaveText('Kage')
  await page.keyboard.press('Escape')
  await expectStep(page,'driver')
  await expect(driver).toHaveAttribute('aria-pressed','true')
  await page.keyboard.press('Escape')
  await expectStep(page,'course')
  await expect(button(page,'Time trial')).toHaveAttribute('aria-pressed','true')
})

async function touchInput(page){
  // A Vite refresh during a native multitouch sequence leaves contacts
  // attached to the old document. Keep these races on one build.
  await page.routeWebSocket(url=>url.pathname==='/'&&url.searchParams.has('token'),()=>{})
  const client=await page.context().newCDPSession(page)
  const stick=page.locator('.ar-stick')
  const origin=async (along=.5,down=.73)=>{
    const {x,y,width,height}=await stick.boundingBox()
    return {x:x+width*along,y:y+height*down,id:1}
  }
  const base=stick.locator('.ar-stick-base')
  const expectBaseAt=async thumb=>{
    await expect(base).toBeVisible()
    const {x,y,width,height}=await base.boundingBox()
    expect(x+width/2).toBeCloseTo(thumb.x,1)
    expect(y+height/2).toBeCloseTo(thumb.y,1)
  }
  const point=async (action,id)=>{
    const {x,y,width,height}=await page.locator('.pad-'+action).boundingBox()
    expect(Math.min(width,height)).toBeGreaterThanOrEqual(44)
    return {x:x+width/2,y:y+height/2,id}
  }
  const gesture=(type,...touchPoints)=>client.send('Input.dispatchTouchEvent',{type,touchPoints})
  const start=async side=>{
    const thumb=await origin()
    const steer={...thumb,x:thumb.x+(side==='left'?-60:60)}
    await gesture('touchStart',thumb)
    await gesture('touchMove',steer)
    await gesture('touchStart',steer,await point('a',2))
    await expect(stick).toHaveAttribute('data-direction',side)
    await expect(page.locator('[data-down=yes]')).toHaveCount(2)
    return steer
  }
  const sample=key=>page.evaluate(key=>window.arcadeMonitor().session.driver[key],key)
  return {client,point,gesture,start,sample,origin,stick,base,expectBaseAt}
}

async function expectRacingKeys(page,actions){
  const keys=page.locator('.ar-act .ar-pad')
  await expect(keys).toHaveCount(actions.length)
  const targets=await keys.evaluateAll(keys=>keys.map(key=>{
    const {x,y,width,height,right,bottom}=key.getBoundingClientRect()
    const fill=getComputedStyle(key).backgroundColor
    return {
      action:key.dataset.action,width,height,
      alpha:parseFloat(fill.split(',')[3]??fill.split('/')[1]??'1'),
      inBounds:x>=innerWidth/2&&y>=0&&right<=innerWidth&&bottom<=innerHeight,
      hit:key.contains(document.elementFromPoint(x+width/2,y+height/2))
    }
  }))
  expect(targets.map(key=>key.action).sort()).toEqual([...actions].sort())
  const drift=targets.find(key=>key.action==='a')
  expect(drift.width).toBeGreaterThanOrEqual(72)
  expect(drift.height).toBeGreaterThanOrEqual(70)
  for(const key of targets){
    expect(key).toMatchObject({inBounds:true,hit:true})
    expect(key.alpha,key.action).toBeGreaterThan(0)
    expect(key.alpha,key.action).toBeLessThan(1)
    if(key===drift)continue
    expect(Math.min(key.width,key.height),key.action).toBeGreaterThanOrEqual(60)
    expect(drift.width*drift.height,key.action).toBeGreaterThan(key.width*key.height)
  }
}

test('Crownpaw solo touch layout omits items and releases both thumbs on rotation',async({page,isMobile})=>{
  test.skip(!isMobile,'Uses a touch profile')
  const {client,gesture,origin,stick,point,base,expectBaseAt}=await touchInput(page)
  await page.goto('/fun/crownpaw-grand-prix')
  await crownSetup(page,{touch:true,mode:'Time trial'})
  await button(page,'Race now').tap()
  await expect(page.locator('.cp-lap')).toBeVisible()
  for(const [width,height] of [[320,568],[844,390]]){
    await page.setViewportSize({width,height})
    await expect(page.locator('.pad-b,.cp-item,.cp-place,.pad-left,.pad-right')).toHaveCount(0)
    await expect.poll(async()=>(await stick.boundingBox()).width).toBeCloseTo(width/2,0)
    await expect(page.locator('[data-down=yes]')).toHaveCount(0)
    await expect(base).toBeHidden()
    // Rotation must reset the game before the fingers physically lift.
    // End that first CDP contact before reusing its id in landscape.
    if(width===844)await gesture('touchEnd')
    await expectRacingKeys(page,['a','down'])
    const thumb=await origin(.38,.44)
    await gesture('touchStart',thumb)
    await expect(stick).toHaveAttribute('data-direction','neutral')
    const left={...thumb,x:thumb.x-56}
    await gesture('touchMove',left)
    await expect(stick).toHaveAttribute('data-direction','left')
    await gesture('touchStart',left,await point('down',2))
    await expect(page.locator('.pad-down')).toHaveAttribute('data-down','yes')
    await expectBaseAt(thumb)
    if(width===844)await gesture('touchEnd')
  }
  await client.detach()
})

test('a touch driver can hold Brake to back up and release it to drive',async({page,isMobile})=>{
  test.skip(!isMobile,'Uses native touch events')
  const {client,point,gesture,sample,stick,expectBaseAt}=await touchInput(page)
  await page.setViewportSize({width:320,height:568})
  await page.goto('/fun/crownpaw-grand-prix')
  await crownSetup(page,{touch:true,mode:'Time trial'})
  await button(page,'Race now').tap()
  await expect(stick).toBeVisible()
  await button(page,'Pause').tap()
  await button(page,'Resume').tap()
  await expect(stick).toBeVisible()
  const start=(await motion(page)).tick
  await page.waitForFunction(t=>window.arcadeMonitor().session.tick>t+3,start)
  expect((await motion(page)).tick).toBeLessThan(0)
  const brake=await point('down',1)
  await gesture('touchStart',brake)
  await expect.poll(()=>sample('speed'),{timeout:10000}).toBeLessThan(-2)
  await expect(page.locator('.cp-notice')).toHaveText('Reverse')
  // A fresh steering touch must work where Recover used to pop up.
  await expect(page.locator('.pad-c')).toHaveCount(0)
  const thumb={id:2,x:77,y:430}
  await gesture('touchStart',brake,thumb)
  await expectBaseAt(thumb)
  await gesture('touchMove',brake,{...thumb,x:128})
  await expect(stick).toHaveAttribute('data-direction','right')
  await expectBaseAt(thumb)
  expect(await sample('mistakes')).toBe(0)
  await gesture('touchEnd')
  await expect.poll(()=>sample('speed')).toBeGreaterThan(2)
  await expect(page.locator('.cp-notice')).not.toHaveText('Reverse')
  await expect(page.locator('.pad-c')).toHaveCount(0)
  await client.detach()
})

test('Recover leaves the steering half free at the rail with automatic and manual touch controls',async({page,isMobile})=>{
  test.skip(!isMobile,'Uses native touch events')
  const {client,gesture,sample,stick,expectBaseAt}=await touchInput(page)
  await page.setViewportSize({width:320,height:568})
  await page.goto('/fun/crownpaw-grand-prix')
  await crownSetup(page,{touch:true})
  await button(page,'Race now').tap()
  const recover=page.locator('.pad-c')
  await expect(recover).toBeVisible({timeout:15000})
  await expect(page.locator('.cp-notice')).toHaveText('Steer away from the rail')
  const checkPosition=async below=>{
    const key=await recover.boundingBox()
    const next=await page.locator('.pad-'+below).boundingBox()
    expect(Math.min(key.width,key.height)).toBeGreaterThanOrEqual(60)
    expect(key.x).toBeGreaterThanOrEqual(page.viewportSize().width/2)
    expect(key.x).toBeCloseTo(next.x,0)
    expect(key.y+key.height).toBeLessThan(next.y)
    expect(await recover.evaluate(el=>{
      const {x,y,width,height,right,bottom}=el.getBoundingClientRect()
      return el.contains(document.elementFromPoint(x+width/2,y+height/2))&&el.scrollWidth<=el.clientWidth&&
        [...document.querySelectorAll('.cp-compass,.cp-place,.ar-act .ar-pad')].every(other=>{
          const r=other.getBoundingClientRect()
          return r.left>=right||r.top>=bottom||r.right<=x||r.bottom<=y
        })
    })).toBe(true)
  }
  await checkPosition('down')
  const thumb={x:77,y:430,id:1}
  await gesture('touchStart',thumb)
  await expectBaseAt(thumb)
  await expect(stick).toHaveAttribute('data-direction','neutral')
  await gesture('touchEnd')
  expect(await sample('mistakes')).toBe(0)
  await button(page,'Pause').tap()
  await button(page,'Settings').tap()
  await page.getByRole('switch',{name:/Auto-accelerate/}).uncheck()
  await button(page,'Done').tap()
  await button(page,'Resume').tap()
  await expect(page.locator('.pad-up')).toBeVisible()
  await checkPosition('b')
  await page.setViewportSize({width:568,height:320})
  await expect.poll(async()=>(await stick.boundingBox()).width).toBeCloseTo(284,0)
  await checkPosition('up')
  await recover.tap()
  await expect.poll(()=>sample('mistakes')).toBe(1)
  await expect(recover).toHaveCount(0)
  expect(await sample('speed')).toBe(0)
  await client.detach()
})

test('Crownpaw lets a second thumb slide between Drift, Item and Brake on small phones',async({page,isMobile})=>{
  test.skip(!isMobile,'Uses native touch events')
  const {client,gesture,start,stick,point}=await touchInput(page)
  await page.goto('/fun/crownpaw-grand-prix')
  await crownSetup(page,{touch:true})
  await button(page,'Race now').tap()
  await expect(stick).toBeVisible()
  for(const [width,height] of [[320,568],[568,320]]){
    await page.setViewportSize({width,height})
    await expectRacingKeys(page,['a','b','down'])
    const steer=await start('left')
    for(const action of ['a','b','down']){
      if(action!=='a')await gesture('touchMove',steer,await point(action,2))
      await expect(page.locator('.pad-'+action)).toHaveAttribute('data-down','yes')
      await expect(page.locator('.ar-act [data-down=yes]')).toHaveCount(1)
      await expect(stick).toHaveAttribute('data-direction','left')
      await expectRacingKeys(page,['a','b','down'])
    }
    await gesture('touchEnd')
    await expect(page.locator('[data-down=yes]')).toHaveCount(0)
  }
  await client.detach()
})

test('Crownpaw touch steering stays centred on each touchdown through long diagonal drags',async({page,isMobile})=>{
  test.skip(!isMobile,'Uses native touch events')
  const {client,gesture,origin,stick,point,sample,base,expectBaseAt}=await touchInput(page)
  const knob=async()=>{
    const {x,y,width,height}=await stick.locator('.ar-stick-knob').boundingBox()
    return {x:x+width/2,y:y+height/2}
  }
  await page.setViewportSize({width:390,height:844})
  await page.goto('/fun/crownpaw-grand-prix')
  await crownSetup(page,{touch:true,mode:'Time trial'})
  await button(page,'Race now').tap()
  await expect(stick).toBeVisible()
  await expect.poll(()=>sample('speed'),{timeout:10000}).toBeGreaterThan(1)
  const thumb=await origin(.45,.6)
  await gesture('touchStart',thumb)
  await expect(stick).toHaveAttribute('data-direction','neutral')
  await expectBaseAt(thumb)
  await gesture('touchMove',{...thumb,x:thumb.x+3,y:thumb.y+50})
  await expect(stick).toHaveAttribute('data-direction','neutral')
  await expectBaseAt(thumb)
  const partial={...thumb,x:thumb.x+18}
  await gesture('touchMove',partial)
  await expect(stick).toHaveAttribute('data-direction','right')
  expect((await knob()).x).toBeCloseTo(partial.x,1)
  // A second thumb using a driving button cannot steal or release the stick.
  const brake=await point('down',2)
  await gesture('touchStart',partial,brake)
  await expect(page.locator('[data-down=yes]')).toHaveCount(2)
  await gesture('touchEnd',brake)
  await expect(stick).toHaveAttribute('data-down','yes')
  await expectBaseAt(thumb)
  await expect(page.locator('.pad-down')).not.toHaveAttribute('data-down','yes')
  // Let the wheel settle. Sampling a moving wheel once can mistake the
  // start of a digital turn for a sustained analogue input.
  const tick=await page.evaluate(()=>window.arcadeMonitor().session.tick)
  await page.waitForFunction(t=>window.arcadeMonitor().session.tick>=t+15,tick)
  const turn=await sample('wheel')
  expect(turn).toBeGreaterThan(.2)
  expect(turn).toBeLessThan(.5)
  // Cross the screen midpoint and drag much farther than the stick's radius.
  const far={...thumb,x:370,y:80}
  await gesture('touchMove',far)
  await expect.poll(()=>sample('wheel')).toBeGreaterThan(.9)
  await expectBaseAt(thumb)
  const full=await knob()
  expect(full.x).toBeGreaterThan(partial.x)
  expect(Math.hypot(full.x-thumb.x,full.y-thumb.y)).toBeLessThan((await base.boundingBox()).width/2)
  // Retracing the drag still turns right until we cross the original centre.
  await gesture('touchMove',{...thumb,x:thumb.x+80,y:thumb.y+240})
  await expect(stick).toHaveAttribute('data-direction','right')
  await expectBaseAt(thumb)
  await gesture('touchMove',thumb)
  await expect(stick).toHaveAttribute('data-direction','neutral')
  await expectBaseAt(thumb)
  await gesture('touchMove',{...thumb,x:8,y:160})
  await expect(stick).toHaveAttribute('data-direction','left')
  await expect.poll(()=>sample('wheel')).toBeLessThan(-.9)
  await expectBaseAt(thumb)
  await gesture('touchEnd')
  await expect(base).toBeHidden()
  await expect.poll(async()=>Math.abs(await sample('wheel'))).toBeLessThan(.02)

  // A fresh contact near the bezel centres exactly there, even when the
  // rim would be partially off screen. Cancellation clears both fingers.
  const next=await origin(.1,.82)
  await gesture('touchStart',next)
  await expect(stick).toHaveAttribute('data-direction','neutral')
  await expectBaseAt(next)
  await gesture('touchStart',next,brake)
  const diagonal={...next,x:330,y:140}
  await gesture('touchMove',diagonal,brake)
  await expect(page.locator('[data-down=yes]')).toHaveCount(2)
  await expect(stick).toHaveAttribute('data-direction','right')
  await expectBaseAt(next)
  await gesture('touchCancel')
  await expect(page.locator('[data-down=yes]')).toHaveCount(0)
  await expect(base).toBeHidden()
  await expect.poll(async()=>Math.abs(await sample('wheel'))).toBeLessThan(.02)
  await client.detach()
})

test('a prolonged two-thumb hold cannot select the game and a lost button leaves steering active',async({page,isMobile})=>{
  test.skip(!isMobile,'Uses native touch events')
  const {client,gesture,origin,stick,point,sample,expectBaseAt}=await touchInput(page)
  await page.goto('/fun/crownpaw-grand-prix')
  await crownSetup(page,{touch:true})
  await button(page,'Race now').tap()
  await expect(stick).toBeVisible()
  const controls=page.locator('.ar-controls')
  await controls.evaluate(el=>el.addEventListener('gotpointercapture',event=>{
    if(event.target===el)el.dataset.activePointer=String(event.pointerId)
  }))
  const thumb=await origin(.62,.48), steer={...thumb,x:thumb.x-95,y:thumb.y+185}
  const brake=await point('down',2)
  await expect.poll(()=>sample('speed'),{timeout:10000}).toBeGreaterThan(1)
  await gesture('touchStart',thumb)
  await gesture('touchMove',steer)
  await gesture('touchStart',steer,brake)
  await gesture('touchMove',steer,{...brake,y:brake.y+2})
  await expect(page.locator('[data-down=yes]')).toHaveCount(2)
  // Hold past the browser's default long-press delay.
  await page.waitForTimeout(820)
  await expectBaseAt(thumb)
  expect(await page.evaluate(()=>String(getSelection()))).toBe('')
  for(const query of ['.ar-stage canvas','.cp-lap','.ar-stick','.pad-down']){
    const guarded=await page.locator(query).first().evaluate(el=>
      getComputedStyle(el).userSelect==='none'&&['selectstart','dragstart','contextmenu'].every(name=>
        !el.dispatchEvent(new Event(name,{cancelable:true,bubbles:true}))))
    expect(guarded,query).toBe(true)
  }
  await expect(controls).toHaveAttribute('data-active-pointer',/^[0-9]+$/)
  await controls.evaluate(el=>el.releasePointerCapture(Number(el.dataset.activePointer)))
  await gesture('touchMove',steer,{...brake,y:brake.y+8})
  await expect(page.locator('.pad-down')).not.toHaveAttribute('data-down','yes')
  await expect(stick).toHaveAttribute('data-direction','left')
  await expectBaseAt(thumb)
  await expect.poll(()=>sample('wheel')).toBeLessThan(-.25)
  await gesture('touchEnd')
  await expect(page.locator('[data-down=yes]')).toHaveCount(0)
  const pause=await button(page,'Pause').boundingBox()
  const contact={x:pause.x+pause.width/2,y:pause.y+pause.height/2,id:5}
  await gesture('touchStart',contact)
  await gesture('touchMove',{...contact,y:contact.y+107})
  await gesture('touchEnd')
  await expect(button(page,'Pause')).toBeVisible()
  // iOS sometimes delivers the whole touch without a compatibility click.
  await page.evaluate(()=>window.addEventListener('click',event=>event.stopImmediatePropagation(),{once:true,capture:true}))
  await button(page,'Pause').tap()
  await expect(button(page,'Resume')).toBeVisible()
  await client.detach()
})

test('Crownpaw kart multitouch discards charged drift on cancel or rotation and boosts on release',async({page,isMobile})=>{
  test.skip(!isMobile,'Uses native touch events')
  const {client,gesture,start,sample,stick}=await touchInput(page)
  const charge=async()=>{
    // Enter the opening right bend, then release just the steering finger.
    await expect.poll(()=>sample('s'),{intervals:[30],timeout:10000}).toBeGreaterThan(59)
    const steer=await start('right')
    await expect.poll(()=>sample('side'),{intervals:[20]}).toBe(1)
    await gesture('touchEnd',steer)
    await expect(page.locator('.pad-a')).toHaveAttribute('data-down','yes')
    await expect(stick).not.toHaveAttribute('data-down','yes')
    await expect.poll(()=>sample('stage'),{intervals:[30],timeout:2500}).toBeGreaterThanOrEqual(1)
    await expect(page.getByRole('meter',{name:'Drift boost'})).toBeVisible()
  }
  await page.setViewportSize({width:390,height:844})
  await page.goto('/fun/crownpaw-grand-prix')
  await crownSetup(page,{touch:true})
  await button(page,'Race now').tap()
  await expect(page.locator('.pad-a')).toBeVisible()
  await expect(page.locator('.pad-b')).toBeVisible()
  await expectRacingKeys(page,['a','b','down'])
  await charge()
  await gesture('touchCancel')
  await expect(page.locator('[data-down=yes]')).toHaveCount(0)
  await expect.poll(()=>sample('charge')).toBe(0)
  expect(await sample('boosts')).toBe(0)
  await button(page,'Pause').tap()
  await page.setViewportSize({width:844,height:390})
  await button(page,'Restart race').tap()
  await expect(page.locator('.pad-a')).toBeVisible()
  await expect.poll(()=>page.locator('.ar-stage canvas').evaluate(c=>c.width/c.height)).toBeGreaterThan(2)
  await expectRacingKeys(page,['a','b','down'])
  await charge()
  await gesture('touchEnd')
  await expect(page.locator('[data-down=yes]')).toHaveCount(0)
  await expect.poll(()=>sample('boosts')).toBe(1)
  await button(page,'Pause').tap()
  await button(page,'Restart race').tap()
  await expect(page.locator('.pad-a')).toBeVisible()
  await charge()
  await page.setViewportSize({width:390,height:844})
  await expect(page.locator('[data-down=yes]')).toHaveCount(0)
  await expect.poll(()=>sample('charge')).toBe(0)
  await gesture('touchEnd')
  expect(await sample('boosts')).toBe(0)
  await client.detach()
})

test('Crownpaw arrows use the focused mode, and holding Enter cannot cancel its own launch',async({page})=>{
  await page.goto('/fun/crownpaw-grand-prix')
  await crownSetup(page,{step:'course'})
  for(const [arrow,mode] of [['ArrowRight','Time trial'],['ArrowLeft','Race']]){
    await button(page,'Race').click()
    await page.keyboard.press('Tab')
    await expect(button(page,'Expert')).toBeFocused()
    await page.keyboard.press(arrow)
    await expect(button(page,mode)).toBeFocused()
    await expect(button(page,mode)).toHaveAttribute('aria-pressed','true')
  }
  await button(page,'Choose driver').click()
  await button(page,'Choose kart').click()
  await expect(paddock(page)).toBeVisible()
  let release
  const blocked=new Promise(resolve=>{release=resolve})
  const pack='**/crown/kingdom.pack'
  await page.route(pack,async route=>{await blocked;await route.continue()},{times:1})
  try{
    await button(page,'Race now').focus()
    const request=page.waitForRequest(pack)
    await page.keyboard.down('Enter')
    await request
    await expect(button(page,'Cancel')).toBeFocused()
    await page.keyboard.down('Enter')
    await page.keyboard.up('Enter')
    await expect(button(page,'Cancel')).toBeFocused()
    await page.keyboard.press('Enter')
    await expectStep(page,'kart')
    await expect(paddock(page)).toBeVisible()
  }finally{release()}
})
