import { Trash2 } from 'lucide-react'
import { newId } from '../../domain/model.ts'
import { addPerson, byName, deletePerson, renamePerson } from '../../domain/operations.ts'
import { setMe } from '../../storage/settings.ts'
import { AddForm } from '../../ui/AddForm.tsx'
import { Avatar, IconButton } from '../../ui/controls.tsx'
import { Dialog } from '../../ui/Dialog.tsx'
import { EditableText } from '../../ui/EditableText.tsx'
import { useBoard } from './context.ts'

/** Adds, renames and removes the people of the board, and asks which of them sits here. */
export function PeopleDialog({ onClose }: { onClose: () => void }) {
  const { board, apply, me, notify, notice } = useBoard()
  const people = Object.values(board.people).sort(byName)
  return (
    <Dialog title="People" onClose={onClose}>
      <p className="mb-3 text-muted">
        People you can give tasks to. Choose who you are, so that your comments and moves carry your name. These are names only,
        not accounts.
      </p>
      <ul className="mb-3 space-y-2">
        {people.map((person) => (
          <li key={person.id} className="flex items-center gap-2">
            <Avatar person={person} />
            <EditableText
              label={`Name of ${person.name}`} value={person.name} required maxLength={100} className="min-w-0"
              onSave={(name) => apply((current, now) => renamePerson(current, person.id, name, now))}
            />
            <label className="flex items-center gap-1.5 px-1 text-sm whitespace-nowrap">
              <input type="radio" name="me" checked={me === person.id} onChange={() => setMe(board.id, person.id)} />
              me
            </label>
            <IconButton
              icon={Trash2} label={`Remove ${person.name}`}
              onClick={() => {
                apply((current, now) => deletePerson(current, person.id, now))
                notify(`${person.name} removed.`)
              }}
            />
          </li>
        ))}
      </ul>
      <AddForm
        label="Name of a new person" maxLength={100}
        onAdd={(name) => {
          const id = newId()
          apply((current, now) => addPerson(current, name, now, id))
          // The first one is most likely the person who made the board.
          if (people.length === 0) setMe(board.id, id)
        }}
      />
      {notice}
    </Dialog>
  )
}
