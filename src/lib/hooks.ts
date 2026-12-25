/** Small hooks that belong to no page. */

import { useEffect, useRef, useState } from 'react'
import type { Time } from '../domain/model.ts'

/** The current time, new every minute, so that a board left open over night knows what is overdue. */
export function useNow(): Time {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 60_000)
    return () => clearInterval(timer)
  }, [])
  return now
}

/** Sets the title of the browser tab: this text, then the name of the app. */
export function useTitle(title: string): void {
  useEffect(() => {
    document.title = title ? `${title} · Kanban Board` : 'Kanban Board'
  }, [title])
}

/** The width of an element, for charts. */
export function useWidth<T extends HTMLElement>(): [React.RefObject<T | null>, number] {
  const ref = useRef<T>(null)
  const [width, setWidth] = useState(0)
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setWidth(entry!.contentRect.width))
    observer.observe(ref.current!)
    return () => observer.disconnect()
  }, [])
  return [ref, width]
}

/** `ctrl` is also the Cmd key of a Mac. */
export interface Shortcut {
  key: string
  ctrl?: boolean
  shift?: boolean
  run: () => void
}

/** Single keys do nothing while someone types or a dialog is open. */
export function useShortcuts(shortcuts: Shortcut[]): void {
  const latest = useRef(shortcuts)
  useEffect(() => {
    latest.current = shortcuts
  })
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement
      if (target.closest('input, textarea, [contenteditable]') || document.querySelector('dialog[open]')) return
      if (event.altKey || event.defaultPrevented) return
      const ctrl = event.ctrlKey || event.metaKey
      const match = latest.current.find((shortcut) =>
        shortcut.key === event.key.toLowerCase() && !!shortcut.ctrl === ctrl && (!ctrl || !!shortcut.shift === event.shiftKey))
      if (!match) return
      event.preventDefault()
      match.run()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])
}
