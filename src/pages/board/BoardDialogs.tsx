import { ArchiveDialog } from './ArchiveDialog.tsx'
import { BoardSettingsDialog } from './BoardSettingsDialog.tsx'
import { LabelsDialog } from './LabelsDialog.tsx'
import { PeopleDialog } from './PeopleDialog.tsx'
import { ShortcutsDialog } from './ShortcutsDialog.tsx'

/** The dialogs that open from the header and its menu. One at a time. */
const DIALOGS = {
  people: PeopleDialog,
  labels: LabelsDialog,
  settings: BoardSettingsDialog,
  archive: ArchiveDialog,
  shortcuts: ShortcutsDialog,
}
export type BoardDialog = keyof typeof DIALOGS

/** The dialog with this name. */
export function OpenDialog({ name, onClose }: { name: BoardDialog; onClose: () => void }) {
  const Dialog = DIALOGS[name]
  return <Dialog onClose={onClose} />
}
