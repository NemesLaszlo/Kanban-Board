/**
 * The order of columns, tasks and checklist items. Each has a number, and a new place is a number between those of its
 * neighbors.
 */

import type { Entity, Id } from './model.ts'

/** An entity with a place among others. */
interface Ordered extends Entity {
  order: number
}

/** The distance between two neighbors at first. It can be halved many times before the numbers run out. */
export const ORDER_STEP = 1024

/** The id decides between equal positions, so that every copy of a board shows the same order. */
export function byOrder(a: Ordered, b: Ordered): number {
  return a.order - b.order || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)
}

/**
 * The positions to write so that `id` comes before `beforeId`, or last when that is null.
 *
 * Usually this is one number between the two neighbors, so a move changes one entity and merges well with other moves.
 * Only when there is no number left between them are all siblings numbered again.
 */
export function placeBefore(siblings: Ordered[], id: Id, beforeId: Id | null): Map<Id, number> {
  const others = siblings.filter((sibling) => sibling.id !== id).sort(byOrder)
  const found = beforeId === null ? -1 : others.findIndex((sibling) => sibling.id === beforeId)
  const index = found === -1 ? others.length : found
  const previous = others[index - 1]?.order
  const next = others[index]?.order

  if (previous === undefined && next === undefined) return new Map([[id, 0]])

  const position = previous === undefined ? next! - ORDER_STEP : next === undefined ? previous + ORDER_STEP : (previous + next) / 2
  // Numbers have an end: between two neighbors, and next to a very large one from a file.
  if (position > (previous ?? -Infinity) && position < (next ?? Infinity)) return new Map([[id, position]])

  const ids = others.map((sibling) => sibling.id)
  ids.splice(index, 0, id)
  return new Map(ids.map((sibling, i) => [sibling, i * ORDER_STEP]))
}
