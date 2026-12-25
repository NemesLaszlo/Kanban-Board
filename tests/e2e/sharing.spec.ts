/** Files, two people, two tabs, and no network. */

import { readFile } from 'node:fs/promises'
import { expect, test, type Page } from '@playwright/test'
import { addTasks, card, cards, choose, createBoard, openExample, pick } from './helpers.ts'

async function exportBoard(page: Page): Promise<string> {
  const download = page.waitForEvent('download')
  await choose(page, 'Board menu', 'Export to share or back up')
  return (await download).path()
}

test('two people work on copies and merge them', async ({ browser }) => {
  const anna = await (await browser.newContext()).newPage()
  const bence = await (await browser.newContext()).newPage()

  await createBoard(anna, 'Garden')
  await addTasks(anna, 'To do', 'Plant tomatoes', 'Repair the fence')
  const first = await exportBoard(anna)

  await bence.goto('')
  await bence.getByLabel('Board file').setInputFiles(first)
  await expect(bence.getByText('New board with 2 tasks')).toBeVisible()
  await bence.getByRole('dialog').getByRole('button', { name: 'Import' }).click()
  await bence.getByRole('link', { name: 'Garden' }).click()

  // Both change the same task, each something else.
  await card(bence, 'Plant tomatoes').click()
  await pick(bence.getByRole('dialog'), 'Column', 'Done')
  await bence.getByRole('button', { name: 'Close' }).click()
  await addTasks(bence, 'In progress', 'Water the lawn')
  await card(anna, 'Plant tomatoes').click()
  await anna.getByRole('textbox', { name: 'Title' }).fill('Plant ten tomatoes')
  await anna.getByRole('textbox', { name: 'Title' }).press('Enter')
  await anna.getByRole('button', { name: 'Close' }).click()

  const second = await exportBoard(bence)
  await anna.getByRole('link', { name: 'All boards' }).click()
  await anna.getByLabel('Board file').setInputFiles(second)
  await expect(anna.getByText('Your copy gets: 1 new task, 1 changed, 0 removed')).toBeVisible()
  await anna.getByRole('button', { name: 'Merge' }).click()
  await anna.getByRole('link', { name: 'Garden' }).click()
  await expect(cards(anna, 'To do')).toHaveText(['Repair the fence'])
  await expect(cards(anna, 'In progress')).toHaveText(['Water the lawn'])
  await expect(cards(anna, 'Done')).toHaveText(['Plant ten tomatoes'])
})

test('two tabs show the same board', async ({ context }) => {
  const one = await context.newPage()
  await createBoard(one, 'Garden')
  const two = await context.newPage()
  await two.goto(one.url())
  await addTasks(one, 'To do', 'From the first tab')
  await expect(card(two, 'From the first tab')).toBeVisible()
  await addTasks(two, 'To do', 'From the second tab')
  await expect(cards(one, 'To do')).toHaveText(['From the first tab', 'From the second tab'])
})

test('a backup of all boards can be restored after they are deleted', async ({ page }) => {
  await openExample(page)
  await page.getByRole('link', { name: 'All boards' }).click()
  await expect(page.getByText('There is no backup yet.')).toBeVisible()
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Back up all boards' }).click()
  const file = await (await download).path()
  await expect(page.getByText('The last backup was just now.')).toBeVisible()

  await choose(page, 'Actions for Web shop', 'Delete')
  await page.getByRole('button', { name: 'Delete board' }).click()
  await expect(page.getByRole('heading', { name: 'No boards yet' })).toBeVisible()
  await page.getByLabel('Board file').setInputFiles(file)
  await page.getByRole('dialog').getByRole('button', { name: 'Import' }).click()
  await expect(page.getByRole('link', { name: 'Web shop' })).toBeVisible()
})

test('a wrong file is refused with a reason, and the table has all tasks', async ({ page }) => {
  await openExample(page)
  const download = page.waitForEvent('download')
  await choose(page, 'Board menu', 'Export as a table (CSV)')
  const file = await (await download).path()
  const lines = (await readFile(file, 'utf8')).trim().split('\r\n')
  expect(lines[0]).toContain('Title,Description,Column')
  expect(lines).toHaveLength(31)

  await page.getByRole('link', { name: 'All boards' }).click()
  await page.getByLabel('Board file').setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{"a":1}') })
  await expect(page.getByText('This file was not exported from this app.')).toBeVisible()
})

test('it works without a network after the first visit', async ({ page, context, browserName }) => {
  test.skip(browserName === 'webkit', 'Playwright cannot switch the network off for service workers in WebKit')
  await createBoard(page, 'Garden')
  await page.evaluate(async () => { await navigator.serviceWorker.ready })
  await page.reload()
  await context.setOffline(true)
  await page.reload()
  await addTasks(page, 'To do', 'Written offline')
  await page.getByRole('link', { name: 'Flow' }).click()
  await expect(page.getByRole('heading', { name: 'Flow' })).toBeVisible()
})
