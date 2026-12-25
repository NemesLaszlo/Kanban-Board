import { useEffect, useState, useSyncExternalStore } from 'react'
import type { Id } from '../domain/model.ts'
import { BoardSession, type SessionState } from './session.ts'

/** Opens a board while the component is there. A component that shows another board needs another `key`. */
export function useSession(boardId: Id): [SessionState, BoardSession] {
  const [session] = useState(() => new BoardSession(boardId))
  useEffect(() => {
    session.open()
    return () => session.close()
  }, [session])
  return [useSyncExternalStore(session.subscribe, session.getState), session]
}
