import { useState } from 'react'
import { Droppable, type DraggableProvidedDragHandleProps } from '@hello-pangea/dnd'
import { Archive, ArrowLeft, ArrowRight, GripVertical, MoreHorizontal, Pencil, Plus, Trash2 } from 'lucide-react'
import type { Column } from '../../domain/model.ts'
import { archiveTasks, columnsOf, moveColumn } from '../../domain/operations.ts'
import { readDraft } from '../../lib/drafts.ts'
import { count } from '../../lib/format.ts'
import { MenuItem, Popover } from '../../ui/Popover.tsx'
import { newTaskElementId, newTaskKey, NO_COUNTS, type BoardView } from './cards.ts'
import { ColumnDialog } from './ColumnDialog.tsx'
import { useBoard } from './context.ts'
import { DeleteColumnDialog } from './DeleteColumnDialog.tsx'
import { NewTask } from './NewTask.tsx'
import { TaskCard } from './TaskCard.tsx'

interface Props {
  column: Column
  view: BoardView
  handleProps: DraggableProvidedDragHandleProps | null
  isFirst: boolean
  isLast: boolean
}

/** One column: its header with the limit and the menu, its cards, and the field for a new task. */
export function ColumnLane({ column, view, handleProps, isFirst, isLast }: Props) {
  const { board, apply, now, notify } = useBoard()
  const [dialog, setDialog] = useState<'edit' | 'delete' | null>(null)
  // 'restored' is a field that opens with a kept draft. It does not take the focus, because nobody asked for it.
  const [adding, setAdding] = useState<'no' | 'yes' | 'restored'>(() => (readDraft(newTaskKey(board.id, column.id)) === null ? 'no' : 'restored'))
  const tasks = view.tasks[column.id]!
  const size = view.sizes[column.id]!
  const overLimit = column.limit !== null && size > column.limit

  // One place to the left is in front of the column before. One to the right is in front of the one after the next.
  const shift = (by: 1 | -1) => apply((current, time) => {
    const columns = columnsOf(current)
    const index = columns.findIndex((other) => other.id === column.id)
    return moveColumn(current, column.id, columns[by === 1 ? index + 2 : index - 1]?.id ?? null, time)
  })
  const archiveAll = () => {
    apply((current, time) => archiveTasks(current, tasks.map((task) => task.id), time))
    notify(`${count(tasks.length, 'task')} archived.`)
  }

  const closeNewTask = (focus: boolean) => {
    setAdding('no')
    if (!focus) return
    requestAnimationFrame(() => {
      // Until then, the focus can already be somewhere else.
      if (document.activeElement === document.body) document.getElementById(newTaskElementId(column.id))?.focus()
    })
  }

  return (
    <section id={`column-${column.id}`} aria-label={column.name} className="flex max-h-full min-h-0 w-full flex-col rounded-lg bg-column">
      <div className="flex items-center gap-1 px-1.5 pt-2 pb-1">
        <span
          {...handleProps} aria-label={`Move column ${column.name}`} data-tip="Drag to move the column"
          className="inline-flex size-6 shrink-0 cursor-grab items-center justify-center rounded text-muted"
        >
          <GripVertical size={16} aria-hidden />
        </span>
        <h2 className="min-w-0 truncate font-semibold" data-tip={column.name}>{column.name}</h2>
        <span className={`flex-1 px-1 text-sm whitespace-nowrap ${overLimit ? 'font-semibold text-danger' : 'text-muted'}`}>
          {size}{column.limit !== null && ` / ${column.limit}`}
          {column.limit !== null && <span className="sr-only"> tasks, the limit</span>}
          {overLimit && ' over limit'}
        </span>
        <Popover label={`Actions for column ${column.name}`} icon={MoreHorizontal}>
          <MenuItem icon={Pencil} onClick={() => setDialog('edit')}>Edit column</MenuItem>
          <MenuItem icon={ArrowLeft} disabled={isFirst} onClick={() => shift(-1)}>Move left</MenuItem>
          <MenuItem icon={ArrowRight} disabled={isLast} onClick={() => shift(1)}>Move right</MenuItem>
          <MenuItem icon={Archive} disabled={tasks.length === 0} onClick={archiveAll}>
            {view.filtered ? 'Archive the tasks shown' : 'Archive all tasks'}
          </MenuItem>
          <MenuItem icon={Trash2} danger disabled={isFirst && isLast} onClick={() => setDialog('delete')}>Delete column</MenuItem>
        </Popover>
      </div>

      <Droppable droppableId={column.id} type="task">
        {(droppable, { isDraggingOver }) => (
          <div
            ref={droppable.innerRef} {...droppable.droppableProps}
            className={`relative min-h-10 flex-1 overflow-x-hidden overflow-y-auto px-2 pt-1 ${isDraggingOver ? 'bg-accent/10' : ''}`}
          >
            {tasks.map((task, index) => (
              <TaskCard
                key={task.id} task={task} index={index} boardId={board.id} people={board.people} labels={board.labels}
                counts={view.counts[task.id] ?? NO_COUNTS} finished={column.stage === 'done'} now={now}
              />
            ))}
            {droppable.placeholder}
          </div>
        )}
      </Droppable>

      <div className="p-2 pt-1">
        {adding !== 'no'
          ? <NewTask column={column} autoFocus={adding === 'yes'} isHidden={view.isHidden} onClose={closeNewTask} />
          : (
            <button
              id={newTaskElementId(column.id)} type="button" onClick={() => setAdding('yes')}
              className="flex min-h-9 w-full items-center gap-2 rounded-md px-2 text-sm text-muted hover:bg-ink/8 hover:text-ink"
            >
              <Plus size={16} aria-hidden /> Add task <span className="sr-only">to {column.name}</span>
            </button>
          )}
      </div>

      {dialog === 'edit' && <ColumnDialog column={column} onClose={() => setDialog(null)} />}
      {dialog === 'delete' && <DeleteColumnDialog column={column} onClose={() => setDialog(null)} />}
    </section>
  )
}
