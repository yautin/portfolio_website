import { expect, test } from '@playwright/test'
import { encodeFunctionResult, erc20Abi, multicall3Abi } from 'viem'

const user = { id: '6910e49e-cf4b-4d58-bdef-f5a60a17c9bd', email: 'player@example.test', role: 'authenticated' }
const button = (root, name) => root.getByRole('button', { name, exact: true })
const rewards = page => page.getByRole('dialog', { name: 'Rewards' })

test.use({ serviceWorkers: 'block' })

async function fixture(page, baseURL) {
  const origin = new URL(baseURL).origin
  expect(origin).toMatch(/^http:\/\/127\.0\.0\.1:\d+$/)
  const state = { history: true, ledger: true, wallet: [], unexpected: [] }
  await page.routeWebSocket('**/*', () => {})
  await page.route('**/*', route => {
    const request = route.request()
    const url = new URL(request.url())
    const path = url.pathname
    const reject = () => {
      state.unexpected.push(request.method() + ' ' + url.origin + path)
      return route.abort()
    }
    if (url.origin !== origin) return reject()
    if (!path.startsWith('/__arcade_fixture/')) {
      if (/WalletMount|wagmi/.test(path)) state.wallet.push(path)
      return request.method() === 'GET' ? route.continue() : reject()
    }
    const reply = (json, status = 200) => route.fulfill({ status, json })
    if (path.endsWith('/token') && request.method() === 'POST') {
      return reply({ access_token: 'local-session', token_type: 'bearer', expires_in: 3600, refresh_token: 'local-refresh', user })
    }
    if (path.endsWith('/user') && request.method() === 'GET') return reply(user)
    if (request.method() !== 'GET' || url.searchParams.get('user_id') !== 'eq.' + user.id) return reject()
    const originals = 'in.(immune-defense,microwell)'
    if (path.endsWith('/game_saves')) {
      const id = url.searchParams.get('game_id')
      if (['eq.long-dog-grand-prix', 'eq.last-lantern'].includes(id)) return reply([])
      if (id !== originals) return reject()
      if (!state.history) return reply({ message: 'fixture offline' }, 400)
      return reply([{ game_id: 'immune-defense', save_data: { immuneDefenseProgress: '4' } }])
    }
    if (path.endsWith('/token_rewards') && url.searchParams.get('game') === originals) {
      if (!state.ledger) return reply({ message: 'fixture ledger offline' }, 400)
      return reply([
        { game: 'immune-defense', level: '1', status: 'minted' },
        { game: 'microwell', level: 'easy', status: 'submitted' },
      ])
    }
    return reject()
  })
  return state
}

// A local injected provider and an in-memory balance response. No signer,
// transaction handler, reward endpoints or external network access.
async function injectWallet(page, competingWallet = false) {
  // Wagmi can batch a single balanceOf read through Multicall3.
  const balance = encodeFunctionResult({ abi: erc20Abi, functionName: 'balanceOf', result: 5n * 10n ** 18n })
  const batch = encodeFunctionResult({
    abi: multicall3Abi, functionName: 'aggregate3', result: [{ success: true, returnData: balance }],
  })
  await page.addInitScript(({ balance, batch, competingWallet }) => {
    const address = '0x0000000000000000000000000000000000000012'
    const calls = window.walletCalls = []
    let connected = false
    const provider = {
      isMetaMask: true,
      on() {},
      removeListener() {},
      async request({ method }) {
        calls.push(method)
        if (method === 'eth_chainId') return '0x14a34'
        if (method === 'eth_accounts') return connected ? [address] : []
        if (method === 'wallet_watchAsset') return true
        if (method === 'wallet_requestPermissions') {
          if (window.declineConnection) throw Object.assign(Error('Declined'), { code: 4001 })
          connected = true
          return [{ caveats: [{ value: [address] }] }]
        }
        throw Error('Unexpected provider request ' + method)
      },
    }
    if (competingWallet) {
      // A different wallet controls the old global. Only the mock MetaMask
      // provider advertises itself through EIP-6963.
      const others = window.otherWalletCalls = []
      window.ethereum = {
        on() {}, removeListener() {},
        async request({ method }) { others.push(method); return [] },
      }
      const info = { rdns: 'io.metamask', uuid: '1ef56fda-9ae3-4390-813f-83de45a80a13', name: 'MetaMask', icon: 'data:image/png;base64,' }
      window.addEventListener('eip6963:requestProvider', () => {
        window.dispatchEvent(new CustomEvent('eip6963:announceProvider', { detail: { info, provider } }))
      })
    } else window.ethereum = provider
    const fetch = window.fetch.bind(window)
    window.fetch = (input, init) => {
      if (!/^https:\/\/sepolia\.base\.org\/?$/.test(input)) return fetch(input, init)
      const { method, params, id } = JSON.parse(init.body)
      calls.push(method)
      const data = params[0].data
      if (method !== 'eth_call' || !data.includes('70a08231')) throw Error('Expected a balance read')
      const result = data.startsWith('0x82ad56cb') ? batch : balance
      return Promise.resolve(Response.json({ jsonrpc: '2.0', id, result }))
    }
  }, { balance, batch, competingWallet })
}

test('the chest opens the wallet on demand and hands guests to one sign-in dialog', async ({ page, baseURL, isMobile }) => {
  const state = await fixture(page, baseURL)
  await page.goto('/fun')
  const chest = button(page, 'Rewards')
  await expect(chest).toBeVisible()
  await expect(button(page, 'Credits')).toHaveCount(0)
  expect(state.wallet).toEqual([])
  await chest.focus()
  await page.keyboard.press('Enter')
  const sheet = rewards(page)
  await expect(sheet.getByRole('link', { name: 'Install MetaMask' })).toBeVisible({ timeout: 15000 })
  await expect(sheet).toContainText('Immune Defense and Microwell')
  await expect(sheet).toContainText('no monetary value')
  await expect(sheet.getByRole('button', { name: /^Claim/ })).toHaveCount(0)
  await page.keyboard.press('Escape')
  await expect(chest).toBeFocused()
  if (isMobile) await chest.tap()
  else await chest.click()
  await button(sheet, 'Sign in').click()
  await expect(page.locator('dialog[open]')).toHaveCount(1)
  const form = page.getByRole('dialog', { name: 'Account' }).locator('form')
  await form.getByLabel('Email').fill(user.email)
  await form.getByLabel('Password', { exact: true }).fill('local-fixture')
  await button(form, 'Sign in').click()
  await expect(sheet).toContainText('2 claimed or submitted · 2 available')
  await expect(page.locator('dialog[open]')).toHaveCount(1)
  await expect(button(sheet, 'Sign in')).toHaveCount(0)
  await page.keyboard.press('Escape')
  await expect(chest).toBeFocused()
  await expect(button(page, 'My account')).toBeVisible()
  expect(state.unexpected).toEqual([])
})

test('the chest waits for the ledger and keeps missing device records opt-in', async ({ page, baseURL }) => {
  const state = await fixture(page, baseURL)
  await injectWallet(page)
  await page.addInitScript(() => {
    localStorage.setItem('immuneDefenseProgress', '12')
    localStorage.setItem('microwellBest', JSON.stringify({ easy: 4100, normal: 6200 }))
  })
  await page.goto('/fun')
  await button(page, 'Account').click()
  await button(page, 'Sign in').click()
  const form = page.locator('dialog form')
  await form.getByLabel('Email').fill(user.email)
  await form.getByLabel('Password', { exact: true }).fill('local-fixture')
  await button(form, 'Sign in').click()
  await expect(button(page, 'Profile')).toBeVisible()
  await button(page, 'Close').click()
  state.history = state.ledger = false
  await button(page, 'Rewards').click()
  const sheet = rewards(page)
  await expect(sheet.getByRole('alert')).toContainText('game history')
  state.history = true
  await button(sheet, 'Try again').click()
  await expect(sheet.getByRole('alert')).toContainText('Reward history is unavailable')
  expect(state.wallet).toEqual([])
  state.ledger = true
  await button(sheet, 'Try again').click()
  await expect(sheet).toContainText('2 claimed or submitted · 2 available')
  const connect = button(sheet, 'Connect MetaMask')
  await expect(connect).toBeVisible({ timeout: 15000 })
  expect(await page.evaluate(() => window.walletCalls)).not.toContain('wallet_requestPermissions')
  await connect.click()
  await expect(sheet.getByText('5 $CULT', { exact: true })).toBeVisible()
  const claim = button(sheet, 'Claim 2 rewards (2 $CULT)')
  await expect(claim).toBeEnabled()
  const include = sheet.getByRole('switch', { name: /Include my earlier device records/ })
  await expect(include).not.toBeChecked()
  await include.check()
  await expect(button(sheet, 'Claim 3 rewards (3 $CULT)')).toBeEnabled()
  await include.uncheck()
  await expect(claim).toBeEnabled()
  expect(await page.evaluate(() => localStorage.getItem('immuneDefenseProgress'))).toBe('12')
  const calls = await page.evaluate(() => window.walletCalls)
  expect(calls.filter(method => !['wallet_requestPermissions', 'eth_accounts', 'eth_chainId', 'eth_call'].includes(method))).toEqual([])
  expect(state.unexpected).toEqual([])
})

test('MetaMask keeps both wallet actions when a different provider owns the browser global', async ({ page, baseURL }) => {
  const state = await fixture(page, baseURL)
  await injectWallet(page, true)
  await page.goto('/fun')
  await button(page, 'Rewards').click()
  const dialog = rewards(page)
  const connect = button(dialog, 'Connect MetaMask')
  await expect(connect).toBeEnabled({ timeout: 15000 })
  await page.evaluate(() => { window.declineConnection = true })
  await connect.click()
  await expect(dialog.getByRole('alert')).toContainText('Wallet not connected')
  await page.evaluate(() => { window.declineConnection = false })
  await connect.click()
  await expect(dialog.getByText('5 $CULT', { exact: true })).toBeVisible()
  await expect(dialog.getByRole('alert')).toHaveCount(0)
  await button(dialog, 'Add to MetaMask').click()
  await expect.poll(() => page.evaluate(() => window.walletCalls)).toContain('wallet_watchAsset')
  expect(await page.evaluate(() => window.otherWalletCalls.filter(method => method.startsWith('wallet_')))).toEqual([])
  await expect(dialog.getByRole('button', { name: /^Claim/ })).toHaveCount(0)
  expect(state.unexpected).toEqual([])
})

test('an interrupted wallet download leaves the posters, account and race available', async ({ page, baseURL }) => {
  const state = await fixture(page, baseURL)
  await page.route('**/web3/WalletMount.tsx*', route => route.abort('failed'))
  await page.goto('/fun')
  const chest = button(page, 'Rewards')
  await chest.click()
  const sheet = rewards(page)
  await expect(sheet.getByRole('alert')).toContainText('wallet couldn’t load')
  await expect(button(sheet, 'Reload For Fun')).toBeVisible()
  await button(sheet, 'Close').click()
  await button(page, 'Account').click()
  await expect(page.getByRole('dialog', { name: 'Account' })).toBeVisible()
  await button(page, 'Close').click()
  await page.locator('.af-race .af-play').click()
  await expect(button(page, 'Start race')).toBeVisible()
  expect(state.unexpected).toEqual([])
})

test('baby kinesin walks in the foyer footer, responds to a poke and respects reduced motion', async ({ page, baseURL }) => {
  const state = await fixture(page, baseURL)
  for (const motion of ['no-preference', 'reduce']) {
    await page.emulateMedia({ reducedMotion: motion })
    await page.goto('/fun')
    const footer = page.locator('.af-credits')
    await expect(footer).toBeVisible()
    const strip = footer.locator('.baby-kinesin-strip')
    if (motion === 'reduce') await expect(strip).toHaveCount(0)
    else {
      await expect(strip).toBeVisible()
      const walker = button(strip, 'Poke the baby kinesin')
      await expect(walker).toHaveCount(1)
      await walker.press('Enter')
      await expect(strip.locator('.baby-kinesin-bubble')).toHaveText(/.+/)
      await button(strip, 'Open the portal and send out another kinesin').click()
      await expect(walker).toHaveCount(2)
      await expect(strip.locator('.baby-portal-door')).toBeDisabled()

      // Carry the same reply through the portal without waiting a full lap.
      const reply = strip.locator('[role=status]')
      const chirp = await reply.textContent()
      await walker.first().evaluate(el => {
        for (const animation of el.getAnimations()) {
          const { duration, delay } = animation.effect.getTiming()
          animation.currentTime = duration + delay - 250
        }
      })
      await expect(reply).toHaveAttribute('data-left', 'false')
      await expect(reply).toHaveText(chirp)
      await expect.poll(() => strip.evaluate(el => {
        const bubble = el.querySelector('[role=status]')?.getBoundingClientRect()
        const lane = el.getBoundingClientRect()
        return !!bubble && bubble.width > 55 && bubble.left >= lane.left && bubble.right <= lane.right
      })).toBe(true)
    }
    await button(page, 'Account').click()
    await button(page, 'History').click()
    await expect(button(page, 'Rewards wallet')).toBeVisible()
    await expect(page.locator('dialog .baby-kinesin-strip')).toHaveCount(0)
    await page.keyboard.press('Escape')
  }
  expect(state.wallet).toEqual([])
  expect(state.unexpected).toEqual([])
})
