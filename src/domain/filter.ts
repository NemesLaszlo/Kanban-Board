/** The search and the filters above the board. */

import { daysUntil } from './dates.ts'
import type { Board, Id, Task, Time } from './model.ts'

/** 'week' is today and the seven days after it. */
export type DueFilter = 'any' | 'overdue' | 'week'

/** What the user has chosen. Null means that this part shows everything. */
export interface Filter {
  text: string
  /** A person, or 'none' for tasks that nobody has. */
  personId: Id | 'none' | null
  labelId: Id | null
  due: DueFilter
}

export const NO_FILTER: Filter = { text: '', personId: null, labelId: null, due: 'any' }

/** Whether the filter can hide anything. */
export function isActive(filter: Filter): boolean {
  return filter.text.trim() !== '' || filter.personId !== null || filter.labelId !== null || filter.due !== 'any'
}

/** A finished task is never overdue. */
function isOverdue(board: Board, task: Task, now: Time): boolean {
  return task.due !== null && board.columns[task.columnId]?.stage !== 'done' && daysUntil(task.due, now) < 0
}

/** The filter without a person or label that was deleted: nothing could match it, and nothing would show why. */
export function knownFilter(board: Board, filter: Filter): Filter {
  const { personId, labelId } = filter
  const personKnown = personId === null || personId === 'none' || board.people[personId]
  const labelKnown = labelId === null || board.labels[labelId]
  return personKnown && labelKnown ? filter : { ...filter, personId: personKnown ? personId : null, labelId: labelKnown ? labelId : null }
}

/** True when the task matches every part of the filter. Each word has to be in the title or the description. */
export function matches(board: Board, task: Task, filter: Filter, now: Time): boolean {
  const { personId, labelId, due } = filter
  if (personId === 'none' ? task.assigneeIds.length > 0 : personId !== null && !task.assigneeIds.includes(personId)) return false
  if (labelId !== null && !task.labelIds.includes(labelId)) return false
  if (due === 'overdue' && !isOverdue(board, task, now)) return false
  if (due === 'week') {
    if (task.due === null || board.columns[task.columnId]?.stage === 'done') return false
    const days = daysUntil(task.due, now)
    if (days < 0 || days > 7) return false
  }
  const text = `${task.title}\n${task.description}`.toLocaleLowerCase()
  return filter.text.toLocaleLowerCase().split(/\s+/).every((word) => text.includes(word))
}
