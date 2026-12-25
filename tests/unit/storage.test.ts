/** Files, the table for spreadsheets, saving and undo, with a database in memory in place of the one of the browser. */

import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import dataGuide from '../../docs/data.md?raw'
import { toCsv } from '../../src/domain/csv.ts'
import { mergeBoards } from '../../src/domain/merge.ts'
import type { Board } from '../../src/domain/model.ts'
import { changeTask, deleteTask } from '../../src/domain/operations.ts'
import { sampleBoard } from '../../src/domain/sample.ts'
import { addBoards, deleteBoard, loadBoard, saveBoard } from '../../src/storage/database.ts'
import { copyBoard, fileName, parseFile, planImport, writeFile } from '../../src/storage/file.ts'
import { BoardSession } from '../../src/storage/session.ts'
import { board, DAY, START, titles, withTask } from './helpers.ts'

type Damaged = Record<'people' | 'deleted', object> & { tasks?: Record<string, object> }

describe('a file', () => {
  it('brings back exactly what was exported', () => {
    const sample = sampleBoard(START)
    expect(parseFile(writeFile([sample], START))).toEqual([sample])
  })

  const damaged = (change: (board: Damaged) => void) => {
    const file = JSON.parse(writeFile([withTask(board(), 'A')[0]], START))
    change(file.boards[0])
    return () => parseFile(JSON.stringify(file))
  }

  it.each([
    ['no JSON', () => parseFile('hello'), 'not valid JSON'],
    ['another format', () => parseFile('{"format":"other","version":1}'), 'not exported from this app'],
    ['a newer version', () => parseFile('{"format":"kanban-board","version":2}'), 'newer version'],
    ['a missing field', damaged((b) => { delete b.tasks }), 'damaged'],
    ['a wrong type', damaged((b) => { Object.assign(Object.values(b.tasks!)[0]!, { title: 5 }) }), 'damaged'],
    ['an id that is no UUID', damaged((b) => { Object.assign(b.people, { constructor: {} }) }), 'damaged'],
    ['a key that is not the id', damaged((b) => { Object.assign(b.tasks!, { [crypto.randomUUID()]: Object.values(b.tasks!)[0] }) }), 'damaged'],
    ['a time that breaks later changes', damaged((b) => { Object.assign(b.deleted, { [crypto.randomUUID()]: Date.now() + 11 * 365 * DAY }) }), 'ten years ahead'],
  ])('is refused with a reason: %s', (_name, read, reason) => {
    expect(read).toThrow(reason)
  })

  it('cannot change the prototype of objects', () => {
    const content = writeFile([board()], START).replace('"people":{}', '"people":{"__proto__":{"polluted":true}}')
    try { parseFile(content) } catch { /* refusing it is fine */ }
    expect(({} as Record<string, unknown>).polluted).toBeUndefined()
  })

  it('loses references to things that do not exist', () => {
    const [b, id] = withTask(board(), 'A')
    const file = JSON.parse(writeFile([b], START))
    file.boards[0].tasks[id].columnId = crypto.randomUUID()
    file.boards[0].tasks[id].assigneeIds = [crypto.randomUUID()]
    const [read] = parseFile(JSON.stringify(file)) as [Board]
    expect(titles(read, 0)).toEqual(['A'])
    expect(read.tasks[id]!.assigneeIds).toEqual([])
  })

  it('is planned as a merge when the board is already here', () => {
    const [base] = withTask(board(), 'A')
    const [newer] = withTask(base, 'B', 0, START + 1)
    expect(planImport([newer, copyBoard(newer, 'copy', START)], [base])).toMatchObject([
      { existing: { id: base.id }, summary: { added: 1, changed: 0, removed: 0 } },
      { existing: null, summary: null },
    ])
  })

  it('gets a name that every system accepts', () => {
    expect(fileName('Árvíztűrő / Q1: "plan"', START, 'json')).toBe('arvizturo-q1-plan-2026-01-05.json')
    expect(fileName('///', START, 'csv')).toBe('board-2026-01-05.csv')
  })
})

it('takes out what is marked as deleted, and answers without their comment', () => {
  const [b, id] = withTask(board(), 'A')
  const [two, gone] = withTask(b, 'Gone')
  const file = JSON.parse(writeFile([two], START)) as { boards: [Board] }
  file.boards[0].deleted[gone] = START + 1
  const [first, second] = [crypto.randomUUID(), crypto.randomUUID()]
  const comment = { createdAt: START, changed: {}, taskId: id, authorId: null, text: 'x' }
  file.boards[0].comments = {
    [first]: { ...comment, id: first, parentId: crypto.randomUUID() },
    [second]: { ...comment, id: second, parentId: first },
  }
  const [read] = parseFile(JSON.stringify(file)) as [Board]
  expect(titles(read, 0)).toEqual(['A'])
  expect(read.comments).toEqual({})
})

it('a file with very many deletions and unknown times does no harm', () => {
  const [b, id] = withTask(board(), 'A')
  const many = (key: (i: number) => string) => Object.fromEntries(Array.from({ length: 300_000 }, (_, i) => [key(i), START]))
  const letters = (i: number) => `x${i}`.replace(/\d/g, (digit) => 'abcdefghij'[Number(digit)]!)
  const file = JSON.parse(writeFile([b], START)) as { boards: [Board] }
  file.boards[0].deleted = many((i) => `00000000-0000-4000-8000-${String(i).padStart(12, '0')}`)
  file.boards[0].tasks[id]!.changed = many(letters)
  const [read] = parseFile(JSON.stringify(file)) as [Board]
  expect(read.tasks[id]!.changed).toEqual({})
  expect(titles(mergeBoards(b, read), 0)).toEqual(['A'])
})

describe('the table for spreadsheets', () => {
  it('quotes what has to be quoted and disarms formulas', () => {
    const [b, id] = withTask(board(), '=HYPERLINK("http://x")')
    const lines = toCsv(changeTask(b, id, { description: 'two\nlines, "quoted"' }, START)).split('\r\n')
    expect(lines[1]).toBe(`"'=HYPERLINK(""http://x"")","two\nlines, ""quoted""",To do,normal,,,,2026-01-05,,,,`)
  })

  it('quotes what other spreadsheets split at', () => {
    const lines = toCsv(withTask(board(), 'a;=1+1')[0]).split('\r\n')
    expect(lines[1]).toMatch(/^"a;=1\+1",/)
  })
})

describe('the database', () => {
  it('merges a save with what another tab has stored', async () => {
    const base = board()
    await addBoards([base])
    await saveBoard(withTask(base, 'Tab 1')[0])
    const stored = await saveBoard(withTask(base, 'Tab 2', 0, START + 1)[0])
    expect(titles(stored!, 0).sort()).toEqual(['Tab 1', 'Tab 2'])
  })

  it('does not bring back a board that was deleted elsewhere', async () => {
    const base = board()
    await addBoards([base])
    await deleteBoard(base.id)
    expect(await saveBoard(base)).toBeNull()
    expect(await loadBoard(base.id)).toBeUndefined()
  })
})

describe('a session', () => {
  let session: BoardSession
  let base: Board
  const state = () => session.getState()

  beforeEach(async () => {
    base = board()
    await addBoards([base])
    session = new BoardSession(base.id)
    session.open()
    await vi.waitFor(() => expect(state().status).toBe('ready'))
    return () => session.close()
  })

  it('saves every change', async () => {
    session.apply((b) => withTask(b, 'A')[0])
    session.apply((b) => withTask(b, 'B', 0, START + 1)[0])
    await vi.waitFor(async () => expect(titles((await loadBoard(base.id))!, 0)).toEqual(['A', 'B']))
  })

  it('undoes and repeats steps', async () => {
    session.apply((b) => withTask(b, 'A')[0])
    const id = Object.keys(state().board!.tasks)[0]!
    session.apply((b, now) => deleteTask(b, id, now))
    session.undo()
    expect(titles(state().board!, 0)).toEqual(['A'])
    session.undo()
    expect(titles(state().board!, 0)).toEqual([])
    expect(state()).toMatchObject({ canUndo: false, canRedo: true })
    session.redo()
    expect(titles(state().board!, 0)).toEqual(['A'])
    await vi.waitFor(async () => expect(titles((await loadBoard(base.id))!, 0)).toEqual(['A']))
  })

  it('says so when the board was deleted elsewhere', async () => {
    await deleteBoard(base.id)
    session.apply((b) => withTask(b, 'A')[0])
    await vi.waitFor(() => expect(state().status).toBe('missing'))
  })

  it('knows when everything is stored, so that a reload loses nothing', async () => {
    expect(await session.whenSaved()).toBe(true)
    session.apply((b) => withTask(b, 'A')[0])
    expect(await session.whenSaved()).toBe(true)
    expect(titles((await loadBoard(base.id))!, 0)).toEqual(['A'])
  })

  it('says so when a change could not be saved, and tries again when asked', async () => {
    const refuse = vi.spyOn(IDBObjectStore.prototype, 'put').mockImplementation(() => { throw new DOMException('full', 'QuotaExceededError') })
    session.apply((b) => withTask(b, 'A')[0])
    expect(await session.whenSaved()).toBe(false)
    expect(state().saveFailed).toBe(true)
    refuse.mockRestore()
    session.retrySave()
    await vi.waitFor(() => expect(state().saveFailed).toBe(false))
    expect(titles((await loadBoard(base.id))!, 0)).toEqual(['A'])
  })
})

it('reads the example in the documentation', () => {
  const example = /```json\r?\n(.*?)```/s.exec(dataGuide)![1]!
  const [imported] = parseFile(example)
  expect(Object.values(imported!.tasks).map((task) => task.title)).toEqual(['Plant ten tomatoes'])
})

it('the copy of a board with a very long name can be exported and imported', () => {
  const b = board()
  const copy = copyBoard({ ...b, info: { ...b.info, name: 'x'.repeat(500) } }, 'imported', START)
  expect(parseFile(writeFile([copy], START))[0]!.info.name).toMatch(/x \(imported\)$/)
})

it('an import of several boards stores all of them or none', async () => {
  const [good, bad] = [board(), { ...board(), info: { name: () => {} } } as unknown as Board]
  await expect(addBoards([good, bad])).rejects.toThrow()
  expect(await loadBoard(good.id)).toBeUndefined()
})

it('a table has no text that starts with a line break and then a formula', () => {
  const [b] = withTask(board(), '\n=1+1')
  expect(toCsv(b)).toContain(`"'\n=1+1"`)
})
