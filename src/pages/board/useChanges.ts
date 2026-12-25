import { useCallback, useEffect, useState } from 'react'
import type { Board, Time } from '../../domain/model.ts'
import type { BoardSession } from '../../storage/session.ts'

interface Changes {
  /** The message to show, or null. */
  message: string | null
  notify: (text: string) => void
  apply: (operation: (board: Board, now: Time) => Board) => void
  undo: () => void
  redo: () => void
}

const SHOWN_FOR = 8000

/**
 * Everything that changes the open board, together with the short message about it. The undo in a message belongs to the
 * change it speaks of, so the next change takes the message away.
 */
export function useChanges(session: BoardSession): Changes {
  // An object, so that the same text twice is a new message with its full time.
  const [message, setMessage] = useState<{ text: string } | null>(null)

  useEffect(() => {
    if (!message) return
    const timer = setTimeout(() => setMessage(null), SHOWN_FOR)
    return () => clearTimeout(timer)
  }, [message])

  const notify = useCallback((text: string) => setMessage({ text }), [])
  const apply = useCallback<Changes['apply']>((operation) => {
    setMessage(null)
    session.apply(operation)
  }, [session])
  const undo = useCallback(() => {
    setMessage(null)
    session.undo()
  }, [session])
  const redo = useCallback(() => {
    setMessage(null)
    session.redo()
  }, [session])

  return { message: message?.text ?? null, notify, apply, undo, redo }
}
