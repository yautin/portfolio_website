import { expect, test } from '@playwright/test'

const account = 'dff082db-0043-4598-84e8-789371b83f5a'
const user = { id: account, aud: 'authenticated', role: 'authenticated', email: 'player@example.test', app_metadata: {}, user_metadata: {} }
const fakeBook = { version: 1, stamp: 5, reset: 0, results: { 0: { score: 355, time: 60, medal: 2 } } }
const guestKey = 'arcade:book:1:guest:after-midnight'
const select = (page, name) => page.getByRole('button', { name, exact: true })

async function fixture(page) {
  const changes = []
  const unexpected = []
  const rows = new Map([['last-lantern', { save_data: fakeBook, updated_at: '2026-01-01T00:00:00Z' }]])
  const state = { online: true, ledger: true, unexpected, changes }
  await page.route('**/*', async route => {
    const req = route.request()
    const url = new URL(req.url())
    if (url.origin !== 'http://127.0.0.1:4178') {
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
      if (['after-midnight', 'last-lantern'].includes(id)) {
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
  await expect(panel).toContainText('0 / 10 events')
  await expect(panel).toContainText('1 / 12 stages')
  await select(panel, 'Copy guest results for After Midnight').click()
  await select(panel, 'Copy results').click()
  await expect.poll(() => fixtureState.changes.length).toBe(1)
  expect(fixtureState.changes[0].id).toBe('after-midnight')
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
  await expect(panel).toContainText('1 / 10 events')
  expect(await page.evaluate(k => JSON.parse(localStorage.getItem(k)), guestKey)).toEqual(fakeBook)
  expect(fixtureState.unexpected).toEqual([])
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
