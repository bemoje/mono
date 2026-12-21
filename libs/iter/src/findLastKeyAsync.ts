import { callForm } from './internal/callForm'
import { findLastKeyInMapAsync } from './core/findLastKeyInMapAsync'
import { findLastKeyInObjectAsync } from './core/findLastKeyInObjectAsync'

const FORMS = {
  map: findLastKeyInMapAsync,
  object: findLastKeyInObjectAsync,
}

/**
 * The last key whose value the awaited predicate holds for, or `undefined`. For a Map or a plain object.
 */
export function findLastKeyAsync<K, V>(
  map: ReadonlyMap<K, V>,
  predicate: (value: V, key: K, map: ReadonlyMap<K, V>) => boolean | PromiseLike<boolean>,
  options?: { concurrency?: number }
): Promise<K | undefined>
export function findLastKeyAsync<T extends object>(
  object: T & { [Symbol.iterator]?: never },
  predicate: (value: T[keyof T & string], key: keyof T & string, object: T) => boolean | PromiseLike<boolean>,
  options?: { concurrency?: number }
): Promise<(keyof T & string) | undefined>
export async function findLastKeyAsync(collection: object, ...rest: unknown[]): Promise<unknown> {
  return await callForm('findLastKeyAsync', FORMS, collection, rest)
}
