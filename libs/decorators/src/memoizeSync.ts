import type { MemoizeSyncOptions } from './internal/MemoizeSyncOptions'
import type { AnyFunction } from 'type-fest'
import { assertDescriptorValueIsFunction } from './internal/assertDescriptorValueIsFunction'
import { getOrCreate } from '@bemoje/object/getOrCreate'
import memoizee from 'memoizee'
import { toTimeoutMs } from './internal/toTimeoutMs'

/**
 * Decorator to memoize a sync method.
 * @throws a RangeError for any other `maxAge`
 */
export function memoizeSync(
  /** In ms or as a text ('10 min'), from 1 ms to 2147483647 ms (24.8 days). Left out, a value is kept. */
  maxAge?: number | string
): (target: object, key: string, descriptor: PropertyDescriptor) => PropertyDescriptor

/**
 * Decorator to memoize a sync method.
 * @throws a RangeError for a maximum age that is not from 1 ms to 2147483647 ms (24.8 days)
 */
export function memoizeSync(
  options: MemoizeSyncOptions
): (target: object, key: string, descriptor: PropertyDescriptor) => PropertyDescriptor

//
export function memoizeSync(
  arg: (number | string) | MemoizeSyncOptions = {}
): (target: object, key: string, descriptor: PropertyDescriptor) => PropertyDescriptor {
  const opts: MemoizeSyncOptions = typeof arg === 'object' ? arg : {}
  const maxAge = toTimeoutMs(typeof arg === 'object' ? arg.maxAge : arg)

  return function decorator(target: unknown, key: string, descriptor?: PropertyDescriptor): PropertyDescriptor {
    if (!descriptor) {
      throw new TypeError('descriptor is undefined')
    }
    const orig = descriptor.value
    assertDescriptorValueIsFunction(key, descriptor)
    const options = { length: false, ...opts, maxAge } as memoizee.Options<AnyFunction>

    if (opts.instancesShareCache) {
      Reflect.deleteProperty(options, 'instancesShareCache')
      descriptor.value = memoizee(orig, options)
    } else {
      const wmap = new WeakMap()
      descriptor.value = function (...args: any[]) {
        const memoized = getOrCreate(wmap, this, () => {
          return memoizee(orig, options)
        })
        return memoized.apply(this, args)
      }
    }

    return descriptor
  }
}
