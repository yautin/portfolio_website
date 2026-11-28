import { test, expect } from '@playwright/test'

const wavePicture = wave => wave.evaluate(canvas => canvas.toDataURL())
const nextFrames = page => page.evaluate(() => new Promise(resolve => {
  let count = 0
  const next = () => ++count === 8 ? resolve() : requestAnimationFrame(next)
  requestAnimationFrame(next)
}))

test('the homepage paints the wave and holds it on Pause', async ({ page }) => {
  await page.goto('/')
  const wave = page.locator('canvas.hero-wave')
  await expect(wave).toHaveCount(1)
  await wave.scrollIntoViewIfNeeded()
  await expect(wave).toHaveCSS('pointer-events', 'none')
  await expect(wave).toHaveAttribute('aria-hidden', 'true')
  const moving = await wavePicture(wave)
  await expect.poll(async () => (await wavePicture(wave)) !== moving).toBe(true)
  await page.getByRole('button', { name: 'Pause animation', exact: true }).click()
  await expect(page.locator('#hero')).toHaveAttribute('data-motion', 'paused')
  await nextFrames(page)
  const paused = await wavePicture(wave)
  await nextFrames(page)
  expect((await wavePicture(wave)) === paused).toBe(true)
  await page.getByRole('button', { name: 'Play animation', exact: true }).click()
  await expect.poll(async () => (await wavePicture(wave)) !== paused).toBe(true)
})

test('without WebGL the hero shows the specimen poster and still reaches Work', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      return /webgl/i.test(type) ? null : original.call(this, type, ...args)
    }
  })
  await page.goto('/')
  const figure = page.locator('#hero figure')
  const poster = figure.locator('img')
  await expect(poster).toBeVisible()
  await expect.poll(() => poster.evaluate(img => img.complete && img.naturalWidth > 0)).toBe(true)
  await expect(figure.locator('canvas')).toHaveCount(0)
  await expect(page.locator('.hero-reset')).toBeHidden()
  const cta = page.getByRole('link', { name: 'See my work' })
  await expect(cta).toHaveAttribute('href', '#work')
  await cta.click()
  await expect(page.locator('#work h2')).toBeInViewport()
})
