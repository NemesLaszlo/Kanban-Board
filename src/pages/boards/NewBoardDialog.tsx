import { useState } from 'react'
import type { Board } from '../../domain/model.ts'
import { createBoard } from '../../domain/operations.ts'
import { TEMPLATES } from '../../domain/templates.ts'
import { Button, Field } from '../../ui/controls.tsx'
import { NameField } from '../../ui/fields.tsx'
import { Dialog, DialogActions } from '../../ui/Dialog.tsx'
import { FIELD } from '../../ui/styles.ts'

export function NewBoardDialog({ onClose, onCreate }: { onClose: () => void; onCreate: (board: Board) => Promise<void> }) {
  const [name, setName] = useState('')
  const [tries, setTries] = useState(0)
  const [description, setDescription] = useState('')
  const [saving, setSaving] = useState(false)
  const [template, setTemplate] = useState(TEMPLATES[0])

  return (
    <Dialog title="New board" onClose={onClose}>
      <form
        noValidate autoComplete="off"
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault()
          if (!name.trim()) return setTries(tries + 1)
          if (saving) return
          setSaving(true)
          void onCreate(createBoard(name.trim(), description.trim(), template.columns, Date.now())).finally(() => setSaving(false))
        }}
      >
        <NameField value={name} onChange={setName} maxLength={200} tries={tries} />
        <Field label="Description (optional)">
          <input className={FIELD} value={description} onChange={(event) => setDescription(event.target.value)} maxLength={500} />
        </Field>
        <fieldset>
          <legend className="mb-1 text-sm font-medium">Columns to start with</legend>
          <div className="space-y-1">
            {TEMPLATES.map((option) => (
              <label key={option.id} className="flex items-start gap-2.5 rounded-md border border-line p-2.5 has-checked:border-accent">
                <input
                  type="radio" name="template" className="mt-0.5"
                  checked={option.id === template.id} onChange={() => setTemplate(option)}
                />
                <span>
                  <span className="block font-medium">{option.name}</span>
                  <span className="block text-sm text-muted">{option.columns.map((column) => column.name).join(', ')}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        <DialogActions>
          <Button onClick={onClose}>Cancel</Button>
          <Button type="submit" look="primary">Create board</Button>
        </DialogActions>
      </form>
    </Dialog>
  )
}
