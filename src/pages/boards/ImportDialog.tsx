import { useState } from 'react'
import type { Board } from '../../domain/model.ts'
import { count } from '../../lib/format.ts'
import { copyBoard, type ImportEntry } from '../../storage/file.ts'
import { Button } from '../../ui/controls.tsx'
import { Dialog, DialogActions } from '../../ui/Dialog.tsx'

interface Props {
  entries: ImportEntry[]
  onClose: () => void
  onImport: (boards: Board[]) => void
}

/** Shows what an import will do before it does it. */
export function ImportDialog({ entries, onClose, onImport }: Props) {
  const [asCopy, setAsCopy] = useState(false)
  const merges = entries.some((entry) => entry.existing)

  const confirm = () => onImport(entries.map(({ incoming, existing }) =>
    existing && asCopy ? copyBoard(incoming, `${incoming.info.name} (imported)`, Date.now()) : incoming))

  return (
    <Dialog title={`Import ${count(entries.length, 'board')}`} onClose={onClose}>
      <ul className="max-h-72 divide-y divide-line overflow-y-auto rounded-md border border-line">
        {entries.map((entry) => (
          <li key={entry.incoming.id} className="p-3">
            <p className="font-medium [overflow-wrap:anywhere]">{entry.incoming.info.name}</p>
            <p className="text-sm text-muted">{describe(entry, asCopy)}</p>
          </li>
        ))}
      </ul>
      {merges && (
        <fieldset className="mt-4 space-y-2">
          <legend className="mb-2 text-sm">
            {entries.length === 1 ? 'You already have this board.' : 'You already have some of these boards.'} What should happen?
          </legend>
          <label className="flex items-start gap-2.5">
            <input type="radio" name="mode" className="mt-1 accent-accent" checked={!asCopy} onChange={() => setAsCopy(false)} />
            <span>
              Merge the changes
              <span className="block text-sm text-muted">Both sides are kept. If both changed the same thing, the later change wins.</span>
            </span>
          </label>
          <label className="flex items-start gap-2.5">
            <input type="radio" name="mode" className="mt-1 accent-accent" checked={asCopy} onChange={() => setAsCopy(true)} />
            <span>
              Add it as a separate board
              <span className="block text-sm text-muted">Your board stays as it is. The new one no longer merges with it.</span>
            </span>
          </label>
        </fieldset>
      )}
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button look="primary" onClick={confirm}>{merges && !asCopy ? 'Merge' : 'Import'}</Button>
      </DialogActions>
    </Dialog>
  )
}

function describe({ incoming, summary }: ImportEntry, asCopy: boolean): string {
  if (!summary) return `New board with ${count(Object.keys(incoming.tasks).length, 'task')}`
  if (asCopy) return `Separate board with ${count(Object.keys(incoming.tasks).length, 'task')}`
  const { added, changed, removed, settings } = summary
  const tasks = added + changed + removed > 0 && `${count(added, 'new task')}, ${changed} changed, ${removed} removed`
  const other = settings && 'changes of the name, columns, people or labels'
  if (!tasks && !other) return 'Nothing in it is new to your copy'
  return `Your copy gets: ${[tasks, other].filter(Boolean).join('; ')}`
}
