/**
 * The numbers of the flow page: how long tasks take, how many get finished, and what is stuck. They come from the moves,
 * which record when a task entered which column. docs/user-guide.md explains the numbers to the user.
 */

import { DAY, startOfDay, startOfWeek } from './dates.ts'
import { smallest } from './entity.ts'
import type { Board, Id, Stage, Task, Time } from './model.ts'

/** The path of one task through the stages of the board. */
export interface TaskFlow {
  task: Task
  createdAt: Time
  /** When it first entered an active column, or a done column if it was never in an active one. */
  startedAt: Time | null
  /** When it last came into the done stage. Null when it is not there now. */
  finishedAt: Time | null
  /** Times and stages, oldest first. A move to a deleted column is left out. */
  stages: { at: Time; stage: Stage }[]
}

/** The path of every task, archived ones included. */
export function taskFlows(board: Board): TaskFlow[] {
  const stages: Record<Id, TaskFlow['stages']> = {}
  // The id decides between moves of the same millisecond, so that every copy shows the same numbers.
  const moves = Object.values(board.moves).sort((a, b) => a.createdAt - b.createdAt || (a.id < b.id ? -1 : 1))
  for (const move of moves) {
    const stage = board.columns[move.columnId]?.stage
    if (stage) (stages[move.taskId] ??= []).push({ at: move.createdAt, stage })
  }
  return Object.values(board.tasks).map((task) => {
    const path = stages[task.id] ?? []
    const now = board.columns[task.columnId]!.stage
    let finishedAt: Time | null = null
    if (now === 'done') {
      const lastOutside = path.findLastIndex((step) => step.stage !== 'done')
      finishedAt = path[lastOutside + 1]?.at ?? path.at(-1)?.at ?? task.createdAt
    }
    const startedAt = (path.find((step) => step.stage === 'active') ?? path.find((step) => step.stage === 'done'))?.at ?? finishedAt
    return { task, createdAt: task.createdAt, startedAt, finishedAt, stages: path }
  })
}

/** Days from start to finish. A task that starts and ends on the same day takes a part of a day. */
export function cycleDays(flow: TaskFlow): number | null {
  return flow.startedAt === null || flow.finishedAt === null ? null : Math.max(0, flow.finishedAt - flow.startedAt) / DAY
}

/** The value that the given share of the values does not exceed (nearest rank). */
export function percentile(values: number[], share: number): number | null {
  if (values.length === 0) return null
  const sorted = [...values].sort((a, b) => a - b)
  return sorted[Math.max(0, Math.ceil(share * sorted.length) - 1)]!
}

/** Everything that the flow page shows. */
export interface FlowReport {
  /** Finished in the last 30 days. */
  finished: number
  /** Median and 85th percentile of the days from start to finish, for the tasks finished in the last 90 days. */
  typicalDays: number | null
  slowDays: number | null
  measured: number
  /** Tasks in active columns, the one that has been there longest first. */
  active: { task: Task; days: number; slow: boolean }[]
  /** The last weeks, but none from before the first task. */
  weeks: { start: Time; finished: number }[]
  days: { day: Time; waiting: number; active: number; done: number }[]
}

/** How far back the two charts go. */
const REPORT_WEEKS = 12
const REPORT_DAYS = 60

/** Counts everything for the flow page. `now` is a parameter, so that a test can choose the day. */
export function flowReport(board: Board, now: Time): FlowReport {
  const flows = taskFlows(board)
  const finished = flows.filter((flow) => flow.finishedAt !== null)
  const measured = finished
    .filter((flow) => flow.finishedAt! > now - 90 * DAY)
    .map(cycleDays)
    .filter((days) => days !== null)
  const slowDays = percentile(measured, 0.85)

  const active = flows
    .filter(({ task }) => task.archivedAt === null && board.columns[task.columnId]!.stage === 'active')
    .map(({ task, startedAt }) => {
      const days = Math.max(0, now - (startedAt ?? task.createdAt)) / DAY
      return { task, days, slow: slowDays !== null && days > slowDays }
    })
    .sort((a, b) => b.days - a.days)

  const firstDay = startOfDay(smallest(flows.map((flow) => flow.createdAt), now))
  const weeks = Array.from({ length: REPORT_WEEKS }, (_, i) => {
    const start = startOfWeek(now, i - REPORT_WEEKS + 1)
    const end = startOfWeek(now, i - REPORT_WEEKS + 2)
    return { start, finished: finished.filter(({ finishedAt }) => finishedAt! >= start && finishedAt! < end).length }
  }).filter((week) => startOfWeek(week.start, 1) > firstDay)

  return {
    finished: finished.filter((flow) => flow.finishedAt! > now - 30 * DAY).length,
    typicalDays: percentile(measured, 0.5),
    slowDays,
    measured: measured.length,
    active,
    weeks,
    days: dailyStages(flows, now),
  }
}

/** How many tasks were in each stage at the end of each day, from the first task on. */
function dailyStages(flows: TaskFlow[], now: Time): FlowReport['days'] {
  if (flows.length === 0) return []
  const first = startOfDay(smallest(flows.map((flow) => flow.createdAt)))
  const days: FlowReport['days'] = []
  for (let i = REPORT_DAYS - 1; i >= 0; i--) {
    const day = startOfDay(now, -i)
    if (day < first) continue
    const end = startOfDay(now, 1 - i)
    const count = { waiting: 0, active: 0, done: 0 }
    for (const flow of flows) {
      if (flow.createdAt >= end) continue
      // An archived task that was never finished has left the work, so it is not counted from then on.
      if (flow.task.archivedAt !== null && flow.task.archivedAt < end && flow.finishedAt === null) continue
      count[flow.stages.findLast((step) => step.at < end)?.stage ?? 'waiting']++
    }
    days.push({ day, ...count })
  }
  return days
}
