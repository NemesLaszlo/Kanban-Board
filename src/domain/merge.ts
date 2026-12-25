/**
 * Everything that puts two states of a board together: merging copies, repairing the result, undo, and the summary
 * before an import. The times that decide are explained in model.ts.
 */

import { contentFields, fieldTime, lastChange, patch, sameValue } from './entity.ts'
import { COLLECTIONS, type Board, type Column, type Comment, type Entity, type Id, type Time } from './model.ts'

/**
 * Merging two copies of a board.
 *
 * - For each field of each entity, the later change wins.
 * - A deleted entity stays deleted, unless it was changed after the deletion.
 * - merge(a, b) equals merge(b, a), and merging the same copy again changes nothing. So all copies are the same once
 *   everyone has merged everyone's.
 */
export function mergeBoards(a: Board, b: Board): Board {
  if (a.id !== b.id) throw new Error('Only copies of the same board can be merged.')
  const deleted = mergeDeleted(a.deleted, b.deleted)
  const merged: Board = { ...a, deleted, info: mergeEntity(a.info, b.info) }
  for (const name of COLLECTIONS) {
    Object.assign(merged, { [name]: mergeCollection(a[name] as Record<Id, Entity>, b[name] as Record<Id, Entity>, deleted) })
  }
  return repair(merged)
}

/** A change after the deletion brings the entity back, so that nobody loses new work. */
function isDeleted(entity: Entity, deleted: Record<Id, Time>): boolean {
  const at = deleted[entity.id]
  return at !== undefined && lastChange(entity) <= at
}

/** The later deletion counts. Gives back the same object when nothing is new. */
function mergeDeleted(a: Record<Id, Time>, b: Record<Id, Time>): Record<Id, Time> {
  let merged = a
  for (const [id, at] of Object.entries(b)) {
    if ((merged[id] ?? -1) >= at) continue
    if (merged === a) merged = { ...a }
    merged[id] = at
  }
  return merged
}

/** Merges the entities of one kind, and leaves out what is deleted. */
function mergeCollection<E extends Entity>(a: Record<Id, E>, b: Record<Id, E>, deleted: Record<Id, Time>): Record<Id, E> {
  const merged: Record<Id, E> = {}
  let same = true
  for (const id of new Set([...Object.keys(a), ...Object.keys(b)])) {
    const mine = a[id]
    const theirs = b[id]
    const entity = mine && theirs ? mergeEntity(mine, theirs) : (mine ?? theirs)!
    if (!isDeleted(entity, deleted)) merged[id] = entity
    if (merged[id] !== mine) same = false
  }
  // An unchanged collection stays the same object, so that nothing is drawn again.
  return same ? a : merged
}

/** Takes each field from the side that changed it last. */
function mergeEntity<E extends Entity>(a: E, b: E): E {
  if (a === b) return a
  if (a.createdAt !== b.createdAt) {
    // The app never does this, but a file from a script can.
    const createdAt = Math.min(a.createdAt, b.createdAt)
    return mergeEntity(withCreatedAt(a, createdAt), withCreatedAt(b, createdAt))
  }
  let merged = a
  for (const field of contentFields(b)) {
    const mine = fieldTime(a, field)
    const theirs = fieldTime(b, field)
    if (theirs < mine) continue
    const takeValue = !sameValue(a[field], b[field]) && (theirs > mine || winsTie(b[field], a[field]))
    if (takeValue) merged = { ...merged, [field]: b[field] }
    if (theirs > mine) merged = { ...merged, changed: { ...merged.changed, [field]: theirs } }
  }
  return merged
}

/**
 * The same entity with an earlier creation. The time of each field is written down first, because it would move with
 * it.
 */
function withCreatedAt<E extends Entity>(entity: E, createdAt: Time): E {
  if (entity.createdAt === createdAt) return entity
  return { ...entity, createdAt, changed: Object.fromEntries(contentFields(entity).map((field) => [field, fieldTime(entity, field)])) }
}

/**
 * Two changes in the same millisecond: any rule will do, as long as both sides choose the same value. Of two lists the
 * longer one wins, because repair() takes deleted people and labels out of a list without a new time. When the other side
 * kept the person, the task keeps them too.
 */
function winsTie(a: unknown, b: unknown): boolean {
  if (Array.isArray(a) && Array.isArray(b) && a.length !== b.length) return a.length > b.length
  return JSON.stringify(a) > JSON.stringify(b)
}

/** The same id in every copy, so that two copies that both lost all columns get one new column and not two. */
const RESCUE_COLUMN_ID = '00000000-0000-4000-8000-000000000000'

/**
 * Two valid copies can merge into something that no one made: one person deletes a column while another adds a task to it.
 * Nothing is lost then. The task goes to the first column, as if it had been moved right after the deletion: that wins
 * against older copies and loses against a later move. What belongs to a missing task is left out.
 */
export function repair(board: Board): Board {
  let { columns } = board
  if (Object.keys(columns).length === 0) {
    const column: Column = {
      id: RESCUE_COLUMN_ID, createdAt: 0, changed: {}, name: 'To do', stage: 'waiting', limit: null, order: 0,
    }
    columns = { [column.id]: column }
  }
  const firstColumn = Object.values(columns).reduce((first, column) =>
    column.order < first.order || (column.order === first.order && column.id < first.id) ? column : first)

  const tasks = mapEntities(board.tasks, (task) => {
    const assigneeIds = keepKnown(task.assigneeIds, board.people)
    const labelIds = keepKnown(task.labelIds, board.labels)
    const known = assigneeIds === task.assigneeIds && labelIds === task.labelIds ? task : { ...task, assigneeIds, labelIds }
    return columns[task.columnId] ? known : patch(known, { columnId: firstColumn.id }, (board.deleted[task.columnId] ?? 0) + 1)
  })
  const ofTask = <E extends Entity & { taskId: Id }>(entity: E) => (tasks[entity.taskId] ? entity : null)
  const isThread = (comment: Comment | undefined) => comment?.parentId === null && tasks[comment.taskId]

  return {
    ...board,
    columns,
    tasks,
    checklist: mapEntities(board.checklist, ofTask),
    moves: mapEntities(board.moves, ofTask),
    comments: mapEntities(board.comments, (comment) =>
      comment.parentId && !isThread(board.comments[comment.parentId]) ? null : ofTask(comment)),
  }
}

/** The ids that still exist. */
function keepKnown(ids: Id[], known: Record<Id, Entity>): Id[] {
  return ids.every((id) => known[id]) ? ids : ids.filter((id) => known[id])
}

/** Changes each entity, or takes it out where `change` returns null. */
function mapEntities<E extends Entity>(entities: Record<Id, E>, change: (entity: E) => E | null): Record<Id, E> {
  const mapped: Record<Id, E> = {}
  let same = true
  for (const entity of Object.values(entities)) {
    const next = change(entity)
    if (next) mapped[entity.id] = next
    if (next !== entity) same = false
  }
  return same ? entities : mapped
}

/**
 * Applies what changed between two states to the current one. Undo is this with the states swapped: it takes back the
 * fields of one step, and leaves alone every field that was changed again since then, in another tab or by a file.
 */
export function applyDifference(current: Board, from: Board, to: Board, now: Time): Board {
  const next: Board = { ...current, deleted: { ...current.deleted } }
  next.info = applyEntityDifference(current.info, from.info, to.info, now)
  for (const name of COLLECTIONS) {
    const before = from[name] as Record<Id, Entity>
    const after = to[name] as Record<Id, Entity>
    if (before === after) continue
    const entities = { ...current[name] } as Record<Id, Entity>
    for (const id of new Set([...Object.keys(before), ...Object.keys(after)])) {
      const old = before[id]
      const wanted = after[id]
      const present = entities[id]
      if (old === wanted) continue
      if (!wanted) {
        // What belongs to a deleted task or comment goes with it, in repair(). A deletion of its own would keep it away when
        // the task comes back, because someone else has changed it.
        if (!present || goesWithOwner(present, to)) continue
        next.deleted[id] = Math.max(now, lastChange(present))
        delete entities[id]
      } else if (!old) {
        // It can be back already, from a colleague who changed it. Then theirs is the newer one.
        if (present) continue
        // It comes back after a deletion, so all its fields have to be newer than that, and than before.
        const at = Math.max(now, (next.deleted[id] ?? 0) + 1, lastChange(wanted) + 1)
        entities[id] = { ...wanted, changed: Object.fromEntries(contentFields(wanted).map((field) => [field, at])) }
      } else if (present) {
        entities[id] = applyEntityDifference(present, old, wanted, now)
      }
    }
    Object.assign(next, { [name]: entities })
  }
  return repair(next)
}

/** Whether something is gone because its task, or the comment that it answers, is gone in that board. */
function goesWithOwner(entity: Entity & { taskId?: Id; parentId?: Id | null }, board: Board): boolean {
  return (entity.taskId !== undefined && !board.tasks[entity.taskId]) || (!!entity.parentId && !board.comments[entity.parentId])
}

/** Sets the fields that differ between `from` and `to`, unless the current value is no longer the one of `from`. */
function applyEntityDifference<E extends Entity>(current: E, from: E, to: E, now: Time): E {
  const changes: Record<string, unknown> = {}
  for (const field of contentFields(to)) {
    if (!sameValue(from[field], to[field]) && sameValue(current[field], from[field])) changes[field] = to[field]
  }
  return patch(current, changes as Partial<Omit<E, keyof Entity>>, now)
}

/** How many tasks a merge touches. */
export interface MergeSummary {
  added: number
  changed: number
  removed: number
  /** Whether the name of the board, its columns, people or labels change. */
  settings: boolean
}

/** What a merge does, for the question before an import. A new comment or list item is a change of its task. */
export function summarizeTasks(before: Board, after: Board): MergeSummary {
  const touched = new Set<Id>()
  for (const name of ['checklist', 'comments'] as const) {
    for (const id of new Set([...Object.keys(before[name]), ...Object.keys(after[name])])) {
      const old = before[name][id]
      const now = after[name][id]
      if (!old || !now || !sameContent(old, now)) touched.add((now ?? old)!.taskId)
    }
  }
  // A task that went away and came back looks the same, but its history does not.
  for (const move of Object.values(after.moves)) if (!before.moves[move.id]) touched.add(move.taskId)
  const summary: MergeSummary = { added: 0, changed: 0, removed: 0, settings: settingsDiffer(before, after) }
  for (const id of new Set([...Object.keys(before.tasks), ...Object.keys(after.tasks)])) {
    const old = before.tasks[id]
    const now = after.tasks[id]
    if (!old) summary.added++
    else if (!now) summary.removed++
    else if (touched.has(id) || !sameContent(old, now)) summary.changed++
  }
  return summary
}

/** Whether anything besides the tasks is different. */
function settingsDiffer(before: Board, after: Board): boolean {
  return !sameContent(before.info, after.info) || (['columns', 'people', 'labels'] as const).some((name) => {
    const old = before[name] as Record<Id, Entity>
    const now = after[name] as Record<Id, Entity>
    return Object.keys(old).length !== Object.keys(now).length
      || Object.values(now).some((entity) => !old[entity.id] || !sameContent(old[entity.id]!, entity))
  })
}

/** Whether two versions of an entity look the same to the user. The times do not count. */
function sameContent<E extends Entity>(a: E, b: E): boolean {
  return a === b || contentFields(a).every((field) => sameValue(a[field], b[field]))
}
