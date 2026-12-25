/**
 * The example that a new visitor can open: a team that builds a web shop. It is made with the same operations that the
 * app uses, with times in the past, so the flow page has something to show.
 */

import { DAY, dayOf, startOfDay } from './dates.ts'
import type { Board, Id, LabelColor, Priority, Time } from './model.ts'
import {
  addChecklistItem, addComment, addLabel, addPerson, addTask, archiveTasks, changeTask, checklistOf, changeChecklistItem,
  columnsOf, createBoard, moveTask,
} from './operations.ts'
import { newId } from './model.ts'
import { TEMPLATES } from './templates.ts'

const PEOPLE = ['Anna', 'Bence', 'Clara', 'David'] as const
const LABELS = { Bug: 'red', Feature: 'blue', Docs: 'green', Operations: 'yellow' } as const satisfies Record<string, LabelColor>

interface Story {
  title: string
  label: keyof typeof LABELS
  who?: (typeof PEOPLE)[number]
  /** Days ago: created, started, sent to review, finished. The last one given says where the task is now. */
  days: [number, number?, number?, number?]
  ready?: boolean
  priority?: Priority
  dueIn?: number
  description?: string
  checklist?: [text: string, done: boolean][]
  comments?: [who: (typeof PEOPLE)[number], text: string, answer?: [who: (typeof PEOPLE)[number], text: string]][]
}

const STORIES: Story[] = [
  { title: 'Choose a payment provider', label: 'Operations', who: 'Clara', days: [58, 56, 52, 50] },
  { title: 'Product pages load slowly on phones', label: 'Bug', who: 'Bence', days: [56, 53, 51, 50] },
  { title: 'Write the returns policy', label: 'Docs', who: 'Anna', days: [55, 50, 47, 46] },
  { title: 'Filter products by size', label: 'Feature', who: 'David', days: [54, 49, 44, 43] },
  { title: 'Order number is missing from the invoice', label: 'Bug', who: 'Bence', days: [47, 46, 45, 45] },
  { title: 'Daily copy of the database', label: 'Operations', who: 'Clara', days: [46, 43, 40, 39] },
  { title: 'Save the basket between visits', label: 'Feature', who: 'David', days: [45, 41, 33, 31] },
  { title: 'Wrong currency in the summary', label: 'Bug', who: 'Bence', days: [36, 35, 34, 34] },
  { title: 'Describe how to add a product', label: 'Docs', who: 'Anna', days: [35, 32, 30, 29] },
  { title: 'Search with typing mistakes', label: 'Feature', who: 'David', days: [34, 30, 23, 21] },
  { title: 'Alert when the shop does not answer', label: 'Operations', who: 'Clara', days: [30, 27, 25, 24] },
  { title: 'Postcode check refuses valid codes', label: 'Bug', who: 'Bence', days: [23, 22, 21, 20] },
  { title: 'Gift wrapping as an option', label: 'Feature', who: 'Anna', days: [26, 21, 17, 16] },
  { title: 'Update the packages', label: 'Operations', who: 'Clara', days: [18, 16, 15, 14] },
  { title: 'Show the stock on the product page', label: 'Feature', who: 'David', days: [20, 15, 10, 9] },
  { title: 'E-mails arrive twice', label: 'Bug', who: 'Bence', days: [11, 10, 9, 8] },
  { title: 'Answer the ten most common questions', label: 'Docs', who: 'Anna', days: [15, 9, 6, 5] },
  { title: 'Discount code is lost on reload', label: 'Bug', who: 'Bence', days: [6, 5, 4, 3] },
  {
    title: 'Pay with a saved card', label: 'Feature', who: 'David', days: [21, 13, 2], priority: 'high', dueIn: 2,
    description: 'Customers who come back should not have to type their card again.\n\nThe card stays with the payment provider. We store only the token.',
    checklist: [['Store the token of the provider', true], ['Choose a card at the checkout', true], ['Delete a card', true], ['Try it with an expired card', false]],
    comments: [
      ['Clara', 'The provider has a test card that is always refused. It is in their documentation.', ['David', 'Found it, thanks. The refusal shows up correctly now.']],
      ['Anna', 'Can we say on the page that we do not store the card number? Customers ask about it.'],
    ],
  },
  { title: 'Delivery date in the order e-mail', label: 'Feature', who: 'Bence', days: [12, 3, 1], dueIn: 5 },
  {
    title: 'Move the images to the new storage', label: 'Operations', who: 'Clara', days: [16, 11], dueIn: -1,
    checklist: [['Copy the images', true], ['Compare the number of files', false], ['Switch the addresses', false]],
    comments: [['Clara', 'The copy takes about six hours, so I will start it on Friday evening.']],
  },
  { title: 'Size table for shoes', label: 'Docs', who: 'Anna', days: [8, 2] },
  { title: 'Basket shows an old price', label: 'Bug', who: 'Bence', days: [2, 1], priority: 'high' },
  { title: 'Order history for customers', label: 'Feature', days: [14], ready: true, dueIn: 12 },
  { title: 'Reviews with photos', label: 'Feature', who: 'David', days: [13], ready: true },
  { title: 'Restore a copy of the database as a test', label: 'Operations', who: 'Clara', days: [9], ready: true, priority: 'high', dueIn: 6 },
  { title: 'Page for wholesale customers', label: 'Feature', days: [10] },
  { title: 'Product names are cut off in Safari', label: 'Bug', days: [4] },
  { title: 'Explain the delivery prices', label: 'Docs', days: [3], priority: 'low' },
  { title: 'Compare two products', label: 'Feature', days: [3], priority: 'low' },
]

/** A board in the middle of its work, with two months of history, so that every page has something to show. */
export function sampleBoard(now: Time): Board {
  // An hour earlier, so that the minutes added below never reach into the future.
  const ago = (days: number, minutes = 0) => now - days * DAY + minutes * 60_000 - 60 * 60_000
  let board = createBoard('Web shop', 'An example board. Change anything you like, or delete it.', TEMPLATES[1]!.columns, ago(60))
  const [backlog, ready, progress, review, done] = columnsOf(board).map((column) => column.id) as [Id, Id, Id, Id, Id]

  const people = Object.fromEntries(PEOPLE.map((name) => [name, newId()])) as Record<(typeof PEOPLE)[number], Id>
  const labels = Object.fromEntries(Object.keys(LABELS).map((name) => [name, newId()])) as Record<keyof typeof LABELS, Id>
  for (const name of PEOPLE) board = addPerson(board, name, ago(60), people[name])
  for (const [name, color] of Object.entries(LABELS)) board = addLabel(board, name, color, ago(60), labels[name as keyof typeof LABELS])

  STORIES.forEach((story, i) => {
    const id = newId()
    const who = story.who ? people[story.who] : null
    const [createdDays, startedDays, reviewDays, finishedDays] = story.days
    const at = (days: number) => ago(days, i)
    board = addTask(board, { id, title: story.title, columnId: backlog, personId: people.Anna }, at(createdDays))
    board = changeTask(board, id, {
      labelIds: [labels[story.label]], assigneeIds: who ? [who] : [], priority: story.priority ?? 'normal',
      description: story.description ?? '', due: story.dueIn === undefined ? null : dayOf(startOfDay(now, story.dueIn)),
    }, at(createdDays))
    if (startedDays !== undefined || story.ready) {
      board = moveTask(board, id, ready, null, at(createdDays - 0.5), people.Anna)
    }
    if (startedDays !== undefined) board = moveTask(board, id, progress, null, at(startedDays), who)
    if (reviewDays !== undefined) board = moveTask(board, id, review, null, at(reviewDays) + 60_000, who)
    if (finishedDays !== undefined) board = moveTask(board, id, done, null, at(finishedDays) + 120_000, people.Clara)
    // Tasks that were finished more than two weeks ago have left the board.
    if (finishedDays !== undefined && finishedDays > 14) board = archiveTasks(board, [id], at(finishedDays - 14))

    for (const [text, isDone] of story.checklist ?? []) {
      board = addChecklistItem(board, id, text, at(createdDays))
      if (isDone) board = changeChecklistItem(board, checklistOf(board, id).at(-1)!.id, { done: true }, at(1))
    }
    story.comments?.forEach(([author, text, answer], n) => {
      const written = at(1) + n * 60_000
      const known = new Set(Object.keys(board.comments))
      board = addComment(board, { taskId: id, text, authorId: people[author] }, written)
      const parentId = Object.keys(board.comments).find((comment) => !known.has(comment))!
      if (answer) board = addComment(board, { taskId: id, text: answer[1], authorId: people[answer[0]], parentId }, written + 30_000)
    })
  })
  return board
}
