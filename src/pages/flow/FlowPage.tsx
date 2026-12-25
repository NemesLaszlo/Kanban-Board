import { useMemo, type ReactNode } from 'react'
import { ChevronLeft } from 'lucide-react'
import { flowReport } from '../../domain/flow.ts'
import type { Id } from '../../domain/model.ts'
import { formatDays } from '../../lib/format.ts'
import { useNow, useTitle } from '../../lib/hooks.ts'
import { paths } from '../../lib/router.ts'
import { useSession } from '../../storage/useSession.ts'
import { BoardStatus } from '../BoardStatus.tsx'
import { StageChart } from './StageChart.tsx'
import { WeekChart } from './WeekChart.tsx'

/** What the history of the moves says about how work gets done. */
export default function FlowPage({ boardId }: { boardId: Id }) {
  const [{ status, board }] = useSession(boardId)
  const now = useNow()
  const report = useMemo(() => board && flowReport(board, now), [board, now])
  useTitle(board ? `Flow of ${board.info.name}` : '')
  if (!board || !report) return <BoardStatus status={status === 'ready' ? 'loading' : status} />

  const days = (value: number | null) => (value === null ? '–' : formatDays(value))
  return (
    <main className="mx-auto max-w-5xl px-4 py-4 sm:py-6">
      <a href={paths.board(boardId)} className="inline-flex min-h-9 items-center gap-1 text-muted hover:text-ink">
        <ChevronLeft size={18} aria-hidden className="shrink-0" /> <span className="min-w-0 [overflow-wrap:anywhere]">{board.info.name}</span>
      </a>
      <h1 className="mb-4 text-2xl font-semibold">Flow</h1>

      <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-line bg-line lg:grid-cols-4">
        <Figure label="Finished in the last 30 days" value={String(report.finished)} />
        <Figure label="In progress now" value={String(report.active.length)} />
        <Figure label="Half of the tasks take at most" value={days(report.typicalDays)} />
        <Figure label="85% of the tasks take at most" value={days(report.slowDays)} />
      </dl>
      <p className="mt-2 text-sm text-muted">
        {report.measured === 0
          ? 'Times appear here when tasks reach a column for finished work.'
          : `Times run from the first column for work in progress to the last arrival in one for finished work, for the ${report.measured} tasks finished in the last 90 days.`}
      </p>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <Panel title="Tasks by stage" note="The band of work in progress should stay narrow. When it grows, more is started than finished.">
          <StageChart days={report.days} />
        </Panel>
        <Panel title="Finished each week" note="A steady number makes it possible to say when a task will be ready.">
          <WeekChart weeks={report.weeks} />
        </Panel>
      </div>

      <div className="mt-4">
        <Panel title="In progress, oldest first" note="Tasks that take longer than 85% of the finished ones did are marked. Look at those first.">
          {report.active.length === 0 ? <p>Nothing is in progress.</p> : (
            <table className="w-full">
              <thead>
                <tr className="text-left text-sm text-muted">
                  <th className="pb-1 font-medium">Task</th>
                  <th className="pb-1 pl-3 font-medium max-sm:hidden">Column</th>
                  <th className="pb-1 pl-3 text-right font-medium">Since</th>
                </tr>
              </thead>
              <tbody>
                {report.active.map(({ task, days: age, slow }) => (
                  <tr key={task.id} className="border-t border-line align-top">
                    <td className="py-2 [overflow-wrap:anywhere]">
                      <a className="hover:underline" href={paths.task(boardId, task.id)}>{task.title}</a>
                      {slow && <span className="ml-2 text-sm font-medium whitespace-nowrap text-danger">longer than usual</span>}
                    </td>
                    <td className="py-2 pl-3 [overflow-wrap:anywhere] max-sm:hidden">{board.columns[task.columnId]!.name}</td>
                    <td className="py-2 pl-3 text-right whitespace-nowrap tabular-nums">{formatDays(age)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Panel>
      </div>
    </main>
  )
}

/** One of the numbers at the top. */
function Figure({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col justify-between gap-1 bg-surface p-4">
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="text-2xl font-semibold">{value}</dd>
    </div>
  )
}

/** A box with a title, and with a sentence on how to read what is in it. */
function Panel({ title, note, children }: { title: string; note: string; children: ReactNode }) {
  return (
    <section className="min-w-0 rounded-lg border border-line bg-surface p-4">
      <h2 className="font-semibold">{title}</h2>
      <p className="mb-3 text-sm text-muted">{note}</p>
      {children}
    </section>
  )
}
