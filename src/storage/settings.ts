import { useSyncExternalStore } from 'react'
import type { Id, Time } from '../domain/model.ts'

/** What belongs to this browser and not to a board. It is never exported. */
export interface Settings {
  theme: 'system' | 'light' | 'dark'
  /** Which person of a board is the one who sits here. */
  me: Record<Id, Id>
  lastBackup: Time | null
}

const KEY = 'kanban-board.settings'
const DEFAULTS: Settings = { theme: 'system', me: {}, lastBackup: null }

let current = read()
const listeners = new Set<() => void>()

function read(): Settings {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(KEY) ?? '{}')
    return { ...DEFAULTS, ...(stored as Partial<Settings>) }
  } catch {
    return DEFAULTS
  }
}

function notify(): void {
  for (const listener of listeners) listener()
}

if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    if (event.key !== KEY) return
    current = read()
    notify()
  })
}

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

export function useSettings(): Settings {
  return useSyncExternalStore(subscribe, () => current)
}

export function useMe(boardId: Id): Id | null {
  return useSettings().me[boardId] ?? null
}

export function setMe(boardId: Id, personId: Id): void {
  changeSettings({ me: { ...current.me, [boardId]: personId } })
}
