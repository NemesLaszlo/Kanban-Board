/** What the search and the filters show. */

import { describe, expect, it } from 'vitest'
import { isActive, knownFilter, matches, NO_FILTER, type Filter } from '../../src/domain/filter.ts'
import { newId, type Task } from '../../src/domain/model.ts'
import { addLabel, addPerson, changeTask, deleteLabel, deletePerson, moveTask } from '../../src/domain/operations.ts'
import { board, columnIds, DAY, START, withTask } from './helpers.ts'

/** Whether a filter shows a task with these changes, on START, which is 2026-01-05. */
function shows(filter: Partial<Filter>, changes: Partial<Pick<Task, 'title' | 'description' | 'due' | 'assigneeIds' | 'labelIds'>> = {}, column = 0): boolean {
  const [start, id] = withTask(board(), 'Water the plants')
  const changed = changeTask(moveTask(start, id, columnIds(start)[column]!, null, START), id, changes, START)
  return matches(changed, changed.tasks[id]!, { ...NO_FILTER, ...filter }, START)
}

describe('the filter', () => {
  it('shows everything when nothing is chosen', () => {
    expect(isActive(NO_FILTER)).toBe(false)
    expect(isActive({ ...NO_FILTER, text: '  ' })).toBe(false)
    expect(shows({})).toBe(true)
    expect(shows({ text: '  ' })).toBe(true)
  })

  it.each<[Partial<Filter>]>([[{ text: 'a' }], [{ personId: 'none' }], [{ labelId: 'some-label' }], [{ due: 'week' }]])('is active with %j', (filter) => {
    expect(isActive({ ...NO_FILTER, ...filter })).toBe(true)
  })

  it('finds every word in the title or the description, in any order and case', () => {
    expect(shows({ text: 'PLANTS water' })).toBe(true)
    expect(shows({ text: 'plants can' }, { description: 'The green can.' })).toBe(true)
    expect(shows({ text: 'plants bucket' })).toBe(false)
  })

  it('finds the tasks of a person, and those that nobody has', () => {
    const [anna, bence] = [newId(), newId()]
    expect(shows({ personId: anna }, { assigneeIds: [bence, anna] })).toBe(true)
    expect(shows({ personId: anna }, { assigneeIds: [bence] })).toBe(false)
    expect(shows({ personId: 'none' })).toBe(true)
    expect(shows({ personId: 'none' }, { assigneeIds: [bence] })).toBe(false)
  })

  it('finds the tasks with a label', () => {
    const label = newId()
    expect(shows({ labelId: label }, { labelIds: [label] })).toBe(true)
    expect(shows({ labelId: label })).toBe(false)
  })

  it.each([
    [null, false, false],
    ['2026-01-04', true, false],
    ['2026-01-05', false, true],
    ['2026-01-12', false, true],
    ['2026-01-13', false, false],
  ])('with the due date %s: overdue %s, in 7 days %s', (due, overdue, week) => {
    expect(shows({ due: 'overdue' }, { due })).toBe(overdue)
    expect(shows({ due: 'week' }, { due })).toBe(week)
  })

  it('leaves finished tasks out of both due dates', () => {
    expect(shows({ due: 'overdue' }, { due: '2026-01-04' }, 2)).toBe(false)
    expect(shows({ due: 'week' }, { due: '2026-01-05' }, 2)).toBe(false)
  })

  it('needs all parts to match', () => {
    const label = newId()
    expect(shows({ text: 'plants', labelId: label }, { labelIds: [label] })).toBe(true)
    expect(shows({ text: 'bucket', labelId: label }, { labelIds: [label] })).toBe(false)
  })

  it('forgets a person or a label that was deleted, and only that', () => {
    const [person, label] = [newId(), newId()]
    const full = addLabel(addPerson(board(), 'Anna', START, person), 'Bug', 'red', START, label)
    const filter: Filter = { text: 'a', personId: person, labelId: label, due: 'week' }
    expect(knownFilter(full, filter)).toBe(filter)
    expect(knownFilter(deletePerson(full, person, START + DAY), filter)).toEqual({ ...filter, personId: null })
    expect(knownFilter(deleteLabel(full, label, START + DAY), filter)).toEqual({ ...filter, labelId: null })
    expect(knownFilter(board(), { ...filter, personId: 'none', labelId: null }).personId).toBe('none')
  })
})
