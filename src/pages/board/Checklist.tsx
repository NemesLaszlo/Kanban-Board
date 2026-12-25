import { Trash2 } from 'lucide-react'
import type { Id } from '../../domain/model.ts'
import { addChecklistItem, changeChecklistItem, checklistOf, deleteChecklistItem } from '../../domain/operations.ts'
import { AddForm } from '../../ui/AddForm.tsx'
import { IconButton } from '../../ui/controls.tsx'
import { EditableText } from '../../ui/EditableText.tsx'
import { useBoard } from './context.ts'

/** The checklist of a task. An item is changed in its place, and there is always a field for the next one. */
export function Checklist({ taskId }: { taskId: Id }) {
  const { board, apply } = useBoard()
  const items = checklistOf(board, taskId)
  const done = items.filter((item) => item.done).length
  return (
    <section>
      <h3 className="mb-1 text-sm font-medium">
        Checklist {items.length > 0 && <span className="font-normal text-muted">{done} of {items.length} done</span>}
      </h3>
      <ul>
        {items.map((item) => (
          <li key={item.id} className="flex items-center gap-2">
            <input
              type="checkbox" checked={item.done} aria-label={item.text}
              onChange={(event) => apply((current, now) => changeChecklistItem(current, item.id, { done: event.target.checked }, now))}
            />
            <EditableText
              label={`Text of ${item.text}`} value={item.text} required
              onSave={(text) => apply((current, now) => changeChecklistItem(current, item.id, { text }, now))}
              className={`min-w-0 border-transparent hover:border-field ${item.done ? 'text-muted line-through' : ''}`}
            />
            <IconButton icon={Trash2} label={`Delete ${item.text}`} onClick={() => apply((current, now) => deleteChecklistItem(current, item.id, now))} />
          </li>
        ))}
      </ul>
      <div className="mt-1">
        <AddForm label="New item" draftKey={`${board.id}.item.${taskId}`} onAdd={(text) => apply((current, now) => addChecklistItem(current, taskId, text, now))} />
      </div>
    </section>
  )
}
