import type { Entity, Id } from './model.ts'

interface Ordered extends Entity {
  order: number
}

export const ORDER_STEP = 1024

/** The id decides between equal positions, so that every copy of a board shows the same order. */
export function byOrder(a: Ordered, b: Ordered): number {
  return a.order - b.order || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)
}

/**
 * The positions to write so that `id` comes before `beforeId`, or last when that is null.
 *
 * Usually this is one number between the two neighbours, so a move changes one entity and merges well with other moves.
 * Only when there is no number left between them are all siblings numbered again.
 */
export function placeBefore(siblings: Ordered[], id: Id, beforeId: Id | null): Map<Id, number> {
  const others = siblings.filter((sibling) => sibling.id !== id).sort(byOrder)
  const found = beforeId === null ? -1 : others.findIndex((sibling) => sibling.id === beforeId)
  const index = found === -1 ? others.length : found
  const previous = others[index - 1]?.order
  const next = others[index]?.order

  if (previous === undefined && next === undefined) return new Map([[id, 0]])
  if (previous === undefined) return new Map([[id, next! - ORDER_STEP]])
  if (next === undefined) return new Map([[id, previous + ORDER_STEP]])

  const middle = (previous + next) / 2
  if (middle > previous && middle < next) return new Map([[id, middle]])

  const ids = others.map((sibling) => sibling.id)
  ids.splice(index, 0, id)
  return new Map(ids.map((sibling, i) => [sibling, i * ORDER_STEP]))
}
