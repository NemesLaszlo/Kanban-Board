/** What people can do on a board, one operation at a time. */

import { describe, expect, it } from 'vitest'
import {
  addColumn, addComment, addLabel, addPerson, addTask, archiveTasks, changeColumn, changeTask, columnsOf, deleteColumn,
  deleteLabel, deletePerson, deleteTask, moveColumn, moveTask, tasksByColumn, threadsOf,
} from '../../src/domain/operations.ts'
import { newId } from '../../src/domain/model.ts'
import { board, columnIds, START, titles, withTask } from './helpers.ts'

function three() {
  let b = board()
  const ids: string[] = []
  for (const title of ['A', 'B', 'C']) {
    const [next, id] = withTask(b, title)
    b = next
    ids.push(id)
  }
  return { b, ids: ids as [string, string, string] }
}

describe('moving tasks', () => {
  it('puts a task before another one, or last', () => {
    const { b, ids: [a, , c] } = three()
    const [todo] = columnIds(b)
    expect(titles(moveTask(b, c, todo, a, START + 1), 0)).toEqual(['C', 'A', 'B'])
    expect(titles(moveTask(b, a, todo, null, START + 1), 0)).toEqual(['B', 'C', 'A'])
  })

  it('changes only the moved task, so that moves of two people merge', () => {
    const { b, ids: [a, second, c] } = three()
    const moved = moveTask(b, c, columnIds(b)[0], second, START + 1)
    expect(titles(moved, 0)).toEqual(['A', 'C', 'B'])
    expect(moved.tasks[a]).toBe(b.tasks[a])
    expect(moved.tasks[second]).toBe(b.tasks[second])
  })

  it('keeps the order after hundreds of moves into the same gap', () => {
    const { b, ids: [a, second, c] } = three()
    const [todo] = columnIds(b)
    let moved = b
    for (let i = 0; i < 300; i++) {
      moved = moveTask(moved, i % 2 ? second : c, todo, i % 2 ? c : second, START + i)
      expect(titles(moved, 0)).toEqual(i % 2 ? ['A', 'B', 'C'] : ['A', 'C', 'B'])
    }
    expect(moved.tasks[a]).toBeDefined()
  })

  it('records a move only when the column changes', () => {
    const { b, ids: [a] } = three()
    const [todo, doing] = columnIds(b)
    const count = Object.keys(b.moves).length
    expect(Object.keys(moveTask(b, a, todo, null, START + 1).moves)).toHaveLength(count)
    expect(Object.keys(moveTask(b, a, doing, null, START + 1).moves)).toHaveLength(count + 1)
  })

  it('ignores a task or column that no longer exists', () => {
    const { b, ids: [a] } = three()
    expect(moveTask(b, newId(), columnIds(b)[0], null, START)).toBe(b)
    expect(moveTask(b, a, newId(), null, START)).toBe(b)
    expect(addTask(b, { title: 'X', columnId: newId() }, START)).toBe(b)
  })
})

describe('columns', () => {
  it('can be added and moved', () => {
    let b = addColumn(board(), 'Review', 'active', START)
    const [, , done, review] = columnsOf(b).map((column) => column.id)
    b = moveColumn(b, review!, done!, START)
    expect(columnsOf(b).map((column) => column.name)).toEqual(['To do', 'Doing', 'Review', 'Done'])
  })

  it('hand over their tasks when they are deleted, archived ones too', () => {
    const { b, ids: [a] } = three()
    const [todo, doing] = columnIds(b)
    const next = deleteColumn(archiveTasks(b, [a], START), todo, doing, START + 1)
    expect(columnsOf(next).map((column) => column.name)).toEqual(['Doing', 'Done'])
    expect(titles(next, 0)).toEqual(['B', 'C'])
    expect(next.tasks[a]!.columnId).toBe(doing)
  })

  it('cannot lose the last one', () => {
    const b = board()
    const [todo] = columnIds(b)
    expect(deleteColumn(b, todo, todo, START)).toBe(b)
  })
})

describe('what belongs to something deleted goes with it', () => {
  it('comments and moves of a task', () => {
    const [b, id] = withTask(board(), 'A')
    const next = deleteTask(addComment(b, { taskId: id, text: 'Hi', authorId: null }, START), id, START + 1)
    expect(next.comments).toEqual({})
    expect(next.moves).toEqual({})
  })

  it('a person and a label on their tasks', () => {
    const [withOne, id] = withTask(board(), 'A')
    const person = newId()
    const label = newId()
    let b = addLabel(addPerson(withOne, 'Anna', START, person), 'Bug', 'red', START, label)
    b = changeTask(b, id, { assigneeIds: [person], labelIds: [label] }, START)
    b = deleteLabel(deletePerson(b, person, START + 1), label, START + 1)
    expect(b.tasks[id]).toMatchObject({ assigneeIds: [], labelIds: [] })
  })
})

it('an answer to an answer stays in the thread of the first comment', () => {
  const [start, taskId] = withTask(board(), 'A')
  let b = addComment(start, { taskId, text: 'one', authorId: null }, START)
  b = addComment(b, { taskId, text: 'two', authorId: null, parentId: threadsOf(b, taskId)[0]!.comment.id }, START + 1)
  b = addComment(b, { taskId, text: 'three', authorId: null, parentId: threadsOf(b, taskId)[0]!.answers[0]!.id }, START + 2)
  expect(threadsOf(b, taskId)).toHaveLength(1)
  expect(threadsOf(b, taskId)[0]!.answers.map((answer) => answer.text)).toEqual(['two', 'three'])
})

it('a change that changes nothing returns the same board', () => {
  const [b, id] = withTask(board(), 'A')
  expect(changeTask(b, id, { title: 'A', assigneeIds: [] }, START + 1)).toBe(b)
  expect(changeColumn(b, columnIds(b)[0], { name: 'To do' }, START + 1)).toBe(b)
})

it('archived tasks are not on the board', () => {
  const [b, id] = withTask(board(), 'A')
  expect(tasksByColumn(archiveTasks(b, [id], START))[columnIds(b)[0]]).toEqual([])
})

it('a card lands at the end next to a position too large to count on from', () => {
  const [one, a] = withTask(board(), 'A')
  const [two] = withTask({ ...one, tasks: { [a]: { ...one.tasks[a]!, order: 1e300 } } }, 'B')
  const b = Object.values(two.tasks).find((task) => task.title === 'B')!.id
  expect(titles(moveTask(two, a, columnIds(two)[0], null, START + 1), 0)).toEqual(['B', 'A'])
  expect(titles(moveTask(two, b, columnIds(two)[0], null, START + 1), 0)).toEqual(['A', 'B'])
})

it('an answer to a comment that is gone is not stored', () => {
  const [b, id] = withTask(board(), 'A')
  expect(addComment(b, { taskId: id, text: 'Late', authorId: null, parentId: newId() }, START)).toBe(b)
})
