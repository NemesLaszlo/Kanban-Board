/**
 * Steps that the browser tests share. They find things by their name on the page, as a user does, and cards by a test
 * id.
 */

import { expect, type Locator, type Page } from '@playwright/test'

/** Opens the app and its example board, "Web shop". */
export async function openExample(page: Page, url = ''): Promise<void> {
  await page.goto(url)
  await page.getByRole('button', { name: 'Open an example' }).click()
  await expect(page.getByRole('heading', { name: 'Web shop' })).toBeVisible()
}

/** Makes a board with the columns To do, In progress and Done. */
export async function createBoard(page: Page, name: string): Promise<void> {
  await page.goto('')
  await page.getByRole('button', { name: 'New board' }).click()
  await page.getByRole('textbox', { name: 'Name' }).fill(name)
  await page.getByRole('button', { name: 'Create board' }).click()
  await expect(page.getByRole('heading', { name })).toBeVisible()
}

export function column(page: Page, name: string): Locator {
  return page.getByRole('region', { name, exact: true })
}

export function cards(page: Page, name: string): Locator {
  return column(page, name).getByTestId('card')
}

export function card(page: Page, title: string): Locator {
  return page.getByTestId('card').filter({ hasText: title })
}

/** Types new tasks into a column, one after the other. */
export async function addTasks(page: Page, columnName: string, ...titles: string[]): Promise<void> {
  await column(page, columnName).getByRole('button', { name: 'Add task' }).click()
  const field = page.getByRole('textbox', { name: `New task in ${columnName}` })
  for (const title of titles) {
    await field.fill(title)
    await field.press('Enter')
    await expect(card(page, title)).toBeVisible()
  }
  await field.press('Escape')
}

/** Chooses from a list, as someone with a mouse does. */
export async function pick(scope: Page | Locator, list: string, option: string): Promise<void> {
  await scope.getByRole('combobox', { name: list, exact: true }).click()
  await scope.getByRole('option', { name: option, exact: true }).click()
}

/** The board menu, or that of a column. */
export async function choose(page: Page, menu: string, item: string): Promise<void> {
  await page.getByRole('button', { name: menu }).click()
  await page.getByRole('group', { name: menu }).getByRole('button', { name: item }).click()
}

/** Lifts what has the focus, moves it one step, and drops it. Waits for what a screen reader hears after each key. */
export async function moveWithKeyboard(page: Page, name: string, key: 'ArrowLeft' | 'ArrowRight', place: string): Promise<void> {
  const heard = page.locator('[aria-live="assertive"]')
  await page.keyboard.press('Space')
  await expect(heard).toContainText(`Lifted ${name}`)
  await page.keyboard.press(key)
  await expect(heard).toHaveText(`${name}: ${place}.`)
  await page.keyboard.press('Space')
  await expect(heard).toHaveText(`Dropped ${name}: ${place}.`)
}
