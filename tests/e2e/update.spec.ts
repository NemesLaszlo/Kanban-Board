import { cp, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, test as base, type Page } from '@playwright/test'
import { preview } from 'vite'
import { card, openExample } from './helpers.ts'

/*
 * How a new version of the app reaches people. Each test has a server with its own copy of the build, so that it can
 * publish a second version without disturbing the other tests.
 */
interface Site {
  url: string
  publish: () => Promise<void>
}

const test = base.extend<{ site: Site }>({
  // eslint-disable-next-line no-empty-pattern
  site: async ({}, provide) => {
    const folder = await mkdtemp(join(tmpdir(), 'kanban-board-'))
    await cp('dist', folder, { recursive: true })
    const change = async (file: string, from: string | RegExp, to: string) => {
      const before = await readFile(join(folder, file), 'utf8')
      const after = before.replace(from, to)
      expect(after).not.toBe(before)
      await writeFile(join(folder, file), after)
    }
    const server = await preview({ configFile: false, logLevel: 'silent', build: { outDir: folder }, preview: { port: 4300 } })
    await provide({
      url: server.resolvedUrls!.local[0]!,
      publish: async () => {
        await change('index.html', '<html', '<html data-version="2"')
        await change('sw.js', /const CACHE = .*/, '$& + "-2"')
      },
    })
    await server.close()
    await rm(folder, { recursive: true })
  },
})

const html = (page: Page) => page.locator('html')
/** What the browser reports when someone comes back to a tab. */
const comeBack = (page: Page) => page.evaluate(() => { document.dispatchEvent(new Event('visibilitychange')) })

/** Opens the example, and waits until the page is answered by the service worker. */
async function openInstalled(page: Page, site: Site): Promise<void> {
  await openExample(page, site.url)
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null)
}

test('a version that is loaded already starts when the page opens', async ({ page, site }) => {
  await openInstalled(page, site)
  await site.publish()
  await page.reload()
  await expect(page.getByText('A new version is ready.')).toBeVisible()
  await expect(html(page)).not.toHaveAttribute('data-version')

  await page.reload()
  await expect(html(page)).toHaveAttribute('data-version', '2')
  await expect(page.getByTestId('card').first()).toBeVisible()
  await expect(page.getByText('A new version is ready.')).toHaveCount(0)
})

test('an open tab finds a new version, offers it over an open task, and keeps what was typed', async ({ page, site }) => {
  // The first visit of this browser: such a tab has to hear about a new version as well.
  await openInstalled(page, site)
  await card(page, 'Size table').click()
  const dialog = page.getByRole('dialog', { name: 'Size table' })
  await dialog.getByRole('textbox', { name: 'New comment' }).fill('Half a sentence')

  await site.publish()
  await comeBack(page)
  await dialog.getByRole('button', { name: 'Reload' }).click()
  await expect(html(page)).toHaveAttribute('data-version', '2')
  await expect(dialog.getByRole('textbox', { name: 'New comment' })).toHaveValue('Half a sentence')
})

test('a tab is not reloaded because another one was', async ({ page, context, site }) => {
  await openInstalled(page, site)
  const other = await context.newPage()
  await other.goto(site.url)
  await site.publish()
  await comeBack(other)
  await other.getByRole('button', { name: 'Reload' }).click()
  await expect(html(other)).toHaveAttribute('data-version', '2')

  await expect(page.getByText('A new version is ready.')).toBeVisible()
  await expect(html(page)).not.toHaveAttribute('data-version')
  await page.getByRole('button', { name: 'Later' }).click()
  await expect(page.getByText('A new version is ready.')).toHaveCount(0)
})
