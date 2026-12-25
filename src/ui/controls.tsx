/** The small parts that are used everywhere: buttons, fields, people and labels. */

import type { ButtonHTMLAttributes, ReactNode, Ref } from 'react'
import type { LucideIcon } from 'lucide-react'
import type { LabelColor } from '../domain/model.ts'
import { BUTTON_STYLES } from './styles.ts'

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & { ref?: Ref<HTMLButtonElement> }

/** A button that never sends a form by accident: that needs type="submit". */
export function Button({ look = 'plain', className = '', ...props }: ButtonProps & { look?: keyof typeof BUTTON_STYLES }) {
  return <button type="button" {...props} className={`${BUTTON_STYLES[look]} ${className}`} />
}

/** A button with only an icon. The label is its name for screen readers and its tooltip. */
export function IconButton({ icon: Icon, label, className = '', ...props }: ButtonProps & { icon: LucideIcon; label: string }) {
  return (
    <button
      type="button" aria-label={label} data-tip={label} {...props}
      className={`inline-flex size-8 shrink-0 items-center justify-center rounded-md text-muted hover:bg-ink/8 hover:text-ink ${className}`}
    >
      <Icon size={17} aria-hidden />
    </button>
  )
}

/** The label and the hint of an input. For a control that is not an input, use ControlField in fields.tsx. */
export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-sm text-muted">{hint}</span>}
    </label>
  )
}

/** White letters can be read on all of them. */
const AVATAR_COLORS = ['#1f5fa8', '#8a3d12', '#0b6b57', '#6a3fa0', '#97295c', '#4d5a12', '#5a4632', '#23606e']

/** A person as a circle with initials. */
export function Avatar({ person }: { person: { name: string } }) {
  const words = person.name.trim().split(/\s+/)
  const initials = (words.length > 1 ? [words[0]!, words.at(-1)!] : [words[0]!]).map((word) => [...word][0] ?? '?').join('').toUpperCase()
  // From the name, so that somebody has the same color on every board.
  const sum = [...person.name].reduce((total, letter) => (total * 31 + letter.codePointAt(0)!) % 65_521, 0)
  const color = AVATAR_COLORS[sum % AVATAR_COLORS.length]
  return (
    <span
      data-tip={person.name} style={{ background: color }}
      className="inline-flex size-6 shrink-0 items-center justify-center rounded-full text-[0.6875rem] font-semibold text-white"
    >
      <span aria-hidden>{initials}</span>
      <span className="sr-only">{person.name}</span>
    </span>
  )
}

/** Written out, because Tailwind finds only class names that are in the code as a whole. */
const LABEL_CLASSES: Record<LabelColor, string> = {
  blue: 'bg-[#257de0]', orange: 'bg-[#f47230]', aqua: 'bg-[#00b894]', yellow: 'bg-[#f2a600]',
  pink: 'bg-[#ee7fac]', green: 'bg-[#008a17]', violet: 'bg-(--label-violet)', red: 'bg-[#ec4647]',
}

/** The color of a label. It is never alone: a name is always next to it. */
export function LabelDot({ color }: { color: LabelColor }) {
  return <span aria-hidden className={`inline-block size-2.5 shrink-0 rounded-full ${LABEL_CLASSES[color]}`} />
}

/** A label with its color and its name. */
export function LabelChip({ label }: { label: { name: string; color: LabelColor } }) {
  return (
    <span className="inline-flex max-w-full items-center gap-1.5 text-xs text-muted">
      <LabelDot color={label.color} />
      <span className="truncate">{label.name}</span>
    </span>
  )
}
