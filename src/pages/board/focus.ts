/** Where the focus goes on the board page. Without this, people who work with the keyboard would lose their place. */

import { useEffect, useRef } from 'react'
import type { Id } from '../../domain/model.ts'
import { newTaskElementId } from './cards.ts'

/** Opens the field for a new task in a column, or goes to it when it is open. */
export function startNewTask(columnId: Id): void {
  const element = document.getElementById(newTaskElementId(columnId))
  // Either the button that opens the field, or the field with a text in it.
  if (element instanceof HTMLButtonElement) element.click()
  else element?.focus()
}

/**
 * When a task closes, the browser gives the focus back to its card. When that is gone, or new in another column, this
 * finds the next best.
 */
export function useFocusAfterTask(taskId: Id | null, columnId: Id | undefined): void {
  const last = useRef<{ taskId: Id; columnId: Id } | null>(null)
  useEffect(() => {
    if (taskId) {
      if (columnId) last.current = { taskId, columnId }
      return
    }
    if (!last.current) return
    const { taskId: closed, columnId: lane } = last.current
    last.current = null
    if (document.activeElement !== document.body) return
    const card = document.getElementById(`task-${closed}`) ?? document.querySelector<HTMLElement>(`#column-${lane} [data-testid="card"]`)
    ;(card ?? document.getElementById(newTaskElementId(lane)))?.focus()
  }, [taskId, columnId])
}
