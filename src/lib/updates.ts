import { useSyncExternalStore } from 'react'

/**
 * Brings people the newest version of the app.
 *
 * The service worker (src/service-worker.js) answers from its cache, so a page always starts with the version that this
 * browser has. The browser loads a new version in the background, and its worker then waits. It takes over
 *
 * - by itself when a page opens, because nobody has started to work there yet;
 * - in a page that is already open, only when the user agrees (src/ui/UpdateNotice.tsx).
 */

const HOUR = 60 * 60_000

/** Starts the new version. Null while there is none. */
let start: (() => void) | null = null
const listeners = new Set<() => void>()

function offer(next: (() => void) | null): void {
  start = next
  for (const listener of listeners) listener()
}

/** Installs the service worker and looks for new versions from then on. Called once, when the app starts. */
export function watchForUpdates(): void {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return
  const { serviceWorker } = navigator
  // The first worker of a new visitor just takes over. Only a change from one worker to the next is an update.
  let hasWorker = serviceWorker.controller !== null
  let reloadHere = false

  serviceWorker.addEventListener('controllerchange', () => {
    if (!hasWorker) {
      hasWorker = true
      reloadHere = false
    } else if (reloadHere) window.location.reload()
    // Another tab has started the new version. A reload here could interrupt someone, so this tab asks.
    else offer(() => window.location.reload())
  })

  serviceWorker.register('./sw.js').then((registration) => {
    // The worker is looked up again on each call: a still newer one can have taken its place since the offer.
    const activate = () => {
      reloadHere = true
      registration.waiting?.postMessage('activate')
    }
    const onStateChange = () => {
      if (hasWorker && registration.waiting) offer(activate)
    }
    const follow = () => registration.installing?.addEventListener('statechange', onStateChange)

    if (registration.waiting) activate()
    follow()
    registration.addEventListener('updatefound', follow)

    // Browsers look for a new version only when a page opens, and a board can stay open for days.
    const check = () => {
      // Fails without a network. The next look will find it.
      if (document.visibilityState === 'visible') registration.update().catch(() => {})
    }
    document.addEventListener('visibilitychange', check)
    setInterval(check, HOUR)
  }, () => {
    // Without a service worker the app works as well, only not offline.
  })
}

/** Hides the offer. The new version then starts when the app is opened the next time. */
export function postponeUpdate(): void {
  offer(null)
}

/** Starts the new version, or null when there is none to start. */
export function useUpdate(): (() => void) | null {
  return useSyncExternalStore((listener) => {
    listeners.add(listener)
    return () => listeners.delete(listener)
  }, () => start)
}
