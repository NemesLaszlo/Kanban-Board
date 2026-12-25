/** The export for spreadsheets. It goes one way only: a table cannot be imported. */

import { byName, columnsOf } from './operations.ts'
import { dayOf } from './dates.ts'
import { cycleDays, taskFlows } from './flow.ts'
import type { Board, Id } from './model.ts'
import { byOrder } from './order.ts'

/** The first row. The values of the other rows are in the same order. */
const HEADER = ['Title', 'Description', 'Column', 'Priority', 'Due', 'People', 'Labels', 'Created', 'Started', 'Finished', 'Days', 'Archived']

/** All tasks as a table for a spreadsheet (RFC 4180, with a byte order mark so that Excel reads it as UTF-8). */
export function toCsv(board: Board): string {
  const position = new Map(columnsOf(board).map((column, i) => [column.id, i]))
  const names = (ids: Id[], from: Record<Id, { id: Id; name: string }>) =>
    ids.map((id) => from[id]!).sort(byName).map((item) => item.name).join(', ')
  const rows = taskFlows(board)
    .sort((a, b) => position.get(a.task.columnId)! - position.get(b.task.columnId)! || byOrder(a.task, b.task))
    .map((flow) => {
      const { task } = flow
      return [
        task.title, task.description, board.columns[task.columnId]!.name, task.priority, task.due ?? '',
        names(task.assigneeIds, board.people), names(task.labelIds, board.labels), dayOf(flow.createdAt),
        flow.startedAt === null ? '' : dayOf(flow.startedAt), flow.finishedAt === null ? '' : dayOf(flow.finishedAt),
        cycleDays(flow)?.toFixed(1) ?? '', task.archivedAt === null ? '' : dayOf(task.archivedAt),
      ]
    })
  return '\uFEFF' + [HEADER, ...rows].map((row) => row.map(cell).join(',')).join('\r\n') + '\r\n'
}

/** A text that starts like a formula gets an apostrophe, or a spreadsheet would run it. Some split at ; or a tab, so those are quoted too. */
function cell(value: string): string {
  const safe = /^[=+\-@\t\r\n]/.test(value) ? `'${value}` : value
  return /[",;\t\r\n]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe
}
