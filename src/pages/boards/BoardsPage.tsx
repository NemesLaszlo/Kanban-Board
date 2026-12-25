import { useRef, useState } from 'react'
import { Download, FileUp, Monitor, Moon, Plus, Sun } from 'lucide-react'
import { DAY } from '../../domain/dates.ts'
import type { Board, Time } from '../../domain/model.ts'
import { sampleBoard } from '../../domain/sample.ts'
import { formatAgo } from '../../lib/format.ts'
import { useNow, useTitle } from '../../lib/hooks.ts'
import { exportBoards } from '../../storage/file.ts'
import { changeSettings, useSettings, type Settings } from '../../storage/settings.ts'
import { Button } from '../../ui/controls.tsx'
import { Dialog, DialogActions } from '../../ui/Dialog.tsx'
import { Select, type SelectOption } from '../../ui/Select.tsx'
import { BoardList } from './BoardList.tsx'
import { ImportDialog } from './ImportDialog.tsx'
import { NewBoardDialog } from './NewBoardDialog.tsx'
import { useBoardActions } from './useBoardActions.ts'
import { useBoards } from './useBoards.ts'

/** The first page: all boards of this browser, with import, backup and the choice of colors. */
export function BoardsPage() {
  useTitle('')
  const now = useNow()
  const { boards, failed, reload } = useBoards()
  const actions = useBoardActions(reload)
  const [creating, setCreating] = useState(false)

  return (
    <div className="mx-auto flex min-h-full max-w-4xl flex-col px-4 py-6 sm:py-10">
      <main className="flex-1">
        <div className="mb-5 flex flex-wrap items-center gap-2">
          <h1 className="mr-auto text-2xl font-semibold">Boards</h1>
          <ImportButton onChoose={(file) => void actions.chooseFile(file)} />
          <Button look="primary" onClick={() => setCreating(true)}><Plus size={16} aria-hidden /> New board</Button>
        </div>

        {failed && (
          <p role="alert" className="rounded-md border border-danger bg-surface p-4">
            This browser does not let the app store anything, so it cannot keep a board. A private window can be the reason.
          </p>
        )}
        {boards?.length === 0 && (
          <NoBoards onCreate={() => setCreating(true)} onOpenExample={() => void actions.create(sampleBoard(Date.now()))} />
        )}
        {boards && boards.length > 0 && (
          <>
            <BoardList boards={boards} now={now} onCopy={actions.copy} onDelete={actions.remove} />
            <Backup boards={boards} now={now} />
          </>
        )}
      </main>
      <Footer />

      {creating && <NewBoardDialog onClose={() => setCreating(false)} onCreate={actions.create} />}
      {actions.importing && <ImportDialog entries={actions.importing} onClose={actions.cancelImport} onImport={actions.confirmImport} />}
      {actions.error && (
        <Dialog title="That did not work" onClose={actions.clearError}>
          <p>{actions.error}</p>
          <DialogActions><Button look="primary" onClick={actions.clearError}>Close</Button></DialogActions>
        </Dialog>
      )}
    </div>
  )
}

/** A button of the app in front of the file field of the browser, which cannot be styled. */
function ImportButton({ onChoose }: { onChoose: (file: File) => void }) {
  const input = useRef<HTMLInputElement>(null)
  return (
    <>
      <Button onClick={() => input.current!.click()}><FileUp size={16} aria-hidden /> Import</Button>
      <input
        ref={input} type="file" accept=".json,application/json" className="hidden" aria-label="Board file"
        onChange={(event) => {
          const file = event.target.files?.[0]
          // The same file can be chosen again.
          event.target.value = ''
          if (file) onChoose(file)
        }}
      />
    </>
  )
}

/** What a new visitor sees: how the app keeps its data, and two ways to start. */
function NoBoards({ onCreate, onOpenExample }: { onCreate: () => void; onOpenExample: () => void }) {
  return (
    <div className="rounded-lg border border-line bg-surface p-6">
      <h2 className="text-lg font-semibold">No boards yet</h2>
      <p className="mt-2 max-w-prose text-muted">
        Boards are stored in this browser only: there is no account and nothing is sent anywhere. To work with others,
        export a board as a file. When a colleague sends their copy back, importing it merges both.
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        <Button look="primary" onClick={onCreate}>Create a board</Button>
        <Button onClick={onOpenExample}>Open an example</Button>
      </div>
    </div>
  )
}

/** Says when the last backup was made, and says it louder after two weeks: the browser is the only place with the data. */
function Backup({ boards, now }: { boards: Board[]; now: Time }) {
  const { lastBackup } = useSettings()
  const isOld = lastBackup === null || now - lastBackup > 14 * DAY
  const backUp = () => {
    exportBoards(boards, 'all boards')
    changeSettings({ lastBackup: Date.now() })
  }
  return (
    <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
      <p className={`flex-1 basis-72 text-sm ${isOld ? '' : 'text-muted'}`}>
        {lastBackup === null ? 'There is no backup yet.' : `The last backup was ${formatAgo(lastBackup, now)}.`}
        {isOld && ' Boards are gone when the data of this browser is cleared, so keep a copy as a file.'}
      </p>
      <Button onClick={backUp}><Download size={16} aria-hidden /> Back up all boards</Button>
    </div>
  )
}

const THEMES: SelectOption<Settings['theme']>[] = [
  { value: 'system', label: 'As the system', mark: <Monitor size={16} className="text-muted" /> },
  { value: 'light', label: 'Light', mark: <Sun size={16} className="text-muted" /> },
  { value: 'dark', label: 'Dark', mark: <Moon size={16} className="text-muted" /> },
]

/** Links, and the colors of the whole app. */
function Footer() {
  const { theme } = useSettings()
  return (
    <footer className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-line pt-4 text-sm text-muted">
      <a className="underline hover:text-ink" href="https://github.com/NemesLaszlo/Kanban-Board/blob/main/docs/user-guide.md">User guide</a>
      <a className="underline hover:text-ink" href="https://github.com/NemesLaszlo/Kanban-Board">Source code</a>
      <div className="ml-auto flex items-center gap-2">
        <label htmlFor="colors">Colors</label>
        <Select id="colors" className="w-44" value={theme} options={THEMES} onChange={(next) => changeSettings({ theme: next })} />
      </div>
    </footer>
  )
}
