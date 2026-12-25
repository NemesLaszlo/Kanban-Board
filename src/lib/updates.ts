/**
 * Brings people the newest version of the app.
 *
 * The service worker (src/service-worker.js) answers from its cache, so a page always starts with the version that this
 * browser has. The browser loads a new version in the background, and its worker then waits. It takes over
 *
 * - by itself when a page opens, because nobody has started to work there yet;
 * - in a page that is already open, only when the user agrees (src/ui/UpdateNotice.tsx).
 */

import { useSyncExternalStore } from 'react'

const HOUR = 60 * 60_000

/** Starts the new version. Null while there is none. */
let start: (() => void) | null = null
const listeners = new Set<() => void>()

function offer(next: (() => void) | null): void {
  start = next
  for (const listener of listeners) listener()
}

type Guard = () => Promise<boolean>
const guards = new Set<Guard>()

/**
 * Asks the guard before a reload that the user wants. There is none when it answers false. Returns a function that ends
 * this.
 */
export function beforeUpdate(guard: Guard): () => void {
  guards.add(guard)
  return () => guards.delete(guard)
}

/** Whether everything is saved, so that a reload loses nothing. */
async function allSaved(): Promise<boolean> {
  // A field saves when the focus leaves it. On a phone, a tap on a button does not take the focus away.
  if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
  return (await Promise.all([...guards].map((guard) => guard()))).every(Boolean)
}

/** Installs the service worker and looks for new versions from then on. Called once, when the app starts. */
export function watchForUpdates(): void {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return
  const { serviceWorker } = navigator
  // On the first visit there is no worker, and the first one just takes over. Only a change from one to the next is an update.
  let hasWorker = serviceWorker.controller !== null
  let reloadHere = false

  serviceWorker.addEventListener('controllerchange', () => {
    if (!hasWorker) {
      hasWorker = true
      reloadHere = false
    } else if (reloadHere) window.location.reload()
    // Another tab has started the new version. A reload here could interrupt someone, so this tab asks.
    else offer(async () => {
      if (await allSaved()) window.location.reload()
    })
  })

  serviceWorker.register('./sw.js').then((registration) => {
    // After a hard reload, the page is not connected to the worker that is there.
    hasWorker ||= registration.active !== null
    // The worker is looked up again on each call: a still newer one can have taken its place since the offer.
    const activate = () => {
      reloadHere = true
      registration.waiting?.postMessage('activate')
    }
    const onStateChange = () => {
      if (hasWorker && registration.waiting) offer(async () => {
        if (await allSaved()) activate()
      })
    }
    const follow = () => registration.installing?.addEventListener('statechange', onStateChange)

    if (registration.waiting) {
      activate()
      // It can take a while on a slow network. Someone who has begun to work by then is asked, like in any open page.
      for (const name of ['pointerdown', 'keydown']) {
        window.addEventListener(name, () => { reloadHere = false }, { capture: true, once: true })
      }
    }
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

/** Starts the new version. Null when there is nothing to offer: no new version, or the user chose Later. */
export function useUpdate(): (() => void) | null {
  return useSyncExternalStore((listener) => {
    listeners.add(listener)
    return () => listeners.delete(listener)
  }, () => start)
}
