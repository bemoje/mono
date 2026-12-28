import { isFunction } from 'es-toolkit/predicate/isFunction'
import { memoizeSync } from './memoizeSync'
import { ms } from 'enhanced-ms'

// the longest that a timer runs: a longer one fires at once
const MAX_TIMEOUT_MS = 2 ** 31 - 1

/**
 * Decorator to memoize a method or getter accessor property, for each instance.
 */
export function lazyProp(target: object, key: string, descriptor: PropertyDescriptor): PropertyDescriptor

/**
 * Decorator to memoize a method or getter accessor property, for each instance, until the value is of the given age.
 * @param maxAge In ms or as a text ('10 min'), from 1 ms to 2147483647 ms (24.8 days).
 * @throws a RangeError for any other `maxAge`
 */
export function lazyProp(
  maxAge: number | string
): (target: object, key: string, descriptor: PropertyDescriptor) => PropertyDescriptor

//
export function lazyProp(targetOrMaxAge: object | number | string, key?: string, descriptor?: PropertyDescriptor) {
  return typeof targetOrMaxAge === 'number' || typeof targetOrMaxAge === 'string'
    ? createMemberDecorator(memoizeSync(toTimeoutMs(targetOrMaxAge)))
    : createMemberDecorator(memoizeSync())(targetOrMaxAge, key!, descriptor!)
}

function toTimeoutMs(maxAge: number | string): number {
  const timeoutMs = typeof maxAge === 'number' ? maxAge : (ms(maxAge) ?? NaN)
  const isPossible = timeoutMs >= 1 && timeoutMs <= MAX_TIMEOUT_MS
  if (!isPossible) {
    throw new RangeError(
      `maxAge has to be from 1 ms to ${MAX_TIMEOUT_MS} ms (24.8 days), a number or a text such as '10 min', not '${maxAge}'.`
    )
  }
  return timeoutMs
}

function createMemberDecorator(memoize: ReturnType<typeof memoizeSync>) {
  return function (target: object, key: string, descriptor: PropertyDescriptor): PropertyDescriptor {
    const { get, value } = descriptor
    if (isFunction(get)) {
      descriptor.get = memoize(target, key, { value: get }).value
      return descriptor
    }
    if (isFunction(value)) {
      return memoize(target, key, descriptor)
    }
    throw new TypeError('neither "get" nor "value" are functions')
  }
}
