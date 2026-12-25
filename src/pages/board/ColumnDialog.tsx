import { useState } from 'react'
import type { Column, Stage } from '../../domain/model.ts'
import { addColumn, changeColumn, columnsOf } from '../../domain/operations.ts'
import { Button } from '../../ui/controls.tsx'
import { Dialog, DialogActions } from '../../ui/Dialog.tsx'
import { ControlField, NameField, NumberField } from '../../ui/fields.tsx'
import { Select, type SelectOption } from '../../ui/Select.tsx'
import { useBoard } from './context.ts'

const dot = (color: string) => <span className="size-2.5 rounded-full" style={{ background: color }} />
// In the colors of the flow page.
const STAGES: SelectOption<Stage>[] = [
  { value: 'waiting', label: 'waiting to be started', mark: dot('var(--chart-waiting)') },
  { value: 'active', label: 'in progress', mark: dot('var(--chart-active)') },
  { value: 'done', label: 'done', mark: dot('var(--chart-done)') },
]

/** Edits a column, or adds one when there is none yet. */
export function ColumnDialog({ column, onClose }: { column: Column | null; onClose: () => void }) {
  const { apply } = useBoard()
  const [opened] = useState(column)
  const [name, setName] = useState(column?.name ?? '')
  const [stage, setStage] = useState<Stage>(column?.stage ?? 'active')
  const [limit, setLimit] = useState(column?.limit ?? null)
  const [tries, setTries] = useState(0)

  const save = () => {
    if (!name.trim()) return setTries(tries + 1)
    apply((board, now) => {
      if (!opened) {
        const next = addColumn(board, name.trim(), stage, now)
        return changeColumn(next, columnsOf(next).at(-1)!.id, { limit }, now)
      }
      // Only what was changed here: another tab may have changed the rest.
      return changeColumn(board, opened.id, {
        name: name.trim() === opened.name ? undefined : name.trim(),
        stage: stage === opened.stage ? undefined : stage,
        limit: limit === opened.limit ? undefined : limit,
      }, now)
    })
    onClose()
  }

  return (
    <Dialog title={column ? 'Edit column' : 'Add column'} onClose={onClose}>
      <form noValidate className="space-y-4" onSubmit={(event) => { event.preventDefault(); save() }}>
        <NameField value={name} onChange={setName} maxLength={100} tries={tries} />
        <ControlField label="Tasks in this column are" hint="The flow page uses this to know when work starts and ends.">
          {(id, hintId) => <Select id={id} describedBy={hintId} className="w-full" value={stage} onChange={setStage} options={STAGES} />}
        </ControlField>
        <ControlField label="Limit (optional)" hint="The column shows a warning when it holds more tasks than this.">
          {(id, hintId) => <NumberField id={id} describedBy={hintId} value={limit} onChange={setLimit} max={9999} name="the limit" />}
        </ControlField>
        <DialogActions>
          <Button onClick={onClose}>Cancel</Button>
          <Button type="submit" look="primary">{column ? 'Save' : 'Add column'}</Button>
        </DialogActions>
      </form>
    </Dialog>
  )
}
