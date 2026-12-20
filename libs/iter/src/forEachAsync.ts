import { callForm } from './internal/callForm'
import { forEachInArrayAsync } from './core/forEachInArrayAsync'
import { forEachInIterableAsync } from './core/forEachInIterableAsync'
import { forEachInMapAsync } from './core/forEachInMapAsync'
import { forEachInObjectAsync } from './core/forEachInObjectAsync'
import { forEachInSetAsync } from './core/forEachInSetAsync'

const FORMS = {
  array: forEachInArrayAsync,
  map: forEachInMapAsync,
  set: forEachInSetAsync,
  object: forEachInObjectAsync,
}

/**
 * Calls the awaited callback for each value. `ctx.stop()` keeps further ones from starting. For an array, a Map, a Set or a plain object. `forEachAsync.iterable` takes that.
 */
export function forEachAsync<T>(
  array: readonly T[],
  callback: (value: T, index: number, array: readonly T[], ctx: { stop: () => void }) => unknown,
  options?: { concurrency?: number }
): Promise<void>
export function forEachAsync<K, V>(
  map: ReadonlyMap<K, V>,
  callback: (value: V, key: K, map: ReadonlyMap<K, V>, ctx: { stop: () => void }) => unknown,
  options?: { concurrency?: number }
): Promise<void>
export function forEachAsync<T>(
  set: ReadonlySet<T>,
  callback: (value: T, key: T, set: ReadonlySet<T>, ctx: { stop: () => void }) => unknown,
  options?: { concurrency?: number }
): Promise<void>
export function forEachAsync<T extends object>(
  object: T & { [Symbol.iterator]?: never },
  callback: (value: T[keyof T & string], key: keyof T & string, object: T, ctx: { stop: () => void }) => unknown,
  options?: { concurrency?: number }
): Promise<void>
export async function forEachAsync(collection: object, ...rest: unknown[]): Promise<unknown> {
  return await callForm('forEachAsync', FORMS, collection, rest)
}
forEachAsync.iterable = forEachInIterableAsync
