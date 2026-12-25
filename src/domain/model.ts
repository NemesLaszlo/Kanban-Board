/**
 * The data of a board. Everything that people edit is an entity with a creation time and a time for each changed
 * field. Those times are what lets two copies of a board be merged (see merge.ts).
 */

export type Id = string

/** Milliseconds since 1970, as in Date.now(). */
export type Time = number

export interface Entity {
  id: Id
  createdAt: Time
  /** When each field was last changed. A field that is missing here has not changed since createdAt. */
  changed: Record<string, Time>
}

/** What a column means for the flow of work. The numbers on the flow page are based on it. */
export type Stage = 'waiting' | 'active' | 'done'

export type Priority = 'low' | 'normal' | 'high'

/** The name and the description of the board itself. An entity of its own, so that they merge like everything else. */
interface BoardInfo extends Entity {
  name: string
  description: string
}

export interface Column extends Entity {
  name: string
  stage: Stage
  /** The most tasks that should be in the column at once. */
  limit: number | null
  order: number
}

export interface Task extends Entity {
  title: string
  description: string
  columnId: Id
  order: number
  priority: Priority
  /** A calendar day, as YYYY-MM-DD, without a time zone. */
  due: string | null
  assigneeIds: Id[]
  labelIds: Id[]
  archivedAt: Time | null
}

export interface Person extends Entity {
  name: string
}

export interface Label extends Entity {
  name: string
  color: LabelColor
}

export interface ChecklistItem extends Entity {
  taskId: Id
  text: string
  done: boolean
  order: number
}

export interface Comment extends Entity {
  taskId: Id
  /** The comment that this one answers. Answers are one level deep. */
  parentId: Id | null
  authorId: Id | null
  text: string
}

/** A task entered a column. Moves are only added, never edited: they are the history of the board. */
interface Move extends Entity {
  taskId: Id
  columnId: Id
  personId: Id | null
}

/** The names of the colors, as they are in files. What they look like is in src/ui/controls.tsx. */
export const LABEL_COLORS = ['blue', 'orange', 'aqua', 'yellow', 'pink', 'green', 'violet', 'red'] as const
export type LabelColor = (typeof LABEL_COLORS)[number]

/** The entities of a board, each kind by id. They refer to each other only by id, which keeps a merge simple. */
export interface Collections {
  columns: Record<Id, Column>
  tasks: Record<Id, Task>
  people: Record<Id, Person>
  labels: Record<Id, Label>
  checklist: Record<Id, ChecklistItem>
  comments: Record<Id, Comment>
  moves: Record<Id, Move>
}

/** The names of the collections, for code that treats all of them alike, such as the merge. */
export const COLLECTIONS = ['columns', 'tasks', 'people', 'labels', 'checklist', 'comments', 'moves'] as const satisfies readonly (keyof Collections)[]
export type CollectionName = (typeof COLLECTIONS)[number]

export interface Board extends Collections {
  id: Id
  info: BoardInfo
  /** What was deleted, and when. Without it, a merge would bring deleted things back. */
  deleted: Record<Id, Time>
}

/** Ids are random, because two people can add things to their copies without knowing of each other. */
export function newId(): Id {
  return crypto.randomUUID()
}
