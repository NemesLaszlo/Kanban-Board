import { useEffect, useId, useLayoutEffect, useRef, type ReactNode } from 'react'
import { X } from 'lucide-react'
import { Button, IconButton } from './controls.tsx'
import { UpdateNotice } from './UpdateNotice.tsx'

interface DialogProps {
  title: string
  onClose: () => void
  children: ReactNode
  wide?: boolean
  /** Shown in place of the title, which stays the name for screen readers. */
  heading?: ReactNode
}

/** The browser's own dialog: it keeps the focus inside, closes with Escape and gives the focus back. */
export function Dialog({ title, onClose, children, wide = false, heading }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  // A layout effect, because the browser gives the focus back only while the dialog is still in the page.
  useLayoutEffect(() => {
    const dialog = ref.current!
    if (!dialog.open) {
      dialog.showModal()
      // Not the first field, as the browser would do: on a phone that opens the keyboard over the content.
      ;(dialog.querySelector<HTMLElement>('[data-autofocus]') ?? dialog).focus()
    }
    return () => dialog.close()
  }, [])
  // The button that had the focus can be gone, for example with the person that it removed. Not at once: a field that
  // saves when it is left draws the dialog while the focus is on its way to the next field, and nothing has it then.
  useEffect(() => {
    const timer = setTimeout(() => {
      if (document.activeElement === document.body) ref.current?.focus()
    })
    return () => clearTimeout(timer)
  })
  return (
    <dialog
      ref={ref} tabIndex={-1} {...(heading ? { 'aria-label': title } : { 'aria-labelledby': titleId })}
      onCancel={(event) => {
        // The cancel event of a file field inside also comes here.
        if (event.target !== event.currentTarget) return
        event.preventDefault()
        onClose()
      }}
      onMouseDown={(event) => {
        // This press closes the open list or calendar.
        if (event.currentTarget.querySelector(':popover-open')) return
        // The backdrop belongs to the dialog, and so do its scrollbar and its empty parts. Only the backdrop is outside.
        const box = event.currentTarget.getBoundingClientRect()
        const inside = event.clientX >= box.left && event.clientX <= box.right && event.clientY >= box.top && event.clientY <= box.bottom
        if (event.target === event.currentTarget && !inside) onClose()
      }}
      className={`m-auto max-h-dvh w-full outline-none overflow-y-auto overscroll-contain bg-surface text-ink backdrop:bg-black/45 max-sm:h-dvh max-sm:max-w-none
        sm:max-h-[calc(100dvh-3rem)] sm:rounded-lg ${wide ? 'sm:max-w-4xl' : 'sm:max-w-lg'}`}
    >
      <div className="flex items-start gap-3 px-5 pt-4">
        {heading
          ? <div className="min-w-0 flex-1">{heading}</div>
          : <h2 id={titleId} className="min-w-0 flex-1 py-1 text-lg font-semibold [overflow-wrap:anywhere]">{title}</h2>}
        <IconButton icon={X} label="Close" onClick={onClose} />
      </div>
      <div className="px-5 pt-3 pb-5">{children}</div>
      {/* The one of the page is behind the dialog. */}
      <UpdateNotice />
    </dialog>
  )
}

/** The buttons at the end of a dialog. */
export function DialogActions({ children }: { children: ReactNode }) {
  return <div className="mt-5 flex flex-wrap justify-end gap-2">{children}</div>
}

interface ConfirmProps {
  title: string
  children: ReactNode
  action: string
  onConfirm: () => void
  onClose: () => void
}

/** A question before something that is hard to take back. */
export function ConfirmDialog({ title, children, action, onConfirm, onClose }: ConfirmProps) {
  return (
    <Dialog title={title} onClose={onClose}>
      {children}
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button look="danger" onClick={() => { onConfirm(); onClose() }}>{action}</Button>
      </DialogActions>
    </Dialog>
  )
}
