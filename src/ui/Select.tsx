import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { Check, ChevronDown } from 'lucide-react'
import { CONTROL } from './styles.ts'
import { PANEL, usePopup } from './usePopup.ts'

export interface SelectOption<V extends string> {
  value: V
  label: string
  /** An icon, a color or a picture in front of the text. */
  mark?: ReactNode
}

interface Props<V extends string> {
  /** The name for screen readers, unless a ControlField gives it one. */
  label?: string
  id?: string
  describedBy?: string
  value: V
  options: SelectOption<V>[]
  onChange: (value: V) => void
  /** Shown as set, for a filter that is on. */
  highlighted?: boolean
  className?: string
}

/** One choice from a list. The focus stays on the button, and the keys are those of the list of a browser. */
export function Select<V extends string>({ label, id, describedBy, value, options, onChange, highlighted = false, className = '' }: Props<V>) {
  const listId = useId()
  const current = Math.max(0, options.findIndex((option) => option.value === value))
  const [active, setActive] = useState(current)
  const typed = useRef({ text: '', at: 0 })
  const { button, open, shown, panel, show, hide, panelProps } = usePopup(() => {
    setActive(current)
    typed.current = { text: '', at: 0 }
  })
  const optionId = (i: number) => `${listId}-${i}`

  useEffect(() => {
    if (shown) document.getElementById(`${listId}-${active}`)?.scrollIntoView({ block: 'nearest' })
  }, [shown, active, listId])

  const choose = (i: number) => {
    hide()
    const option = options[i]
    if (option && option.value !== value) onChange(option.value)
  }

  /** Goes to the option that starts with the typed letters. The same letter again goes to the next one. */
  const search = (letter: string) => {
    const now = Date.now()
    const text = (now - typed.current.at < 700 ? typed.current.text : '') + letter.toLowerCase()
    typed.current = { text, at: now }
    const repeated = [...text].every((other) => other === text[0])
    const start = open ? active : current
    const from = repeated ? start + 1 : start
    for (let i = 0; i < options.length; i++) {
      const at = (from + i) % options.length
      if (options[at]!.label.toLowerCase().startsWith(repeated ? text[0]! : text)) return setActive(at)
    }
  }

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.ctrlKey || event.metaKey) return
    if (!open) {
      if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(event.key)) show()
      else if (/^[\p{L}\p{N}]$/u.test(event.key) && !event.altKey) {
        show()
        search(event.key)
      } else return
      return event.preventDefault()
    }
    const last = options.length - 1
    // A space can be a part of what is typed.
    const text = Date.now() - typed.current.at < 700 ? `${typed.current.text} ` : ''
    const isTyping = text !== '' && options.some((option) => option.label.toLowerCase().startsWith(text))
    const target = {
      ArrowDown: Math.min(last, active + 1), ArrowUp: Math.max(0, active - 1), Home: 0, End: last,
      PageDown: Math.min(last, active + 8), PageUp: Math.max(0, active - 8),
    }[event.key]
    if (event.key === 'Tab') return choose(active)
    if (target !== undefined) setActive(target)
    else if (event.key === 'Enter' || (event.key === ' ' && !isTyping)) choose(active)
    // Only the list closes, not the dialog around it.
    else if (event.key === 'Escape') hide()
    else if (event.key.length === 1) search(event.key)
    else return
    event.preventDefault()
    event.stopPropagation()
  }

  const chosen = options[current]
  return (
    <>
      <button
        ref={button} id={id} type="button" role="combobox" popoverTarget={`${listId}-panel`} aria-label={label} aria-describedby={describedBy}
        aria-haspopup="listbox" aria-expanded={open} aria-controls={listId} aria-activedescendant={open ? optionId(active) : undefined}
        // Or Safari takes the focus away, which closes the list before the click arrives.
        onMouseDown={(event) => event.preventDefault()}
        onKeyDown={onKeyDown} onKeyUp={(event) => event.key === ' ' && event.preventDefault()} onBlur={hide}
        className={`${CONTROL} ${highlighted ? 'border-accent bg-accent/10' : 'border-field bg-surface hover:border-ink'} ${className}`}
      >
        {chosen?.mark && <Mark>{chosen.mark}</Mark>}
        <span className="min-w-0 flex-1 truncate">{chosen?.label}</span>
        <ChevronDown size={16} aria-hidden className={`shrink-0 text-muted transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      <div ref={panel} id={`${listId}-panel`} {...panelProps} className={PANEL}>
        {/* The focus must not leave the button. */}
        <div id={listId} role="listbox" aria-label={label ?? 'Options'} onMouseDown={(event) => event.preventDefault()}>
          {open && options.map((option, i) => (
            <div
              key={option.value} id={optionId(i)} role="option" aria-selected={i === current}
              onClick={() => choose(i)} onPointerMove={() => setActive(i)}
              className={`flex min-h-9 cursor-pointer items-center gap-2 rounded-md px-2.5 text-sm pointer-coarse:min-h-11
                ${i === active ? 'bg-accent/12' : ''} ${i === current ? 'font-medium' : ''}`}
            >
              {option.mark && <Mark>{option.mark}</Mark>}
              <span className="min-w-0 flex-1 truncate">{option.label}</span>
              <Check size={16} aria-hidden className={`ml-2 shrink-0 text-accent ${i === current ? '' : 'invisible'}`} />
            </div>
          ))}
        </div>
      </div>
    </>
  )
}

/** Only for the eyes: the text next to it says the same. */
function Mark({ children }: { children: ReactNode }) {
  return <span aria-hidden className="flex shrink-0 items-center">{children}</span>
}
