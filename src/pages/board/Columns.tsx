import { useState } from 'react'
import { DragDropContext, Draggable, Droppable, type DragStart, type DragUpdate, type DropResult, type ResponderProvided } from '@hello-pangea/dnd'
import { Plus } from 'lucide-react'
import { moveColumn, moveTask } from '../../domain/operations.ts'
import { Button } from '../../ui/controls.tsx'
import type { BoardView } from './cards.ts'
import { ColumnDialog } from './ColumnDialog.tsx'
import { ColumnLane } from './ColumnLane.tsx'
import { useBoard } from './context.ts'

/**
 * All columns, and everything that is dragged. The library calls back when something is dropped, for the mouse, a
 * finger and the keyboard alike.
 */
export function Columns({ view }: { view: BoardView }) {
  const { board, apply, me } = useBoard()
  const [adding, setAdding] = useState(false)

  const drop = ({ type, draggableId, source, destination }: DropResult) => {
    if (!destination || (destination.droppableId === source.droppableId && destination.index === source.index)) return
    const siblings = type === 'column' ? view.columns : view.tasks[destination.droppableId]!
    // The index counts only what the filter shows, so the task goes in front of the card it was dropped on.
    const before = siblings.filter((sibling) => sibling.id !== draggableId)[destination.index]?.id ?? null
    apply((current, now) => type === 'column'
      ? moveColumn(current, draggableId, before, now)
      : moveTask(current, draggableId, destination.droppableId, before, now, me))
  }

  // What a screen reader hears while something is moved with the keyboard.
  const nameOf = ({ type, draggableId }: DragStart) =>
    (type === 'column' ? board.columns[draggableId]?.name : board.tasks[draggableId]?.title) ?? ''
  const placeOf = ({ type, destination }: DragUpdate) => {
    if (!destination) return 'not over a column'
    const position = `position ${destination.index + 1}`
    return type === 'column' ? position : `${board.columns[destination.droppableId]?.name}, ${position}`
  }
  const start = (event: DragStart, { announce }: ResponderProvided) =>
    announce(`Lifted ${nameOf(event)}. Move it with the arrow keys, drop it with space, cancel with Escape.`)
  const update = (event: DragUpdate, { announce }: ResponderProvided) => announce(`${nameOf(event)}: ${placeOf(event)}.`)
  const end = (event: DropResult, { announce }: ResponderProvided) => {
    announce(event.reason === 'CANCEL' || !event.destination ? `${nameOf(event)} is back where it was.` : `Dropped ${nameOf(event)}: ${placeOf(event)}.`)
    drop(event)
  }

  return (
    <main className="flex min-h-0 flex-1">
      <DragDropContext
        onDragStart={start} onDragUpdate={update} onDragEnd={end}
        dragHandleUsageInstructions="Press space to lift it, the arrow keys to move it, space again to drop it, and Escape to cancel. Screen readers have to be in focus mode for this."
      >
        <Droppable droppableId="board" type="column" direction="horizontal">
          {(droppable) => (
            <div ref={droppable.innerRef} {...droppable.droppableProps} className="flex min-h-0 px-1.5 pb-3 sm:px-2.5">
              {view.columns.map((column, index) => (
                <Draggable key={column.id} draggableId={column.id} index={index}>
                  {(draggable) => (
                    <div ref={draggable.innerRef} {...draggable.draggableProps} className="flex h-full w-[min(18.5rem,86vw)] shrink-0 px-1.5">
                      <ColumnLane
                        column={column} view={view} handleProps={draggable.dragHandleProps}
                        isFirst={index === 0} isLast={index === view.columns.length - 1}
                      />
                    </div>
                  )}
                </Draggable>
              ))}
              {droppable.placeholder}
            </div>
          )}
        </Droppable>
      </DragDropContext>
      <div className="shrink-0 pr-4">
        <Button look="quiet" className="text-muted" onClick={() => setAdding(true)}><Plus size={16} aria-hidden /> Add column</Button>
      </div>
      {adding && <ColumnDialog column={null} onClose={() => setAdding(false)} />}
    </main>
  )
}
