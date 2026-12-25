import { useEffect, useMemo, useRef, useState } from 'react'
import { knownFilter, NO_FILTER } from '../../domain/filter.ts'
import type { Board, Id } from '../../domain/model.ts'
import { useNow, useShortcuts, useTitle } from '../../lib/hooks.ts'
import { closeTask, navigate, paths } from '../../lib/router.ts'
import { beforeUpdate } from '../../lib/updates.ts'
import type { BoardSession, SessionState } from '../../storage/session.ts'
import { useMe } from '../../storage/settings.ts'
import { useSession } from '../../storage/useSession.ts'
import { Button } from '../../ui/controls.tsx'
import { BoardStatus } from '../BoardStatus.tsx'
import { OpenDialog, type BoardDialog } from './BoardDialogs.tsx'
import { BoardHeader } from './BoardHeader.tsx'
import { filterBoard } from './cards.ts'
import { Columns } from './Columns.tsx'
import { BoardContext } from './context.ts'
import { startNewTask, useFocusAfterTask } from './focus.ts'
import { Notice } from './Notice.tsx'
import { TaskDialog } from './TaskDialog.tsx'
import { useChanges } from './useChanges.ts'

/**
 * The page of one board. This part opens the board and waits for it. The task in the address is open in a dialog over the
 * board, see src/lib/router.ts.
 */
export function BoardPage({ boardId, taskId }: { boardId: Id; taskId: Id | null }) {
  const [state, session] = useSession(boardId)
  const { status, board } = state
  useTitle(board?.info.name ?? '')
  if (!board) return <BoardStatus status={status === 'ready' ? 'loading' : status} />
  return <OpenBoard board={board} state={state} session={session} taskId={taskId} />
}

/** The board itself: gives everything below it the board and the ways to change it, through BoardContext. */
function OpenBoard({ board, state, session, taskId }: { board: Board; state: SessionState; session: BoardSession; taskId: Id | null }) {
  const { saveFailed, canUndo, canRedo } = state
  const { message, notify, apply, undo, redo } = useChanges(session)
  const now = useNow()
  useEffect(() => beforeUpdate(session.whenSaved), [session])
  // The person can be deleted, here or in another tab.
  const storedMe = useMe(board.id)
  const me = storedMe && board.people[storedMe] ? storedMe : null

  const [chosenFilter, setFilter] = useState(NO_FILTER)
  const filter = useMemo(() => knownFilter(board, chosenFilter), [board, chosenFilter])
  const view = useMemo(() => filterBoard(board, filter, now), [board, filter, now])
  const [dialog, setDialog] = useState<BoardDialog | null>(null)
  const search = useRef<HTMLInputElement>(null)

  const notice = useMemo(() => <Notice text={message} onUndo={canUndo ? undo : null} />, [message, canUndo, undo])
  const context = useMemo(() => ({ board, apply, me, now, notify, notice }), [board, apply, me, now, notify, notice])
  const task = taskId ? board.tasks[taskId] : undefined
  useFocusAfterTask(taskId, task?.columnId)

  // ShortcutsDialog lists them for the user, except Ctrl+Y.
  useShortcuts([
    { key: 'n', run: () => view.columns[0] && startNewTask(view.columns[0].id) },
    { key: '/', run: () => search.current?.focus() },
    { key: '?', run: () => setDialog('shortcuts') },
    { key: 'z', ctrl: true, run: undo },
    { key: 'z', ctrl: true, shift: true, run: redo },
    { key: 'y', ctrl: true, run: redo },
  ])

  return (
    <BoardContext value={context}>
      <div className="flex h-full w-max min-w-full flex-col">
        <BoardHeader
          filter={filter} onFilter={setFilter} shown={view.shown} total={view.total} searchRef={search}
          onOpen={setDialog} canUndo={canUndo} canRedo={canRedo} onUndo={undo} onRedo={redo}
        />
        {saveFailed && <SaveFailed onRetry={session.retrySave} />}
        <Columns view={view} />
      </div>

      {task && <TaskDialog key={task.id} task={task} onClose={() => closeTask(board.id)} />}
      {taskId && !task && <MissingTask boardId={board.id} />}
      {dialog && <OpenDialog name={dialog} onClose={() => setDialog(null)} />}
      {/* An open dialog shows the message itself. */}
      {!task && !dialog && notice}
    </BoardContext>
  )
}

/** A change that is not stored is never silent: it would be gone with the tab. */
function SaveFailed({ onRetry }: { onRetry: () => void }) {
  return (
    <div role="alert" className="sticky left-0 flex w-screen flex-wrap items-center gap-3 border-y border-danger bg-surface px-4 py-2">
      <p className="flex-1">The browser refused to store the last change. Export the board now, so that nothing is lost.</p>
      <Button onClick={onRetry}>Try again</Button>
    </div>
  )
}

/** The address of a task that was deleted: go back to the board. */
function MissingTask({ boardId }: { boardId: Id }) {
  useEffect(() => navigate(paths.board(boardId), { replace: true }), [boardId])
  return null
}
