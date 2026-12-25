/** What both charts need next to the drawing. */

import type { ReactNode } from 'react'

/** The numbers at the pointer. On the right half it opens to the left, so that it stays in the chart. */
export function Tooltip({ x, width, title, children }: { x: number; width: number; title: string; children: ReactNode }) {
  const onLeft = x > width / 2
  return (
    <div
      className="pointer-events-none absolute top-2 rounded-md border border-line bg-surface px-2.5 py-1.5 text-sm whitespace-nowrap shadow-md"
      style={onLeft ? { right: width - x + 10 } : { left: x + 10 }}
    >
      <p className="text-muted">{title}</p>
      {children}
    </div>
  )
}

/** The same numbers as text, for everyone who cannot or does not want to read them from the chart. */
export function ChartTable({ head, rows }: { head: string[]; rows: (string | number)[][] }) {
  return (
    <details className="mt-2 text-sm">
      <summary className="w-fit cursor-pointer text-muted hover:text-ink">Show as a table</summary>
      <div className="mt-1 max-h-60 overflow-y-auto" tabIndex={0} role="region" aria-label="Table">
        <table className="w-full tabular-nums">
          <thead><tr>{head.map((title, i) => <th key={title} className={`sticky top-0 bg-surface py-1 font-medium ${i ? 'text-right' : 'text-left'}`}>{title}</th>)}</tr></thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row[0]} className="border-t border-line">{row.map((cell, i) => <td key={i} className={`py-1 ${i ? 'text-right' : ''}`}>{cell}</td>)}</tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  )
}
