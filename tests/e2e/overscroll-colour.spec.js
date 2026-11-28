import { test, expect } from '@playwright/test'

const themes = {
  dark: { edge: 'rgb(11, 19, 33)', hint: '#0b1321', page: 'rgb(21, 23, 30)' },
  light: { edge: 'rgb(224, 238, 250)', hint: '#e0eefa', page: 'rgb(232, 237, 247)' },
}

for (const [theme, { edge, hint, page: surface }] of Object.entries(themes)) {
  test(`the ${theme} page covers the viewport before the app stylesheet loads`, async ({ page }) => {
    if (theme === 'light') await page.addInitScript(() => localStorage.setItem('theme', 'light'))
    // Let the document's inline theme bootstrap run, but hold the page at its pre-app state.
    await page.route('**/*', route => ['stylesheet', 'script'].includes(route.request().resourceType())
      ? route.abort() : route.continue())
    await page.goto('/')
    const root = page.locator('#root')
    await expect(root).toHaveCSS('background-color', surface)
    const fillsViewport = await root.evaluate(el => {
      const rect = el.getBoundingClientRect()
      const viewport = document.documentElement
      return rect.top === 0 && rect.left === 0 && rect.right === viewport.clientWidth &&
        rect.bottom === viewport.clientHeight && viewport.scrollHeight === viewport.clientHeight
    })
    expect(fillsViewport).toBe(true)
  })

  test(`the ${theme} overscroll colour is separate from the page surface`, async ({ page }) => {
    if (theme === 'light') await page.addInitScript(() => localStorage.setItem('theme', 'light'))
    await page.goto('/')
    await expect(page.locator('#hero')).toBeVisible()
    await expect(page.locator('html')).toHaveCSS('background-color', edge)
    // An opaque body masks the under-page colour in WebKit.
    await expect(page.locator('body')).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
    await expect(page.locator('#root')).toHaveCSS('background-color', surface)
    await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', hint)
    await expect(page.locator('.hero-background')).toHaveCSS('background-color', 'rgb(7, 11, 21)')
  })
}
