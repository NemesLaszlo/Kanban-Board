/**
 * Keeps texts that were typed but not saved. They are in sessionStorage: for this tab only, and gone when it is closed.
 */

import { useState } from 'react'

const PREFIX = 'kanban-board.draft.'

/**
 * The text that was typed under this key and never saved, or null. A copy of a board has the same tasks and comments, so
 * the key has to name the board as well.
 */
export function readDraft(key: string): string | null {
  try {
    return sessionStorage.getItem(PREFIX + key)
  } catch {
    return null
  }
}

/**
 * The text of a form that saves only with its button. What was typed is kept for this tab, so it is still there when the
 * form was closed in the middle of a sentence.
 */
export function useDraft(key: string | null, initial = ''): [text: string, setText: (text: string) => void] {
  const [text, setText] = useState(() => (key === null ? null : readDraft(key)) ?? initial)
  return [text, (next) => {
    setText(next)
    if (key === null) return
    try {
      if (next === initial) sessionStorage.removeItem(PREFIX + key)
      else sessionStorage.setItem(PREFIX + key, next)
    } catch {
      // The text is still in the form.
    }
  }]
}
