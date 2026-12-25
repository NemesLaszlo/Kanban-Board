// Takes the pictures of the documentation from the build in dist/. The clock stands still, so that a picture changes only
// when the app does.
import { mkdirSync, readFileSync } from 'node:fs'
import { chromium } from '@playwright/test'
import { preview } from 'vite'

const OUT = 'docs/screenshots'
const NOW = new Date(2026, 11, 14, 10)
const DESKTOP = { viewport: { width: 1440, height: 810 } }
const PHONE = { viewport: { width: 390, height: 780 }, isMobile: true, hasTouch: true }

mkdirSync(OUT, { recursive: true })
const server = await preview({ preview: { port: 4174 } })
const url = server.resolvedUrls.local[0]
const browser = await chromium.launch()

async function open(options, colorScheme = 'light') {
  const context = await browser.newContext({ ...options, colorScheme, deviceScaleFactor: 1.5, reducedMotion: 'reduce', locale: 'en-US' })
  const page = await context.newPage()
  page.setDefaultTimeout(10_000)
  await page.clock.setFixedTime(NOW)
  await page.goto(url)
  await page.getByRole('button', { name: 'Open an example' }).click()
  await page.getByTestId('card').first().waitFor()
  return page
}

async function shoot(page, name, options = {}) {
  await page.mouse.move(0, 0)
  await page.waitForTimeout(200)
  await page.screenshot({ path: `${OUT}/${name}.png`, ...options })
  console.log(`${OUT}/${name}.png`)
}

const task = (page) => page.getByTestId('card').filter({ hasText: 'Pay with a saved card' })
const menu = async (page, name, item) => {
  await page.getByRole('button', { name }).click()
  await page.getByRole('group', { name }).getByRole('button', { name: item }).click()
}

async function desktop() {
  const page = await open(DESKTOP)
  await shoot(page, 'board')

  await task(page).click()
  await shoot(page, 'task')
  await page.getByRole('button', { name: 'Close' }).click()
  // The page behind takes no text until the dialog is gone.
  await page.getByRole('dialog').waitFor({ state: 'detached' })

  await page.getByRole('searchbox').fill('order')
  await page.getByRole('combobox', { name: 'Label' }).click()
  await page.getByRole('option', { name: 'Feature' }).click()
  await shoot(page, 'filter')
  await page.getByRole('button', { name: 'Clear' }).click()

  await menu(page, 'Actions for column In progress', 'Edit column')
  await shoot(page, 'column')
  await page.getByRole('button', { name: 'Cancel' }).click()

  await page.getByRole('link', { name: 'Flow' }).click()
  await page.getByRole('heading', { name: 'Tasks by stage' }).waitFor()
  await shoot(page, 'flow', { fullPage: true })
  await page.goBack()

  // The copy of a colleague: exported, changed and imported again.
  const download = page.waitForEvent('download')
  await menu(page, 'Board menu', 'Export to share')
  const file = JSON.parse(readFileSync(await (await download).path(), 'utf8'))
  const [board] = file.boards
  const later = NOW.getTime() + 60_000
  const [first, second, third] = Object.values(board.tasks).filter((item) => item.archivedAt === null)
  Object.assign(first, { priority: 'high', changed: { ...first.changed, priority: later } })
  Object.assign(second, { due: '2027-01-15', changed: { ...second.changed, due: later } })
  const id = crypto.randomUUID()
  board.tasks[id] = { ...third, id, title: 'Added by a colleague', createdAt: later, changed: {} }
  await page.getByRole('link', { name: 'All boards' }).click()
  await shoot(page, 'boards', { clip: { x: 0, y: 0, width: 1440, height: 400 } })
  await page.getByLabel('Board file').setInputFiles({ name: 'web-shop.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(file)) })
  await page.getByRole('button', { name: 'Merge' }).waitFor()
  await shoot(page, 'merge')
}

async function dark() {
  await shoot(await open(DESKTOP, 'dark'), 'board-dark')
}

async function phone() {
  const page = await open(PHONE)
  await shoot(page, 'phone-board')
  await page.evaluate(() => window.scrollTo(900, 0))
  await task(page).click()
  await shoot(page, 'phone-task')
  await page.getByRole('button', { name: 'Close' }).click()
  await page.getByRole('link', { name: 'Flow' }).click()
  await page.getByRole('heading', { name: 'Tasks by stage' }).waitFor()
  await shoot(page, 'phone-flow')
}

try {
  await Promise.all([desktop(), dark(), phone()])
} finally {
  await browser.close()
  await server.close()
}
