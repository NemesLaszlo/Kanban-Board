import { useState } from 'react'
import type { Column, Stage } from '../../domain/model.ts'
import { addColumn, changeColumn, columnsOf } from '../../domain/operations.ts'
import { Button, Field } from '../../ui/controls.tsx'
import { Dialog, DialogActions } from '../../ui/Dialog.tsx'
import { useBoard } from './context.ts'
import { FIELD } from '../../ui/styles.ts'

/** Edits a column, or adds one when there is none yet. */
export function ColumnDialog({ column, onClose }: { column: Column | null; onClose: () => void }) {
  const { apply } = useBoard()
  const [opened] = useState(column)
  const [name, setName] = useState(column?.name ?? '')
  const [stage, setStage] = useState<Stage>(column?.stage ?? 'active')
  const [limit, setLimit] = useState(column?.limit?.toString() ?? '')

  const save = () => {
    if (!name.trim()) return
    const newLimit = limit ? Number(limit) : null
    apply((board, now) => {
      if (!opened) {
        const next = addColumn(board, name.trim(), stage, now)
        return changeColumn(next, columnsOf(next).at(-1)!.id, { limit: newLimit }, now)
      }
      // Only what was changed here: another tab may have changed the rest.
      return changeColumn(board, opened.id, {
        name: name.trim() === opened.name ? undefined : name.trim(),
        stage: stage === opened.stage ? undefined : stage,
        limit: newLimit === opened.limit ? undefined : newLimit,
      }, now)
    })
    onClose()
  }

  return (
    <Dialog title={column ? 'Edit column' : 'Add column'} onClose={onClose}>
      <form className="space-y-4" onSubmit={(event) => { event.preventDefault(); save() }}>
        <Field label="Name">
          <input className={FIELD} value={name} onChange={(event) => setName(event.target.value)} required maxLength={100} data-autofocus />
        </Field>
        <Field label="Tasks in this column are" hint="The flow page uses this to know when work starts and ends.">
          <select className={FIELD} value={stage} onChange={(event) => setStage(event.target.value as Stage)}>
            <option value="waiting">waiting to be started</option>
            <option value="active">in progress</option>
            <option value="done">done</option>
          </select>
        </Field>
        <Field label="Limit (optional)" hint="The column shows a warning when it holds more tasks than this.">
          <input className={FIELD} type="number" min={1} max={9999} step={1} value={limit} onChange={(event) => setLimit(event.target.value)} />
        </Field>
        <DialogActions>
          <Button onClick={onClose}>Cancel</Button>
          <Button type="submit" look="primary">{column ? 'Save' : 'Add column'}</Button>
        </DialogActions>
      </form>
    </Dialog>
  )
}
