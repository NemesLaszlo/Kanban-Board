import { applyDifference, mergeBoards } from '../domain/merge.ts'
import type { Board, Id, Time } from '../domain/model.ts'
import { loadBoard, onOtherTabChange, saveBoard } from './database.ts'

export interface SessionState {
  status: 'loading' | 'ready' | 'missing' | 'failed'
  board: Board | null
  /** The last change is not stored: the browser refused it. */
  saveFailed: boolean
  canUndo: boolean
  canRedo: boolean
}

interface Step {
  before: Board
  after: Board
}

const MAX_STEPS = 100

/** One open board: its state, its history for undo, and its way to the database. */
export class BoardSession {
  readonly id: Id
  #state: SessionState = { status: 'loading', board: null, saveFailed: false, canUndo: false, canRedo: false }
  #listeners = new Set<() => void>()
  #undo: Step[] = []
  #redo: Step[] = []
  #saving = false
  #unsaved = false
  #stopListening = () => {}

  constructor(id: Id) {
    this.id = id
  }

  getState = (): SessionState => this.#state

  subscribe = (listener: () => void): (() => void) => {
    this.#listeners.add(listener)
    return () => this.#listeners.delete(listener)
  }

  open(): void {
    this.#stopListening = onOtherTabChange((id) => {
      if (id === this.id) void this.#load()
    })
    void this.#load()
  }

  close(): void {
    this.#stopListening()
  }

  apply = (operation: (board: Board, now: Time) => Board): void => {
    const before = this.#state.board
    if (!before) return
    const after = operation(before, Date.now())
    if (after === before) return
    this.#undo = [...this.#undo.slice(1 - MAX_STEPS), { before, after }]
    this.#redo = []
    this.#show(after)
  }

  undo = (): void => {
    const step = this.#undo.pop()
    if (!step || !this.#state.board) return
    this.#redo.push(step)
    this.#show(applyDifference(this.#state.board, step.after, step.before, Date.now()))
  }

  redo = (): void => {
    const step = this.#redo.pop()
    if (!step || !this.#state.board) return
    this.#undo.push(step)
    this.#show(applyDifference(this.#state.board, step.before, step.after, Date.now()))
  }

  retrySave = (): void => {
    this.#unsaved = true
    void this.#save()
  }

  #show(board: Board): void {
    this.#set({ board })
    this.#unsaved = true
    void this.#save()
  }

  #set(changes: Partial<SessionState>): void {
    this.#state = { ...this.#state, ...changes, canUndo: this.#undo.length > 0, canRedo: this.#redo.length > 0 }
    for (const listener of this.#listeners) listener()
  }

  async #load(): Promise<void> {
    try {
      const stored = await loadBoard(this.id)
      if (!stored) return this.#set({ status: 'missing', board: null })
      const { board } = this.#state
      this.#set({ status: 'ready', board: board ? mergeBoards(board, stored) : stored })
    } catch {
      if (!this.#state.board) this.#set({ status: 'failed' })
    }
  }

  /** One save at a time. Changes that arrive during a save go out together in the next one. */
  async #save(): Promise<void> {
    if (this.#saving) return
    this.#saving = true
    try {
      while (this.#unsaved && this.#state.board) {
        this.#unsaved = false
        const stored = await saveBoard(this.#state.board)
        if (!stored) return this.#set({ status: 'missing', board: null })
        this.#set({ board: mergeBoards(this.#state.board, stored), saveFailed: false })
      }
    } catch {
      this.#set({ saveFailed: true })
    } finally {
      this.#saving = false
    }
  }
}
