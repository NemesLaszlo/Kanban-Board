import { useState } from 'react'
import { Copy, Download, MoreHorizontal, Trash2 } from 'lucide-react'
import { largest, lastChange } from '../../domain/entity.ts'
import { COLLECTIONS, type Board, type Entity, type Id, type Stage, type Time } from '../../domain/model.ts'
import { count, formatAgo } from '../../lib/format.ts'
import { paths } from '../../lib/router.ts'
import { exportBoards } from '../../storage/file.ts'
import { Button } from '../../ui/controls.tsx'
import { ConfirmDialog } from '../../ui/Dialog.tsx'
import { MenuItem, Popover } from '../../ui/Popover.tsx'

interface Props {
  boards: Board[]
  now: Time
  onCopy: (board: Board) => void
  onDelete: (id: Id) => void
}

/** All boards of this browser, the one that changed last first. */
export function BoardList({ boards, now, onCopy, onDelete }: Props) {
  const [deleting, setDeleting] = useState<Board | null>(null)
  const sorted = boards.map((board) => ({ board, changedAt: lastActivity(board) })).sort((a, b) => b.changedAt - a.changedAt)
  return (
    <>
      <ul className="divide-y divide-line rounded-lg border border-line bg-surface">
        {sorted.map(({ board, changedAt }) => (
          <li key={board.id} className="relative flex items-start gap-3 p-4 hover:bg-ink/3">
            <div className="min-w-0 flex-1">
              <h2 className="font-semibold [overflow-wrap:anywhere]">
                {/* The link covers the whole row. */}
                <a href={paths.board(board.id)} className="after:absolute after:inset-0">{board.info.name}</a>
              </h2>
              {board.info.description && <p className="mt-0.5 [overflow-wrap:anywhere]">{board.info.description}</p>}
              <p className="mt-1 text-sm text-muted">{describeStages(board)}. Changed {formatAgo(changedAt, now)}.</p>
            </div>
            {/* Above that link. */}
            <div className="relative">
              <Popover label={`Actions for ${board.info.name}`} icon={MoreHorizontal}>
                <MenuItem icon={Download} onClick={() => exportBoards([board], board.info.name)}>Export as a file</MenuItem>
                <MenuItem icon={Copy} onClick={() => onCopy(board)}>Make a copy</MenuItem>
                <MenuItem icon={Trash2} danger onClick={() => setDeleting(board)}>Delete</MenuItem>
              </Popover>
            </div>
          </li>
        ))}
      </ul>
      {deleting && <DeleteBoardDialog board={deleting} onClose={() => setDeleting(null)} onDelete={onDelete} />}
    </>
  )
}

/** When anything in the board was last changed, added or deleted. */
function lastActivity(board: Board): Time {
  const entities = COLLECTIONS.flatMap((name) => Object.values(board[name]) as Entity[])
  return [board.info, ...entities].reduce((latest, entity) => Math.max(latest, lastChange(entity)), largest(Object.values(board.deleted), 0))
}

/** How many tasks are waiting, in progress and done. Archived tasks are not on the board, so they do not count. */
function describeStages(board: Board): string {
  const counts: Record<Stage, number> = { waiting: 0, active: 0, done: 0 }
  for (const task of Object.values(board.tasks)) {
    if (task.archivedAt === null) counts[board.columns[task.columnId]!.stage]++
  }
  return `${counts.waiting} waiting, ${counts.active} in progress, ${counts.done} done`
}

/** A deleted board cannot be brought back with undo, so this asks first and offers the export. */
function DeleteBoardDialog({ board, onClose, onDelete }: { board: Board; onClose: () => void; onDelete: (id: Id) => void }) {
  return (
    <ConfirmDialog title={`Delete “${board.info.name}”?`} action="Delete board" onClose={onClose} onConfirm={() => onDelete(board.id)}>
      <p>The board and its {count(Object.keys(board.tasks).length, 'task')} will be gone from this browser. This cannot be undone.</p>
      <p className="mt-3"><Button onClick={() => exportBoards([board], board.info.name)}><Download size={16} aria-hidden /> Export it first</Button></p>
    </ConfirmDialog>
  )
}
