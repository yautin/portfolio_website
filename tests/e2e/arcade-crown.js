import { expect } from '@playwright/test'

const button = (page, name) => page.getByRole('button', { name, exact: true })
export const paddock = page => page.locator('.cp-paddock[data-ready="true"] canvas')
export const expectStep = (page, step) => expect(page.locator('.cp-start')).toHaveAttribute('data-step', step)

// Use the same path as a player, including when testing a failed driver preview.
export async function crownSetup(page, { step = 'kart', mode = 'Race', touch = false } = {}) {
  const choose = name => touch ? button(page, name).tap() : button(page, name).click()
  await expectStep(page, 'title')
  await choose('Start race')
  await expectStep(page, 'course')
  if (mode !== 'Race') await choose(mode)
  await expect(button(page, mode)).toHaveAttribute('aria-pressed', 'true')
  if (step === 'course') return
  await choose('Choose driver')
  await expectStep(page, 'driver')
  if (step === 'driver') return
  await choose('Choose kart')
  await expectStep(page, 'kart')
  await expect(paddock(page)).toBeVisible()
}

export async function backToTitle(page, from) {
  await expectStep(page, from)
  const steps = ['title', 'course', 'driver', 'kart']
  for (let i = steps.indexOf(from); i > 0; i--) {
    await button(page, 'Back').click()
    await expectStep(page, steps[i - 1])
  }
}
