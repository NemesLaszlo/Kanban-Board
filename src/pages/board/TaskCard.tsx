import { memo, useRef } from 'react'
import { Draggable } from '@hello-pangea/dnd'
import { ArrowDown, ArrowUp, CalendarClock, ListChecks, MessageSquare } from 'lucide-react'
import { daysUntil } from '../../domain/dates.ts'
import type { Board, Id, Task, Time } from '../../domain/model.ts'
import { formatDue } from '../../lib/format.ts'
import { openTask } from '../../lib/router.ts'
import { Avatar, LabelChip } from '../../ui/controls.tsx'
import type { CardCounts } from './cards.ts'

/**
 * The card gets what it shows as props and does not use BoardContext, or every change of the board would draw every
 * card.
 */
interface Props {
  task: Task
  index: number
  boardId: Id
  people: Board['people']
  labels: Board['labels']
  counts: CardCounts
  finished: boolean
  now: Time
}

/** A tap that takes longer, or moves by more pixels, is meant to lift the card. */
const TAP = { time: 500, distance: 10 }

/** A task on the board. A click or Enter opens it. */
function TaskCardView({ task, index, boardId, people, labels, counts, finished, now }: Props) {
  const open = () => openTask(boardId, task.id)
  const touch = useRef({ x: 0, y: 0, time: 0 })
  const hasFooter = task.due || counts.items || counts.comments || task.assigneeIds.length > 0 || task.priority !== 'normal'

  return (
    <Draggable draggableId={task.id} index={index}>
      {(draggable, { isDragging }) => (
        <div
          ref={draggable.innerRef} {...draggable.draggableProps} {...draggable.dragHandleProps}
          onClick={open}
          onTouchStart={(event) => {
            const { clientX: x, clientY: y } = event.touches[0]!
            touch.current = { x, y, time: event.timeStamp }
          }}
          onTouchEnd={(event) => {
            // The library lifts a card after 0.12 seconds and then prevents the click. Many taps take longer than that.
            if (!event.defaultPrevented) return
            const { clientX, clientY } = event.changedTouches[0]!
            const { x, y, time } = touch.current
            if (event.timeStamp - time < TAP.time && Math.hypot(clientX - x, clientY - y) < TAP.distance) open()
          }}
          onKeyDown={(event) => {
            // Space lifts the card, so Enter opens it.
            if (event.key === 'Enter' && !isDragging) open()
          }}
          id={`task-${task.id}`} data-testid="card"
          className={`mb-2 cursor-pointer rounded-md border bg-surface p-2.5 select-none ${isDragging ? 'border-accent shadow-lg' : 'border-line hover:border-field'}`}
        >
          {task.labelIds.length > 0 && (
            <div className="mb-1 flex flex-wrap gap-x-3 gap-y-0.5">
              {task.labelIds.map((id) => <LabelChip key={id} label={labels[id]!} />)}
            </div>
          )}
          <p className="[overflow-wrap:anywhere]">{task.title}</p>
          {hasFooter && (
            <div className="mt-2 flex min-h-6 flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
              <Priority priority={task.priority} />
              {task.due && <Due due={task.due} finished={finished} now={now} />}
              {counts.items > 0 && (
                <span className="inline-flex items-center gap-1">
                  <ListChecks size={14} aria-hidden /> {counts.itemsDone}/{counts.items} <span className="sr-only">items done</span>
                </span>
              )}
              {counts.comments > 0 && (
                <span className="inline-flex items-center gap-1">
                  <MessageSquare size={13} aria-hidden /> {counts.comments} <span className="sr-only">{counts.comments === 1 ? 'comment' : 'comments'}</span>
                </span>
              )}
              <span className="ml-auto flex flex-wrap gap-0.5">
                {task.assigneeIds.map((id) => <Avatar key={id} person={people[id]!} />)}
              </span>
            </div>
          )}
        </div>
      )}
    </Draggable>
  )
}

/** Drawn again only when its own task changes, which keeps boards with hundreds of cards quick. */
export const TaskCard = memo(TaskCardView)

/** Only when it is not the normal one. */
function Priority({ priority }: { priority: Task['priority'] }) {
  if (priority === 'normal') return null
  return priority === 'high'
    ? <span className="inline-flex items-center gap-0.5 font-medium text-danger"><ArrowUp size={14} aria-hidden /> High</span>
    : <span className="inline-flex items-center gap-0.5"><ArrowDown size={14} aria-hidden /> Low</span>
}

/** Red when it is over, yellow from two days before. A finished task has neither. */
function Due({ due, finished, now }: { due: string; finished: boolean; now: Time }) {
  const days = daysUntil(due, now)
  const late = !finished && days < 0
  const soon = !finished && days >= 0 && days <= 2
  return (
    <span className={`inline-flex items-center gap-1 ${late ? 'font-medium text-danger' : soon ? 'font-medium text-warning' : ''}`}>
      <CalendarClock size={14} aria-hidden />
      <span className="sr-only">Due</span> {formatDue(due, now)}{late && ' (overdue)'}
    </span>
  )
}
