import { Trash2 } from 'lucide-react'
import { LABEL_COLORS, type Board, type LabelColor } from '../../domain/model.ts'
import { addLabel, byName, changeLabel, deleteLabel } from '../../domain/operations.ts'
import { AddForm } from '../../ui/AddForm.tsx'
import { IconButton, LabelDot } from '../../ui/controls.tsx'
import { Dialog } from '../../ui/Dialog.tsx'
import { EditableText } from '../../ui/EditableText.tsx'
import { useBoard } from './context.ts'
import { nextColor } from './colors.ts'

export function LabelsDialog({ onClose }: { onClose: () => void }) {
  const { board, apply, notify, notice } = useBoard()
  const labels = Object.values(board.labels).sort(byName)
  return (
    <Dialog title="Labels" onClose={onClose}>
      <ul className="mb-3 space-y-2">
        {labels.map((label) => (
          <li key={label.id} className="flex items-center gap-2">
            <LabelDot color={label.color} />
            <EditableText
              label={`Name of ${label.name}`} value={label.name} required maxLength={50} className="min-w-0"
              onSave={(name) => apply((current, now) => changeLabel(current, label.id, { name }, now))}
            />
            <select
              aria-label={`Colour of ${label.name}`} value={label.color} className="rounded-md border border-field bg-surface px-2 py-1.5"
              onChange={(event) => apply((current, now) => changeLabel(current, label.id, { color: event.target.value as LabelColor }, now))}
            >
              {LABEL_COLORS.map((color) => <option key={color}>{color}</option>)}
            </select>
            <IconButton
              icon={Trash2} label={`Delete ${label.name}`}
              onClick={() => {
                apply((current, now) => deleteLabel(current, label.id, now))
                notify(`Label ${label.name} deleted.`)
              }}
            />
          </li>
        ))}
      </ul>
      <AddForm
        label="Name of a new label" maxLength={50}
        onAdd={(name) => apply((current: Board, now) => addLabel(current, name, nextColor(current), now))}
      />
      {notice}
    </Dialog>
  )
}
