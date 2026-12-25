import { useState } from 'react'
import type { FlowReport } from '../../domain/flow.ts'
import { count, formatDay } from '../../lib/format.ts'
import { useWidth } from '../../lib/hooks.ts'
import { ticks } from './axis.ts'
import { ChartTable, Tooltip } from './parts.tsx'

/** The height of the drawing, in pixels. The width is that of its box. The margins hold the numbers and the dates. */
const HEIGHT = 250
const MARGIN = { top: 8, right: 0, bottom: 24, left: 30 }

/** Bars with the number of tasks that were finished in each week. */
export function WeekChart({ weeks }: { weeks: FlowReport['weeks'] }) {
  const [ref, width] = useWidth<HTMLDivElement>()
  const [hovered, setHovered] = useState<number | null>(null)
  const axis = ticks(Math.max(1, ...weeks.map((week) => week.finished)))
  const max = axis.at(-1)!
  const slot = (width - MARGIN.left - MARGIN.right) / weeks.length
  const bar = Math.min(24, slot - 4)
  const middle = (i: number) => MARGIN.left + slot * (i + 0.5)
  const y = (value: number) => MARGIN.top + (1 - value / max) * (HEIGHT - MARGIN.top - MARGIN.bottom)
  const isLast = (i: number) => i === weeks.length - 1

  return (
    <div>
      <div ref={ref} className="relative" style={{ height: HEIGHT }}>
        {width > 0 && (
          <svg width={width} height={HEIGHT} role="group" aria-label="Finished tasks for each week">
            {axis.map((value) => (
              <g key={value}>
                <line x1={MARGIN.left} x2={width} y1={y(value)} y2={y(value)} stroke="var(--line)" />
                <text x={MARGIN.left - 6} y={y(value)} dy="0.32em" textAnchor="end" className="fill-muted text-xs tabular-nums">{value}</text>
              </g>
            ))}
            {weeks.map((week, i) => {
              const top = y(week.finished)
              const left = middle(i) - bar / 2
              const radius = Math.min(4, y(0) - top)
              return (
                <g
                  key={week.start} role="img" tabIndex={0} aria-label={`Week of ${formatDay(week.start)}: ${count(week.finished, 'task')}`}
                  onPointerEnter={() => setHovered(i)} onPointerLeave={() => setHovered(null)}
                  onFocus={() => setHovered(i)} onBlur={() => setHovered(null)}
                >
                  <rect x={middle(i) - slot / 2} y={MARGIN.top} width={slot} height={HEIGHT - MARGIN.top} fill="transparent" />
                  {week.finished > 0 && (
                    <path
                      fill="var(--chart-done)" opacity={hovered === null || hovered === i ? 1 : 0.6}
                      d={`M${left},${y(0)}V${top + radius}q0,${-radius} ${radius},${-radius}h${bar - 2 * radius}q${radius},0 ${radius},${radius}V${y(0)}Z`}
                    />
                  )}
                  {/* Every fourth week, unless it would run into the last label. */}
                  {((i % 4 === 0 && i < weeks.length - 3) || isLast(i)) && (
                    <text x={isLast(i) ? width : middle(i)} y={HEIGHT - 6} textAnchor={isLast(i) ? 'end' : 'middle'} className="fill-muted text-xs">
                      {isLast(i) ? 'this week' : formatDay(week.start)}
                    </text>
                  )}
                </g>
              )
            })}
          </svg>
        )}
        {hovered !== null && weeks[hovered] && (
          <Tooltip x={middle(hovered)} width={width} title={`Week of ${formatDay(weeks[hovered].start)}`}>
            <p><strong>{weeks[hovered].finished}</strong> finished</p>
          </Tooltip>
        )}
      </div>
      <ChartTable head={['Week of', 'Finished']} rows={weeks.toReversed().map((week) => [formatDay(week.start), week.finished])} />
    </div>
  )
}
