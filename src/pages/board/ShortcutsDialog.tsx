import { Dialog } from '../../ui/Dialog.tsx'

/**
 * The first four and the last one are handled in BoardPage.tsx, the others by the cards, the drag and drop library and
 * the dialogs.
 */
const SHORTCUTS: [keys: string[], action: string][] = [
  [['N'], 'New task in the first column'],
  [['/'], 'Search'],
  [['Ctrl', 'Z'], 'Undo'],
  [['Ctrl', 'Shift', 'Z'], 'Redo'],
  [['Enter'], 'Open the selected card'],
  [['Space'], 'Lift the selected card, and drop it again'],
  [['← ↑ ↓ →'], 'Move a lifted card'],
  [['Esc'], 'Cancel, or close a dialog'],
  [['?'], 'This list'],
]

/** The keyboard shortcuts of the board page, as a list for the user. */
export function ShortcutsDialog({ onClose }: { onClose: () => void }) {
  return (
    <Dialog title="Keyboard shortcuts" onClose={onClose}>
      <p className="mb-3 text-muted">Go from card to card with Tab. On a Mac, use Cmd instead of Ctrl.</p>
      <table className="w-full">
        <thead className="sr-only"><tr><th>Keys</th><th>Action</th></tr></thead>
        <tbody>
          {SHORTCUTS.map(([keys, action]) => (
            <tr key={action} className="border-t border-line first:border-t-0">
              <td className="py-1.5 pr-4 whitespace-nowrap">
                {keys.map((key) => <kbd key={key} className="mr-1 rounded border border-line bg-canvas px-1.5 py-0.5 font-sans text-sm">{key}</kbd>)}
              </td>
              <td className="w-full py-1.5">{action}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Dialog>
  )
}
