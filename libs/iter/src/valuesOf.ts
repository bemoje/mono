import type { AnyOnly } from './internal/AnyOnly'
import type { ObjectValue } from '@bemoje/types/ObjectValue'
import type { PlainObject } from './internal/PlainObject'
import { KINDS } from './internal/KINDS'
import { kindOf } from './internal/kindOf'

/**
 * The values in an array, as `Object.values`, typed as the values of the object. For a Map or a plain object.
 */
export function valuesOf<T>(collection: AnyOnly<T>): T[]
export function valuesOf<K, V>(map: ReadonlyMap<K, V>): V[]
export function valuesOf<T extends object>(object: PlainObject<T>): ObjectValue<T>[]
export function valuesOf(collection: object): unknown[] {
  const kind = kindOf('valuesOf', valuesOf, collection, [KINDS.map, KINDS.object])
  return kind === KINDS.map
    ? Array.from((collection as Map<unknown, unknown>).values())
    : Object.values(collection)
}
