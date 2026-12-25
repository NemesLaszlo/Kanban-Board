/**
 * Times and calendar days. A time is a moment, in milliseconds. A day is a text such as 2026-01-31, which is the same
 * day everywhere.
 */

import type { Time } from './model.ts'

export const DAY = 24 * 60 * 60 * 1000

/** The calendar day of a time, in the time zone of the computer. */
export function dayOf(time: Time): string {
  const date = new Date(time)
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

/** The first moment of the day `days` after the day of `time`. Correct on the days when the clocks change, too. */
export function startOfDay(time: Time, days = 0): Time {
  const date = new Date(time)
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days).getTime()
}

/** The first moment of the Monday `weeks` after the week of `time`. */
export function startOfWeek(time: Time, weeks = 0): Time {
  const weekday = (new Date(time).getDay() + 6) % 7
  return startOfDay(time, weeks * 7 - weekday)
}

/** Whole days from the day of `now` to a day written as YYYY-MM-DD. Negative when it is over. */
export function daysUntil(day: string, now: Time): number {
  const utc = (text: string) => Date.parse(`${text}T00:00:00Z`)
  return Math.round((utc(day) - utc(dayOf(now))) / DAY)
}

// Days written as YYYY-MM-DD, for the calendar. Counted in UTC, where every day has 24 hours.

const utcOf = (day: string) => Date.parse(`${day}T00:00:00Z`)
const written = (utc: number) => new Date(utc).toISOString().slice(0, 10)

export function addDays(day: string, days: number): string {
  return written(utcOf(day) + days * DAY)
}

/** The same day in another month, or the last one of that month when it is shorter. */
export function addMonths(day: string, months: number): string {
  const [year, month, date] = day.split('-').map(Number) as [number, number, number]
  const lastDate = new Date(Date.UTC(year, month + months, 0)).getUTCDate()
  return written(Date.UTC(year, month - 1 + months, Math.min(date, lastDate)))
}

/** 0 for Monday to 6 for Sunday. */
export function weekdayOf(day: string): number {
  return (new Date(utcOf(day)).getUTCDay() + 6) % 7
}

/** The six weeks that hold the month of a day, from a Monday on. Always six, so that the calendar keeps its height. */
export function monthOf(day: string): string[][] {
  const first = `${day.slice(0, 7)}-01`
  const monday = addDays(first, -weekdayOf(first))
  return Array.from({ length: 6 }, (_, week) => Array.from({ length: 7 }, (_, i) => addDays(monday, week * 7 + i)))
}
