import { applyDifference, mergeBoards } from '../domain/merge.ts'
import type { Board, Id, Time } from '../domain/model.ts'
import { loadBoard, onOtherTabChange, saveBoard } from './database.ts'

/** What a component sees of an open board. */
export interface SessionState {
  status: 'loading' | 'ready' | 'missing' | 'failed'
  board: Board | null
  /** The last change is not stored: the browser refused it. */
  saveFailed: boolean
  canUndo: boolean
  canRedo: boolean
}

/** The board before and after one change. Undo applies the difference between the two, see applyDifference(). */
interface Step {
  before: Board
  after: Board
}

/** How many changes can be undone. */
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
  #waiting: (() => void)[] = []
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

  /**
   * Makes a change with one of the functions from src/domain/operations.ts. It is shown at once, and saved after that.
   */
  apply = (operation: (board: Board, now: Time) => Board): void => {
    const before = this.#state.board
    if (!before) return
    const after = operation(before, Date.now())
    if (after === before) return
    this.#undo = [...this.#undo.slice(1 - MAX_STEPS), { before, after }]
    this.#redo = []
    this.#show(after)
  }

  /** Takes back the last change of this tab, and only that. What came from other tabs in the meantime stays. */
  undo = (): void => {
    const step = this.#undo.pop()
    if (!step || !this.#state.board) return
    this.#redo.push(step)
    this.#show(applyDifference(this.#state.board, step.after, step.before, Date.now()))
  }

  /** Makes the change again that was just undone. */
  redo = (): void => {
    const step = this.#redo.pop()
    if (!step || !this.#state.board) return
    this.#undo.push(step)
    this.#show(applyDifference(this.#state.board, step.before, step.after, Date.now()))
  }

  /** For the user, after the browser has refused to save. */
  retrySave = (): void => {
    this.#unsaved = true
    void this.#save()
  }

  /** Waits for a save that is running. False when the last change is not stored, so the page must not be closed. */
  whenSaved = async (): Promise<boolean> => {
    if (this.#saving) await new Promise<void>((resolve) => this.#waiting.push(resolve))
    return !this.#state.saveFailed
  }

  /** Shows a new board and saves it. */
  #show(board: Board): void {
    this.#set({ board })
    this.#unsaved = true
    void this.#save()
  }

  /** Every change of the state goes through here, so that React hears of it. */
  #set(changes: Partial<SessionState>): void {
    this.#state = { ...this.#state, ...changes, canUndo: this.#undo.length > 0, canRedo: this.#redo.length > 0 }
    for (const listener of this.#listeners) listener()
  }

  /**
   * Reads the board, at first and when another tab has changed it. What is not saved yet is merged in, unless the board
   * was deleted.
   */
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
      for (const resolve of this.#waiting.splice(0)) resolve()
    }
  }
}
