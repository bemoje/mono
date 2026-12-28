import type { MemoizeAsyncOptions } from './internal/MemoizeAsyncOptions'
import type { SomeAsyncFunction } from './internal/SomeAsyncFunction'
import { assertDescriptorValueIsFunction } from './internal/assertDescriptorValueIsFunction'
import { getOrInsertComputed } from '@bemoje/object/getOrInsertComputed'
import memoizee from 'memoizee'
import { toTimeoutMs } from './internal/toTimeoutMs'

/**
 * Decorator to memoize an async method. Uses memoizee library, so if params are objects, the decorator needs a normalizer function.
 * @param maxAge In ms or as a text ('10 min'), from 1 ms to 2147483647 ms (24.8 days). Left out, a value is kept.
 * @throws a RangeError for any other `maxAge`
 */
export function memoizeAsync(
  maxAge?: number | string
): (target: object, key: string, descriptor: PropertyDescriptor) => PropertyDescriptor

/**
 * Decorator to memoize an async method.
 * @param options The options for memoization.
 * @throws a RangeError for a `maxAge` that is not from 1 ms to 2147483647 ms (24.8 days)
 */
export function memoizeAsync(
  options: MemoizeAsyncOptions
): (target: object, key: string, descriptor: PropertyDescriptor) => PropertyDescriptor

//
export function memoizeAsync(arg: (number | string) | MemoizeAsyncOptions = {}) {
  const opts: MemoizeAsyncOptions = typeof arg === 'object' ? arg : {}
  const maxAge = toTimeoutMs(typeof arg === 'object' ? arg.maxAge : arg)

  return function decorator(target: unknown, key: string, descriptor?: PropertyDescriptor) {
    if (!descriptor) {
      throw new TypeError('descriptor is undefined')
    }
    const orig = descriptor.value
    assertDescriptorValueIsFunction(key, descriptor)
    const options = { length: false, ...opts, maxAge, promise: true } as memoizee.Options<SomeAsyncFunction>

    if (opts.instancesShareCache) {
      Reflect.deleteProperty(options, 'instancesShareCache')
      descriptor.value = memoizee(orig, options)
    } else {
      const wmap = new WeakMap()
      descriptor.value = async function (...args: any[]) {
        const memoized = getOrInsertComputed(wmap, this, () => {
          return memoizee(orig, options)
        })
        return await memoized.apply(this, args)
      }
    }

    return descriptor
  }
}
