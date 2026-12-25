import { describe, expect, it } from 'vitest'
import { addDays, addMonths, daysUntil, dayOf, monthOf, startOfWeek } from '../../src/domain/dates.ts'
import { flowReport, percentile, taskFlows } from '../../src/domain/flow.ts'
import { matches, NO_FILTER } from '../../src/domain/filter.ts'
import { archiveTasks, changeTask, moveTask } from '../../src/domain/operations.ts'
import { sampleBoard } from '../../src/domain/sample.ts'
import { board, columnIds, DAY, START, withTask } from './helpers.ts'

describe('the path of a task', () => {
  it('runs from the first active column to the last arrival in a done one', () => {
    const [start, id] = withTask(board(), 'A')
    const [todo, doing, done] = columnIds(start)
    let b = moveTask(start, id, doing, null, START + 1 * DAY)
    b = moveTask(b, id, todo, null, START + 2 * DAY)
    b = moveTask(b, id, doing, null, START + 3 * DAY)
    b = moveTask(b, id, done, null, START + 4 * DAY)
    b = moveTask(b, id, doing, null, START + 5 * DAY)
    expect(taskFlows(b)[0]!.finishedAt).toBeNull()
    b = moveTask(b, id, done, null, START + 6 * DAY)
    expect(taskFlows(b)[0]).toMatchObject({ startedAt: START + 1 * DAY, finishedAt: START + 6 * DAY })
  })

  it('starts and ends at once for a task that goes straight to done', () => {
    const [start, id] = withTask(board(), 'A')
    const b = moveTask(start, id, columnIds(start)[2], null, START + DAY)
    expect(taskFlows(b)[0]).toMatchObject({ startedAt: START + DAY, finishedAt: START + DAY })
  })
})

describe('the report', () => {
  it('counts tasks at the end of each day', () => {
    const [start, id] = withTask(board(), 'A')
    const [, doing, done] = columnIds(start)
    let b = moveTask(start, id, doing, null, START + 1 * DAY)
    b = moveTask(b, id, done, null, START + 3 * DAY)
    const { days, weeks, finished } = flowReport(b, START + 4 * DAY)
    expect(days.map(({ waiting, active, done }) => [waiting, active, done])).toEqual([
      [1, 0, 0], [0, 1, 0], [0, 1, 0], [0, 0, 1], [0, 0, 1],
    ])
    expect(weeks.at(-1)).toEqual({ start: startOfWeek(START), finished: 1 })
    expect(finished).toBe(1)
  })

  it('leaves out a task that was archived without being finished', () => {
    const [start, id] = withTask(board(), 'A')
    const { days, active } = flowReport(archiveTasks(moveTask(start, id, columnIds(start)[1], null, START), [id], START + DAY), START + 2 * DAY)
    expect(days.map((day) => day.waiting + day.active + day.done)).toEqual([1, 0, 0])
    expect(active).toEqual([])
  })

  it('is empty, not broken, for a board without tasks', () => {
    expect(flowReport(board(), START)).toMatchObject({ finished: 0, typicalDays: null, slowDays: null, active: [], days: [] })
  })

  it('has something to show for the example board', () => {
    const report = flowReport(sampleBoard(START), START)
    expect(report.finished).toBeGreaterThan(5)
    expect(report.slowDays!).toBeGreaterThan(report.typicalDays!)
    expect(report.active.some((entry) => entry.slow)).toBe(true)
    expect(Object.values(sampleBoard(START).moves).every((move) => move.createdAt <= START)).toBe(true)
  })
})

it('percentiles are values that occur', () => {
  expect(percentile([], 0.5)).toBeNull()
  expect(percentile([3, 1, 2], 0.5)).toBe(2)
  expect(percentile([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 0.85)).toBe(9)
})

it('days are calendar days, on the days when the clocks change too', () => {
  expect(daysUntil('2026-03-30', new Date(2026, 2, 28, 23, 59).getTime())).toBe(2)
  expect(daysUntil('2026-10-24', new Date(2026, 9, 26, 0, 1).getTime())).toBe(-2)
})

describe('the filter', () => {
  const [start, id] = withTask(board(), 'Pay with a saved card')
  const b = changeTask(start, id, { description: 'Token of the provider', due: dayOf(START - DAY) }, START)
  const task = b.tasks[id]!

  it('finds words in the title and the description, in any order', () => {
    expect(matches(b, task, { ...NO_FILTER, text: 'CARD token' }, START)).toBe(true)
    expect(matches(b, task, { ...NO_FILTER, text: 'card invoice' }, START)).toBe(false)
  })

  it('knows overdue tasks, and that finished ones are not', () => {
    const filter = { ...NO_FILTER, due: 'overdue' as const }
    expect(matches(b, task, filter, START)).toBe(true)
    const finished = moveTask(b, id, columnIds(b)[2], null, START)
    expect(matches(finished, finished.tasks[id]!, filter, START)).toBe(false)
  })

  it('finds tasks that nobody has', () => {
    expect(matches(b, task, { ...NO_FILTER, personId: 'none' }, START)).toBe(true)
    expect(matches(b, { ...task, assigneeIds: ['x'] }, { ...NO_FILTER, personId: 'none' }, START)).toBe(false)
  })
})

it('the time of a task starts with the work on it, not when it was put into Done by mistake', () => {
  const [start, id] = withTask(board(), 'A')
  const [todo, doing, done] = columnIds(start)
  let b = start
  for (const [i, column] of [done, todo, doing, done].entries()) b = moveTask(b, id, column, null, START + (i + 1) * DAY)
  expect(taskFlows(b)[0]).toMatchObject({ startedAt: START + 3 * DAY, finishedAt: START + 4 * DAY })
})

it('moves stay in their order when the clock is set back', () => {
  const [start, id] = withTask(board(), 'A')
  const [, doing, done] = columnIds(start)
  const b = moveTask(moveTask(start, id, doing, null, START + DAY), id, done, null, START - DAY)
  expect(taskFlows(b)[0]).toMatchObject({ startedAt: START + DAY, finishedAt: START + DAY + 1 })
})

it('the calendar counts over months, leap years and changes of the clock', () => {
  expect(addDays('2027-03-27', 2)).toBe('2027-03-29')
  expect(addDays('2027-01-01', -1)).toBe('2026-12-31')
  expect(addMonths('2028-01-31', 1)).toBe('2028-02-29')
  expect(addMonths('2027-01-31', -2)).toBe('2026-11-30')
  expect(addMonths('2028-02-29', 12)).toBe('2029-02-28')
  const february = monthOf('2027-02-14') // starts on a Monday
  expect(february.map((week) => week.length)).toEqual([7, 7, 7, 7, 7, 7])
  expect(february[0]![0]).toBe('2027-02-01')
  expect(monthOf('2026-11-30')[0]).toEqual(['2026-10-26', '2026-10-27', '2026-10-28', '2026-10-29', '2026-10-30', '2026-10-31', '2026-11-01'])
})
