import { useState } from 'react'
import type { Column, Id } from '../../domain/model.ts'
import { columnsOf, deleteColumn } from '../../domain/operations.ts'
import { count } from '../../lib/format.ts'
import { ControlField } from '../../ui/fields.tsx'
import { ConfirmDialog } from '../../ui/Dialog.tsx'
import { useBoard } from './context.ts'
import { Select } from '../../ui/Select.tsx'

/**
 * Asks where the tasks of a column should go before it is deleted. A board always keeps one column: when another tab
 * has deleted all the others, this shows nothing.
 */
export function DeleteColumnDialog({ column, onClose }: { column: Column; onClose: () => void }) {
  const { board, apply, me, notify } = useBoard()
  const others = columnsOf(board).filter((other) => other.id !== column.id)
  const [chosen, setChosen] = useState<Id | null>(null)
  // Another tab can delete the chosen column in the meantime.
  const target = others.find((other) => other.id === chosen) ?? others[0]
  const tasks = Object.values(board.tasks).filter((task) => task.columnId === column.id).length

  if (!target) return null
  return (
    <ConfirmDialog
      title={`Delete column “${column.name}”?`} action="Delete column" onClose={onClose}
      onConfirm={() => {
        apply((current, now) => deleteColumn(current, column.id, target.id, now, me))
        notify('Column deleted.')
      }}
    >
      {tasks === 0 ? <p>The column is empty.</p> : (
        <ControlField label={`Move its ${count(tasks, 'task')} to`} hint="Archived tasks count too, and stay archived.">
          {(id, hintId) => (
            <Select
              id={id} describedBy={hintId} className="w-full" value={target.id} onChange={setChosen}
              options={others.map((other) => ({ value: other.id, label: other.name }))}
            />
          )}
        </ControlField>
      )}
    </ConfirmDialog>
  )
}
