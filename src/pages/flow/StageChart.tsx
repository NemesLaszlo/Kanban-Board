import { useState } from 'react'
import type { FlowReport } from '../../domain/flow.ts'
import type { Stage } from '../../domain/model.ts'
import { formatDay } from '../../lib/format.ts'
import { useWidth } from '../../lib/hooks.ts'
import { ticks } from './axis.ts'
import { ChartTable, Tooltip } from './parts.tsx'

// From the bottom up. The colors stay with the stage.
const STAGES: { stage: Stage; name: string; color: string }[] = [
  { stage: 'done', name: 'Done', color: 'var(--chart-done)' },
  { stage: 'active', name: 'In progress', color: 'var(--chart-active)' },
  { stage: 'waiting', name: 'Waiting', color: 'var(--chart-waiting)' },
]
/** The height of the drawing, in pixels. The width is that of its box. The margins hold the numbers and the dates. */
const HEIGHT = 230
const MARGIN = { top: 8, right: 6, bottom: 24, left: 30 }

/** A cumulative flow diagram: how many tasks were in each stage at the end of each day. */
export function StageChart({ days }: { days: FlowReport['days'] }) {
  const [ref, width] = useWidth<HTMLDivElement>()
  const [hovered, setHovered] = useState<number | null>(null)

  const total = (day: FlowReport['days'][number]) => day.waiting + day.active + day.done
  const axis = ticks(Math.max(1, ...days.map(total)))
  const max = axis.at(-1)!
  const x = (i: number) => MARGIN.left + (days.length < 2 ? 0 : (i / (days.length - 1)) * (width - MARGIN.left - MARGIN.right))
  const y = (value: number) => MARGIN.top + (1 - value / max) * (HEIGHT - MARGIN.top - MARGIN.bottom)
  const select = (i: number) => setHovered(Math.min(days.length - 1, Math.max(0, i)))
  const lastDay = days.length - 1
  const dateMarks = days.length < 3 ? [0, lastDay] : [0, Math.round(lastDay / 2), lastDay]
  const read = hovered === null ? undefined : days[hovered]

  /** The outline of one band: its upper edge from left to right, and back along its lower one. */
  const area = (level: number) => {
    const below = (day: FlowReport['days'][number]) => STAGES.slice(0, level).reduce((sum, { stage }) => sum + day[stage], 0)
    const top = days.map((day, i) => `${x(i)},${y(below(day) + day[STAGES[level]!.stage])}`)
    const bottom = days.map((day, i) => `${x(i)},${y(below(day))}`).reverse()
    return `M${[...top, ...bottom].join('L')}Z`
  }

  return (
    <div>
      <ul className="mb-1 flex flex-wrap gap-x-4 text-sm">
        {STAGES.toReversed().map(({ stage, name, color }) => (
          <li key={stage} className="flex items-center gap-1.5"><span aria-hidden className="size-2.5 rounded-xs" style={{ background: color }} />{name}</li>
        ))}
      </ul>
      <div ref={ref} className="relative" style={{ height: HEIGHT }}>
        {days.length < 2 ? <p className="pt-4 text-muted">The chart starts on the second day of the board.</p> : width > 0 && (
          <svg
            width={width} height={HEIGHT} role="img" tabIndex={0} aria-label="Tasks by stage for each day. Use the arrow keys to read the days, or open the table below."
            onPointerMove={(event) => {
              const left = event.clientX - event.currentTarget.getBoundingClientRect().left - MARGIN.left
              select(Math.round((left / (width - MARGIN.left - MARGIN.right)) * (days.length - 1)))
            }}
            onPointerLeave={() => setHovered(null)}
            onFocus={() => select(hovered ?? days.length - 1)} onBlur={() => setHovered(null)}
            onKeyDown={(event) => {
              const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key]
              if (step) { event.preventDefault(); select((hovered ?? days.length - 1) + step) }
            }}
          >
            {axis.map((value) => (
              <g key={value}>
                <line x1={MARGIN.left} x2={width - MARGIN.right} y1={y(value)} y2={y(value)} stroke="var(--line)" />
                <text x={MARGIN.left - 6} y={y(value)} dy="0.32em" textAnchor="end" className="fill-muted text-xs tabular-nums">{value}</text>
              </g>
            ))}
            {/* The line in the color of the surface is the gap between the bands. */}
            {STAGES.map(({ stage, color }, level) => <path key={stage} d={area(level)} fill={color} stroke="var(--surface)" strokeWidth={2} strokeLinejoin="round" />)}
            {dateMarks.map((i) => (
              <text key={i} x={x(i)} y={HEIGHT - 6} textAnchor={i === 0 ? 'start' : i === lastDay ? 'end' : 'middle'} className="fill-muted text-xs">{formatDay(days[i]!.day)}</text>
            ))}
            {hovered !== null && <line x1={x(hovered)} x2={x(hovered)} y1={MARGIN.top} y2={HEIGHT - MARGIN.bottom} stroke="var(--ink)" />}
          </svg>
        )}
        {hovered !== null && days[hovered] && (
          <Tooltip x={x(hovered)} width={width} title={formatDay(days[hovered].day)}>
            {STAGES.toReversed().map(({ stage, name, color }) => (
              <p key={stage} className="flex items-center gap-1.5">
                <span aria-hidden className="h-0.5 w-3" style={{ background: color }} /> <strong>{days[hovered]![stage]}</strong> {name}
              </p>
            ))}
          </Tooltip>
        )}
      </div>
      <p role="status" className="sr-only">
        {read && `${formatDay(read.day)}: ${STAGES.toReversed().map(({ stage, name }) => `${read[stage]} ${name}`).join(', ')}`}
      </p>
      <ChartTable
        head={['Day', 'Waiting', 'In progress', 'Done']}
        rows={days.toReversed().map((day) => [formatDay(day.day), day.waiting, day.active, day.done])}
      />
    </div>
  )
}
