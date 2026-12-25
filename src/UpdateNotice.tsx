import { useEffect, useRef, useState } from 'react'
import { Button } from './ui/controls.tsx'

/** Installs the service worker, and offers a reload when a new version is ready. */
export function UpdateNotice() {
  const [reload, setReload] = useState<{ run: () => void } | null>(null)
  const clicked = useRef(false)

  useEffect(() => {
    if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return
    // On the first visit there is nothing to update, and the first worker just takes over.
    const hadWorker = navigator.serviceWorker.controller !== null
    const onChange = () => {
      if (!hadWorker) return
      if (clicked.current) window.location.reload()
      // The user clicked in another tab. A reload here could interrupt them, so this tab asks again.
      else setReload({ run: () => window.location.reload() })
    }
    navigator.serviceWorker.addEventListener('controllerchange', onChange)
    navigator.serviceWorker.register('./sw.js').then((registration) => {
      const offer = () => {
        const { waiting } = registration
        if (hadWorker && waiting) setReload({ run: () => { clicked.current = true; waiting.postMessage('activate') } })
      }
      offer()
      registration.addEventListener('updatefound', () => registration.installing?.addEventListener('statechange', offer))
    }, () => {
      // Without a service worker the app works as well, only not offline.
    })
    return () => navigator.serviceWorker.removeEventListener('controllerchange', onChange)
  }, [])

  if (!reload) return null
  return (
    <div role="status" className="fixed right-4 bottom-4 left-4 z-20 flex items-center gap-3 rounded-md border border-line bg-surface p-3 shadow-lg sm:left-auto">
      <p className="flex-1 text-sm">A new version is ready.</p>
      <Button onClick={() => setReload(null)} look="quiet">Later</Button>
      <Button onClick={reload.run} look="primary">Reload</Button>
    </div>
  )
}
