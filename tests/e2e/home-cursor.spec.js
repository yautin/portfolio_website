import { expect, test } from '@playwright/test'

test('See my work registers the nib on hover, keeps it steady on press, and still navigates', async ({ page, isMobile }) => {
  test.skip(isMobile, 'Mouse interaction')
  await page.goto('/')
  const link = page.getByRole('link', { name: 'See my work', exact: true })
  await link.hover()
  await expect(link).toHaveCSS('cursor', /\/cursors\/helix\/link\.svg.*3 3, pointer/)
  const hover = await link.evaluate(el => getComputedStyle(el).cursor)
  await page.mouse.down()
  await expect(link).toHaveCSS('cursor', hover)
  await page.mouse.up()
  await expect(page.locator('#work h2')).toBeInViewport()
})

test('the featured capsule opens without a click cursor; labels and fields stay non-actions', async ({ page, isMobile }) => {
  test.skip(isMobile, 'Mouse interaction')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/#work')
  const card = page.locator('.capsule[data-project="1"]')
  await card.locator('.hit').hover()
  await expect(card.locator('.caption strong')).toHaveCSS('cursor', /link\.svg.*3 3, pointer/)
  await page.mouse.down()
  await expect(card.locator('.hit')).toHaveCSS('cursor', /link\.svg.*3 3, pointer/)
  await page.mouse.up()
  await expect(page.locator('#brief #project-name')).toHaveText('capivasertib')
  await expect(page.locator('.collection')).toHaveAttribute('data-phase', 'reading')
  for (const row of await page.locator('#drugs .drug-marquee').all()) {
    const label = row.locator('.drug-pill').first()
    await label.locator('.drug-dot').hover()
    await expect(label).toHaveCSS('cursor', /link\.svg.*3 3, default/)
    expect(await label.evaluate(el => el.matches('button,a,[role],[tabindex]'))).toBe(false)
  }
  for (const id of ['#cf-name', '#cf-email', '#cf-message']) {
    const field = page.locator(id)
    await field.hover()
    await expect(field).toHaveCSS('cursor', /text\.svg.*14 14, text/)
    await field.fill('test')
    await page.keyboard.press('Shift+ArrowLeft')
    await page.keyboard.type('X')
    await expect(field).toHaveValue('tesX')
    await expect(field).toHaveCSS('cursor', /text\.svg/)
  }
  await page.keyboard.press('Tab')
  await expect(page.locator('#cf-message')).not.toHaveCSS('cursor', /\/cursors\//)
})

test('interactive models grip on drag and release, without changing the hotspot', async ({ page, isMobile }) => {
  test.skip(isMobile, 'Mouse interaction')
  await page.goto('/')
  for (const selector of ['.hero-3d-layout canvas', '.globe-surface']) {
    const model = page.locator(selector)
    if (selector === '.globe-surface') await page.locator('.contact-globe').scrollIntoViewIfNeeded()
    await model.hover()
    await expect(model).toHaveCSS('cursor', /orbit\.svg.*14 14, grab/)
    const b = await model.boundingBox(), x = b.x + b.width / 2, y = b.y + b.height / 2
    await page.mouse.move(x, y)
    await page.mouse.down()
    await expect(model).toHaveCSS('cursor', /hold\.svg.*14 14, grabbing/)
    for (const [dx, name] of [[38, 'east'], [-38, 'west']]) {
      await page.mouse.move(x + dx, y)
      await expect(model).toHaveCSS('cursor', new RegExp(`hold-${name}\\.svg.*14 14, grabbing`))
    }
    await page.mouse.up()
    await expect(model).toHaveCSS('cursor', /orbit\.svg/)
  }
})

test('scrolling beneath a stationary mouse never exposes a system cursor between targets', async ({ page, isMobile }) => {
  test.skip(isMobile, 'Mouse interaction')
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/')
  const cta = page.locator('.hero-work-link')
  await cta.hover()
  await expect(cta).toHaveCSS('cursor', /link\.svg/)
  const x = 481, y = 420
  await page.mouse.move(x, y)
  await expect.poll(() => page.evaluate(([x, y]) => getComputedStyle(document.elementFromPoint(x, y)).cursor, [x, y])).toMatch(/\/cursors\/helix\//)
  // Sample the actual hit element synchronously, before a new hover event can mask a flash.
  const samples = await page.evaluate(async ([x, y]) => {
    const samples = []
    for (const fraction of [.17, .34, .51, .68, .84, 1, .79, .62, .46, .21, 0]) {
      scrollTo({ top: fraction * (document.documentElement.scrollHeight - innerHeight), behavior: 'instant' })
      const outer = document.elementFromPoint(x, y)
      const hit = outer.shadowRoot?.elementFromPoint(x, y) || outer
      samples.push(getComputedStyle(hit).cursor)
      await new Promise(resolve => requestAnimationFrame(resolve))
    }
    return samples
  }, [x, y])
  expect(samples.filter(css => !css.includes('/cursors/helix/'))).toEqual([])
})

test('the system cursor preference survives reload; leaving home removes the enhancement', async ({ page, isMobile }) => {
  test.skip(isMobile, 'Fine-pointer preference')
  await page.goto('/')
  const preference = page.getByRole('button', { name: 'Holographic cursor' })
  const cta = page.locator('.hero-work-link')
  await preference.click()
  await page.reload()
  await expect(preference).toHaveAttribute('aria-pressed', 'false')
  await cta.hover()
  // A native anchor computes to `auto` in WebKit and `pointer` in Chromium.
  await expect(cta).toHaveCSS('cursor', /^(auto|pointer)$/)
  // Focus must not start a smooth scroll to the footer just as the pointer returns to the hero.
  await preference.evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
  await preference.press('Enter')
  await expect(preference).toHaveAttribute('aria-pressed', 'true')
  await cta.evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
  await cta.hover()
  await expect(cta).toHaveCSS('cursor', /link\.svg/)
  await page.getByRole('link', { name: 'For Fun', exact: true }).click()
  await expect(page).toHaveURL(/\/fun\/?$/)
  await expect(page.locator('html')).not.toHaveAttribute('data-home-mouse', '')
  await expect(page.locator('[data-home-cursor]')).toHaveCount(0)
})

test('mobile, forced colours and a failed cursor frame retain native controls', async ({ page, isMobile }) => {
  if (!isMobile) await page.emulateMedia({ forcedColors: 'active' })
  const requested = []
  page.on('request', r => { if (r.url().includes('/cursors/helix/')) requested.push(r.url()) })
  await page.goto('/')
  const cta = page.locator('.hero-work-link')
  if (isMobile) await cta.tap()
  else await cta.hover()
  await expect(cta).not.toHaveCSS('cursor', /url\(/)
  await expect(page.locator('.footer-cursor')).toBeHidden()
  expect(requested).toEqual([])
  if (isMobile) { await expect(page.locator('#work h2')).toBeInViewport(); return }

  await page.route('**/cursors/helix/register-3.svg', route => route.abort())
  const failed = page.waitForEvent('requestfailed', r => r.url().endsWith('/register-3.svg'))
  await page.emulateMedia({ forcedColors: 'none' })
  await failed
  await cta.hover()
  await expect(cta).toHaveCSS('cursor', /^(auto|pointer)$/)
  await expect(page.locator('html')).not.toHaveAttribute('data-home-mouse', '')
})

test('keyboard scrolling keeps the system cursor until the mouse moves again', async ({ page, isMobile }) => {
  test.skip(isMobile, 'Mouse and keyboard')
  await page.goto('/')
  const cta = page.locator('.hero-work-link')
  await cta.hover()
  await expect(cta).toHaveCSS('cursor', /link\.svg/)
  await page.keyboard.press('End')
  await expect(page.locator('.site-footer')).toBeInViewport()
  await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))))
  await expect(page.locator('html')).not.toHaveAttribute('data-home-mouse', '')
  await page.mouse.move(10, 10)
  await cta.hover()
  await expect(cta).toHaveCSS('cursor', /link\.svg/)
})

test('a grip already held when cursor images finish loading stays held', async ({ page, isMobile }) => {
  test.skip(isMobile, 'Mouse interaction')
  let release
  const gate = new Promise(resolve => { release = resolve })
  await page.route('**/cursors/helix/register-3.svg', async route => { await gate; await route.continue() })
  await page.goto('/#contact', { waitUntil: 'domcontentloaded' })
  const globe = page.locator('.globe-surface'), host = page.locator('.contact-globe')
  await host.scrollIntoViewIfNeeded()
  await globe.hover()
  await page.mouse.down()
  await expect(host).toHaveAttribute('data-dragging', 'true')
  release()
  await expect(globe).toHaveCSS('cursor', /hold\.svg.*grabbing/)
  await page.mouse.up()
  await expect(globe).toHaveCSS('cursor', /orbit\.svg.*grab/)
})

test('a hovered control losing its enabled state no longer registers as an action', async ({ page, isMobile }) => {
  test.skip(isMobile, 'Mouse interaction')
  await page.goto('/#contact')
  const submit = page.getByRole('button', { name: 'Send message' })
  await submit.hover()
  await expect(submit).toHaveCSS('cursor', /link\.svg/)
  await submit.evaluate(el => { el.disabled = true })
  await expect(submit).toHaveCSS('cursor', 'not-allowed')
  await submit.evaluate(el => { el.disabled = false })
  await expect(submit).toHaveCSS('cursor', /link\.svg/)
})
