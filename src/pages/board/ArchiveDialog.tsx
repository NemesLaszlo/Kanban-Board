import { useState } from 'react'
import { ArchiveRestore, Trash2 } from 'lucide-react'
import { changeTask, deleteTask } from '../../domain/operations.ts'
import { formatAgo } from '../../lib/format.ts'
import { IconButton } from '../../ui/controls.tsx'
import { Dialog } from '../../ui/Dialog.tsx'
import { useBoard } from './context.ts'
import { SearchField } from '../../ui/fields.tsx'

/** The archived tasks, the last one first. They can go back on the board or be deleted. */
export function ArchiveDialog({ onClose }: { onClose: () => void }) {
  const { board, apply, now, notify, notice } = useBoard()
  const [text, setText] = useState('')
  const archived = Object.values(board.tasks)
    .filter((task) => task.archivedAt !== null)
    .sort((a, b) => b.archivedAt! - a.archivedAt!)
  const shown = archived.filter((task) => task.title.toLocaleLowerCase().includes(text.trim().toLocaleLowerCase()))

  return (
    <Dialog title="Archived tasks" onClose={onClose}>
      {archived.length === 0 ? (
        <p className="text-muted">Nothing is archived. Archive finished tasks to keep the board short: they still count on the flow page.</p>
      ) : (
        <>
          <SearchField label="Search archived tasks" value={text} onChange={setText} />
          <ul className="mt-2 divide-y divide-line">
            {shown.map((task) => (
              <li key={task.id} className="flex items-center gap-1 py-1.5">
                <div className="min-w-0 flex-1">
                  <p className="[overflow-wrap:anywhere]">{task.title}</p>
                  <p className="text-sm text-muted">{board.columns[task.columnId]!.name}, archived {formatAgo(task.archivedAt!, now)}</p>
                </div>
                <IconButton
                  icon={ArchiveRestore} label={`Put ${task.title} back on the board`}
                  onClick={() => apply((current, time) => changeTask(current, task.id, { archivedAt: null }, time))}
                />
                <IconButton
                  icon={Trash2} label={`Delete ${task.title}`}
                  onClick={() => {
                    apply((current, time) => deleteTask(current, task.id, time))
                    notify('Task deleted.')
                  }}
                />
              </li>
            ))}
          </ul>
          {shown.length === 0 && <p className="mt-3 text-muted">No archived task has this in its title.</p>}
        </>
      )}
      {notice}
    </Dialog>
  )
}
