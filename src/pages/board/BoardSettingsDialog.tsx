import { useState } from 'react'
import { changeInfo } from '../../domain/operations.ts'
import { Button } from '../../ui/controls.tsx'
import { Dialog, DialogActions } from '../../ui/Dialog.tsx'
import { BoardFields } from '../BoardFields.tsx'
import { useBoard } from './context.ts'

/** Changes the name and the description of the board. */
export function BoardSettingsDialog({ onClose }: { onClose: () => void }) {
  const { board, apply } = useBoard()
  const [opened] = useState(board.info)
  const [texts, setTexts] = useState({ name: opened.name, description: opened.description })
  const [tries, setTries] = useState(0)
  const name = texts.name.trim()
  const description = texts.description.trim()
  return (
    <Dialog title="Name and description" onClose={onClose}>
      <form
        noValidate autoComplete="off"
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault()
          if (!name) return setTries(tries + 1)
          apply((current, now) => {
            // Only what was changed here: another tab may have changed the rest.
            const next = changeInfo(current, {
              name: name === opened.name ? undefined : name,
              description: description === opened.description ? undefined : description,
            }, now)
            return next.info === current.info ? current : next
          })
          onClose()
        }}
      >
        <BoardFields value={texts} onChange={setTexts} tries={tries} />
        <DialogActions>
          <Button onClick={onClose}>Cancel</Button>
          <Button type="submit" look="primary">Save</Button>
        </DialogActions>
      </form>
    </Dialog>
  )
}
