import { postponeUpdate, useUpdate } from '../lib/updates.ts'
import { Button } from './controls.tsx'

/**
 * Offers a new version of the app when there is one. Every Dialog has one of its own, because nothing behind an open dialog
 * can be clicked.
 */
export function UpdateNotice() {
  const start = useUpdate()
  if (!start) return null
  return (
    <div role="status" className="fixed right-4 bottom-4 left-4 z-20 flex items-center gap-3 rounded-md border border-line bg-surface p-3 shadow-lg sm:left-auto">
      <p className="flex-1 text-sm">A new version is ready.</p>
      <Button
        look="quiet"
        onClick={(event) => {
          // This button goes away. In a dialog, the focus has to stay inside.
          event.currentTarget.closest('dialog')?.focus()
          postponeUpdate()
        }}
      >
        Later
      </Button>
      <Button onClick={start} look="primary">Reload</Button>
    </div>
  )
}
