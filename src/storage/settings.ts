/** The settings of this browser, in localStorage. public/theme.js reads the theme from there as well. */

import { useSyncExternalStore } from 'react'
import type { Id, Time } from '../domain/model.ts'

/** What belongs to this browser and not to a board. It is never exported. */
export interface Settings {
  theme: 'system' | 'light' | 'dark'
  /** Which person of a board is the one who sits here. */
  me: Record<Id, Id>
  lastBackup: Time | null
}

/** This is where the settings are, so the name stays. */
const KEY = 'kanban-board.settings'
const DEFAULTS: Settings = { theme: 'system', me: {}, lastBackup: null }

/** The settings in use. They are read once, and again when another tab changes them. */
let current = parseSettings(stored())
const listeners = new Set<() => void>()

function stored(): string | null {
  try {
    return localStorage.getItem(KEY)
  } catch {
    // The browser can forbid it.
    return null
  }
}

/**
 * Reads stored settings. A missing or wrong value gets its default, so that a broken one cannot stop the app. The ids
 * in `me` are not checked: BoardPage looks whether that person exists.
 */
export function parseSettings(text: string | null): Settings {
  try {
    const { theme, me, lastBackup } = JSON.parse(text ?? '{}') as Partial<Settings>
    return {
      theme: theme === 'light' || theme === 'dark' ? theme : DEFAULTS.theme,
      me: me && typeof me === 'object' ? me : DEFAULTS.me,
      lastBackup: typeof lastBackup === 'number' ? lastBackup : DEFAULTS.lastBackup,
    }
  } catch {
    return DEFAULTS
  }
}

function notify(): void {
  for (const listener of listeners) listener()
}

if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    // The key is null when everything was cleared.
    if (event.key !== KEY && event.key !== null) return
    current = parseSettings(stored())
    notify()
  })
}

/** Changes some of the settings and stores all of them. */
export function changeSettings(changes: Partial<Settings>): void {
  current = { ...current, ...changes }
  try {
    localStorage.setItem(KEY, JSON.stringify(current))
  } catch {
    // The setting holds until the page is closed.
  }
  notify()
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** The settings. The component is drawn again when they change, here or in another tab. */
export function useSettings(): Settings {
  return useSyncExternalStore(subscribe, () => current)
}

/** The person who sits here, on this board. The person may be deleted by now. */
export function useMe(boardId: Id): Id | null {
  return useSettings().me[boardId] ?? null
}

/** Remembers who sits here, for this board only. */
export function setMe(boardId: Id, personId: Id): void {
  changeSettings({ me: { ...current.me, [boardId]: personId } })
}
