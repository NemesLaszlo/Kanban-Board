import { Trash2 } from 'lucide-react'
import { LABEL_COLORS, type Board, type LabelColor } from '../../domain/model.ts'
import { addLabel, byName, changeLabel, deleteLabel } from '../../domain/operations.ts'
import { AddForm } from '../../ui/AddForm.tsx'
import { IconButton, LabelDot } from '../../ui/controls.tsx'
import { Dialog } from '../../ui/Dialog.tsx'
import { EditableText } from '../../ui/EditableText.tsx'
import { Select, type SelectOption } from '../../ui/Select.tsx'
import { useBoard } from './context.ts'
import { nextColor } from './colors.ts'

const COLORS: SelectOption<LabelColor>[] = LABEL_COLORS.map((color) => (
  { value: color, label: color[0]!.toUpperCase() + color.slice(1), mark: <LabelDot color={color} /> }))

/** Adds, renames, colors and deletes the labels of the board. */
export function LabelsDialog({ onClose }: { onClose: () => void }) {
  const { board, apply, notify, notice } = useBoard()
  const labels = Object.values(board.labels).sort(byName)
  return (
    <Dialog title="Labels" onClose={onClose}>
      <ul className="mb-3 space-y-2">
        {labels.map((label) => (
          <li key={label.id} className="flex items-center gap-2">
            <EditableText
              label={`Name of ${label.name}`} value={label.name} required maxLength={50} className="min-w-0"
              onSave={(name) => apply((current, now) => changeLabel(current, label.id, { name }, now))}
            />
            <Select
              label={`Color of ${label.name}`} className="w-32 shrink-0" value={label.color} options={COLORS}
              onChange={(color) => apply((current, now) => changeLabel(current, label.id, { color }, now))}
            />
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
