import { useEffect, useState, useSyncExternalStore } from 'react'
import type { Id } from '../domain/model.ts'
import { BoardSession, type SessionState } from './session.ts'

export function useSession(boardId: Id): [SessionState, BoardSession] {
  const [session] = useState(() => new BoardSession(boardId))
  useEffect(() => {
    session.open()
    return () => session.close()
  }, [session])
  return [useSyncExternalStore(session.subscribe, session.getState), session]
}
