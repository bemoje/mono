import { callForm } from './internal/callForm'
import { filterMapKeysAsync } from './core/filterMapKeysAsync'
import { filterObjectKeysAsync } from './core/filterObjectKeysAsync'

const FORMS = {
  map: filterMapKeysAsync,
  object: filterObjectKeysAsync,
}

/**
 * Keeps the entries whose key the awaited predicate holds for. For a Map or a plain object.
 */
export function filterKeysAsync<K, V>(
  map: ReadonlyMap<K, V>,
  predicate: (
    key: K,
    value: V,
    map: ReadonlyMap<K, V>,
    ctx: { stop: () => void }
  ) => boolean | PromiseLike<boolean>,
  options?: { concurrency?: number }
): Promise<Map<K, V>>
export function filterKeysAsync<T extends object>(
  object: T & { [Symbol.iterator]?: never },
  predicate: (
    key: keyof T & string,
    value: T[keyof T & string],
    object: T,
    ctx: { stop: () => void }
  ) => boolean | PromiseLike<boolean>,
  options?: { concurrency?: number }
): Promise<Partial<T>>
export async function filterKeysAsync(collection: object, ...rest: unknown[]): Promise<unknown> {
  return await callForm('filterKeysAsync', FORMS, collection, rest)
}
