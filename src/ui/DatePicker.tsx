import { useEffect, useId, useState, type KeyboardEvent } from 'react'
import { Calendar, ChevronLeft, ChevronRight } from 'lucide-react'
import { addDays, addMonths, dayOf, monthOf, weekdayOf } from '../domain/dates.ts'
import { formatFullDay, formatLongDay, formatMonth } from '../lib/format.ts'
import { Button, IconButton } from './controls.tsx'
import { CONTROL } from './styles.ts'
import { PANEL, usePopup } from './usePopup.ts'

const WEEKDAYS = [['Mo', 'Monday'], ['Tu', 'Tuesday'], ['We', 'Wednesday'], ['Th', 'Thursday'], ['Fr', 'Friday'], ['Sa', 'Saturday'], ['Su', 'Sunday']]
/** The height of the calendar, with the larger days of a touch screen. */
const HEIGHT = 390
/** The first and the last day that can be chosen. */
const FIRST = '1900-01-01'
const LAST = '9999-12-31'
const canChoose = (day: string) => day >= FIRST && day <= LAST && day.length === 10

interface Props {
  id?: string
  /** YYYY-MM-DD */
  value: string | null
  onChange: (value: string | null) => void
}

/**
 * A button that opens a calendar. Left and right go a day, up and down a week, Home and End to the ends of the week,
 * Page Up and Page Down a month, and with Shift a year.
 */
export function DatePicker({ id, value, onChange }: Props) {
  const panelId = useId()
  // The day that the keys start from. Its month is the one that is shown.
  const [day, setDay] = useState(value ?? FIRST)
  const [today, setToday] = useState(FIRST)
  // The arrows next to the month keep the focus, the keys take it to the day.
  const [focusDay, setFocusDay] = useState(false)
  const { button, panel, open, shown, hide, panelProps } = usePopup(() => {
    const now = dayOf(Date.now())
    setToday(now)
    setDay(value && value >= FIRST ? value : now)
    setFocusDay(true)
  }, HEIGHT)

  useEffect(() => {
    if (shown && focusDay) panel.current?.querySelector<HTMLElement>(`[data-day="${day}"]`)?.focus({ preventScroll: true })
  }, [shown, focusDay, day, panel])

  const close = () => {
    hide()
    button.current?.focus()
  }
  const choose = (chosen: string | null) => {
    close()
    if (chosen !== value) onChange(chosen)
  }
  const go = (to: string, focus: boolean) => {
    if (!canChoose(to)) return
    setFocusDay(focus)
    setDay(to)
  }

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Escape') {
      // Only the calendar closes, not the dialog around it.
      event.preventDefault()
      event.stopPropagation()
      return close()
    }
    if (event.key === 'Tab') {
      // Goes around in the calendar, or it would stay open behind the next field.
      const stops = [...panel.current!.querySelectorAll<HTMLElement>('button, [data-day][tabindex="0"]')]
      const end = event.shiftKey ? stops[0] : stops.at(-1)
      if (event.target !== end) return
      event.preventDefault()
      return (event.shiftKey ? stops.at(-1) : stops[0])!.focus()
    }
    const focused = (event.target as HTMLElement).dataset.day
    if (!focused) return
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      // Not when the Enter that opened the calendar is still held down.
      if (!event.repeat && canChoose(focused)) choose(focused)
      return
    }
    const weekday = weekdayOf(day)
    const to = {
      ArrowLeft: () => addDays(day, -1), ArrowRight: () => addDays(day, 1), ArrowUp: () => addDays(day, -7), ArrowDown: () => addDays(day, 7),
      Home: () => addDays(day, -weekday), End: () => addDays(day, 6 - weekday),
      PageUp: () => addMonths(day, event.shiftKey ? -12 : -1), PageDown: () => addMonths(day, event.shiftKey ? 12 : 1),
    }[event.key]
    if (!to) return
    event.preventDefault()
    go(to(), true)
  }

  return (
    <>
      <button
        ref={button} id={id} type="button" popoverTarget={panelId} aria-haspopup="dialog" aria-expanded={open}
        className={`${CONTROL} w-full border-field bg-surface hover:border-ink`}
      >
        <Calendar size={16} aria-hidden className="shrink-0 text-muted" />
        <span className={`min-w-0 flex-1 truncate ${value ? '' : 'text-muted'}`}>{value ? formatFullDay(value) : 'No date'}</span>
      </button>
      <div ref={panel} id={panelId} role="dialog" aria-label="Choose a date" onKeyDown={onKeyDown} {...panelProps} className={PANEL}>
        {open && (
          <div className="w-fit p-1.5">
            <div className="mb-1 flex items-center justify-between">
              <IconButton icon={ChevronLeft} label="Previous month" onClick={() => go(addMonths(day, -1), false)} />
              <p aria-live="polite" className="font-medium">{formatMonth(day)}</p>
              <IconButton icon={ChevronRight} label="Next month" onClick={() => go(addMonths(day, 1), false)} />
            </div>
            <table role="grid" aria-label={formatMonth(day)} className="text-sm tabular-nums">
              <thead>
                <tr>{WEEKDAYS.map(([short, name]) => <th key={short} scope="col" abbr={name} className="h-7 font-normal text-muted">{short}</th>)}</tr>
              </thead>
              <tbody>
                {monthOf(day).map((week, n) => (
                  <tr key={n}>
                    {week.map((date, i) => (
                      // The cell takes the focus, not a button in it: on a button, screen readers such as NVDA keep the arrow keys.
                      <td
                        key={i} role="gridcell" data-day={date} tabIndex={date === day ? 0 : -1} aria-label={formatLongDay(date)}
                        aria-selected={date === value} aria-current={date === today ? 'date' : undefined}
                        aria-disabled={!canChoose(date) || undefined} onClick={() => canChoose(date) && choose(date)}
                        className="group cursor-pointer p-0 outline-none select-none aria-disabled:cursor-default aria-disabled:opacity-45"
                      >
                        <span
                          className={`flex size-9 items-center justify-center rounded-md outline-offset-1 outline-accent group-focus-visible:outline-2 pointer-coarse:size-10 ${dayLook(date, day, value, today)}`}
                        >
                          {Number(date.slice(8))}
                        </span>
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="mt-1.5 flex gap-1 border-t border-line pt-1.5">
              <Button look="quiet" className="px-2" onClick={() => choose(today)}>Today</Button>
              <Button look="quiet" className="px-2" onClick={() => choose(addDays(today, 1))}>Tomorrow</Button>
              {value && <Button look="quiet" className="ml-auto px-2" onClick={() => choose(null)}>Remove</Button>}
            </div>
          </div>
        )}
      </div>
    </>
  )
}

/** The chosen day is filled. Otherwise today has a border, and the days of other months are gray. */
function dayLook(date: string, shown: string, value: string | null, today: string): string {
  if (date === value) return 'bg-accent font-medium text-on-accent'
  const color = date.slice(0, 7) === shown.slice(0, 7) ? '' : 'text-muted'
  return `${color} hover:bg-accent/12 ${date === today ? 'border border-accent font-medium' : ''}`
}
