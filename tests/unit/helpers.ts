/** Small boards for the unit tests. */

import { newId, type Board, type Id } from '../../src/domain/model.ts'
import { addTask, columnsOf, createBoard } from '../../src/domain/operations.ts'
import { DAY } from '../../src/domain/dates.ts'

export { DAY }
export const START = new Date(2026, 0, 5, 9).getTime() // a Monday, in local time

/** An empty board with three columns, one for each stage. */
export function board(): Board {
  return createBoard('Test', '', [
    { name: 'To do', stage: 'waiting' },
    { name: 'Doing', stage: 'active' },
    { name: 'Done', stage: 'done' },
  ], START)
}

/** The ids of those three columns. */
export function columnIds(board: Board): [Id, Id, Id] {
  return columnsOf(board).map((column) => column.id) as [Id, Id, Id]
}

/** The board with one more task, and the id of that task. */
export function withTask(before: Board, title: string, column = 0, now = START): [Board, Id] {
  const id = newId()
  return [addTask(before, { id, title, columnId: columnIds(before)[column]! }, now), id]
}

/** The tasks of a column, from top to bottom. */
export function titles(board: Board, column: number): string[] {
  const id = columnIds(board)[column]!
  return Object.values(board.tasks)
    .filter((task) => task.columnId === id && task.archivedAt === null)
    .sort((a, b) => a.order - b.order || (a.id < b.id ? -1 : 1))
    .map((task) => task.title)
}

/** The same numbers in every run, so that a failure can be repeated. */
export function random(seed: number): () => number {
  let state = seed
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
