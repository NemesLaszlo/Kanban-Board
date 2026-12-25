/**
 * Which page is open, and how to get to another one. There is no library for this, because there are only three pages.
 */

import { useSyncExternalStore } from 'react'
import type { Id } from '../domain/model.ts'

/**
 * Addresses are behind the #, because a static host such as GitHub Pages knows only the files it has.
 * An open task is a part of the address, so the back button closes it and a reload opens it again.
 */
export type Route =
  | { page: 'boards' }
  | { page: 'board'; boardId: Id; taskId: Id | null }
  | { page: 'flow'; boardId: Id }

/** Keeps out names such as "constructor", which every object has and which would look like a task. */
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/

/** An address that means nothing leads to the boards, and an unknown end after a board leads to that board. */
function parseRoute(hash: string): Route {
  const [root, boardId, page, taskId] = hash.replace(/^#?\/?/, '').split('/')
  if (root !== 'board' || !boardId) return { page: 'boards' }
  if (page === 'flow') return { page: 'flow', boardId }
  return { page: 'board', boardId, taskId: page === 'task' && taskId && UUID.test(taskId) ? taskId : null }
}

/** The addresses of the pages, for links and for navigate(). */
export const paths = {
  boards: '#/',
  board: (boardId: Id) => `#/board/${boardId}`,
  task: (boardId: Id, taskId: Id) => `#/board/${boardId}/task/${taskId}`,
  flow: (boardId: Id) => `#/board/${boardId}/flow`,
}

/** With `replace`, the back button does not lead to the address that was open before. */
export function navigate(path: string, { replace = false } = {}): void {
  if (replace) window.location.replace(path)
  else window.location.hash = path
}

/** Marks an entry of the history that was opened from its board, so that the entry before it is that board. */
const FROM_BOARD = 'from-board'

/** Opens a task over its board, in a way that closing it can undo. */
export function openTask(boardId: Id, taskId: Id): void {
  navigate(paths.task(boardId, taskId))
  window.history.replaceState(FROM_BOARD, '')
}

/** Goes back to the board, so that the back button does not open the task again. */
export function closeTask(boardId: Id): void {
  if (window.history.state !== FROM_BOARD) return navigate(paths.board(boardId), { replace: true })
  // Only once, even with a double click.
  window.history.replaceState(null, '')
  window.history.back()
}

function subscribe(listener: () => void): () => void {
  window.addEventListener('hashchange', listener)
  return () => window.removeEventListener('hashchange', listener)
}

/** The open page. The component is drawn again when the address changes. */
export function useRoute(): Route {
  return parseRoute(useSyncExternalStore(subscribe, () => window.location.hash))
}
