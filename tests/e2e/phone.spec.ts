/** The app on a small screen with a finger. Runs only in the two phone projects of playwright.config.ts. */

import { expect, test } from '@playwright/test'
import { addTasks, card, cards, createBoard, openExample, pick } from './helpers.ts'

test('nothing but the columns is wider than the screen', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 700 })
  await openExample(page)
  const header = await page.getByRole('banner').boundingBox()
  expect(header!.width).toBeLessThanOrEqual(360)
  const overflow = () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)

  await page.getByRole('link', { name: 'Flow' }).click()
  await expect(page.getByRole('heading', { name: 'Flow' })).toBeVisible()
  expect(await overflow()).toBe(0)
  await page.getByRole('link', { name: 'Web shop' }).click()
  await page.getByRole('link', { name: 'All boards' }).click()
  await expect(page.getByRole('heading', { name: 'Boards' })).toBeVisible()
  expect(await overflow()).toBe(0)
})

test('a task moves to another column without dragging', async ({ page }) => {
  await createBoard(page, 'Garden')
  await addTasks(page, 'To do', 'One')
  await card(page, 'One').click()
  const dialog = page.getByRole('dialog')
  expect((await dialog.boundingBox())!.width).toBe(page.viewportSize()!.width)
  await pick(dialog, 'Column', 'Done')
  await dialog.getByRole('button', { name: 'Close' }).click()
  await expect(cards(page, 'Done')).toHaveText(['One'])
})

test('a card in a column further right opens with a tap', async ({ page }) => {
  await openExample(page)
  await card(page, 'Pay with a saved card').tap()
  await expect(page.getByRole('dialog', { name: 'Pay with a saved card' })).toBeVisible()
})

test('a slow tap opens a card, and holding it only lifts it', async ({ page, context, browserName }) => {
  test.skip(browserName !== 'chromium', 'Only Chromium can hold a finger down in a test')
  await openExample(page)
  const finger = await context.newCDPSession(page)
  const hold = async (time: number) => {
    const { x, y } = (await card(page, 'Page for wholesale customers').boundingBox())!
    await finger.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x + 60, y: y + 20 }] })
    await page.waitForTimeout(time)
    await finger.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  }
  const heard = page.locator('[aria-live="assertive"]')
  await hold(900)
  await expect(heard).toContainText('Page for wholesale customers')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  // Longer than the 0.12 seconds after which the library lifts a card.
  await hold(200)
  await expect(page.getByRole('dialog', { name: 'Page for wholesale customers' })).toBeVisible()
})
