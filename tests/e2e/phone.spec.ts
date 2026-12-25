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
