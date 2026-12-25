import { isActive, matches, type Filter } from '../../domain/filter.ts'
import type { Board, Column, Id, Task, Time } from '../../domain/model.ts'
import { columnsOf, tasksByColumn } from '../../domain/operations.ts'

export interface CardCounts {
  items: number
  itemsDone: number
  comments: number
}

export interface BoardView {
  columns: Column[]
  /** The tasks to show, after the filter. */
  tasks: Record<Id, Task[]>
  /** All tasks in the column, for the limit. */
  sizes: Record<Id, number>
  counts: Record<Id, CardCounts>
  filtered: boolean
  isHidden: (task: Task) => boolean
  shown: number
  total: number
}

export const NO_COUNTS: CardCounts = { items: 0, itemsDone: 0, comments: 0 }

export function filterBoard(board: Board, filter: Filter, now: Time): BoardView {
  const all = tasksByColumn(board)
  const filtered = isActive(filter)
  const tasks: BoardView['tasks'] = {}
  const sizes: BoardView['sizes'] = {}
  for (const [id, inColumn] of Object.entries(all)) {
    tasks[id] = filtered ? inColumn.filter((task) => matches(board, task, filter, now)) : inColumn
    sizes[id] = inColumn.length
  }
  const sum = (lists: Task[][]) => lists.reduce((total, list) => total + list.length, 0)
  return {
    columns: columnsOf(board), tasks, sizes, counts: countCards(board), filtered,
    isHidden: (task) => filtered && !matches(board, task, filter, now),
    shown: sum(Object.values(tasks)), total: sum(Object.values(all)),
  }
}

function countCards(board: Board): Record<Id, CardCounts> {
  const counts: Record<Id, CardCounts> = {}
  const of = (taskId: Id) => (counts[taskId] ??= { ...NO_COUNTS })
  for (const item of Object.values(board.checklist)) {
    of(item.taskId).items++
    if (item.done) of(item.taskId).itemsDone++
  }
  for (const comment of Object.values(board.comments)) of(comment.taskId).comments++
  return counts
}

/** The element id of the button for a new task, and of the field that takes its place. */
export const newTaskElementId = (columnId: Id) => `new-task-${columnId}`
/** The key of its draft. */
export const newTaskKey = (boardId: Id, columnId: Id) => `${boardId}.task.${columnId}`
