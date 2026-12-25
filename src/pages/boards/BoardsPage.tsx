import { useRef, useState } from 'react'
import { Copy, Download, FileUp, Monitor, Moon, MoreHorizontal, Plus, Sun, Trash2 } from 'lucide-react'
import { largest, lastChange } from '../../domain/entity.ts'
import { COLLECTIONS, type Board, type Entity, type Id, type Stage, type Time } from '../../domain/model.ts'
import { DAY } from '../../domain/dates.ts'
import { sampleBoard } from '../../domain/sample.ts'
import { count, formatAgo } from '../../lib/format.ts'
import { useNow, useTitle } from '../../lib/hooks.ts'
import { navigate, paths } from '../../lib/router.ts'
import { addBoards, deleteBoard, keepStorage, loadBoards } from '../../storage/database.ts'
import { copyBoard, exportBoards, FileError, planImport, readFile, type ImportEntry } from '../../storage/file.ts'
import { changeSettings, useSettings, type Settings } from '../../storage/settings.ts'
import { Button } from '../../ui/controls.tsx'
import { ConfirmDialog, Dialog, DialogActions } from '../../ui/Dialog.tsx'
import { MenuItem, Popover } from '../../ui/Popover.tsx'
import { Select, type SelectOption } from '../../ui/Select.tsx'
import { ImportDialog } from './ImportDialog.tsx'
import { NewBoardDialog } from './NewBoardDialog.tsx'
import { useBoards } from './useBoards.ts'

function lastActivity(board: Board): Time {
  const entities = COLLECTIONS.flatMap((name) => Object.values(board[name]) as Entity[])
  return [board.info, ...entities].reduce((latest, entity) => Math.max(latest, lastChange(entity)), largest(Object.values(board.deleted), 0))
}

function stageCounts(board: Board): Record<Stage, number> {
  const counts = { waiting: 0, active: 0, done: 0 }
  for (const task of Object.values(board.tasks)) {
    if (task.archivedAt === null) counts[board.columns[task.columnId]!.stage]++
  }
  return counts
}

const THEMES: SelectOption<Settings['theme']>[] = [
  { value: 'system', label: 'As the system', mark: <Monitor size={16} className="text-muted" /> },
  { value: 'light', label: 'Light', mark: <Sun size={16} className="text-muted" /> },
  { value: 'dark', label: 'Dark', mark: <Moon size={16} className="text-muted" /> },
]

export function BoardsPage() {
  useTitle('')
  const now = useNow()
  const { boards, failed, reload } = useBoards()
  const { theme, lastBackup } = useSettings()
  const [creating, setCreating] = useState(false)
  const [deleting, setDeleting] = useState<Board | null>(null)
  const [importing, setImporting] = useState<ImportEntry[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const fileInput = useRef<HTMLInputElement>(null)

  const open = async (board: Board) => {
    try {
      await addBoards([board])
      void keepStorage()
      navigate(paths.board(board.id))
    } catch {
      setError('The browser refused to store the board. In a private window, or when the disk is full, it may not allow it.')
    }
  }

  const change = async (work: Promise<void>) => {
    try {
      await work
    } catch {
      setError('The browser could not store this change.')
    }
    reload()
  }

  const chooseFile = async (file: File) => {
    try {
      setImporting(planImport(await readFile(file), await loadBoards()))
    } catch (problem) {
      setError(problem instanceof FileError ? problem.message : 'The file could not be read.')
    }
  }

  const backUp = () => {
    exportBoards(boards!, 'all boards')
    changeSettings({ lastBackup: Date.now() })
  }

  const backupIsOld = lastBackup === null || now - lastBackup > 14 * DAY
  const sorted = boards?.map((board) => ({ board, changedAt: lastActivity(board) })).sort((a, b) => b.changedAt - a.changedAt)

  return (
    <div className="mx-auto flex min-h-full max-w-4xl flex-col px-4 py-6 sm:py-10">
      <main className="flex-1">
        <div className="mb-5 flex flex-wrap items-center gap-2">
          <h1 className="mr-auto text-2xl font-semibold">Boards</h1>
          <Button onClick={() => fileInput.current!.click()}><FileUp size={16} aria-hidden /> Import</Button>
          <Button look="primary" onClick={() => setCreating(true)}><Plus size={16} aria-hidden /> New board</Button>
          <input
            ref={fileInput} type="file" accept=".json,application/json" className="hidden" aria-label="Board file"
            onChange={(event) => {
              const file = event.target.files?.[0]
              // The same file can be chosen again.
              event.target.value = ''
              if (file) void chooseFile(file)
            }}
          />
        </div>

        {failed && (
          <p role="alert" className="rounded-md border border-danger bg-surface p-4">
            This browser does not let the app store anything, so it cannot keep a board. A private window can be the reason.
          </p>
        )}

        {sorted?.length === 0 && (
          <div className="rounded-lg border border-line bg-surface p-6">
            <h2 className="text-lg font-semibold">No boards yet</h2>
            <p className="mt-2 max-w-prose text-muted">
              Boards are stored in this browser only: there is no account and nothing is sent anywhere. To work with others,
              export a board as a file. When a colleague sends their copy back, importing it merges both.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Button look="primary" onClick={() => setCreating(true)}>Create a board</Button>
              <Button onClick={() => void open(sampleBoard(Date.now()))}>Open an example</Button>
            </div>
          </div>
        )}

        {sorted && sorted.length > 0 && (
          <ul className="divide-y divide-line rounded-lg border border-line bg-surface">
            {sorted.map(({ board, changedAt }) => {
              const stages = stageCounts(board)
              return (
                <li key={board.id} className="relative flex items-start gap-3 p-4 hover:bg-ink/3">
                  <div className="min-w-0 flex-1">
                    <h2 className="font-semibold [overflow-wrap:anywhere]">
                      {/* The link covers the whole row. */}
                      <a href={paths.board(board.id)} className="after:absolute after:inset-0">{board.info.name}</a>
                    </h2>
                    {board.info.description && <p className="mt-0.5 [overflow-wrap:anywhere]">{board.info.description}</p>}
                    <p className="mt-1 text-sm text-muted">
                      {stages.waiting} waiting, {stages.active} in progress, {stages.done} done. Changed {formatAgo(changedAt, now)}.
                    </p>
                  </div>
                  <div className="relative">
                    <BoardMenu
                      board={board}
                      onCopy={() => void change(addBoards([copyBoard(board, 'copy', Date.now())]))}
                      onDelete={() => setDeleting(board)}
                    />
                  </div>
                </li>
              )
            })}
          </ul>
        )}

        {boards && boards.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
            <p className={`flex-1 basis-72 text-sm ${backupIsOld ? '' : 'text-muted'}`}>
              {lastBackup === null ? 'There is no backup yet.' : `The last backup was ${formatAgo(lastBackup, now)}.`}
              {backupIsOld && ' Boards are gone when the data of this browser is cleared, so keep a copy as a file.'}
            </p>
            <Button onClick={backUp}><Download size={16} aria-hidden /> Back up all boards</Button>
          </div>
        )}
      </main>

      <footer className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-line pt-4 text-sm text-muted">
        <a className="underline hover:text-ink" href="https://github.com/NemesLaszlo/Kanban-Board/blob/main/docs/user-guide.md">User guide</a>
        <a className="underline hover:text-ink" href="https://github.com/NemesLaszlo/Kanban-Board">Source code</a>
        <div className="ml-auto flex items-center gap-2">
          <label htmlFor="colors">Colors</label>
          <Select id="colors" className="w-44" value={theme} options={THEMES} onChange={(next) => changeSettings({ theme: next })} />
        </div>
      </footer>

      {creating && <NewBoardDialog onClose={() => setCreating(false)} onCreate={open} />}
      {importing && (
        <ImportDialog
          entries={importing} onClose={() => setImporting(null)}
          onImport={(imported) => {
            setImporting(null)
            void keepStorage()
            void change(addBoards(imported))
          }}
        />
      )}
      {deleting && (
        <DeleteBoardDialog board={deleting} onClose={() => setDeleting(null)} onDelete={(id) => void change(deleteBoard(id))} />
      )}
      {error && (
        <Dialog title="That did not work" onClose={() => setError(null)}>
          <p>{error}</p>
          <DialogActions><Button look="primary" onClick={() => setError(null)}>Close</Button></DialogActions>
        </Dialog>
      )}
    </div>
  )
}

function BoardMenu({ board, onCopy, onDelete }: { board: Board; onCopy: () => void; onDelete: () => void }) {
  return (
    <Popover label={`Actions for ${board.info.name}`} icon={MoreHorizontal}>
      <MenuItem icon={Download} onClick={() => exportBoards([board], board.info.name)}>Export as a file</MenuItem>
      <MenuItem icon={Copy} onClick={onCopy}>Make a copy</MenuItem>
      <MenuItem icon={Trash2} danger onClick={onDelete}>Delete</MenuItem>
    </Popover>
  )
}

function DeleteBoardDialog({ board, onClose, onDelete }: { board: Board; onClose: () => void; onDelete: (id: Id) => void }) {
  return (
    <ConfirmDialog title={`Delete “${board.info.name}”?`} action="Delete board" onClose={onClose} onConfirm={() => onDelete(board.id)}>
      <p>The board and its {count(Object.keys(board.tasks).length, 'task')} will be gone from this browser. This cannot be undone.</p>
      <p className="mt-3"><Button onClick={() => exportBoards([board], board.info.name)}><Download size={16} aria-hidden /> Export it first</Button></p>
    </ConfirmDialog>
  )
}
