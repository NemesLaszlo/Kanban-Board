import { useEffect, useRef, useState } from 'react'
import { FIELD } from './styles.ts'

interface Props {
  value: string
  onSave: (value: string) => void
  label: string
  /** An empty value is refused, and the old one comes back. */
  required?: boolean
  multiline?: boolean
  maxLength?: number
  placeholder?: string
  className?: string
  /** After Enter. */
  onDone?: () => void
}

/** A field that saves when it is left, or with Enter. Escape takes the old value back. */
export function EditableText({ value, onSave, label, required = false, multiline = false, maxLength = 500, placeholder, className = '', onDone }: Props) {
  const [draft, setDraft] = useState<string | null>(null)

  const save = () => {
    if (draft === null) return
    const text = draft.trim()
    if (text !== value && (text || !required)) onSave(text)
    setDraft(null)
  }

  // The browser reports no blur when the field goes away with its dialog, for example with the back button.
  const latest = useRef(save)
  useEffect(() => { latest.current = save })
  useEffect(() => () => latest.current(), [])

  const Element = multiline ? 'textarea' : 'input'
  return (
    <Element
      autoComplete="off" aria-label={label} placeholder={placeholder} maxLength={maxLength} value={draft ?? value}
      className={`${FIELD} ${multiline ? 'block field-sizing-content min-h-24' : ''} ${className}`}
      onChange={(event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setDraft(event.target.value)}
      onBlur={save}
      onKeyDown={(event: React.KeyboardEvent) => {
        if (event.key === 'Escape' && draft !== null) {
          // Only the change is given up, the dialog around it stays open.
          event.preventDefault()
          event.stopPropagation()
          setDraft(null)
        }
        if (event.key === 'Enter' && (!multiline || event.ctrlKey || event.metaKey) && !event.nativeEvent.isComposing) {
          event.preventDefault()
          save()
          onDone?.()
        }
      }}
    />
  )
}
