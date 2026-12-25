/** The lists, the calendar and the other controls that the app draws itself. */

import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { card, choose, column, createBoard, openExample } from './helpers.ts'

test('a list works with the keyboard alone', async ({ page }) => {
  await openExample(page)
  await card(page, 'Size table').click()
  const dialog = page.getByRole('dialog', { name: 'Size table' })
  const list = dialog.getByRole('combobox', { name: 'Column' })
  const options = dialog.getByRole('option')
  await list.focus()
  await page.keyboard.press('ArrowDown')
  await expect(options).toHaveText(['Backlog', 'Ready', 'In progress', 'Review', 'Done'])
  await expect(options.nth(2)).toHaveAttribute('aria-selected', 'true')
  await page.keyboard.press('ArrowDown')
  // Escape closes the list and changes nothing. The dialog stays.
  await page.keyboard.press('Escape')
  await expect(options).toHaveCount(0)
  await expect(dialog).toBeVisible()
  await expect(list).toHaveText('In progress')
  await expect(list).toBeFocused()

  // The first letters find an option, the same letter again the next one.
  await page.keyboard.type('re')
  await page.keyboard.press('Enter')
  await expect(list).toHaveText('Review')
  await page.waitForTimeout(750)
  await page.keyboard.type('r')
  await page.keyboard.press('Space')
  await expect(list).toHaveText('Ready')
  await page.keyboard.press('Space')
  await page.keyboard.press('End')
  await page.keyboard.press('Tab')
  await expect(list).toHaveText('Done')
  await expect(options).toHaveCount(0)
})

test('Escape right after a choice is for the dialog, not for the closed list', async ({ page }) => {
  await openExample(page)
  await card(page, 'Size table').click()
  const list = page.getByRole('dialog').getByRole('combobox', { name: 'Column' })
  await list.click()
  await expect(page.getByRole('option', { name: 'Ready' })).toBeVisible()
  // Both in one go, faster than any person: the browser has not reported yet that the list is closed.
  const swallowed = await list.evaluate(async (button) => {
    const options = [...document.querySelectorAll<HTMLElement>('[role=option]')]
    options.find((option) => option.textContent === 'Ready')!.click()
    await Promise.resolve()
    return !button.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }))
  })
  expect(swallowed).toBe(false)
  await expect(list).toHaveText('Ready')
})

test('a click on the field or next to the list closes only the list', async ({ page }) => {
  await openExample(page)
  await card(page, 'Size table').click()
  const dialog = page.getByRole('dialog', { name: 'Size table' })
  const list = dialog.getByRole('combobox', { name: 'Priority' })
  await list.click()
  await expect(dialog.getByRole('option')).toHaveCount(3)
  await list.click()
  await expect(dialog.getByRole('option')).toHaveCount(0)
  await list.click()
  await page.mouse.click(3, 300)
  await expect(dialog.getByRole('option')).toHaveCount(0)
  await expect(dialog).toBeVisible()
})

test('the calendar works with the keyboard and gives the focus back', async ({ page }) => {
  await page.clock.setFixedTime(new Date(2027, 0, 31, 12))
  await openExample(page)
  await card(page, 'Size table').click()
  const field = page.getByRole('dialog', { name: 'Size table' }).getByLabel('Due date')
  const calendar = page.getByRole('dialog', { name: 'Choose a date' })
  await expect(field).toHaveText('No date')
  await field.press('Enter')
  await expect(calendar.getByRole('gridcell', { name: 'Sunday, January 31, 2027' })).toBeFocused()
  // February is shorter.
  await page.keyboard.press('PageDown')
  await expect(calendar.getByRole('gridcell', { name: 'Sunday, February 28, 2027' })).toBeFocused()
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Home')
  await page.keyboard.press('ArrowRight')
  await expect(calendar.getByRole('gridcell', { name: 'Tuesday, March 2, 2027' })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(field).toHaveText('Mar 2, 2027')
  await expect(field).toBeFocused()

  // Tab goes around in the calendar.
  await field.press('Enter')
  await expect(calendar.getByRole('gridcell', { name: 'Tuesday, March 2, 2027' })).toBeFocused()
  for (const name of ['Today', 'Tomorrow', 'Remove', 'Previous month', 'Next month']) {
    await page.keyboard.press('Tab')
    await expect(calendar.getByRole('button', { name })).toBeFocused()
  }
  await page.keyboard.press('Tab')
  await expect(calendar.getByRole('gridcell', { name: 'Tuesday, March 2, 2027' })).toBeFocused()
  // The keys of the day must not press the field that gets the focus back.
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('Space')
  await expect(field).toHaveText('Mar 3, 2027')
  await expect(field).toBeFocused()
  await expect(calendar).toHaveCount(0)
  await field.press('Enter')
  await page.keyboard.press('ArrowUp')
  await page.keyboard.press('Escape')
  await expect(calendar).toHaveCount(0)
  await expect(field).toHaveText('Mar 3, 2027')
  await expect(field).toBeFocused()
  await field.click()
  await calendar.getByRole('button', { name: 'Tomorrow' }).click()
  await expect(field).toHaveText('Feb 1, 2027')
  await field.click()
  await calendar.getByRole('button', { name: 'Remove' }).click()
  await expect(field).toHaveText('No date')
})

test('the calendar is seen whole in a low window', async ({ page }) => {
  await page.setViewportSize({ width: 1000, height: 520 })
  await openExample(page)
  await card(page, 'Pay with a saved card').click()
  await page.getByRole('dialog').getByLabel('Due date').click()
  const remove = page.getByRole('dialog', { name: 'Choose a date' }).getByRole('button', { name: 'Remove' })
  await expect(remove).toBeInViewport({ ratio: 1 })
})

test('a form without a name says so in the page', async ({ page }) => {
  await page.goto('')
  await page.getByRole('button', { name: 'New board' }).click()
  await page.getByRole('button', { name: 'Create board' }).click()
  await expect(page.getByRole('alert')).toHaveText('A name is needed.')
  const name = page.getByRole('textbox', { name: 'Name' })
  const color = await name.evaluate((field) => getComputedStyle(field).borderColor)
  await name.hover()
  await expect(name).toHaveCSS('border-color', color)
  await expect(page.getByRole('textbox', { name: 'Name' })).toBeFocused()
  await page.keyboard.type('Garden')
  await expect(page.getByRole('alert')).toHaveCount(0)
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { name: 'Garden' })).toBeVisible()
})

test('the limit of a column takes only numbers, and has buttons', async ({ page }) => {
  await createBoard(page, 'Garden')
  await choose(page, 'Actions for column To do', 'Edit column')
  const limit = page.getByRole('spinbutton', { name: 'Limit (optional)' })
  await expect(limit).toHaveAccessibleDescription(/shows a warning/)
  await limit.pressSequentially('1a2-')
  await expect(limit).toHaveValue('12')
  await page.getByRole('button', { name: 'Raise the limit' }).click()
  await limit.press('ArrowUp')
  await expect(limit).toHaveValue('14')
  await page.getByRole('button', { name: 'Save' }).click()
  await expect(column(page, 'To do')).toContainText('/ 14')
})

test('a button with only an icon shows its name under the mouse, above a dialog too', async ({ page }) => {
  await openExample(page)
  const tip = page.locator('[popover="manual"]')
  await page.getByRole('button', { name: 'Board menu' }).hover()
  await expect(tip).toBeVisible()
  await expect(tip).toHaveText('Board menu')
  await card(page, 'Size table').click()
  await expect(tip).toBeHidden()
  await page.getByRole('button', { name: 'Close' }).hover()
  await expect(tip).toHaveText('Close')
  await expect(tip).toBeVisible()
})

test('a click goes from a changed field into the next one', async ({ page }) => {
  await openExample(page)
  await card(page, 'Size table').click()
  const dialog = page.getByRole('dialog')
  const comment = dialog.getByRole('textbox', { name: 'New comment' })
  await dialog.getByRole('textbox', { name: 'Title' }).click()
  await page.keyboard.type('New ')
  await comment.click()
  await page.keyboard.type('Hello')
  await expect(comment).toHaveValue('Hello')
  await dialog.getByRole('textbox', { name: 'Title' }).click()
  await page.keyboard.type('Even ')
  await page.keyboard.press('Tab')
  await expect(dialog.getByRole('button', { name: 'Close' })).toBeFocused()
})

test('a slow tap does not select the text of a button', async ({ page }) => {
  await page.goto('')
  const styles = await page.getByRole('button', { name: 'Open an example' }).evaluate((button) => {
    const { userSelect, webkitUserSelect } = getComputedStyle(button)
    return [userSelect, webkitUserSelect]
  })
  expect(styles).toContain('none')
})

test('nothing is left to the look of the browser', async ({ page }) => {
  const left = 'select, [title], [required], input[type=date], input[type=number]'
  await openExample(page)
  await expect(page.locator(left)).toHaveCount(0)
  await card(page, 'Pay with a saved card').click()
  await expect(page.locator(left)).toHaveCount(0)
  for (const box of await page.getByRole('dialog').getByRole('checkbox').all()) await expect(box).toHaveCSS('appearance', 'none')
})

for (const colorScheme of ['light', 'dark'] as const) {
  test(`open lists and calendars have no problem that axe can find (${colorScheme})`, async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'The result does not depend on the browser')
    await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' })
    await openExample(page)
    const check = async (name: string) => {
      const { violations } = await new AxeBuilder({ page }).analyze()
      expect.soft(violations.map(({ id, nodes }) => `${name}: ${id}: ${nodes.map((node) => node.html).join(' ')}`)).toEqual([])
    }
    await page.getByRole('combobox', { name: 'Person' }).click()
    await check('list')
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('Enter')
    await check('active filter')
    await page.getByRole('button', { name: 'Clear' }).click()
    await card(page, 'Pay with a saved card').click()
    await page.getByRole('dialog').getByLabel('Due date').click()
    await expect(page.getByRole('grid')).toBeVisible()
    await check('calendar')
  })
}
