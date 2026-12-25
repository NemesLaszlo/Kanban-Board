/** What every part of the board page can use without getting it through its parents. BoardPage.tsx fills it. */

import { createContext, useContext, type ReactNode } from 'react'
import type { Board, Id, Time } from '../../domain/model.ts'

export interface BoardContextValue {
  board: Board
  /** Changes the board. The change can be undone, and is saved at once. */
  apply: (operation: (board: Board, now: Time) => Board) => void
  /** The person who sits here, if they said who they are. */
  me: Id | null
  now: Time
  /** Shows a short message with an offer to undo the last change. */
  notify: (message: string) => void
  /** That message. A dialog that stays open shows it itself, because nothing behind it can be clicked. */
  notice: ReactNode
}

export const BoardContext = createContext<BoardContextValue | null>(null)

/** The open board and the ways to change it. */
export function useBoard(): BoardContextValue {
  const value = useContext(BoardContext)
  if (!value) throw new Error('useBoard needs a BoardContext around it')
  return value
}
