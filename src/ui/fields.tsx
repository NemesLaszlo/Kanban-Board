/** Fields for forms and for searching. They replace those of the browser, which look different in each one. */

import { useEffect, useId, useRef, type ReactNode, type Ref } from 'react'
import { Minus, Plus, Search, X } from 'lucide-react'
import { FIELD } from './styles.ts'

/** The label and the hint of a control that is not an input, such as a Select. */
export function ControlField({ label, hint, children }: { label: string; hint?: string; children: (id: string, hintId?: string) => ReactNode }) {
  const id = useId()
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="mb-1 block w-fit text-sm font-medium">{label}</label>
      {children(id, hint && `${id}-hint`)}
      {hint && <p id={`${id}-hint`} className="mt-1 text-sm text-muted">{hint}</p>}
    </div>
  )
}

/** The name in a form. `tries` counts how often the form was sent: without a name, the field says so and takes the focus. */
export function NameField({ value, onChange, maxLength, tries }: {
  value: string
  onChange: (value: string) => void
  maxLength: number
  tries: number
}) {
  const id = useId()
  const input = useRef<HTMLInputElement>(null)
  const missing = tries > 0 && !value.trim()
  useEffect(() => {
    if (tries > 0) input.current!.focus()
  }, [tries])
  return (
    <div>
      <label htmlFor={id} className="mb-1 block w-fit text-sm font-medium">Name</label>
      <input
        ref={input} id={id} className={`${FIELD} ${missing ? 'border-danger' : ''}`} value={value} maxLength={maxLength} autoComplete="off" data-autofocus
        aria-required aria-invalid={missing} aria-describedby={missing ? `${id}-error` : undefined} onChange={(event) => onChange(event.target.value)}
      />
      {missing && <p id={`${id}-error`} role="alert" className="mt-1 text-sm text-danger">A name is needed.</p>}
    </div>
  )
}

/** A whole number from 1 on, or nothing. */
export function NumberField({ id, describedBy, value, onChange, max, name }: {
  id: string
  describedBy?: string
  value: number | null
  onChange: (value: number | null) => void
  max: number
  /** What the number is, for the names of the buttons. */
  name: string
}) {
  const step = (by: 1 | -1) => {
    const next = (value ?? 0) + by
    onChange(next < 1 ? null : Math.min(max, next))
  }
  const button = 'flex w-9 shrink-0 items-center justify-center text-muted enabled:hover:bg-ink/8 enabled:hover:text-ink pointer-coarse:w-11'
  return (
    <div className="flex min-h-9 w-36 overflow-hidden rounded-md border border-field bg-surface focus-within:outline-2 focus-within:outline-offset-1 focus-within:outline-accent">
      <button type="button" className={button} aria-label={`Lower ${name}`} disabled={value === null} onClick={() => step(-1)}><Minus size={15} aria-hidden /></button>
      <input
        id={id} aria-describedby={describedBy} role="spinbutton" inputMode="numeric" autoComplete="off" placeholder="None" value={value ?? ''}
        aria-valuenow={value ?? undefined} aria-valuemin={1} aria-valuemax={max} aria-valuetext={value === null ? 'None' : undefined}
        className="w-full min-w-0 border-x border-line bg-transparent text-center tabular-nums outline-none"
        onChange={(event) => {
          const number = Number(event.target.value.replace(/\D/g, ''))
          onChange(number ? Math.min(max, number) : null)
        }}
        onKeyDown={(event) => {
          const by = event.key === 'ArrowUp' ? 1 : event.key === 'ArrowDown' ? -1 : null
          if (!by) return
          event.preventDefault()
          step(by)
        }}
      />
      <button type="button" className={button} aria-label={`Raise ${name}`} disabled={value === max} onClick={() => step(1)}><Plus size={15} aria-hidden /></button>
    </div>
  )
}

/** A field with a button that empties it. */
export function SearchField({ label, value, onChange, className = '', ref }: {
  label: string
  value: string
  onChange: (value: string) => void
  className?: string
  ref?: Ref<HTMLInputElement>
}) {
  const box = useRef<HTMLDivElement>(null)
  return (
    <div ref={box} className={`relative ${className}`}>
      <Search size={16} aria-hidden className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-muted" />
      <input
        ref={ref} type="search" value={value} placeholder={label} aria-label={label} autoComplete="off"
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => event.key === 'Escape' && event.currentTarget.blur()}
        className="min-h-9 w-full rounded-md border border-field bg-surface px-8 text-sm hover:border-ink"
      />
      {value && (
        <button
          type="button" aria-label="Empty the search field"
          onClick={() => {
            onChange('')
            box.current!.querySelector('input')!.focus()
          }}
          className="absolute top-1/2 right-1 flex size-7 -translate-y-1/2 items-center justify-center rounded text-muted hover:bg-ink/8 hover:text-ink"
        >
          <X size={15} aria-hidden />
        </button>
      )}
    </div>
  )
}
