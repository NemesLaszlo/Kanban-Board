import { z } from 'zod'
import { toCsv } from '../domain/csv.ts'
import { DAY, dayOf } from '../domain/dates.ts'
import { mergeBoards, summarizeTasks, type MergeSummary } from '../domain/merge.ts'
import { LABEL_COLORS, newId, type Board, type Entity, type Time } from '../domain/model.ts'

export const FILE_FORMAT = 'kanban-board'
export const FILE_VERSION = 1

/*
 * A file can come from anyone, so nothing in it is trusted. Ids have to be UUIDs, which also keeps out keys such as
 * "constructor", and unknown fields are dropped.
 */
z.config({ jitless: true }) // The content security policy does not allow code from texts, which zod would use to be faster.

const id = z.string().regex(/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/)
// A time from the far future would win every merge for good. The clock of this computer can be wrong as well, so the limit
// never goes below a date when this was written.
const WRITTEN = Date.UTC(2027, 0, 1)
const latestTime = () => Math.max(Date.now(), WRITTEN) + 10 * 365 * DAY
const time = z.number().int().min(0).refine((value) => value <= latestTime(), 'a time more than ten years ahead')
const order = z.number()
const name = z.string().max(500)
const text = z.string().max(100_000)
const day = z.iso.date()

/** An entity with these fields. Only they can have a time in `changed`. */
function entity<S extends z.ZodRawShape>(fields: S) {
  const times = Object.fromEntries(Object.keys(fields).map((field) => [field, time.optional()]))
  return z.object({ id, createdAt: time, changed: z.object(times) as unknown as z.ZodType<Record<string, Time>>, ...fields })
}

const collection = <T extends z.ZodType<Entity>>(schema: T) =>
  z.record(id, schema).refine((items) => Object.entries(items).every(([key, item]) => key === item.id), 'key and id differ')

const boardSchema = z.object({
  id,
  info: entity({ name, description: text }),
  columns: collection(entity({
    name, stage: z.enum(['waiting', 'active', 'done']), limit: z.number().int().min(1).max(9999).nullable(), order,
  })),
  tasks: collection(entity({
    title: name, description: text, columnId: id, order, priority: z.enum(['low', 'normal', 'high']),
    due: day.nullable(), assigneeIds: z.array(id), labelIds: z.array(id), archivedAt: time.nullable(),
  })),
  people: collection(entity({ name })),
  labels: collection(entity({ name, color: z.enum(LABEL_COLORS) })),
  checklist: collection(entity({ taskId: id, text: name, done: z.boolean(), order })),
  comments: collection(entity({ taskId: id, parentId: id.nullable(), authorId: id.nullable(), text })),
  moves: collection(entity({ taskId: id, columnId: id, personId: id.nullable() })),
  deleted: z.record(id, time),
})

const header = z.object({ format: z.literal(FILE_FORMAT), version: z.number().int().min(1) })
const fileSchema = z.object({ boards: z.array(boardSchema).min(1).max(1000) })

/** The message is written for the person who chose the file. */
export class FileError extends Error {}

export function writeFile(boards: Board[], now: Time): string {
  return JSON.stringify({ format: FILE_FORMAT, version: FILE_VERSION, exportedAt: new Date(now).toISOString(), boards })
}

export function parseFile(content: string): Board[] {
  let json: unknown
  try {
    json = JSON.parse(content)
  } catch {
    throw new FileError('This file is not a board: it is not valid JSON.')
  }
  const head = header.safeParse(json)
  if (!head.success) throw new FileError('This file was not exported from this app.')
  if (head.data.version > FILE_VERSION) {
    throw new FileError('This file comes from a newer version of the app. Reload the page to get that version, then try again.')
  }
  const file = fileSchema.safeParse(json)
  if (!file.success) {
    const issue = file.error.issues[0]
    throw new FileError(`This file is damaged${issue ? ` (${issue.path.join('.')}: ${issue.message})` : ''}. Nothing was imported.`)
  }
  // A merge with itself takes out what is marked as deleted or belongs to nothing.
  return file.data.boards.map((board) => mergeBoards(board, board))
}

export async function readFile(file: File): Promise<Board[]> {
  return parseFile(await file.text())
}

export interface ImportEntry {
  incoming: Board
  /** The copy that is already here, if there is one. */
  existing: Board | null
  /** What the merge would do to the existing copy. */
  summary: MergeSummary | null
}

export function planImport(incoming: Board[], existing: Board[]): ImportEntry[] {
  return incoming.map((board) => {
    const mine = existing.find((other) => other.id === board.id) ?? null
    return { incoming: board, existing: mine, summary: mine && summarizeTasks(mine, mergeBoards(mine, board)) }
  })
}

/** A board of its own: it no longer merges with the original. */
/** A board of its own, with a note after its name. A file can have a name of 500 letters, and the note has to fit in. */
export function copyBoard(board: Board, note: string, now: Time): Board {
  const name = `${board.info.name.slice(0, 480)} (${note})`
  return { ...board, id: newId(), info: { ...board.info, id: newId(), name, createdAt: now, changed: {} } }
}

export function fileName(name: string, now: Time, extension: string): string {
  const slug = name.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '')
  return `${slug.slice(0, 60) || 'board'}-${dayOf(now)}.${extension}`
}

function download(name: string, content: string, type: string): void {
  const url = URL.createObjectURL(new Blob([content], { type }))
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}


export function exportBoards(boards: Board[], name: string): void {
  const now = Date.now()
  download(fileName(name, now, 'json'), writeFile(boards, now), 'application/json')
}

export function exportTable(board: Board): void {
  download(fileName(board.info.name, Date.now(), 'csv'), toCsv(board), 'text/csv;charset=utf-8')
}
