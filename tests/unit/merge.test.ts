/**
 * Two copies of a board, changed by different people or tabs. One group lets several people do random work and
 * exchange copies in random order: all have to end up with the same board.
 */

import { describe, expect, it } from 'vitest'
import { applyDifference, mergeBoards, repair, summarizeTasks } from '../../src/domain/merge.ts'
import type { Board } from '../../src/domain/model.ts'
import {
  addChecklistItem, addComment, addLabel, addPerson, changeChecklistItem, changeColumn, changeInfo, changeLabel, changeTask,
  columnsOf, deleteColumn, deleteLabel, deletePerson, deleteTask, moveColumn, moveTask, renamePerson,
} from '../../src/domain/operations.ts'
import { board, columnIds, random, START, titles, withTask } from './helpers.ts'

describe('merging two copies', () => {
  it('keeps changes of different fields of the same task', () => {
    const [base, id] = withTask(board(), 'Draft')
    const anna = changeTask(base, id, { title: 'Final' }, START + 10)
    const bence = moveTask(base, id, columnIds(base)[1], null, START + 20)
    const merged = mergeBoards(anna, bence)
    expect(titles(merged, 1)).toEqual(['Final'])
  })

  it('takes the later change of the same field', () => {
    const [base, id] = withTask(board(), 'Draft')
    const early = changeTask(base, id, { title: 'Early' }, START + 10)
    const late = changeTask(base, id, { title: 'Late' }, START + 20)
    expect(mergeBoards(early, late).tasks[id]!.title).toBe('Late')
    expect(mergeBoards(late, early).tasks[id]!.title).toBe('Late')
  })

  it('keeps a deleted task deleted', () => {
    const [base, id] = withTask(board(), 'Old')
    const merged = mergeBoards(base, deleteTask(base, id, START + 10))
    expect(merged.tasks).toEqual({})
    expect(mergeBoards(merged, base).tasks).toEqual({})
  })

  it('keeps a task, with its comments, that was changed after its deletion', () => {
    const [start, id] = withTask(board(), 'Old')
    const base = addComment(start, { taskId: id, text: 'Important', authorId: null }, START)
    const merged = mergeBoards(deleteTask(base, id, START + 10), changeTask(base, id, { title: 'Still needed' }, START + 20))
    expect(titles(merged, 0)).toEqual(['Still needed'])
    expect(Object.values(merged.comments).map((comment) => comment.text)).toEqual(['Important'])
  })

  it('saves a task that was added to a column which the other person deleted', () => {
    const base = board()
    const [todo, doing] = columnIds(base)
    const [anna] = withTask(base, 'New', 1, START + 10)
    const merged = mergeBoards(anna, deleteColumn(base, doing, todo, START + 20))
    expect(titles(merged, 0)).toEqual(['New'])
  })

  it('still has a column when each side deleted a different one', () => {
    const base = deleteColumn(board(), ...firstTwo(board()), START)
    const twoColumns = deleteColumn(base, columnIds(base)[2], columnIds(base)[0], START)
    const [x, y] = columnsOf(twoColumns).map((column) => column.id) as [string, string]
    const [withOne] = withTask(twoColumns, 'Safe')
    const merged = mergeBoards(deleteColumn(withOne, x, y, START + 5), deleteColumn(withOne, y, x, START + 6))
    expect(columnsOf(merged)).toHaveLength(1)
    expect(titles(merged, 0)).toEqual(['Safe'])
  })

  it('lets a change win over one from a computer whose clock is ahead, once it has been seen', () => {
    const [base, id] = withTask(board(), 'Draft')
    const future = changeTask(base, id, { title: 'From the future' }, START + 1e9)
    const seen = changeTask(mergeBoards(base, future), id, { title: 'Corrected' }, START + 10)
    expect(mergeBoards(seen, future).tasks[id]!.title).toBe('Corrected')
  })

  it('refuses two different boards', () => {
    expect(() => mergeBoards(board(), board())).toThrow('same board')
  })

  it('returns the same collections when nothing is new, so that nothing is drawn again', () => {
    const [base] = withTask(board(), 'A')
    const merged = mergeBoards(base, structuredClone(base))
    expect(merged.tasks).toBe(base.tasks)
    expect(merged.columns).toBe(base.columns)
  })
})

function firstTwo(b: Board): [string, string] {
  // Ids of a board that is not the one above: deleting an unknown column changes nothing.
  return [columnIds(b)[0], columnIds(b)[1]]
}

/** Random work of a few people who exchange files now and then: in the end everyone has to see the same board. */
describe('random work on several copies', () => {
  function work(start: Board, next: () => number, steps: number, clock: () => number): Board {
    let b = start
    let last: [before: Board, after: Board] | null = null
    const pick = <T>(items: Record<string, T>): string | undefined => {
      const ids = Object.keys(items)
      return ids[Math.floor(next() * ids.length)]
    }
    for (let i = 0; i < steps; i++) {
      const now = clock()
      const task = pick(b.tasks)
      const column = pick(b.columns)!
      const person = pick(b.people)
      const item = pick(b.checklist)
      const before = b
      switch (Math.floor(next() * 15)) {
        case 0: case 1: b = withTask(b, `T${now}`, 0, now)[0]; break
        case 2: case 3: if (task) b = moveTask(b, task, column, pick(b.tasks) ?? null, now); break
        case 4: if (task) b = changeTask(b, task, { title: `R${now}` }, now); break
        case 5: if (task) b = deleteTask(b, task, now); break
        case 6: b = deleteColumn(b, column, pick(b.columns)!, now); break
        case 7: b = moveColumn(b, column, pick(b.columns)!, now); break
        case 8: b = addPerson(b, `P${now}`, now); break
        case 9: if (person && task) b = changeTask(b, task, { assigneeIds: [person] }, now); break
        case 10: if (person) b = next() < 0.5 ? deletePerson(b, person, now) : renamePerson(b, person, `N${now}`, now); break
        case 11: if (task) b = addComment(b, { taskId: task, text: `C${now}`, authorId: null, parentId: null }, now); break
        case 12:
          if (item) b = changeChecklistItem(b, item, { done: next() < 0.5 }, now)
          else if (task) b = addChecklistItem(b, task, `I${now}`, now)
          break
        // Undo, and at the next turn redo.
        default:
          if (!last) break
          b = applyDifference(b, last[1], last[0], now)
          last = [last[1], last[0]]
          continue
      }
      if (b !== before) last = [before, b]
    }
    return b
  }

  it('gives everyone the same board once all copies went around', () => {
    for (let seed = 1; seed <= 150; seed++) {
      const next = random(seed)
      // The clocks of the three differ, and some changes fall on the same millisecond.
      const clock = (offset: number) => {
        let now = START + offset
        return () => (now += Math.floor(next() * 4))
      }
      const base = work(board(), next, 15, clock(0))
      const a = work(base, next, 12, clock(50))
      const b = work(base, next, 12, clock(55))
      const c = work(mergeBoards(base, b), next, 12, clock(40))

      expect(mergeBoards(b, a), `seed ${seed}`).toEqual(mergeBoards(a, b))
      expect(mergeBoards(mergeBoards(a, b), b), `seed ${seed}`).toEqual(mergeBoards(a, b))

      // Everyone passes their copy on, in a different order, until nobody learns anything new.
      let copies = [a, b, c]
      for (let round = 0; round < 3; round++) {
        copies = copies.map((copy, i) => mergeBoards(mergeBoards(copy, copies[(i + 1) % 3]!), copies[(i + 2) % 3]!))
      }
      expect(copies[1], `seed ${seed}`).toEqual(copies[0])
      expect(copies[2], `seed ${seed}`).toEqual(copies[0])
      expect(mergeBoards(copies[0]!, a), `seed ${seed}`).toEqual(copies[0])
      for (const task of Object.values(copies[0]!.tasks)) expect(copies[0]!.columns[task.columnId]).toBeDefined()
    }
  })
})

describe('undo', () => {
  it('takes back one step and keeps what came in from elsewhere since', () => {
    const [before, id] = withTask(board(), 'Draft')
    const after = changeTask(before, id, { title: 'Oops' }, START + 10)
    const [current] = withTask(changeTask(after, id, { priority: 'high' }, START + 20), 'From another tab', 0, START + 20)
    const undone = applyDifference(current, after, before, START + 30)
    expect(undone.tasks[id]).toMatchObject({ title: 'Draft', priority: 'high' })
    expect(titles(undone, 0)).toEqual(['Draft', 'From another tab'])
  })

  it('leaves a field alone that someone else changed after the step', () => {
    const [before, id] = withTask(board(), 'Draft')
    const after = changeTask(before, id, { title: 'Mine', priority: 'high' }, START + 1)
    const current = mergeBoards(after, changeTask(after, id, { title: 'By a colleague' }, START + 5))
    expect(applyDifference(current, after, before, START + 9).tasks[id]).toMatchObject({ title: 'By a colleague', priority: 'normal' })
  })

  it('brings back a deleted task, and a merge with the deletion does not take it away again', () => {
    const [start, id] = withTask(board(), 'Precious')
    const before = addComment(start, { taskId: id, text: 'Note', authorId: null }, START)
    const after = deleteTask(before, id, START + 10)
    const undone = applyDifference(after, after, before, START + 10)
    for (const result of [undone, mergeBoards(undone, after), mergeBoards(after, undone)]) {
      expect(titles(result, 0)).toEqual(['Precious'])
      expect(Object.values(result.comments)).toHaveLength(1)
    }
  })

  it('and redo lead back to the same content', () => {
    const [before, id] = withTask(board(), 'A')
    const after = moveTask(before, id, columnIds(before)[1], null, START + 1)
    const undone = applyDifference(after, after, before, START + 2)
    expect(titles(undone, 0)).toEqual(['A'])
    expect(titles(applyDifference(undone, before, after, START + 3), 1)).toEqual(['A'])
  })
})

describe('a deletion that others do not know of yet', () => {
  it('done, undone and done again still gives everything back when someone changes the task', () => {
    const [start, id] = withTask(board(), 'Precious')
    const before = addChecklistItem(addComment(start, { taskId: id, text: 'Note', authorId: null }, START), id, 'Step', START)
    const after = deleteTask(before, id, START + 1)
    const undone = applyDifference(after, after, before, START + 2)
    const redone = applyDifference(undone, before, after, START + 3)
    expect(redone.tasks).toEqual({})
    const merged = mergeBoards(redone, changeTask(before, id, { title: 'Still needed' }, START + 9))
    expect(titles(merged, 0)).toEqual(['Still needed'])
    expect([merged.comments, merged.checklist, merged.moves].map((items) => Object.keys(items).length)).toEqual([1, 1, 1])
  })

  it('leaves a label on its tasks when someone changes the label', () => {
    const [start, id] = withTask(board(), 'A')
    const label = crypto.randomUUID()
    const base = changeTask(addLabel(start, 'Bug', 'red', START, label), id, { labelIds: [label] }, START)
    const merged = mergeBoards(repair(deleteLabel(base, label, START + 1)), changeLabel(base, label, { name: 'Defect' }, START + 5))
    expect(merged.labels[label]!.name).toBe('Defect')
    expect(merged.tasks[id]!.labelIds).toEqual([label])
  })

  it('taken back does not touch a task that came back with new texts', () => {
    const [before, id] = withTask(board(), 'Draft')
    const after = deleteTask(before, id, START + 1)
    const current = mergeBoards(after, changeTask(before, id, { title: 'By a colleague' }, START + 5))
    expect(titles(applyDifference(current, after, before, START + 9), 0)).toEqual(['By a colleague'])
  })
})

it('copies of a thing with different creation times become equal', () => {
  const [b, id] = withTask(board(), 'A')
  const other = { ...b, tasks: { [id]: { ...b.tasks[id]!, createdAt: START - 5, title: 'B' } } }
  expect(mergeBoards(b, other)).toEqual(mergeBoards(other, b))
  expect(mergeBoards(b, other).tasks[id]!.title).toBe('A')
})

it('the summary of an import counts tasks, and a new comment is a change of its task', () => {
  const [one, a] = withTask(board(), 'A')
  const [two, b] = withTask(one, 'B')
  const [base, c] = withTask(two, 'C')
  let other = withTask(base, 'D', 0, START + 1)[0]
  other = addComment(other, { taskId: a, text: 'Hello', authorId: null }, START + 1)
  other = deleteTask(changeTask(other, b, { title: 'B2' }, START + 1), c, START + 1)
  other = changeInfo(changeColumn(other, columnIds(other)[0], { limit: 3 }, START + 1), { name: 'Renamed' }, START + 1)
  expect(summarizeTasks(base, mergeBoards(base, other))).toEqual({ added: 1, changed: 2, removed: 1, settings: true })
})

it('the summary of an import counts a task that only has new history', () => {
  const [b, id] = withTask(board(), 'A')
  const [first, second] = columnIds(b)
  const back = moveTask(moveTask(b, id, second, null, START + 1), id, first, null, START + 2)
  expect(summarizeTasks(b, mergeBoards(b, back))).toMatchObject({ added: 0, changed: 1, removed: 0 })
})
