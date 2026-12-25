/**
 * The fields of an entity and the times of their changes. Operations change fields only through patch(), and the merge
 * and undo read the times with the other functions here.
 */

import type { Entity, Time } from './model.ts'

const BOOKKEEPING = new Set(['id', 'createdAt', 'changed'])

/** The fields of an entity that hold content. */
export function contentFields<E extends Entity>(entity: E): (keyof E & string)[] {
  return Object.keys(entity).filter((key) => !BOOKKEEPING.has(key)) as (keyof E & string)[]
}

/** Compares field values: texts, numbers, null, and arrays of them. */
export function sameValue(a: unknown, b: unknown): boolean {
  if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((item, i) => item === b[i])
  return a === b
}

/** The time that counts for a field in a merge: its last change, or the creation. */
export function fieldTime(entity: Entity, field: string): Time {
  return entity.changed[field] ?? entity.createdAt
}

/** When anything in the entity was last changed. */
export function lastChange(entity: Entity): Time {
  return largest(Object.values(entity.changed), entity.createdAt)
}

/** Math.max(...values) fails when there are more values than a function call can take, and a file can have that many. */
export function largest(values: number[], start = -Infinity): number {
  return values.reduce((a, b) => Math.max(a, b), start)
}

/** Math.min for any number of values, see largest(). */
export function smallest(values: number[], start = Infinity): number {
  return values.reduce((a, b) => Math.min(a, b), start)
}

/**
 * Changes fields and records when. The new time is always later than the one before, even when the clock of the
 * computer that made the last change was ahead: otherwise this change would lose the next merge.
 */
export function patch<E extends Entity>(entity: E, changes: Partial<Omit<E, keyof Entity>>, now: Time): E {
  let next = entity
  for (const [field, value] of Object.entries(changes)) {
    if (value === undefined || sameValue(entity[field as keyof E], value)) continue
    next = {
      ...next,
      [field]: value,
      changed: { ...next.changed, [field]: Math.max(now, fieldTime(entity, field) + 1) },
    }
  }
  return next
}
