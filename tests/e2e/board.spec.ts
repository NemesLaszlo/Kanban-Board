/** The everyday work on a board, from the first task to the flow page. */

import { expect, test } from '@playwright/test'
import { addTasks, card, cards, choose, column, createBoard, moveWithKeyboard, openExample, pick } from './helpers.ts'

test('a new board keeps its tasks after a reload', async ({ page }) => {
  await createBoard(page, 'Garden')
  await addTasks(page, 'To do', 'Plant tomatoes', 'Repair the fence')
  await expect(cards(page, 'To do')).toHaveText([/Plant tomatoes/, /Repair the fence/])
  await page.reload()
  await expect(cards(page, 'To do')).toHaveText([/Plant tomatoes/, /Repair the fence/])
  await page.getByRole('link', { name: 'All boards' }).click()
  await expect(page.getByText('2 waiting, 0 in progress, 0 done')).toBeVisible()
})

test('a pasted list becomes one task for each line', async ({ page }) => {
  await createBoard(page, 'Garden')
  await column(page, 'To do').getByRole('button', { name: 'Add task' }).click()
  await page.getByRole('textbox', { name: 'New task in To do' }).fill('One\n\n  Two \nThree')
  await page.getByRole('button', { name: 'Add', exact: true }).click()
  await expect(cards(page, 'To do')).toHaveText(['One', 'Two', 'Three'])
})

test('a card is dragged to another column with the mouse', async ({ page }) => {
  await createBoard(page, 'Garden')
  await addTasks(page, 'To do', 'One', 'Two')
  const from = (await card(page, 'One').boundingBox())!
  const to = (await column(page, 'In progress').boundingBox())!
  await page.mouse.move(from.x + 40, from.y + 15)
  await page.mouse.down()
  await page.mouse.move(from.x + 60, from.y + 25, { steps: 4 })
  await page.mouse.move(to.x + 80, to.y + 75, { steps: 12 })
  await page.waitForTimeout(150)
  await page.mouse.up()
  await expect(cards(page, 'In progress')).toHaveText(['One'])
  await expect(cards(page, 'To do')).toHaveText(['Two'])
})

test('cards and columns are moved with the keyboard, and a move can be undone', async ({ page, browserName }) => {
  await createBoard(page, 'Garden')
  await addTasks(page, 'To do', 'One', 'Two')
  await card(page, 'One').focus()
  await moveWithKeyboard(page, 'One', 'ArrowRight', 'In progress, position 1')
  await expect(cards(page, 'In progress')).toHaveText(['One'])

  await page.keyboard.press('ControlOrMeta+z')
  await expect(cards(page, 'To do')).toHaveText(['One', 'Two'])
  await page.keyboard.press('ControlOrMeta+Shift+z')
  await expect(cards(page, 'In progress')).toHaveText(['One'])

  test.skip(browserName === 'webkit', 'Safari does not give the focus to buttons by default')
  await page.getByRole('button', { name: 'Move column Done' }).focus()
  await moveWithKeyboard(page, 'Done', 'ArrowLeft', 'position 2')
  await expect(page.getByRole('heading', { level: 2 })).toHaveText(['To do', 'Done', 'In progress'])
})

test('a task holds everything about it', async ({ page }) => {
  await createBoard(page, 'Garden')
  await addTasks(page, 'To do', 'Plant tomatoes')
  await card(page, 'Plant tomatoes').click()
  const dialog = page.getByRole('dialog')

  await dialog.getByRole('textbox', { name: 'Description' }).fill('See https://example.com/tomatoes.')
  await dialog.getByRole('textbox', { name: 'Description' }).press('ControlOrMeta+Enter')
  await pick(dialog, 'Priority', 'High')
  await expect(dialog.getByRole('link')).toHaveAttribute('href', 'https://example.com/tomatoes')
  await dialog.getByLabel('Due date').click()
  await expect(dialog.locator('[data-day]:focus')).toBeVisible()
  await page.keyboard.press('Shift+PageUp')
  await dialog.getByRole('button', { name: 'Previous month' }).click()
  await dialog.locator('[data-day$="-15"]').click()
  const due = await dialog.getByLabel('Due date').textContent()

  await dialog.getByRole('button', { name: 'Change people' }).click()
  await page.getByRole('textbox', { name: 'New person' }).fill('Anna Kiss')
  await page.getByRole('textbox', { name: 'New person' }).press('Enter')
  await page.keyboard.press('Escape')
  await expect(dialog).toBeVisible()

  await dialog.getByRole('textbox', { name: 'New item' }).fill('Buy seeds')
  await dialog.getByRole('textbox', { name: 'New item' }).press('Enter')
  await dialog.getByRole('checkbox', { name: 'Buy seeds' }).check()

  await pick(dialog, 'Write as', 'Anna Kiss')
  await dialog.getByRole('textbox', { name: 'New comment' }).fill('The soil is ready.')
  await dialog.getByRole('button', { name: 'Comment', exact: true }).click()
  await dialog.getByRole('button', { name: 'Answer' }).click()
  await dialog.getByRole('textbox', { name: 'Your answer' }).fill('Great')
  await dialog.getByRole('textbox', { name: 'Your answer' }).press('ControlOrMeta+Enter')
  await expect(dialog.getByRole('article')).toHaveCount(2)

  // The address holds the open task: back closes it.
  await page.goBack()
  await expect(dialog).toBeHidden()
  await expect(card(page, 'Plant tomatoes')).toContainText(/High.* 15, \d{4} \(overdue\).*1\/1.*2.*Anna Kiss/)
  await expect(card(page, 'Plant tomatoes')).toContainText(due!)
})

test('a deleted task comes back with undo', async ({ page }) => {
  await openExample(page)
  await card(page, 'Pay with a saved card').click()
  await page.getByRole('dialog').getByRole('button', { name: 'Delete', exact: true }).last().click()
  await expect(card(page, 'Pay with a saved card')).toHaveCount(0)
  await page.getByRole('status').getByRole('button', { name: 'Undo' }).click()
  await expect(card(page, 'Pay with a saved card')).toContainText('3/4')
})

test('the filter narrows the board, and dragging still works with it', async ({ page }) => {
  await openExample(page)
  await pick(page, 'Label', 'Bug')
  await expect(page.getByText(/^\d+ of \d+ tasks$/)).toBeVisible()
  for (const text of await page.getByTestId('card').allTextContents()) expect(text).toContain('Bug')
  await page.keyboard.press('/')
  await page.keyboard.type('basket')
  await expect(page.getByTestId('card')).toHaveCount(1)

  // In front of the only card that is shown in the column, wherever the hidden ones are.
  await page.getByRole('searchbox').fill('safari')
  await card(page, 'Safari').focus()
  await moveWithKeyboard(page, 'Product names are cut off in Safari', 'ArrowRight', 'Ready, position 1')
  await expect(cards(page, 'Ready')).toHaveText([/Safari/])
  await page.getByRole('button', { name: 'Clear' }).click()
  await expect(cards(page, 'Ready')).toHaveCount(4)
  expect(await page.getByTestId('card').count()).toBeGreaterThan(10)
})

test('columns have a limit and hand over their tasks when deleted', async ({ page }) => {
  await createBoard(page, 'Garden')
  await addTasks(page, 'To do', 'One', 'Two')
  await choose(page, 'Actions for column To do', 'Edit column')
  await page.getByRole('spinbutton', { name: 'Limit (optional)' }).fill('1')
  await page.getByRole('button', { name: 'Save' }).click()
  await expect(column(page, 'To do')).toContainText('over limit')

  await choose(page, 'Actions for column To do', 'Delete column')
  await pick(page, 'Move its 2 tasks to', 'Done')
  await page.getByRole('dialog').getByRole('button', { name: 'Delete column' }).click()
  await expect(cards(page, 'Done')).toHaveText(['One', 'Two'])

  await page.getByRole('button', { name: 'Add column' }).click()
  await page.getByRole('textbox', { name: 'Name' }).fill('Review')
  await page.getByRole('dialog').getByRole('button', { name: 'Add column' }).click()
  await expect(page.getByRole('heading', { level: 2 })).toHaveText(['In progress', 'Done', 'Review'])
})

test('archived tasks can be put back', async ({ page }) => {
  await createBoard(page, 'Garden')
  await addTasks(page, 'Done', 'One')
  await choose(page, 'Actions for column Done', 'Archive all tasks')
  await expect(page.getByTestId('card')).toHaveCount(0)
  await choose(page, 'Board menu', 'Archived tasks')
  await page.getByRole('button', { name: 'Put One back on the board' }).click()
  await page.getByRole('button', { name: 'Close' }).click()
  await expect(cards(page, 'Done')).toHaveText(['One'])
})

test('the flow page shows what the history says', async ({ page }) => {
  await openExample(page)
  await page.getByRole('link', { name: 'Flow' }).click()
  await expect(page.getByRole('heading', { name: 'Flow' })).toBeVisible()
  await expect(page.getByRole('row', { name: /Move the images to the new storage.*longer than usual.*11 days/ })).toBeVisible()
  await page.getByText('Show as a table').first().click()
  await expect(page.getByRole('row').filter({ hasText: /^[A-Z][a-z]+ \d+$/ }).first()).toBeVisible()
  await page.getByRole('link', { name: 'Move the images to the new storage' }).click()
  await expect(page.getByRole('dialog')).toBeVisible()
})

test('an address of a board that is not here explains what to do', async ({ page }) => {
  await page.goto('#/board/7d9f4a52-0f6e-4f0e-9d7a-0c7a0f9d1a11')
  await expect(page.getByRole('heading', { name: 'This board is not here' })).toBeVisible()
  await page.getByRole('link', { name: 'All boards' }).click()
  await expect(page.getByRole('heading', { name: 'No boards yet' })).toBeVisible()
})
