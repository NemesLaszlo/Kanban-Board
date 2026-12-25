import { useDraft } from '../lib/drafts.ts'
import { Button } from './controls.tsx'
import { FIELD } from './styles.ts'

/** One field and a button: for a person, a label or a list item. Stays ready for the next one. */
export function AddForm({ label, onAdd, action = 'Add', maxLength = 500, draftKey = null }: {
  label: string
  onAdd: (text: string) => void
  action?: string
  maxLength?: number
  /** Keeps a text that was not added yet, see useDraft. */
  draftKey?: string | null
}) {
  const [text, setText] = useDraft(draftKey)
  return (
    <form
      className="flex gap-2"
      onSubmit={(event) => {
        event.preventDefault()
        if (!text.trim()) return
        onAdd(text.trim())
        setText('')
      }}
    >
      <input autoComplete="off" className={`${FIELD} min-w-0`} value={text} onChange={(event) => setText(event.target.value)} aria-label={label} placeholder={label} maxLength={maxLength} />
      <Button type="submit">{action}</Button>
    </form>
  )
}
