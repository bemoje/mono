import type { AnyOnly } from './internal/AnyOnly'
import type { ObjectEntry } from '@bemoje/types/ObjectEntry'
import type { PlainObject } from './internal/PlainObject'
import { KINDS } from './internal/KINDS'
import { kindOf } from './internal/kindOf'

/**
 * The `[key, value]` pairs in an array, as `Object.entries`, each key typed with the value it has, so that the key narrows the value. For a Map or a plain object.
 */
export function entriesOf<T>(collection: AnyOnly<T>): [key: T, value: T][]
export function entriesOf<K, V>(map: ReadonlyMap<K, V>): [K, V][]
export function entriesOf<T extends object>(object: PlainObject<T>): ObjectEntry<T>[]
export function entriesOf(collection: object): unknown[] {
  const kind = kindOf('entriesOf', entriesOf, collection, [KINDS.map, KINDS.object])
  return Array.from(kind.pairs(collection))
}
