import { test, expect } from '@playwright/test'

const dark = ['rgba(171, 145, 232, 0.46)', 'rgb(232, 235, 242)']
const light = ['rgba(123, 63, 196, 0.28)', 'rgb(20, 26, 39)']

async function selectedColours(locator) {
  return locator.evaluate(el => {
    const range = document.createRange()
    range.selectNodeContents(el)
    const selection = window.getSelection()
    selection.removeAllRanges()
    selection.addRange(range)
    if (!selection.toString().trim()) throw new Error('No text selected')
    const style = getComputedStyle(el, '::selection')
    return [style.backgroundColor, style.color]
  })
}

for (const theme of ['dark', 'light']) {
  test(`selection follows the surface in ${theme} mode`, async ({ page }) => {
    if (theme === 'light') await page.addInitScript(() => localStorage.setItem('theme', 'light'))
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/')
    expect(await selectedColours(page.locator('#drugs .section-lead'))).toEqual(theme === 'light' ? light : dark)
    expect(await selectedColours(page.locator('.hero-stage header p').first())).toEqual(dark)
    const gallery = page.locator('.work-coverflow')
    await gallery.scrollIntoViewIfNeeded()
    expect(await selectedColours(gallery.locator('#position'))).toEqual(dark)
  })
}
