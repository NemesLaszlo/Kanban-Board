/**
 * Panels that open next to a button: menus, lists and the calendar. They use the popovers of the browser, which are
 * above everything, also above dialogs.
 */

import { useEffect, useRef, useState, type CSSProperties, type RefObject } from 'react'

/**
 * Where a panel goes: under its button or over it, on the side with more space. A panel that has to be seen whole gives
 * its height, and covers the button when neither side is enough.
 */
export function placeNextTo(button: HTMLElement, height = 0): CSSProperties {
  const box = button.getBoundingClientRect()
  const { clientWidth, clientHeight } = document.documentElement
  const below = clientHeight - box.bottom > Math.min(360, box.top)
  const left = box.left + box.width / 2 < clientWidth / 2
  const side = left ? { left: Math.max(8, box.left), right: 'auto' } : { right: Math.max(8, clientWidth - box.right), left: 'auto' }
  if (height > Math.max(clientHeight - box.bottom, box.top) - 12) {
    return { ...side, top: Math.max(8, clientHeight - height - 8), bottom: 'auto', maxHeight: clientHeight - 16 }
  }
  return {
    ...side,
    ...(below ? { top: box.bottom + 4, bottom: 'auto' } : { bottom: clientHeight - box.top + 4, top: 'auto' }),
    maxHeight: (below ? clientHeight - box.bottom : box.top) - 12,
  }
}

/** The look of every panel. */
export const PANEL = `fixed m-0 max-w-[calc(100vw-1rem)] overflow-y-auto rounded-lg border border-line bg-surface p-1 text-ink shadow-lg
  transition-opacity duration-100 starting:open:opacity-0`

/** What a control needs: `button` and `panel` are for the two elements, and `panelProps` goes on the panel. */
interface Popup {
  button: RefObject<HTMLButtonElement | null>
  panel: RefObject<HTMLDivElement | null>
  /** Its content is there. */
  open: boolean
  /** It can be seen, so something in it can take the focus. */
  shown: boolean
  show: () => void
  hide: () => void
  panelProps: {
    popover: 'auto'
    style: CSSProperties
    onBeforeToggle: (event: { newState: string }) => void
    onToggle: (event: { newState: string }) => void
  }
}

/** A panel that belongs to a field. The browser closes it on a click outside, and puts it above dialogs. */
export function usePopup(onShow: () => void, height?: number): Popup {
  const button = useRef<HTMLButtonElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)
  const [shown, setShown] = useState(false)
  const [style, setStyle] = useState<CSSProperties>({})
  const hide = () => panel.current?.hidePopover()

  // The panel does not move with its field.
  useEffect(() => {
    if (!open) return
    const onScroll = (event: Event) => {
      if (!panel.current?.contains(event.target as Node)) hide()
    }
    window.addEventListener('scroll', onScroll, true)
    window.addEventListener('resize', hide)
    return () => {
      window.removeEventListener('scroll', onScroll, true)
      window.removeEventListener('resize', hide)
    }
  }, [open])

  return {
    button, panel, open, shown, hide,
    show: () => panel.current?.showPopover(),
    panelProps: {
      popover: 'auto', style,
      onBeforeToggle: (event) => {
        if (event.newState !== 'open') {
          // The toggle event comes a moment later. A key pressed until then would still go to the closed panel.
          setOpen(false)
          setShown(false)
          return
        }
        setStyle({ ...placeNextTo(button.current!, height), minWidth: button.current!.offsetWidth })
        // Safari does not focus a button that is clicked, and the keys have to arrive here.
        button.current!.focus({ preventScroll: true })
        setOpen(true)
        onShow()
      },
      onToggle: (event) => {
        setOpen(event.newState === 'open')
        setShown(event.newState === 'open')
      },
    },
  }
}
