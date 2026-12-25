import { useId, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import { BUTTON_STYLES } from './styles.ts'

interface PopoverProps {
  label: string
  /** An icon alone, or any content. */
  icon?: LucideIcon
  trigger?: ReactNode
  look?: keyof typeof BUTTON_STYLES
  children: ReactNode
}

/** A panel next to its button. The browser closes it on Escape and on a click outside, and puts it above dialogs. */
export function Popover({ label, icon: Icon, trigger, look = 'plain', children }: PopoverProps) {
  const id = useId()
  const button = useRef<HTMLButtonElement>(null)
  const [open, setOpen] = useState(false)
  const [place, setPlace] = useState<CSSProperties>({})

  const position = () => {
    const box = button.current!.getBoundingClientRect()
    const { clientWidth, clientHeight } = document.documentElement
    const below = clientHeight - box.bottom > Math.min(320, box.top)
    const left = box.left + box.width / 2 < clientWidth / 2
    setPlace({
      ...(below ? { top: box.bottom + 4, bottom: 'auto' } : { bottom: clientHeight - box.top + 4, top: 'auto' }),
      ...(left ? { left: Math.max(8, box.left), right: 'auto' } : { right: Math.max(8, clientWidth - box.right), left: 'auto' }),
      maxHeight: (below ? clientHeight - box.bottom : box.top) - 12,
    })
  }

  return (
    <>
      <button
        ref={button} type="button" popoverTarget={id} aria-expanded={open}
        aria-label={label} title={label}
        className={Icon
          ? 'inline-flex size-8 shrink-0 items-center justify-center rounded-md text-muted hover:bg-ink/8 hover:text-ink'
          : BUTTON_STYLES[look]}
      >
        {Icon ? <Icon size={17} aria-hidden /> : trigger ?? label}
      </button>
      <div
        id={id} popover="auto" role="group" aria-label={label} style={place}
        onBeforeToggle={(event) => {
          if (event.newState !== 'open') return
          position()
          setOpen(true)
        }}
        onToggle={(event) => setOpen(event.newState === 'open')}
        className="fixed m-0 max-w-[calc(100vw-1rem)] min-w-52 overflow-y-auto rounded-md border border-line bg-surface p-1 text-ink shadow-lg"
      >
        {open && children}
      </div>
    </>
  )
}

interface MenuItemProps {
  icon: LucideIcon
  children: ReactNode
  onClick: () => void
  danger?: boolean
  disabled?: boolean
}

/** Closes its menu and then does its work. */
export function MenuItem({ icon: Icon, children, onClick, danger = false, disabled = false }: MenuItemProps) {
  return (
    <button
      type="button" disabled={disabled}
      onClick={(event) => {
        event.currentTarget.closest<HTMLElement>('[popover]')?.hidePopover()
        onClick()
      }}
      className={`flex min-h-9 w-full items-center gap-2.5 rounded px-2.5 text-left text-sm enabled:hover:bg-ink/8 ${danger ? 'text-danger' : ''}`}
    >
      <Icon size={16} aria-hidden className="shrink-0" />
      {children}
    </button>
  )
}
