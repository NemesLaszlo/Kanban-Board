/** The people and the labels of a task, each with a panel to choose from. */

import type { ReactNode } from 'react'
import { newId, type Id } from '../../domain/model.ts'
import { addLabel, addPerson, byName } from '../../domain/operations.ts'
import { AddForm } from '../../ui/AddForm.tsx'
import { Avatar, LabelChip, LabelDot } from '../../ui/controls.tsx'
import { Popover } from '../../ui/Popover.tsx'
import { nextColor } from './colors.ts'
import { useBoard } from './context.ts'

interface PickerProps {
  selected: Id[]
  onChange: (ids: Id[]) => void
}

/** Who does the task. A new person can be added right here. */
export function PersonPicker({ selected, onChange }: PickerProps) {
  const { board, apply } = useBoard()
  return (
    <Picker
      title="People" options={Object.values(board.people).sort(byName)} selected={selected} onChange={onChange}
      mark={(person) => <Avatar person={person} />} newLabel="New person" maxLength={100}
      chosen={(person) => <span className="flex items-center gap-2"><Avatar person={person} /> <span className="truncate">{person.name}</span></span>}
      onCreate={(name) => {
        const id = newId()
        apply((current, now) => addPerson(current, name, now, id))
        onChange([...selected, id])
      }}
    />
  )
}

/** The labels of the task. A new label can be added right here. */
export function LabelPicker({ selected, onChange }: PickerProps) {
  const { board, apply } = useBoard()
  return (
    <Picker
      title="Labels" options={Object.values(board.labels).sort(byName)} selected={selected} onChange={onChange}
      mark={(label) => <LabelDot color={label.color} />} newLabel="New label" maxLength={50}
      chosen={(label) => <LabelChip label={label} />}
      onCreate={(name) => {
        const id = newId()
        apply((current, now) => addLabel(current, name, nextColor(current), now, id))
        onChange([...selected, id])
      }}
    />
  )
}

/** What people and labels have in common. */
interface Option {
  id: Id
  name: string
}

/** `mark` draws what stands before the name in the panel, `chosen` an entry that is on the task. */
function Picker<O extends Option>({ title, options, selected, onChange, mark, chosen, newLabel, maxLength, onCreate }: PickerProps & {
  title: string
  options: O[]
  mark: (option: O) => ReactNode
  chosen: (option: O) => ReactNode
  newLabel: string
  maxLength: number
  onCreate: (name: string) => void
}) {
  const current = options.filter((option) => selected.includes(option.id))
  return (
    <section>
      <div className="mb-1 flex items-center justify-between">
        <h3 className="text-sm font-medium">{title}</h3>
        <Popover label={`Change ${title.toLowerCase()}`} trigger="Change" look="quiet">
          <div className="w-64 p-1.5">
            <ul className="mb-2 max-h-56 overflow-y-auto">
              {options.map((option) => (
                <li key={option.id}>
                  <label className="flex min-h-9 items-center gap-2 rounded px-1.5 hover:bg-ink/8">
                    <input
                      type="checkbox" checked={selected.includes(option.id)}
                      onChange={(event) => onChange(event.target.checked ? [...selected, option.id] : selected.filter((id) => id !== option.id))}
                    />
                    {mark(option)}
                    <span className="min-w-0 truncate">{option.name}</span>
                  </label>
                </li>
              ))}
            </ul>
            <AddForm label={newLabel} maxLength={maxLength} onAdd={onCreate} />
          </div>
        </Popover>
      </div>
      {current.length === 0
        ? <p className="text-sm text-muted">None</p>
        : <ul className="space-y-1">{current.map((option) => <li key={option.id}>{chosen(option)}</li>)}</ul>}
    </section>
  )
}
