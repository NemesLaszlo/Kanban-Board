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
