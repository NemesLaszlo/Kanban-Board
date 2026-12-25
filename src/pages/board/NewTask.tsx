import { useRef } from 'react'
import { newId, type Column, type Task } from '../../domain/model.ts'
import { addTask, changeTask } from '../../domain/operations.ts'
import { useDraft } from '../../lib/drafts.ts'
import { count } from '../../lib/format.ts'
import { Button } from '../../ui/controls.tsx'
import { newTaskElementId, newTaskKey } from './cards.ts'
import { useBoard } from './context.ts'
import { FIELD } from '../../ui/styles.ts'

const MAX_TITLE = 500

interface Props {
  column: Column
  autoFocus: boolean
  /** Whether the filter hides a task. */
  isHidden: (task: Task) => boolean
  /** With `true`, the focus goes back to the button. */
  onClose: (focus: boolean) => void
}

/** Stays open after a task, for the next one. Several lines, pasted from a list, become several tasks. */
export function NewTask({ column, autoFocus, isHidden, onClose }: Props) {
  const { board, apply, me, notify } = useBoard()
  const [text, setText] = useDraft(newTaskKey(board.id, column.id))
  const field = useRef<HTMLTextAreaElement>(null)

  const add = () => {
    const titles = text.split('\n').map((line) => line.trim()).filter(Boolean)
    if (titles.length === 0) return
    let hidden = 0
    apply((current, now) => titles.reduce((next, title) => {
      const id = newId()
      const added = addTask(next, { id, title: title.slice(0, MAX_TITLE), columnId: column.id, personId: me }, now)
      if (added.tasks[id] && isHidden(added.tasks[id])) hidden++
      // The end of a title that is too long is not lost.
      return title.length > MAX_TITLE ? changeTask(added, id, { description: title }, now) : added
    }, current))
    if (hidden > 0) notify(`${count(hidden, 'task')} added, but hidden by the filter.`)
    setText('')
    field.current?.focus()
    requestAnimationFrame(() => field.current?.scrollIntoView({ block: 'nearest' }))
  }

  return (
    <form onSubmit={(event) => { event.preventDefault(); add() }}>
      <textarea
        id={newTaskElementId(column.id)} ref={field} rows={2} autoFocus={autoFocus} value={text} aria-label={`New task in ${column.name}`} placeholder="What has to be done?"
        className={`${FIELD} block resize-none`}
        onChange={(event) => setText(event.target.value)}
        onBlur={(event) => {
          if (!text.trim() && !event.currentTarget.form!.contains(event.relatedTarget)) onClose(false)
        }}
        onKeyDown={(event) => {
          if (event.key === 'Escape' && !text.trim()) onClose(true)
          if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
            event.preventDefault()
            add()
          }
        }}
      />
      <div className="mt-1.5 flex gap-2">
        <Button type="submit" look="primary">Add</Button>
        <Button look="quiet" onClick={() => { setText(''); onClose(true) }}>Close</Button>
      </div>
    </form>
  )
}
