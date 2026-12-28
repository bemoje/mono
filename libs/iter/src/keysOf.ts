import type { AnyOnly } from './internal/AnyOnly'
import type { ObjectKey } from '@bemoje/types/ObjectKey'
import type { PlainObject } from './internal/PlainObject'
import { KINDS } from './internal/KINDS'
import { kindOf } from './internal/kindOf'

/**
 * The keys in an array, as `Object.keys`, typed as the keys of the object: a number key as its string. For a Map or a plain object.
 */
export function keysOf<T>(collection: AnyOnly<T>): T[]
export function keysOf<K, V>(map: ReadonlyMap<K, V>): K[]
export function keysOf<T extends object>(object: PlainObject<T>): ObjectKey<T>[]
export function keysOf(collection: object): unknown[] {
  const kind = kindOf('keysOf', keysOf, collection, [KINDS.map, KINDS.object])
  return kind === KINDS.map ? Array.from((collection as Map<unknown, unknown>).keys()) : Object.keys(collection)
}
