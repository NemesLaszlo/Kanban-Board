/**
 * The boards in IndexedDB. One record holds a whole board. A save merges with what is stored, so that changes from two
 * tabs both stay, and for the same field the later one wins. Every write tells the other tabs.
 */

import { openDB, type DBSchema, type IDBPDatabase } from 'idb'
import { mergeBoards } from '../domain/merge.ts'
import type { Board, Id } from '../domain/model.ts'

interface Schema extends DBSchema {
  boards: { key: Id; value: Board }
}

/** This is where the boards of the users are. A new name would lose them, and a new version needs an upgrade below. */
const NAME = 'kanban-board'
const VERSION = 1

/** One connection for the app, opened when it is first needed. */
let connection: Promise<IDBPDatabase<Schema>> | null = null

function open(): Promise<IDBPDatabase<Schema>> {
  connection ??= openDB<Schema>(NAME, VERSION, {
    upgrade(db) {
      db.createObjectStore('boards', { keyPath: 'id' })
    },
    // A newer version of the app, in another tab, wants to change the database: let it.
    blocking(_current, _blocked, event) {
      ;(event.target as IDBDatabase).close()
      connection = null
    },
    terminated() {
      connection = null
    },
  }).catch((error: unknown) => {
    connection = null
    throw error
  })
  return connection
}

export async function loadBoards(): Promise<Board[]> {
  return (await open()).getAll('boards')
}

export async function loadBoard(id: Id): Promise<Board | undefined> {
  return (await open()).get('boards', id)
}

/** Stores new boards, or merges them into the ones with the same id. All of them, or none if something fails. */
export async function addBoards(boards: Board[]): Promise<void> {
  const tx = (await open()).transaction('boards', 'readwrite')
  try {
    for (const board of boards) {
      const stored = await tx.store.get(board.id)
      await tx.store.put(stored ? mergeBoards(stored, board) : board)
    }
  } catch (error) {
    // Without this, the browser would keep the boards before the one that failed.
    tx.done.catch(() => {})
    try {
      tx.abort()
    } catch {
      // It was aborted already.
    }
    throw error
  }
  await tx.done
  for (const board of boards) announce(board.id)
}

/**
 * Saves a change and returns what is stored now. Another tab may have saved in the meantime, so both are merged, in one
 * transaction. Returns null when the board was deleted: a save must not bring it back.
 */
export async function saveBoard(board: Board): Promise<Board | null> {
  const tx = (await open()).transaction('boards', 'readwrite')
  const stored = await tx.store.get(board.id)
  if (!stored) return null
  const merged = mergeBoards(board, stored)
  await tx.store.put(merged)
  await tx.done
  announce(board.id)
  return merged
}

/** Deletes a board for good. Other copies of it, in files or browsers, stay as they are. */
export async function deleteBoard(id: Id): Promise<void> {
  await (await open()).delete('boards', id)
  announce(id)
}

// Other tabs hear about every write, and load the board again.

const channel = typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel(NAME)
const listeners = new Set<(id: Id) => void>()

channel?.addEventListener('message', (event: MessageEvent<Id>) => {
  for (const listener of listeners) listener(event.data)
})

/** Tells the other tabs. A channel does not hear its own messages, so this tab gets none. */
function announce(id: Id): void {
  channel?.postMessage(id)
}

/**
 * Calls the listener with the id of a board that another tab has written or deleted. Returns a function that ends this.
 */
export function onOtherTabChange(listener: (id: Id) => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** Asks the browser not to clear the boards when the disk is full. It may say no. */
export async function keepStorage(): Promise<void> {
  try {
    await navigator.storage?.persist?.()
  } catch {
    // The boards are stored all the same.
  }
}
