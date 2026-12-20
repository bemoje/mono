import { callForm } from './internal/callForm'
import { sortMapKeys } from './core/sortMapKeys'
import { sortObjectKeys } from './core/sortObjectKeys'

const FORMS = {
  map: sortMapKeys,
  object: sortObjectKeys,
}

/**
 * A new collection in the order of its keys. For a Map or a plain object.
 */
export function sortKeys<K, V>(map: ReadonlyMap<K, V>, compare?: (a: K, b: K) => number): Map<K, V>
export function sortKeys<T extends object>(
  object: T & { [Symbol.iterator]?: never },
  compare?: (a: keyof T & string, b: keyof T & string) => number
): T
export function sortKeys(collection: object, ...rest: unknown[]): unknown {
  return callForm('sortKeys', FORMS, collection, rest)
}
