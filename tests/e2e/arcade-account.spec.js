import { expect, test } from '@playwright/test'
import { channels } from '../../arcade/packages/long-dog-grand-prix/crown/recording.ts'
import { recordKey } from '../../arcade/packages/long-dog-grand-prix/crown/records.ts'
import { backToTitle, crownSetup, expectStep, paddock } from './arcade-crown.js'

const account = 'dff082db-0043-4598-84e8-789371b83f5a'
const user = { id: account, aud: 'authenticated', role: 'authenticated', email: 'player@example.test', app_metadata: {}, user_metadata: {} }
const fakeBook = { version: 1, stamp: 5, reset: 0, results: { 0: { score: 355, time: 60, medal: 2 } } }
const guestKey = 'arcade:book:1:guest:long-dog-grand-prix'
const select = (page, name) => page.getByRole('button', { name, exact: true })
const guestBest = recordKey({ profile: 'guest' })
const guestExpert = recordKey({ profile: 'guest', paint: 1 })
const guestTrial = recordKey({ profile: 'guest', trial: true })
const accountBest = recordKey({ profile: account })
const guestGhost = recordKey({ profile: 'guest' }, true)
const accountGhost = recordKey({ profile: account }, true)
const ghost = { type: 0, rider: 0, time: 1, frames: Array.from({ length: 16 }, () => Array(channels.length).fill(0)) }

async function seedLocal(page, records) {
  await page.goto('/fun')
  await page.evaluate(rows => {
    for (const [key, data] of Object.entries(rows)) localStorage.setItem(key, JSON.stringify(data))
  }, records)
  await page.reload()
  return key => page.evaluate(k => JSON.parse(localStorage.getItem(k)), key)
}

async function fixture(page) {
  const origin = new URL(test.info().project.use.baseURL).origin
  expect(origin).toMatch(/^http:\/\/127\.0\.0\.1:\d+$/)
  const changes = []
  const unexpected = []
  const rows = new Map([['last-lantern', { save_data: fakeBook, updated_at: '2026-01-01T00:00:00Z' }]])
  const state = { online: true, ledger: true, unexpected, changes }
  await page.route('**/*', async route => {
    const req = route.request()
    const url = new URL(req.url())
    if (url.origin !== origin) {
      unexpected.push(url.hostname)
      return route.abort()
    }
    const path = url.pathname
    if (!path.startsWith('/__arcade_fixture/')) return route.continue()
    const reply = (json, status = 200) => route.fulfill({ status, json })
    if (path.endsWith('/token') && req.method() === 'POST') {
      return reply({ access_token: 'test-session', token_type: 'bearer', expires_in: 3600, refresh_token: 'test-refresh', user })
    }
    if (path.endsWith('/logout')) return route.fulfill({ status: 204 })
    if (path.endsWith('/user')) return reply(user)
    if (path.endsWith('/recover')) return reply({})
    const params = url.searchParams
    const data = req.method() === 'GET' ? null : req.postDataJSON()
    const id = data?.game_id ?? params.get('game_id')?.replace(/^eq\./, '')
    const uid = data?.user_id ?? params.get('user_id')?.replace(/^eq\./, '')
    if (uid !== account) {
      unexpected.push('wrong account')
      return reply({}, 403)
    }
    if (path.endsWith('/token_rewards') && req.method() === 'GET') {
      if (!state.ledger) return reply({ message: 'fixture ledger unavailable' }, 400)
      return reply([
        { game: 'immune-defense', level: '1', status: 'minted' },
        { game: 'microwell', level: 'easy', status: 'submitted' },
      ])
    }
    if (path.endsWith('/game_saves')) {
      if (!state.online) return reply({ message: 'fixture offline' }, 400)
      if (req.method() === 'GET' && id === 'in.(immune-defense,microwell)') {
        return reply([
          { game_id: 'immune-defense', save_data: { immuneDefenseProgress: '4', immuneDefenseStars: '{"1":{"stars":3}}' } },
          { game_id: 'microwell', save_data: { microwellBest: '{"easy":489,"normal":7167}', microwellStats: '{"wins":9}' } },
        ])
      }
      if (['long-dog-grand-prix', 'last-lantern'].includes(id)) {
        const saved = rows.get(id)
        if (req.method() === 'GET') {
          if (req.headers().accept?.includes('vnd.pgrst.object')) return reply(saved ?? null)
          return reply(saved ? [saved] : [])
        }
        if (req.method() === 'POST' && saved) return reply({ code: '23505' }, 409)
        if (req.method() === 'PATCH' && params.get('updated_at') !== 'eq.' + saved?.updated_at) return reply([])
        if (['PATCH', 'POST'].includes(req.method())) {
          changes.push({ id, data: data.save_data })
          const updated_at = '2026-01-01T00:00:0' + changes.length + 'Z'
          rows.set(id, { save_data: data.save_data, updated_at })
          return reply([{ updated_at }])
        }
      }
    }
    unexpected.push(path)
    return reply({}, 404)
  })
  return state
}

async function signIn(page) {
  await select(page, 'Account').click()
  await select(page, 'Sign in').click()
  const form = page.locator('dialog form')
  await form.getByLabel('Email').fill(user.email)
  await form.getByLabel('Password', { exact: true }).fill('local-fixture')
  await select(form, 'Sign in').click()
  await expect(select(page, 'Profile')).toBeVisible()
}

test('guest copying, resets, reconnect and sign out stay within the intended account', async ({ page }) => {
  const fixtureState = await fixture(page)
  await page.goto('/fun')
  await page.evaluate(([key, data]) => localStorage.setItem(key, JSON.stringify(data)), [guestKey, fakeBook])
  await page.reload()
  await signIn(page)
  const panel = page.getByRole('dialog')
  await expect(panel.getByRole('status')).toContainText('synced')
  expect(fixtureState.changes).toHaveLength(0)
  await expect(panel).toContainText('0 / 16 circuits')
  await expect(panel).toContainText('1 / 12 stages')
  await select(panel, 'Copy guest results for Crownpaw Grand Prix').click()
  await select(panel, 'Copy results').click()
  await expect.poll(() => fixtureState.changes.length).toBe(1)
  expect(fixtureState.changes[0].id).toBe('long-dog-grand-prix')
  await select(panel, 'Reset The Last Lantern').click()
  await expect(select(panel, 'Cancel')).toBeFocused()
  await select(panel, 'Cancel').click()
  expect(fixtureState.changes).toHaveLength(1)
  fixtureState.online = false
  await select(panel, 'Reset The Last Lantern').click()
  await select(panel, 'Reset progress').click()
  await expect(panel).toContainText('Couldn’t sync')
  fixtureState.online = true
  await page.evaluate(() => window.dispatchEvent(new Event('online')))
  await expect.poll(() => fixtureState.changes.length).toBe(2)
  expect(fixtureState.changes[1].id).toBe('last-lantern')
  expect(fixtureState.changes[1].data.results).toEqual({})
  expect(fixtureState.changes[1].data.reset).toBeGreaterThan(5)
  await select(panel, 'Profile').click()
  await select(panel, 'Sign out').click()
  await expect(panel).toContainText('Guest player')
  await expect(panel).toContainText('1 / 16 circuits')
  expect(await page.evaluate(k => JSON.parse(localStorage.getItem(k)), guestKey)).toEqual(fakeBook)
  expect(fixtureState.unexpected).toEqual([])
})

test('Cell Sentinels copies and resets the local profile without any cloud save or legacy changes', async ({page}) => {
  const state = await fixture(page)
  const guest = 'arcade:book:1:guest:cell-sentinels'
  const profile = 'arcade:book:1:'+account+':cell-sentinels'
  const original = {
    [guest]:fakeBook, [guestKey]:fakeBook, [guestBest]:{time:81,medal:1},
    immuneDefenseProgress:7, microwellStats:{wins:11},
  }
  const read = await seedLocal(page,original)
  await expect(page.locator('.af-cell .af-progress')).toHaveText('In progress')
  await expect(page.locator('.af-cell .af-play')).toHaveCount(0)
  await signIn(page)
  const panel = page.getByRole('dialog')
  await expect(panel.getByRole('status')).toContainText('synced')
  await expect(panel).toContainText('0 / 1 map · Local')
  expect(await read(profile)).toBeNull()
  await select(panel,'Copy guest results for Cell Sentinels').click()
  await expect(panel).toContainText('this profile on this device')
  await select(panel,'Copy results').click()
  await expect(panel).toContainText('1 / 1 map · Local')
  expect(await read(profile)).toEqual({...fakeBook,stamp:expect.any(Number)})
  await select(panel,'Reset Cell Sentinels').click()
  await expect(panel).toContainText('this player on this device')
  await select(panel,'Reset progress').click()
  await expect(panel).toContainText('0 / 1 map · Local')
  expect((await read(profile)).results).toEqual({})
  await select(panel,'Profile').click()
  await select(panel,'Sign out').click()
  await expect(panel).toContainText('Guest player')
  await expect(panel).toContainText('1 / 1 map · Local')
  for (const [key,value] of Object.entries(original)) expect(await read(key)).toEqual(value)
  expect(state.changes).toEqual([])
  expect(state.unexpected).toEqual([])
})

async function checkTrialLayout(page, step, width, height) {
  await expectStep(page, step)
  await expect.poll(() => page.evaluate(() => {
    const bounds = selector => document.querySelector(selector)?.getBoundingClientRect()
    const heading = bounds('.cp-start h1'), drivers = bounds('.cp-pilots')
    const best = bounds('.cp-best'), cars = bounds('.cp-cars')
    const problems = []
    if (heading && drivers && heading.right > drivers.left && drivers.right > heading.left &&
      drivers.bottom > heading.top && heading.bottom > drivers.top) problems.push('Heading covers drivers')
    if (best && cars && innerWidth < innerHeight && best.top < cars.bottom + 4) problems.push('Best time covers kart')
    for (const control of document.querySelectorAll('.cp-start button, .cp-best input')) {
      const r = control.getBoundingClientRect()
      // On a narrow phone the step indicator becomes a heading, with Back still available.
      if (control.closest('.cp-way') && !control.getClientRects().length) continue
      if (r.x < 0 || r.y < 0 || r.right > innerWidth || r.bottom > innerHeight ||
        !control.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))) {
        const name = control.getAttribute('aria-label') || control.textContent || control.className || control.type
        problems.push({ name, bounds: [r.x, r.y, r.right, r.bottom].map(Math.round) })
      }
    }
    return problems
  }), { message: step + ' controls at ' + width + ' × ' + height }).toEqual([])
}

test('Crownpaw keeps all seven drivers and a saved trial within reach after rotation', async ({ page, isMobile }) => {
  const state = await fixture(page)
  const read = await seedLocal(page, {
    [guestTrial]: { time: ghost.time, medal: 3 },
    [guestGhost]: { ...ghost, type: 2, rider: 6 },
  })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.locator('.af-race .af-play').click()
  await crownSetup(page, { step: 'course', mode: 'Time trial' })
  const toggle = page.getByRole('checkbox', { name: 'Ghost' })
  await expect(toggle).toBeChecked()
  const sizes = isMobile ? [[320,568], [568,320], [540,487], [390,740]] : [[673,621], [810,640], [1320,640], [1440,900]]
  for (const [width, height] of sizes) {
    await page.setViewportSize({ width, height })
    await checkTrialLayout(page, 'course', width, height)
    await select(page, 'Choose driver').click()
    await expect(paddock(page)).toBeVisible()
    await checkTrialLayout(page, 'driver', width, height)
    await select(page, 'Bosun the Walrus').click()
    await select(page, 'Choose kart').click()
    await expect(toggle).toBeChecked()
    await expect(page.locator('.cp-pair')).toHaveText('Bosun · Bramble')
    await checkTrialLayout(page, 'kart', width, height)
    const glider = select(page, 'Glider')
    if (isMobile) await glider.tap()
    else await glider.click()
    await expect(page.locator('.cp-flight-name')).toHaveText('Trade Wind · Glider')
    await expect(toggle).toBeChecked()
    await select(page, 'Back').click()
    await select(page, 'Mochi the Corgi').click()
    await select(page, 'Back').click()
    await expectStep(page, 'course')
  }
  await toggle.uncheck()
  await select(page, 'Race').click()
  await expect(toggle).toHaveCount(0)
  await select(page, 'Time trial').click()
  await expect(toggle).not.toBeChecked()
  expect(await read(guestGhost)).toEqual({ ...ghost, type: 2, rider: 6 })
  expect(state.unexpected).toEqual([])
})

test('Crownpaw kart times and ghosts stay local when Classic guest results are copied or reset', async ({ page }) => {
  const state = await fixture(page)
  const records = {
    [guestKey]: fakeBook,
    [guestBest]: { time: 121.75, medal: 3 },
    [accountBest]: { time: 132.5, medal: 1 },
    [guestGhost]: ghost,
    [accountGhost]: { ...ghost, rider: 1 },
  }
  const read = await seedLocal(page, records)
  const poster = page.locator('.af-race .af-play')
  await poster.click()
  await crownSetup(page, { step: 'course' })
  await expect(page.locator('.cp-best')).toContainText('Best 2:01.75')
  await backToTitle(page, 'course')
  await select(page, 'Classic cups').click()
  await expect(page.locator('.dg-meta')).toContainText('Best 1:00.00')
  await select(page, 'Arcade').click()
  await signIn(page)
  const panel = page.getByRole('dialog')
  await expect(panel.getByRole('status')).toContainText('synced')
  await expect(panel).toContainText('Crownpaw · Race · Local')
  await select(panel, 'Copy guest results for Crownpaw Grand Prix').click()
  await expect(panel).toContainText('Only Classic results are copied. Crownpaw times and ghosts stay with the guest player.')
  await select(panel, 'Copy results').click()
  await expect.poll(() => state.changes.length).toBe(1)
  // Check the entire payload so no Crownpaw times or ghost frames enter a save.
  expect(state.changes[0]).toEqual({
    id: 'long-dog-grand-prix',
    data: { ...fakeBook, stamp: expect.any(Number) },
  })
  await select(panel, 'Close').click()
  await poster.click()
  await crownSetup(page, { step: 'course' })
  await expect(page.locator('.cp-best')).toContainText('Best 2:12.50')
  await backToTitle(page, 'course')
  await select(page, 'Arcade').click()
  await select(page, 'My account').click()
  await select(panel, 'Reset Crownpaw Grand Prix').click()
  await select(panel, 'Reset progress').click()
  await expect.poll(() => state.changes.length).toBe(2)
  expect(state.changes[1]).toEqual({
    id: 'long-dog-grand-prix',
    data: { version: 1, stamp: expect.any(Number), reset: expect.any(Number), results: {} },
  })
  await expect.poll(() => read(accountBest)).toBeNull()
  expect(await read(accountGhost)).toBeNull()
  for (const key of [guestBest, guestGhost, guestKey]) expect(await read(key)).toEqual(records[key])
  expect(state.unexpected).toEqual([])
})

test('a guest with only Crownpaw kart records can cancel or confirm a local reset', async ({ page }) => {
  const state = await fixture(page)
  const records = {
    [guestBest]: { time: 121.75, medal: 3 },
    [guestExpert]: { time: 126.5, medal: 2 },
    [guestTrial]: { time: 117.25, medal: 3 },
    [guestGhost]: ghost,
    [accountBest]: { time: 132.5, medal: 1 },
  }
  const read = await seedLocal(page, records)
  await select(page, 'Account').click()
  const panel = page.getByRole('dialog')
  const kart = panel.locator('.af-record').filter({ hasText: 'Crownpaw Grand Prix' })
  await expect(kart).toContainText('Crownpaw · Race, Expert, Trial · Local')
  await expect(kart).toContainText('Classic · 0 / 16 circuits')
  await select(kart, 'Reset Crownpaw Grand Prix').click()
  await expect(panel).toContainText('This also clears your Crownpaw times and personal ghosts on this device.')
  await expect(select(panel, 'Cancel')).toBeFocused()
  await select(panel, 'Cancel').click()
  const guestSlots = [guestBest, guestExpert, guestTrial, guestGhost]
  for (const key of guestSlots) expect(await read(key)).toEqual(records[key])
  await select(kart, 'Reset Crownpaw Grand Prix').click()
  await select(panel, 'Reset progress').click()
  await expect.poll(() => read(guestBest)).toBeNull()
  for (const key of guestSlots) expect(await read(key)).toBeNull()
  expect(await read(accountBest)).toEqual(records[accountBest])
  await expect(kart).toContainText('Classic · 0 / 16 circuits')
  await expect(kart.locator('.af-log').filter({hasText:'Crownpaw ·'})).toHaveCount(0)
  await expect(select(kart, 'Reset Crownpaw Grand Prix')).toHaveCount(0)
  await page.reload()
  await page.locator('.af-race .af-play').click()
  await crownSetup(page, { step: 'course' })
  await expect(page.locator('.cp-course-grid button').first()).toHaveAccessibleName(/Crownpaw Kingdom/)
  await expect(page.locator('.cp-best')).toHaveCount(0)
  expect(state.changes).toEqual([])
  expect(state.unexpected).toEqual([])
})

test('original history is read only and the rewards panel waits for the account ledger', async ({ page }) => {
  const state = await fixture(page)
  const requests = []
  page.on('request', r => requests.push(r.url()))
  await page.addInitScript(() => localStorage.setItem('immuneDefenseProgress', '11'))
  await page.goto('/fun')
  await signIn(page)
  state.ledger = false
  await select(page, 'History').click()
  await expect(page.getByRole('alert')).toContainText('Reward history is unavailable')
  await expect(select(page, 'Rewards wallet')).toHaveCount(0)
  state.ledger = true
  await select(page, 'Try again').click()
  const panel = page.getByRole('dialog')
  await expect(panel).toContainText('Level 4 of 15 · 3 stars')
  await expect(panel).toContainText('2 of 3 chips · 9 wins')
  await expect(panel).toContainText('2 claimed or submitted · 3 available')
  expect(requests.some(url => /wagmi|WalletMount/.test(url))).toBe(false)
  await select(page, 'Rewards wallet').click()
  await expect(panel.getByRole('link', { name: 'Install MetaMask' })).toBeVisible({ timeout: 15000 })
  expect(await page.evaluate(() => localStorage.getItem('immuneDefenseProgress'))).toBe('11')
  expect(state.changes).toEqual([])
  expect(state.unexpected).toEqual([])
})

test('sign-up and recovery views preserve the email without sharing the password', async ({ page }) => {
  const state = await fixture(page)
  await page.goto('/fun')
  await select(page, 'Account').click()
  await select(page, 'Sign in to sync').click()
  const form = page.locator('dialog form')
  await form.getByLabel('Email').fill(user.email)
  await form.getByLabel('Password', { exact: true }).fill('local-fixture')
  await select(page, 'Create account').click()
  await expect(form.getByLabel('Email')).toHaveValue(user.email)
  await expect(form.getByLabel('Password', { exact: true })).toHaveValue('')
  await select(page, 'Back to sign in').click()
  await select(page, 'Forgot password?').click()
  await expect(form.getByLabel('Password')).toHaveCount(0)
  await select(form, 'Send reset link').click()
  await expect(page.getByRole('dialog')).toContainText('Check your email')
  expect(state.unexpected).toEqual([])
})
