import { DAY, daysUntil } from '../domain/dates.ts'
import type { Time } from '../domain/model.ts'

const LOCALE = 'en-GB'
const day = new Intl.DateTimeFormat(LOCALE, { day: 'numeric', month: 'short' })
const dayWithYear = new Intl.DateTimeFormat(LOCALE, { day: 'numeric', month: 'short', year: 'numeric' })
const dayAndTime = new Intl.DateTimeFormat(LOCALE, { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })

export const formatDay = (time: Time) => day.format(time)
export const formatDateTime = (time: Time) => dayAndTime.format(time)

export function formatAgo(time: Time, now: Time): string {
  const minutes = Math.floor((now - time) / 60_000)
  if (minutes < 1) return 'just now'
  if (minutes < 60) return `${count(minutes, 'minute')} ago`
  if (minutes < 24 * 60) return `${count(Math.floor(minutes / 60), 'hour')} ago`
  const days = Math.floor((now - time) / DAY)
  return days < 30 ? `${count(days, 'day')} ago` : `on ${dayWithYear.format(time)}`
}

export function formatDue(due: string, now: Time): string {
  const days = daysUntil(due, now)
  if (days === 0) return 'Today'
  if (days === 1) return 'Tomorrow'
  if (days === -1) return 'Yesterday'
  const [year, month, date] = due.split('-').map(Number) as [number, number, number]
  const time = new Date(year, month - 1, date)
  return (year === new Date(now).getFullYear() ? day : dayWithYear).format(time)
}

export function formatDays(days: number): string {
  if (days < 1) return 'under a day'
  return days < 10 ? count(Number(days.toFixed(1)), 'day') : count(Math.round(days), 'day')
}

export function count(value: number, noun: string): string {
  return `${value} ${noun}${value === 1 ? '' : 's'}`
}
