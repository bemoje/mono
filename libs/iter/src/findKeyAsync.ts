import { callForm } from './internal/callForm'
import { findKeyInMapAsync } from './core/findKeyInMapAsync'
import { findKeyInObjectAsync } from './core/findKeyInObjectAsync'

const FORMS = {
  map: findKeyInMapAsync,
  object: findKeyInObjectAsync,
}

/**
 * The first key whose value the awaited predicate holds for, or `undefined`. For a Map or a plain object.
 */
export function findKeyAsync<K, V>(
  map: ReadonlyMap<K, V>,
  predicate: (value: V, key: K, map: ReadonlyMap<K, V>) => boolean | PromiseLike<boolean>,
  options?: { concurrency?: number }
): Promise<K | undefined>
export function findKeyAsync<T extends object>(
  object: T & { [Symbol.iterator]?: never },
  predicate: (value: T[keyof T & string], key: keyof T & string, object: T) => boolean | PromiseLike<boolean>,
  options?: { concurrency?: number }
): Promise<(keyof T & string) | undefined>
export async function findKeyAsync(collection: object, ...rest: unknown[]): Promise<unknown> {
  return await callForm('findKeyAsync', FORMS, collection, rest)
}
