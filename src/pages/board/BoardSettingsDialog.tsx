import { useState } from 'react'
import { changeInfo } from '../../domain/operations.ts'
import { Button, Field } from '../../ui/controls.tsx'
import { NameField } from '../../ui/fields.tsx'
import { Dialog, DialogActions } from '../../ui/Dialog.tsx'
import { useBoard } from './context.ts'
import { FIELD } from '../../ui/styles.ts'

export function BoardSettingsDialog({ onClose }: { onClose: () => void }) {
  const { board, apply } = useBoard()
  const [opened] = useState(board.info)
  const [name, setName] = useState(opened.name)
  const [tries, setTries] = useState(0)
  const [description, setDescription] = useState(opened.description)
  return (
    <Dialog title="Name and description" onClose={onClose}>
      <form
        noValidate autoComplete="off"
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault()
          if (!name.trim()) return setTries(tries + 1)
          apply((current, now) => {
            // Only what was changed here: another tab may have changed the rest.
            const next = changeInfo(current, {
              name: name.trim() === opened.name ? undefined : name.trim(),
              description: description.trim() === opened.description ? undefined : description.trim(),
            }, now)
            return next.info === current.info ? current : next
          })
          onClose()
        }}
      >
        <NameField value={name} onChange={setName} maxLength={200} tries={tries} />
        <Field label="Description (optional)">
          <input className={FIELD} value={description} onChange={(event) => setDescription(event.target.value)} maxLength={500} />
        </Field>
        <DialogActions>
          <Button onClick={onClose}>Cancel</Button>
          <Button type="submit" look="primary">Save</Button>
        </DialogActions>
      </form>
    </Dialog>
  )
}
