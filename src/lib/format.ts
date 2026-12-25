/** How dates, times and numbers are written, in American English with a 24-hour clock. */

import { DAY, daysUntil } from '../domain/dates.ts'
import type { Time } from '../domain/model.ts'

const LOCALE = 'en-US'
const day = new Intl.DateTimeFormat(LOCALE, { day: 'numeric', month: 'short' })
const dayWithYear = new Intl.DateTimeFormat(LOCALE, { day: 'numeric', month: 'short', year: 'numeric' })
const dayAndTime = new Intl.DateTimeFormat(LOCALE, { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
// Days without a time, which are the same everywhere.
const fullDay = new Intl.DateTimeFormat(LOCALE, { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
const longDay = new Intl.DateTimeFormat(LOCALE, { dateStyle: 'full', timeZone: 'UTC' })
const monthAndYear = new Intl.DateTimeFormat(LOCALE, { month: 'long', year: 'numeric', timeZone: 'UTC' })

export const formatDay = (time: Time) => day.format(time)
export const formatDateTime = (time: Time) => dayAndTime.format(time)

// These three take a day written as YYYY-MM-DD.
export const formatFullDay = (day: string) => fullDay.format(Date.parse(day))
export const formatLongDay = (day: string) => longDay.format(Date.parse(day))
export const formatMonth = (day: string) => monthAndYear.format(Date.parse(day))

/** For a time in the past, such as "5 minutes ago". After a month it is a date. */
export function formatAgo(time: Time, now: Time): string {
  const minutes = Math.floor((now - time) / 60_000)
  if (minutes < 1) return 'just now'
  if (minutes < 60) return `${count(minutes, 'minute')} ago`
  if (minutes < 24 * 60) return `${count(Math.floor(minutes / 60), 'hour')} ago`
  const days = Math.floor((now - time) / DAY)
  return days < 30 ? `${count(days, 'day')} ago` : `on ${dayWithYear.format(time)}`
}

/** For a due date: a word for the days around today, otherwise the date. */
export function formatDue(due: string, now: Time): string {
  const days = daysUntil(due, now)
  if (days === 0) return 'Today'
  if (days === 1) return 'Tomorrow'
  if (days === -1) return 'Yesterday'
  const [year, month, date] = due.split('-').map(Number) as [number, number, number]
  const time = new Date(year, month - 1, date)
  return (year === new Date(now).getFullYear() ? day : dayWithYear).format(time)
}

/** For a length of time on the flow page. */
export function formatDays(days: number): string {
  if (days < 1) return 'under a day'
  return days < 10 ? count(Number(days.toFixed(1)), 'day') : count(Math.round(days), 'day')
}

/** A number with its noun, such as "1 task" or "3 tasks". */
export function count(value: number, noun: string): string {
  return `${value} ${noun}${value === 1 ? '' : 's'}`
}
