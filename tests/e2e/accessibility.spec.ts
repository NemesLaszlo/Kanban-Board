/** Every page and dialog in light and dark, checked with axe. */

import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { card, choose, openExample } from './helpers.ts'

async function check(page: Page, name: string): Promise<void> {
  const { violations } = await new AxeBuilder({ page }).analyze()
  const found = violations.map(({ id, nodes }) => `${name}: ${id}: ${nodes.map((node) => node.target.join(' ')).join(', ')}`)
  expect.soft(found).toEqual([])
}

for (const colorScheme of ['light', 'dark'] as const) {
  test(`no page has an accessibility problem that axe can find (${colorScheme})`, async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'The result does not depend on the browser')
    const errors: string[] = []
    page.on('console', (message) => message.type() === 'error' && errors.push(message.text()))
    page.on('pageerror', (error) => errors.push(error.message))
    await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' })

    await page.goto('')
    await check(page, 'first visit')
    await openExample(page)
    await check(page, 'board')
    await card(page, 'Pay with a saved card').click()
    await check(page, 'task')
    await page.getByRole('button', { name: 'Close' }).click()
    for (const item of ['People', 'Labels', 'Archived tasks', 'Name and description', 'Keyboard shortcuts']) {
      await choose(page, 'Board menu', item)
      await check(page, item)
      await page.getByRole('button', { name: 'Close' }).click()
    }
    await page.getByRole('link', { name: 'Flow' }).click()
    await page.getByText('Show as a table').first().click()
    await check(page, 'flow')
    await page.getByRole('link', { name: 'Web shop' }).click()
    await page.getByRole('link', { name: 'All boards' }).click()
    await page.getByRole('button', { name: 'New board' }).click()
    await check(page, 'new board')
    expect(errors).toEqual([])
  })
}
