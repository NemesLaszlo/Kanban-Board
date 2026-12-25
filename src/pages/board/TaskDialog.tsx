import { useState } from 'react'
import { Archive, ArchiveRestore, Trash2 } from 'lucide-react'
import type { Id, Priority, Task } from '../../domain/model.ts'
import { archiveTasks, changeTask, columnsOf, deleteTask, moveTask } from '../../domain/operations.ts'
import { formatDateTime } from '../../lib/format.ts'
import { Button, Field } from '../../ui/controls.tsx'
import { Dialog } from '../../ui/Dialog.tsx'
import { EditableText } from '../../ui/EditableText.tsx'
import { LinkedText } from '../../ui/LinkedText.tsx'
import { Checklist } from './Checklist.tsx'
import { Comments } from './Comments.tsx'
import { useBoard } from './context.ts'
import { LabelPicker, PersonPicker } from './pickers.tsx'
import { FIELD } from '../../ui/styles.ts'

/** Every change is saved at once, so there is no button to save. */
export function TaskDialog({ task, onClose }: { task: Task; onClose: () => void }) {
  const { board, apply, me, notify, notice } = useBoard()
  const change = (changes: Parameters<typeof changeTask>[2]) => apply((current, now) => changeTask(current, task.id, changes, now))

  const archive = () => {
    if (task.archivedAt !== null) return change({ archivedAt: null })
    apply((current, now) => archiveTasks(current, [task.id], now))
    notify('Task archived.')
    onClose()
  }
  const remove = () => {
    apply((current, now) => deleteTask(current, task.id, now))
    notify('Task deleted.')
    onClose()
  }

  return (
    <Dialog
      title={task.title} onClose={onClose} wide
      heading={(
        <EditableText
          label="Title" value={task.title} required onSave={(title) => change({ title })}
          className="-ml-2.5 border-transparent text-lg font-semibold hover:border-field"
        />
      )}
    >
      {task.archivedAt !== null && <p className="mb-4 rounded-md bg-column px-3 py-2">This task is archived and not on the board.</p>}
      <div className="grid grid-cols-[minmax(0,1fr)] gap-x-8 gap-y-6 sm:grid-cols-[minmax(0,1fr)_15rem]">
        <div className="space-y-6">
          <Description text={task.description} onSave={(description) => change({ description })} />
          <Checklist taskId={task.id} />
          <Comments taskId={task.id} />
        </div>
        <div className="space-y-4 max-sm:order-first">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-1 sm:gap-4">
            <Field label="Column">
              <select
                className={FIELD} value={task.columnId}
                onChange={(event) => apply((current, now) => moveTask(current, task.id, event.target.value, null, now, me))}
              >
                {columnsOf(board).map((column) => <option key={column.id} value={column.id}>{column.name}</option>)}
              </select>
            </Field>
            <Field label="Priority">
              <select className={FIELD} value={task.priority} onChange={(event) => change({ priority: event.target.value as Priority })}>
                <option value="high">High</option>
                <option value="normal">Normal</option>
                <option value="low">Low</option>
              </select>
            </Field>
            <Field label="Due date"><DueField due={task.due} onSave={(due) => change({ due })} /></Field>
          </div>
          <PersonPicker selected={task.assigneeIds} onChange={(assigneeIds) => change({ assigneeIds })} />
          <LabelPicker selected={task.labelIds} onChange={(labelIds) => change({ labelIds })} />
        </div>
        <History task={task} />
        <div className="flex flex-wrap content-start gap-2">
          <Button onClick={archive}>
            {task.archivedAt === null
              ? <><Archive size={16} aria-hidden /> Archive</>
              : <><ArchiveRestore size={16} aria-hidden /> Put back</>}
          </Button>
          <Button look="danger" onClick={remove}><Trash2 size={16} aria-hidden /> Delete</Button>
        </div>
      </div>
      {notice}
    </Dialog>
  )
}

function DueField({ due, onSave }: { due: string | null; onSave: (due: string | null) => void }) {
  // While a year is typed, the field goes through years like 0002. Those are not saved.
  const [draft, setDraft] = useState<string | null>(null)
  return (
    <input
      type="date" className={FIELD} max="9999-12-31" value={draft ?? due ?? ''} onBlur={() => setDraft(null)}
      onChange={(event) => {
        const { value } = event.target
        setDraft(value)
        if (value === '' || (value.length === 10 && value >= '1900')) onSave(value || null)
      }}
    />
  )
}

function Description({ text, onSave }: { text: string; onSave: (text: string) => void }) {
  const [editing, setEditing] = useState(false)
  return (
    <section>
      <div className="mb-1 flex min-h-8 items-center justify-between">
        <h3 className="text-sm font-medium">Description</h3>
        {text && <Button look="quiet" onClick={() => setEditing(!editing)}>{editing ? 'Done' : 'Edit'}</Button>}
      </div>
      {text && !editing
        ? <LinkedText text={text} />
        : <EditableText label="Description" multiline maxLength={50_000} value={text} placeholder="What does someone need to know to do this?" onSave={onSave} onDone={() => setEditing(false)} />}
    </section>
  )
}

function History({ task }: { task: Task }) {
  const { board } = useBoard()
  const nameOf = (id: Id | null) => (id && board.people[id]?.name) || null
  const moves = Object.values(board.moves).filter((move) => move.taskId === task.id).sort((a, b) => b.createdAt - a.createdAt)
  return (
    <details className="text-sm">
      <summary className="w-fit cursor-pointer font-medium">History</summary>
      <ol className="mt-2 space-y-1">
        {moves.map((move, i) => (
          <li key={move.id}>
            {i === moves.length - 1 ? 'Added to' : 'Moved to'} {board.columns[move.columnId]?.name ?? 'a deleted column'}
            {nameOf(move.personId) && ` by ${nameOf(move.personId)}`}
            <span className="text-muted">, {formatDateTime(move.createdAt)}</span>
          </li>
        ))}
      </ol>
    </details>
  )
}
