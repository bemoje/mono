import { callForm } from './internal/callForm'
import { mapMapKeysAsync } from './core/mapMapKeysAsync'
import { mapObjectKeysAsync } from './core/mapObjectKeysAsync'

const FORMS = {
  map: mapMapKeysAsync,
  object: mapObjectKeysAsync,
}

/**
 * A new collection with the keys the awaited mapper gives, the values kept. For a Map or a plain object.
 */
export function mapKeysAsync<K, V, K2>(
  map: ReadonlyMap<K, V>,
  mapper: (key: K, value: V, map: ReadonlyMap<K, V>) => K2 | PromiseLike<K2>,
  options?: { concurrency?: number }
): Promise<Map<K2, V>>
export function mapKeysAsync<T extends object, K2 extends PropertyKey>(
  object: T & { [Symbol.iterator]?: never },
  mapper: (key: keyof T & string, value: T[keyof T & string], object: T) => K2 | PromiseLike<K2>,
  options?: { concurrency?: number }
): Promise<{ [K in K2]: T[keyof T & string] }>
export async function mapKeysAsync(collection: object, ...rest: unknown[]): Promise<unknown> {
  return await callForm('mapKeysAsync', FORMS, collection, rest)
}
