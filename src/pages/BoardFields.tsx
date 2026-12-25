import { Field } from '../ui/controls.tsx'
import { NameField } from '../ui/fields.tsx'
import { FIELD } from '../ui/styles.ts'

export interface BoardTexts {
  name: string
  description: string
}

/** The name and the description of a board, in the form for a new board and in the one that changes them. */
export function BoardFields({ value, onChange, tries }: {
  value: BoardTexts
  onChange: (value: BoardTexts) => void
  /** How often the form was sent, see NameField. */
  tries: number
}) {
  return (
    <>
      <NameField value={value.name} onChange={(name) => onChange({ ...value, name })} maxLength={200} tries={tries} />
      <Field label="Description (optional)">
        <input
          className={FIELD} value={value.description} maxLength={500}
          onChange={(event) => onChange({ ...value, description: event.target.value })}
        />
      </Field>
    </>
  )
}
