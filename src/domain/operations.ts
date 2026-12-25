/**
 * Everything that can happen to a board. Components pass these functions to `apply` of the open board (see
 * src/pages/board/context.ts), which shows, saves and can undo the result.
 *
 * Each one takes a board and returns a new one, and never changes the old one, because undo and the merge compare the
 * two. An id that no longer exists changes nothing: another tab may have deleted it in the meantime. The time is a
 * parameter, so that a test can choose it.
 */

import { fieldTime, largest, lastChange, patch } from './entity.ts'
import { repair } from './merge.ts'
import {
  newId, type Board, type ChecklistItem, type CollectionName, type Collections, type Column, type Comment, type Entity,
  type Id, type Label, type LabelColor, type Person, type Stage, type Task, type Time,
} from './model.ts'
import { byOrder, ORDER_STEP, placeBefore } from './order.ts'

/** The fields that an operation may set. The id and the times are not among them. */
type Changes<E extends Entity> = Partial<Omit<E, keyof Entity>>

/** Adds an entity, or puts a new version in place of the old one. */
function put<N extends CollectionName>(board: Board, name: N, entity: Collections[N][Id]): Board {
  return { ...board, [name]: { ...board[name], [entity.id]: entity } }
}

/**
 * Changes fields of an entity, with their times. Nothing new means the same board, and then there is no step to undo.
 */
function change<N extends CollectionName>(board: Board, name: N, id: Id, changes: Changes<Collections[N][Id]>, now: Time): Board {
  const entity = board[name][id] as Collections[N][Id] | undefined
  if (!entity) return board
  const next = patch(entity, changes, now)
  return next === entity ? board : put(board, name, next)
}

/** What belongs to the entity goes with it, see repair(). */
function remove(board: Board, name: CollectionName, id: Id, now: Time): Board {
  const entity = board[name][id]
  if (!entity) return board
  const rest: Record<Id, Entity> = { ...board[name] }
  delete rest[id]
  return repair({
    ...board,
    [name]: rest,
    deleted: { ...board.deleted, [id]: Math.max(now, lastChange(entity)) },
  })
}

/** The id and the creation time of a new entity. Nothing in it has changed yet. */
function created(now: Time, id: Id = newId()): Entity {
  return { id, createdAt: now, changed: {} }
}

// Reading

export function columnsOf(board: Board): Column[] {
  return Object.values(board.columns).sort(byOrder)
}

/** The tasks on the board, by column. Archived tasks are not on the board. */
export function tasksByColumn(board: Board): Record<Id, Task[]> {
  const byColumn: Record<Id, Task[]> = {}
  for (const id of Object.keys(board.columns)) byColumn[id] = []
  for (const task of Object.values(board.tasks)) {
    if (task.archivedAt === null) byColumn[task.columnId]?.push(task)
  }
  for (const tasks of Object.values(byColumn)) tasks.sort(byOrder)
  return byColumn
}

export function checklistOf(board: Board, taskId: Id): ChecklistItem[] {
  return Object.values(board.checklist).filter((item) => item.taskId === taskId).sort(byOrder)
}

/** For lists of people and labels. The id decides between equal names, so that they never change places. */
export function byName(a: { name: string; id: Id }, b: { name: string; id: Id }): number {
  return a.name.localeCompare(b.name) || (a.id < b.id ? -1 : 1)
}

// Board and columns

export function createBoard(name: string, description: string, columns: { name: string; stage: Stage; limit?: number }[], now: Time): Board {
  const board: Board = {
    id: newId(),
    info: { ...created(now), name, description },
    columns: {}, tasks: {}, people: {}, labels: {}, checklist: {}, comments: {}, moves: {}, deleted: {},
  }
  columns.forEach(({ name, stage, limit }, i) => {
    const column: Column = { ...created(now), name, stage, limit: limit ?? null, order: i * ORDER_STEP }
    board.columns[column.id] = column
  })
  return board
}

export function changeInfo(board: Board, changes: { name?: string; description?: string }, now: Time): Board {
  return { ...board, info: patch(board.info, changes, now) }
}

/** The new column is the last one. */
export function addColumn(board: Board, name: string, stage: Stage, now: Time): Board {
  const last = columnsOf(board).at(-1)
  return put(board, 'columns', { ...created(now), name, stage, limit: null, order: last ? last.order + ORDER_STEP : 0 })
}

export function changeColumn(board: Board, id: Id, changes: Changes<Column>, now: Time): Board {
  return change(board, 'columns', id, changes, now)
}

/** Puts a column in front of another one, or at the end when `beforeId` is null. */
export function moveColumn(board: Board, id: Id, beforeId: Id | null, now: Time): Board {
  if (!board.columns[id]) return board
  return writeOrder(board, 'columns', placeBefore(Object.values(board.columns), id, beforeId), now)
}

/** Deletes a column. Its tasks, archived ones included, go to the end of another column. */
export function deleteColumn(board: Board, id: Id, tasksTo: Id, now: Time, personId: Id | null = null): Board {
  if (!board.columns[id] || !board.columns[tasksTo] || id === tasksTo) return board
  let next = board
  for (const task of Object.values(board.tasks).filter((task) => task.columnId === id).sort(byOrder)) {
    next = moveTask(next, task.id, tasksTo, null, now, personId)
  }
  return remove(next, 'columns', id, now)
}

/** Writes the new positions that placeBefore() has found. */
function writeOrder(board: Board, name: 'columns' | 'tasks' | 'checklist', orders: Map<Id, number>, now: Time): Board {
  let next = board
  for (const [id, order] of orders) next = change(next, name, id, { order }, now)
  return next
}

// Tasks

/** `personId` is the one who adds the task, for its history. A caller that needs the id afterwards can choose it. */
export interface NewTask {
  title: string
  columnId: Id
  personId?: Id | null
  id?: Id
}

/** The new task is the last one in its column. */
export function addTask(board: Board, { title, columnId, personId = null, id = newId() }: NewTask, now: Time): Board {
  if (!board.columns[columnId]) return board
  const orders = Object.values(board.tasks).filter((task) => task.columnId === columnId).map((task) => task.order)
  const task: Task = {
    ...created(now, id), title, description: '', columnId, priority: 'normal', due: null, assigneeIds: [], labelIds: [],
    archivedAt: null, order: orders.length ? largest(orders) + ORDER_STEP : 0,
  }
  return recordMove(put(board, 'tasks', task), id, columnId, personId)
}

/** For everything but the place of the task, which only moveTask() may change: a move has to be recorded. */
export function changeTask(board: Board, id: Id, changes: Omit<Changes<Task>, 'columnId' | 'order'>, now: Time): Board {
  return change(board, 'tasks', id, changes, now)
}

/** Puts a task in front of another one, or at the end of the column when `beforeId` is null. */
export function moveTask(board: Board, id: Id, columnId: Id, beforeId: Id | null, now: Time, personId: Id | null = null): Board {
  const task = board.tasks[id]
  if (!task || !board.columns[columnId]) return board
  const siblings = Object.values(board.tasks).filter((other) => other.columnId === columnId || other.id === id)
  const orders = placeBefore(siblings, id, beforeId)
  const next = change(writeOrder(board, 'tasks', orders, now), 'tasks', id, { columnId }, now)
  return task.columnId === columnId ? next : recordMove(next, id, columnId, personId)
}

/** Writes down that a task entered a column. The history of a task and the flow page are made of these. */
function recordMove(board: Board, taskId: Id, columnId: Id, personId: Id | null): Board {
  // Later than the move before it, even if the clock was set back.
  return put(board, 'moves', { ...created(fieldTime(board.tasks[taskId]!, 'columnId')), taskId, columnId, personId })
}

export function deleteTask(board: Board, id: Id, now: Time): Board {
  return remove(board, 'tasks', id, now)
}

/**
 * Takes tasks off the board. They keep their column. A finished one still counts on the flow page, an unfinished one no
 * longer does.
 */
export function archiveTasks(board: Board, ids: Id[], now: Time): Board {
  return ids.reduce((next, id) => changeTask(next, id, { archivedAt: now }, now), board)
}

// Checklist and comments

export function addChecklistItem(board: Board, taskId: Id, text: string, now: Time): Board {
  if (!board.tasks[taskId]) return board
  const last = checklistOf(board, taskId).at(-1)
  return put(board, 'checklist', { ...created(now), taskId, text, done: false, order: last ? last.order + ORDER_STEP : 0 })
}

export function changeChecklistItem(board: Board, id: Id, changes: { text?: string; done?: boolean }, now: Time): Board {
  return change(board, 'checklist', id, changes, now)
}

export function deleteChecklistItem(board: Board, id: Id, now: Time): Board {
  return remove(board, 'checklist', id, now)
}

export function addComment(board: Board, comment: { taskId: Id; text: string; authorId: Id | null; parentId?: Id | null }, now: Time): Board {
  const { taskId, text, authorId, parentId = null } = comment
  if (!board.tasks[taskId]) return board
  // Another tab may have deleted the comment that is answered.
  if (parentId && board.comments[parentId]?.taskId !== taskId) return board
  // An answer to an answer belongs to the first comment of the thread.
  const threadId = parentId && (board.comments[parentId]?.parentId ?? parentId)
  return put(board, 'comments', { ...created(now), taskId, text, authorId, parentId: threadId })
}

export function changeComment(board: Board, id: Id, text: string, now: Time): Board {
  return change(board, 'comments', id, { text }, now)
}

export function deleteComment(board: Board, id: Id, now: Time): Board {
  return remove(board, 'comments', id, now)
}

/** Comments with their answers, oldest first. */
export function threadsOf(board: Board, taskId: Id): { comment: Comment; answers: Comment[] }[] {
  const comments = Object.values(board.comments)
    .filter((comment) => comment.taskId === taskId)
    .sort((a, b) => a.createdAt - b.createdAt || (a.id < b.id ? -1 : 1))
  return comments
    .filter((comment) => comment.parentId === null)
    .map((comment) => ({ comment, answers: comments.filter((answer) => answer.parentId === comment.id) }))
}

// People and labels

export function addPerson(board: Board, name: string, now: Time, id: Id = newId()): Board {
  const person: Person = { ...created(now, id), name }
  return put(board, 'people', person)
}

export function renamePerson(board: Board, id: Id, name: string, now: Time): Board {
  return change(board, 'people', id, { name }, now)
}

export function deletePerson(board: Board, id: Id, now: Time): Board {
  return remove(board, 'people', id, now)
}

export function addLabel(board: Board, name: string, color: LabelColor, now: Time, id: Id = newId()): Board {
  const label: Label = { ...created(now, id), name, color }
  return put(board, 'labels', label)
}

export function changeLabel(board: Board, id: Id, changes: { name?: string; color?: LabelColor }, now: Time): Board {
  return change(board, 'labels', id, changes, now)
}

export function deleteLabel(board: Board, id: Id, now: Time): Board {
  return remove(board, 'labels', id, now)
}
