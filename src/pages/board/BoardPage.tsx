import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { filterBoard, newTaskElementId } from './cards.ts'
import { knownFilter, NO_FILTER } from '../../domain/filter.ts'
import type { Board, Id, Time } from '../../domain/model.ts'
import { useNow, useShortcuts, useTitle } from '../../lib/hooks.ts'
import { closeTask, navigate, paths } from '../../lib/router.ts'
import { useMe } from '../../storage/settings.ts'
import { useSession } from '../../storage/useSession.ts'
import { Button } from '../../ui/controls.tsx'
import { BoardStatus } from '../BoardStatus.tsx'
import { ArchiveDialog } from './ArchiveDialog.tsx'
import { BoardHeader, type BoardDialog } from './BoardHeader.tsx'
import { BoardSettingsDialog } from './BoardSettingsDialog.tsx'
import { Columns } from './Columns.tsx'
import { BoardContext } from './context.ts'
import { LabelsDialog } from './LabelsDialog.tsx'
import { PeopleDialog } from './PeopleDialog.tsx'
import { ShortcutsDialog } from './ShortcutsDialog.tsx'
import { TaskDialog } from './TaskDialog.tsx'

export function BoardPage({ boardId, taskId }: { boardId: Id; taskId: Id | null }) {
  const [{ status, board, saveFailed, canUndo, canRedo }, session] = useSession(boardId)
  const { undo, redo } = session
  const storedMe = useMe(boardId)
  const me = storedMe && board?.people[storedMe] ? storedMe : null
  const now = useNow()
  const [chosenFilter, setFilter] = useState(NO_FILTER)
  const filter = useMemo(() => (board ? knownFilter(board, chosenFilter) : chosenFilter), [board, chosenFilter])
  const [dialog, setDialog] = useState<BoardDialog | null>(null)
  const [message, setMessage] = useState<{ text: string } | null>(null)
  const search = useRef<HTMLInputElement>(null)
  useTitle(board?.info.name ?? '')

  const notify = useCallback((text: string) => setMessage({ text }), [])
  // The undo of a message belongs to the change it speaks of, so the next change takes the message away.
  const apply = useCallback((operation: (current: Board, time: Time) => Board) => {
    setMessage(null)
    session.apply(operation)
  }, [session])
  useEffect(() => {
    if (!message) return
    const timer = setTimeout(() => setMessage(null), 8000)
    return () => clearTimeout(timer)
  }, [message])

  const view = useMemo(() => board && filterBoard(board, filter, now), [board, filter, now])
  const undoLast = useCallback(() => { setMessage(null); undo() }, [undo])
  const redoLast = () => { setMessage(null); redo() }
  const notice = useMemo(() => <Notice text={message?.text ?? null} onUndo={canUndo ? undoLast : null} />, [message, canUndo, undoLast])
  const context = useMemo(() => board && { board, apply, me, now, notify, notice }, [board, apply, me, now, notify, notice])
  useFocusAfterTask(taskId, taskId ? board?.tasks[taskId]?.columnId : undefined)

  useShortcuts([
    { key: 'n', run: () => view?.columns[0] && startNewTask(view.columns[0].id) },
    { key: '/', run: () => search.current?.focus() },
    { key: '?', run: () => setDialog('shortcuts') },
    { key: 'z', ctrl: true, run: undoLast },
    { key: 'z', ctrl: true, shift: true, run: redoLast },
    { key: 'y', ctrl: true, run: redoLast },
  ])

  if (!board || !view || !context) return <BoardStatus status={status === 'ready' ? 'loading' : status} />

  const closeDialog = () => setDialog(null)
  const task = taskId ? board.tasks[taskId] : undefined

  return (
    <BoardContext value={context}>
      <div className="flex h-full w-max min-w-full flex-col">
        <BoardHeader
          filter={filter} onFilter={setFilter} shown={view.shown} total={view.total} searchRef={search}
          onOpen={setDialog} canUndo={canUndo} canRedo={canRedo} onUndo={undoLast} onRedo={redoLast}
        />
        {saveFailed && (
          <div role="alert" className="sticky left-0 flex w-screen flex-wrap items-center gap-3 border-y border-danger bg-surface px-4 py-2">
            <p className="flex-1">The browser refused to store the last change. Export the board now, so that nothing is lost.</p>
            <Button onClick={session.retrySave}>Try again</Button>
          </div>
        )}
        <Columns view={view} />
      </div>

      {taskId && (task
        ? <TaskDialog key={taskId} task={task} onClose={() => closeTask(boardId)} />
        : <MissingTask boardId={boardId} />)}
      {dialog === 'people' && <PeopleDialog onClose={closeDialog} />}
      {dialog === 'labels' && <LabelsDialog onClose={closeDialog} />}
      {dialog === 'settings' && <BoardSettingsDialog onClose={closeDialog} />}
      {dialog === 'archive' && <ArchiveDialog onClose={closeDialog} />}
      {dialog === 'shortcuts' && <ShortcutsDialog onClose={closeDialog} />}

      {!task && !dialog && notice}
    </BoardContext>
  )
}

/** Above the buttons at the end of the columns, so that it covers none of them. */
function Notice({ text, onUndo }: { text: string | null; onUndo: (() => void) | null }) {
  return (
    <div role="status" className="pointer-events-none fixed inset-x-4 bottom-20 z-10 flex justify-center">
      {text && (
        <div className="pointer-events-auto flex items-center gap-3 rounded-md border border-line bg-surface py-2 pr-2 pl-4 shadow-lg">
          <p className="text-sm [overflow-wrap:anywhere]">{text}</p>
          {onUndo && <Button look="quiet" onClick={onUndo}>Undo</Button>}
        </div>
      )}
    </div>
  )
}

function startNewTask(columnId: Id): void {
  const element = document.getElementById(newTaskElementId(columnId))
  // Either the button that opens the field, or the field with a text in it.
  if (element instanceof HTMLButtonElement) element.click()
  else element?.focus()
}

/** The browser gives the focus back to the card. When that is gone, or new in another column, this finds the next best. */
function useFocusAfterTask(taskId: Id | null, columnId: Id | undefined): void {
  const last = useRef<{ taskId: Id; columnId: Id | undefined } | null>(null)
  useEffect(() => {
    if (taskId) {
      if (columnId) last.current = { taskId, columnId }
      return
    }
    if (!last.current) return
    const { taskId: closed, columnId: lane } = last.current
    last.current = null
    if (document.activeElement !== document.body) return
    const card = document.getElementById(`task-${closed}`) ?? document.querySelector<HTMLElement>(`#column-${lane} [data-testid="card"]`)
    ;(card ?? document.getElementById(newTaskElementId(lane!)))?.focus()
  }, [taskId, columnId])
}

/** The address of a task that was deleted: go back to the board. */
function MissingTask({ boardId }: { boardId: Id }) {
  useEffect(() => navigate(paths.board(boardId), { replace: true }), [boardId])
  return null
}
